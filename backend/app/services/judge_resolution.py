from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from datetime import datetime
from itertools import combinations

from rapidfuzz import fuzz
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.monitoring import JUDGE_AMBIGUOUS_SOURCE_TOTAL, JUDGE_PROVISIONAL_CREATED_TOTAL
from app.models import JudgeAssignmentRole, JudgeRegistry

# Import the generic resolution engine components
from app.services.entity_resolution import (
    EntityResolver,
    GenericAttributionResult,
    GenericCandidateScore,
    get_or_create_generic_entry,
    is_session_usable,
    normalize_name,
    phonetic_key,
)

# Aliases for backwards compatibility with pipeline code
CandidateScore = GenericCandidateScore[JudgeRegistry]
AttributionResult = GenericAttributionResult[JudgeRegistry]

_CORAM_RE = re.compile(r"^\s*coram\s*[:\-]\s*", re.IGNORECASE)
_BENCH_JOIN_RE = re.compile(r"\s*(?:,|&| and |/|\|)\s*", re.IGNORECASE)

@dataclass
class BenchToken:
    raw_name: str
    sequence_index: int
    role: JudgeAssignmentRole
    is_presiding: bool


@dataclass
class AssignmentPayload:
    judge_registry_id: str
    judge_name_raw: str
    role: JudgeAssignmentRole
    is_presiding: bool
    sequence_index: int
    attribution_confidence: float
    matched_on: str
    metadata_json: dict


def parse_bench_string(raw_bench: str | None) -> list[BenchToken]:
    if not raw_bench:
        return []
    cleaned = _CORAM_RE.sub("", raw_bench)
    lowered = cleaned.casefold()
    if "bench not constituted" in lowered:
        return []

    role = JudgeAssignmentRole.JUDGE_MEMBER
    if "single bench" in lowered:
        role = JudgeAssignmentRole.PRESIDING
    elif "division bench" in lowered:
        role = JudgeAssignmentRole.CO_JUDGE

    parts = [part.strip() for part in _BENCH_JOIN_RE.split(cleaned) if part.strip()]
    tokens: list[BenchToken] = []
    for idx, part in enumerate(parts):
        normalized = normalize_name(part)
        if not normalized:
            continue
        is_presiding = idx == 0
        token_role = JudgeAssignmentRole.PRESIDING if is_presiding else role
        tokens.append(
            BenchToken(
                raw_name=part.strip(),
                sequence_index=idx,
                role=token_role,
                is_presiding=is_presiding,
            )
        )
    return tokens


def _judge_score_func(
    *,
    normalized_name: str,
    phonetic: str,
    candidate: JudgeRegistry,
    hearing_date: datetime | None = None,
    court_id: int | None = None,
    designation: str | None = None,
) -> tuple[float, str]:
    candidate_name = normalize_name(candidate.canonical_name)
    if not candidate_name:
        return 0.0, "no_match"

    exact_match = 1.0 if normalized_name == candidate_name else 0.0
    
    # Token overlap
    left = set(normalized_name.split())
    right = set(candidate_name.split())
    token_overlap = 0.0
    if left and right:
        token_overlap = len(left & right) / len(left | right)

    lev_similarity = fuzz.ratio(normalized_name, candidate_name) / 100.0
    threshold = get_settings().judge_match_levenshtein_threshold
    if lev_similarity < max(0.0, 1.0 - threshold - 0.5):
        lev_similarity = lev_similarity * 0.8

    candidate_phonetics = set(candidate.phonetic_keys.get("keys", []))
    phonetic_match = 1.0 if phonetic and phonetic in candidate_phonetics else 0.0

    court_match = 1.0 if court_id is not None and candidate.court_id == court_id else (0.4 if candidate.court_id is None else 0.0)

    tenure_score = 0.5
    if hearing_date is not None and candidate.first_seen and candidate.last_seen:
        hearing_ts = hearing_date if isinstance(hearing_date, datetime) else datetime.combine(hearing_date, datetime.min.time())
        # naive timezone offset issue handler, assume offset-naive for scoring logic to avoid crashes
        if candidate.first_seen.tzinfo and not hearing_ts.tzinfo:
            import pytz
            hearing_ts = pytz.UTC.localize(hearing_ts)
        elif not candidate.first_seen.tzinfo and hearing_ts.tzinfo:
            hearing_ts = hearing_ts.replace(tzinfo=None)
            
        tenure_score = 1.0 if candidate.first_seen <= hearing_ts <= candidate.last_seen else 0.2

    designation_match = 0.0
    if designation:
        known = {normalize_name(value) for value in candidate.known_designations.get("values", [])}
        designation_match = 1.0 if normalize_name(designation) in known else 0.0

    score = (
        0.30 * exact_match
        + 0.20 * token_overlap
        + 0.20 * lev_similarity
        + 0.10 * phonetic_match
        + 0.10 * court_match
        + 0.05 * tenure_score
        + 0.05 * designation_match
    )

    if exact_match >= 1.0:
        match_type = "exact"
    elif lev_similarity >= 0.9:
        match_type = "fuzzy"
    elif phonetic_match >= 1.0:
        match_type = "phonetic"
    elif tenure_score >= 1.0:
        match_type = "tenure"
    else:
        match_type = "manual"

    return score, match_type


def resolve_judge(
    db: Session,
    *,
    raw_name: str,
    court_id: int | None,
    hearing_date: datetime | None = None,
    designation: str | None = None,
    similarity_threshold: float | None = None,
) -> AttributionResult:
    normalized = normalize_name((raw_name or "").strip())
    if not normalized or not is_session_usable(db):
        return AttributionResult(
            entity=None,
            score=0.0,
            match_type="no_match",
            candidate_list=[],
        )

    settings = get_settings()
    threshold = similarity_threshold if similarity_threshold is not None else settings.judge_match_similarity_threshold
    phone = phonetic_key(normalized)
    
    resolver = EntityResolver(
        model=JudgeRegistry,
        name_column_name="canonical_name",
        similarity_column_name="name",
        context_filters={"court_id": court_id} if court_id is not None else None
    )
    
    candidates = resolver.candidate_lookup(
        db,
        normalized_name=normalized,
        phonetic=phone,
        similarity_threshold=threshold,
        score_func=lambda **kwargs: _judge_score_func(
            **kwargs, hearing_date=hearing_date, court_id=court_id, designation=designation
        )
    )
    
    confidence_threshold = settings.judge_match_confidence_threshold
    if candidates and candidates[0].score >= confidence_threshold:
        winner = candidates[0]
        return AttributionResult(
            entity=winner.entity,
            score=winner.score,
            match_type=winner.match_type,
            candidate_list=candidates,
        )

    if settings.enable_judge_ml_matcher:
        from app.ml.judge_matcher import JudgeMLMatcher
        ml_suggestions = JudgeMLMatcher().suggest(raw_name, limit=5)
        if ml_suggestions:
            best = ml_suggestions[0]
            for suggestion in ml_suggestions:
                # Mock a candidate object for the suggestion
                mock_judge = JudgeRegistry(judge_id=suggestion.judge_id, canonical_name=suggestion.judge_id)
                candidates.append(
                    GenericCandidateScore(
                        entity=mock_judge,
                        canonical_name=suggestion.judge_id,
                        score=suggestion.score,
                        match_type=suggestion.match_type,
                    )
                )
            
            return AttributionResult(
                entity=JudgeRegistry(judge_id=best.judge_id, canonical_name=best.judge_id),
                score=best.score,
                match_type=best.match_type,
                candidate_list=sorted(candidates, key=lambda item: item.score, reverse=True)[:10],
            )
            
    return AttributionResult(
        entity=None,
        score=candidates[0].score if candidates else 0.0,
        match_type=candidates[0].match_type if candidates else "no_match",
        candidate_list=candidates,
    )


def get_or_create_registry_entry(
    db: Session,
    *,
    raw_name: str,
    normalized_name: str,
    court_id: int | None,
    source_name: str,
    confidence: float,
    match_type: str,
) -> JudgeRegistry:
    entry = get_or_create_generic_entry(
        db=db,
        model=JudgeRegistry,
        raw_name=raw_name,
        normalized_name=normalized_name,
        match_type=match_type,
        confidence=confidence,
        source_name=source_name,
        identity_column="judge_id",
        context_filters={"court_id": court_id},
        extra_fields={"known_designations": {"values": []}}
    )
    # The original tracked metrics, let's keep it tracking for newly created ones
    # To accurately do this we check if it's completely new (unflushed primary key? No, uuid is assigned immediately).
    # Since we can't easily tell without intercepting the session event in the wrapper, we'll assume it's created if we get here for now (original did this).
    if getattr(entry, "is_provisional", False):
        JUDGE_PROVISIONAL_CREATED_TOTAL.labels(source=source_name).inc()
        
    return entry


def build_assignments_from_bench(
    db: Session,
    *,
    raw_bench: str | None,
    court_id: int | None,
    source_name: str,
    hearing_date: datetime | None,
) -> list[AssignmentPayload]:
    tokens = parse_bench_string(raw_bench)
    if raw_bench and not tokens:
        JUDGE_AMBIGUOUS_SOURCE_TOTAL.labels(source=source_name).inc()
    assignments: list[AssignmentPayload] = []
    for token in tokens:
        normalized = normalize_name(token.raw_name)
        attribution = resolve_judge(
            db,
            raw_name=token.raw_name,
            court_id=court_id,
            hearing_date=hearing_date,
        )
        if attribution.entity:
            judge_id = attribution.entity.judge_id
        else:
            created = get_or_create_registry_entry(
                db,
                raw_name=token.raw_name,
                normalized_name=normalized,
                court_id=court_id,
                source_name=source_name,
                confidence=max(0.3, attribution.score),
                match_type=attribution.match_type,
            )
            judge_id = created.judge_id

        assignments.append(
            AssignmentPayload(
                judge_registry_id=judge_id,
                judge_name_raw=token.raw_name,
                role=token.role,
                is_presiding=token.is_presiding,
                sequence_index=token.sequence_index,
                attribution_confidence=max(attribution.score, 0.35 if attribution.entity is None else attribution.score),
                matched_on=attribution.match_type if attribution.match_type else "manual",
                metadata_json={
                    "normalized_name": normalized,
                    # We can't easily dictify SQLAlchemy models without some helper, but this should be fine
                    "candidate_list": [{"score": c.score, "canonical_name": c.canonical_name, "match_type": c.match_type} for c in attribution.candidate_list],
                    "phonetic_key": phonetic_key(token.raw_name),
                },
            )
        )
    return assignments


def raw_bench_snapshot_id(raw_bench: str | None) -> str | None:
    if not raw_bench:
        return None
    return hashlib.sha256(raw_bench.encode("utf-8")).hexdigest()


def suggest_registry_merges(db: Session, *, limit: int = 100) -> list[dict]:
    provisional = (
        db.query(JudgeRegistry)
        .filter(JudgeRegistry.is_provisional.is_(True))
        .order_by(JudgeRegistry.updated_at.desc())
        .limit(limit)
        .all()
    )
    suggestions: list[dict] = []
    for left, right in combinations(provisional, 2):
        left_name = normalize_name(left.canonical_name)
        right_name = normalize_name(right.canonical_name)
        if not left_name or not right_name:
            continue
        score = fuzz.ratio(left_name, right_name) / 100.0
        if left.court_id is not None and left.court_id == right.court_id:
            score += 0.05
        if phonetic_key(left_name) == phonetic_key(right_name):
            score += 0.05
        if score >= 0.85:
            suggestions.append(
                {
                    "target_judge_id": left.judge_id,
                    "candidate_judge_id": right.judge_id,
                    "score": min(score, 0.99),
                    "target_name": left.canonical_name,
                    "candidate_name": right.canonical_name,
                }
            )
    suggestions.sort(key=lambda item: item["score"], reverse=True)
    return suggestions[:limit]
