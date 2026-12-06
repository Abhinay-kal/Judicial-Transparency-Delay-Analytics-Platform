from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy.orm import Session

from app.models import Advocate, AdvocateRole
from app.services.entity_resolution import (
    EntityResolver,
    GenericAttributionResult,
    GenericCandidateScore,
    get_or_create_generic_entry,
    is_session_usable,
    normalize_name,
    phonetic_key,
)

# Aliases
CandidateScore = GenericCandidateScore[Advocate]
AttributionResult = GenericAttributionResult[Advocate]

# For Advocates, the strings often look like:
# "Mr. Harish Salve, Sr. Adv., Mr. XYZ, AOR, for Petitioner"
_ADV_JOIN_RE = re.compile(r"\s*(?:,|&| and |/|\|)\s*", re.IGNORECASE)
_ROLE_INDICATORS = {
    AdvocateRole.AMICUS: re.compile(r"\b(amicus(\s+curiae)?)\b", re.IGNORECASE),
}
_TITLE_INDICATORS = [
    re.compile(r"\b(sr\.?\s+adv\.?|senior\s+advocate|senior\s+counsel)\b", re.IGNORECASE),
    re.compile(r"\b(aor|advocate\s+on\s+record)\b", re.IGNORECASE),
]

@dataclass
class AdvocateToken:
    raw_name: str
    role: AdvocateRole

@dataclass
class CounselPayload:
    advocate_id: int
    advocate_name_raw: str
    role: AdvocateRole
    attribution_confidence: float
    matched_on: str
    metadata_json: dict


def parse_advocate_string(raw_advocate_str: str | None, default_role: AdvocateRole = AdvocateRole.OTHER) -> list[AdvocateToken]:
    if not raw_advocate_str:
        return []
    
    # Very naive split for now. In reality, "Mr. X, Sr. Adv." gets split into "Mr. X" and "Sr. Adv." by commas.
    # We strip out known roles first to help cleanly extract names.
    cleaned = raw_advocate_str
    role_found = default_role
    for role, regex in _ROLE_INDICATORS.items():
        if regex.search(cleaned):
            role_found = role
            # Remove the role indicator so it doesn't get treated as a name if split by comma
            cleaned = regex.sub("", cleaned)
            
    for regex in _TITLE_INDICATORS:
        cleaned = regex.sub("", cleaned)
            
    # Also strip "for petitioner", "for respondent" etc
    cleaned = re.sub(r"\bfor\s+(petitioner|respondent|appellant|plaintiff|defendant)s?\b", "", cleaned, flags=re.IGNORECASE)
    
    parts = [part.strip() for part in _ADV_JOIN_RE.split(cleaned) if part.strip()]
    tokens: list[AdvocateToken] = []
    
    for part in parts:
        normalized = normalize_name(part)
        # Skip if it's just "Mr." or empty after normalization
        if not normalized or len(normalized) < 2:
            continue
        tokens.append(AdvocateToken(raw_name=part, role=role_found))
        
    return tokens


def resolve_advocate(
    db: Session,
    *,
    raw_name: str,
    bar_council_id: str | None = None,
    court_id: int | None = None,
    similarity_threshold: float = 0.65,
) -> AttributionResult:
    normalized = normalize_name((raw_name or "").strip())
    if not normalized or not is_session_usable(db):
        return AttributionResult(
            entity=None,
            score=0.0,
            match_type="no_match",
            candidate_list=[],
        )

    phone = phonetic_key(normalized)
    
    resolver = EntityResolver(
        model=Advocate,
        name_column_name="canonical_name",
        similarity_column_name="canonical_name",
        context_filters={"primary_court_id": court_id} if court_id is not None else None
    )
    
    candidates = resolver.candidate_lookup(
        db,
        normalized_name=normalized,
        phonetic=phone,
        similarity_threshold=similarity_threshold,
        # Using default scoring for now, can be extended for bar_council_id matching
    )
    
    # Using a high confidence threshold for Advocates to prevent bad merges
    confidence_threshold = 0.85 
    if candidates and candidates[0].score >= confidence_threshold:
        winner = candidates[0]
        return AttributionResult(
            entity=winner.entity,
            score=winner.score,
            match_type=winner.match_type,
            candidate_list=candidates,
        )

    return AttributionResult(
        entity=None,
        score=candidates[0].score if candidates else 0.0,
        match_type=candidates[0].match_type if candidates else "no_match",
        candidate_list=candidates,
    )


def get_or_create_advocate_entry(
    db: Session,
    *,
    raw_name: str,
    normalized_name: str,
    court_id: int | None,
    source_name: str,
    confidence: float,
    match_type: str,
) -> Advocate:
    entry = get_or_create_generic_entry(
        db=db,
        model=Advocate,
        raw_name=raw_name,
        normalized_name=normalized_name,
        match_type=match_type,
        confidence=confidence,
        source_name=source_name,
        identity_column="advocate_uid",
        name_column="canonical_name",
        context_filters={"primary_court_id": court_id},
        extra_fields={
            "full_name": raw_name,
            "practice_states": [],
        }
    )
    return entry


def build_counsel_from_string(
    db: Session,
    *,
    raw_advocate_str: str | None,
    court_id: int | None,
    source_name: str,
) -> list[CounselPayload]:
    tokens = parse_advocate_string(raw_advocate_str)
    counsels: list[CounselPayload] = []
    
    for token in tokens:
        normalized = normalize_name(token.raw_name)
        attribution = resolve_advocate(
            db,
            raw_name=token.raw_name,
            court_id=court_id,
        )
        if attribution.entity:
            adv_id = attribution.entity.id
        else:
            created = get_or_create_advocate_entry(
                db,
                raw_name=token.raw_name,
                normalized_name=normalized,
                court_id=court_id,
                source_name=source_name,
                confidence=max(0.3, attribution.score),
                match_type=attribution.match_type,
            )
            adv_id = created.id

        counsels.append(
            CounselPayload(
                advocate_id=adv_id,
                advocate_name_raw=token.raw_name,
                role=token.role,
                attribution_confidence=max(attribution.score, 0.35 if attribution.entity is None else attribution.score),
                matched_on=attribution.match_type if attribution.match_type else "manual",
                metadata_json={
                    "normalized_name": normalized,
                    "candidate_list": [{"score": c.score, "canonical_name": c.canonical_name, "match_type": c.match_type} for c in attribution.candidate_list],
                    "phonetic_key": phonetic_key(token.raw_name),
                },
            )
        )
    return counsels
