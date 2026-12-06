from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from datetime import datetime
from functools import lru_cache
from typing import Any, Type, TypeVar, Generic, Callable

from rapidfuzz import fuzz
from sqlalchemy import Float, String, bindparam, func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

T = TypeVar('T')

_HONORIFIC_RE = re.compile(
    r"\b(hon'?ble|honourable|mr\.?|mrs\.?|ms\.?|dr\.?|justice|justices|jj\.?|j\.?|chief\s+justice|adv\.?|advocate|sr\.?\s+adv\.?|senior\s+advocate|aor)\b",
    re.IGNORECASE,
)
_SPACE_RE = re.compile(r"\s+")
_NON_WORD_RE = re.compile(r"[^\w\s]")
_CORAM_RE = re.compile(r"^\s*coram\s*[:\-]\s*", re.IGNORECASE)

@dataclass
class GenericCandidateScore(Generic[T]):
    entity: T
    canonical_name: str
    score: float
    match_type: str

@dataclass
class GenericAttributionResult(Generic[T]):
    entity: T | None
    score: float
    match_type: str
    candidate_list: list[GenericCandidateScore[T]]


def normalize_name(raw_name: str) -> str:
    text = unicodedata.normalize("NFKC", raw_name or "").casefold()
    text = _CORAM_RE.sub("", text)
    text = _HONORIFIC_RE.sub(" ", text)
    text = _NON_WORD_RE.sub(" ", text)
    text = _SPACE_RE.sub(" ", text).strip()
    return text


@lru_cache(maxsize=4096)
def phonetic_key(name: str) -> str:
    normalized = normalize_name(name)
    if not normalized:
        return ""
    raw_tokens = [token for token in normalized.split() if token]
    merged_tokens: list[str] = []
    initials = ""
    for token in raw_tokens:
        if len(token) == 1:
            initials += token
            continue
        if initials:
            merged_tokens.append(initials)
            initials = ""
        merged_tokens.append(token)
    if initials:
        merged_tokens.append(initials)

    token_keys = [_soundex(token) for token in merged_tokens if token]
    return "-".join(token_keys)


def generate_name_variants(name: str) -> list[str]:
    normalized = normalize_name(name)
    if not normalized:
        return []
    tokens = normalized.split()
    variants = {normalized}
    if len(tokens) > 1:
        initials = " ".join([f"{token[0]}." for token in tokens[:-1]] + [tokens[-1]])
        variants.add(initials)
        variants.add(" ".join(tokens[::-1]))
    variants.add(" ".join(token for token in tokens if len(token) > 1))
    return sorted(value for value in variants if value)


def _soundex(token: str) -> str:
    token = normalize_name(token)
    if not token:
        return ""
    first = token[0].upper()
    mapping = {
        **{letter: "1" for letter in "bfpv"},
        **{letter: "2" for letter in "cgjkqsxz"},
        **{letter: "3" for letter in "dt"},
        **{letter: "4" for letter in "l"},
        **{letter: "5" for letter in "mn"},
        **{letter: "6" for letter in "r"},
    }
    digits = []
    previous = ""
    for char in token[1:]:
        code = mapping.get(char, "")
        if code and code != previous:
            digits.append(code)
        previous = code
    result = (first + "".join(digits) + "000")[:4]
    return result


def _token_overlap(a: str, b: str) -> float:
    left = set(a.split())
    right = set(b.split())
    if not left or not right:
        return 0.0
    return len(left & right) / len(left | right)


def is_session_usable(db: Session | None) -> bool:
    if db is None:
        return False
    try:
        db.get_bind()
    except Exception:
        return False
    return True


class EntityResolver(Generic[T]):
    def __init__(
        self,
        model: Type[T],
        name_column_name: str = "canonical_name",
        similarity_column_name: str = "canonical_name",
        phonetic_column_name: str = "phonetic_keys",
        context_filters: dict[str, Any] | None = None
    ):
        self.model = model
        self.name_column_name = name_column_name
        self.similarity_column_name = similarity_column_name
        self.phonetic_column_name = phonetic_column_name
        self.context_filters = context_filters or {}

    def candidate_lookup(
        self,
        db: Session,
        normalized_name: str,
        phonetic: str,
        similarity_threshold: float = 0.30,
        max_candidate_pool: int = 30,
        limit: int = 10,
        score_func: Callable[..., tuple[float, str]] | None = None
    ) -> list[GenericCandidateScore[T]]:
        sanitized_name = normalize_name((normalized_name or "").strip())
        if not sanitized_name or not is_session_usable(db):
            return []

        threshold = max(0.0, min(1.0, float(similarity_threshold)))
        pool_size = max(1, int(max_candidate_pool))
        input_name_param = bindparam("input_name", sanitized_name, type_=String())
        similarity_threshold_param = bindparam("similarity_threshold", threshold, type_=Float())

        sim_col = getattr(self.model, self.similarity_column_name)
        statement = select(self.model).where(
            func.similarity(sim_col, input_name_param) > similarity_threshold_param
        )
        
        for col_name, val in self.context_filters.items():
            model_col = getattr(self.model, col_name)
            if val is not None:
                statement = statement.where((model_col == val) | (model_col.is_(None)))

        statement = statement.order_by(func.similarity(sim_col, input_name_param).desc()).limit(pool_size)

        try:
            candidates = list(db.scalars(statement))
        except SQLAlchemyError:
            return []

        scored: list[GenericCandidateScore[T]] = []
        for candidate in candidates:
            if score_func:
                score, match_type = score_func(
                    normalized_name=sanitized_name,
                    phonetic=phonetic,
                    candidate=candidate,
                )
            else:
                score, match_type = self._default_score(sanitized_name, phonetic, candidate)
            
            if score <= 0:
                continue
            scored.append(
                GenericCandidateScore(
                    entity=candidate,
                    canonical_name=getattr(candidate, self.name_column_name),
                    score=score,
                    match_type=match_type,
                )
            )
        scored.sort(key=lambda item: item.score, reverse=True)
        return scored[:limit]

    def _default_score(self, normalized_name: str, phonetic: str, candidate: T) -> tuple[float, str]:
        candidate_name = normalize_name(getattr(candidate, self.name_column_name))
        if not candidate_name:
            return 0.0, "no_match"

        exact_match = 1.0 if normalized_name == candidate_name else 0.0
        token_overlap = _token_overlap(normalized_name, candidate_name)
        lev_similarity = fuzz.ratio(normalized_name, candidate_name) / 100.0
        
        phonetic_data = getattr(candidate, self.phonetic_column_name, {})
        if isinstance(phonetic_data, dict):
            candidate_phonetics = set(phonetic_data.get("keys", []))
        else:
            candidate_phonetics = set()
            
        phonetic_match = 1.0 if phonetic and phonetic in candidate_phonetics else 0.0

        score = (
            0.40 * exact_match
            + 0.30 * token_overlap
            + 0.20 * lev_similarity
            + 0.10 * phonetic_match
        )

        if exact_match >= 1.0:
            match_type = "exact"
        elif lev_similarity >= 0.9:
            match_type = "fuzzy"
        elif phonetic_match >= 1.0:
            match_type = "phonetic"
        else:
            match_type = "manual"

        return score, match_type

def get_or_create_generic_entry(
    db: Session,
    model: Type[T],
    raw_name: str,
    normalized_name: str,
    match_type: str,
    confidence: float,
    source_name: str,
    identity_column: str,
    name_column: str = "canonical_name",
    context_filters: dict[str, Any] | None = None,
    extra_fields: dict[str, Any] | None = None,
) -> T:
    statement = select(model).where(getattr(model, name_column) == normalized_name)
    if context_filters:
        for col_name, val in context_filters.items():
            if val is not None:
                statement = statement.where(getattr(model, col_name) == val)
    
    existing = db.scalars(statement).first()
    now = datetime.utcnow()
    
    if existing:
        if hasattr(existing, "last_seen"):
            existing.last_seen = now
        
        if hasattr(existing, "name_variants"):
            variants = set(existing.name_variants.get("variants", []))
            variants.update(generate_name_variants(raw_name))
            existing.name_variants = {"variants": sorted(variants)}
        return existing
    
    import uuid
    entity_id = str(uuid.uuid4())
    
    kwargs = {
        identity_column: entity_id,
        name_column: normalized_name,
        "name_variants": {"variants": generate_name_variants(raw_name)},
        "phonetic_keys": {"keys": [phonetic_key(raw_name)]},
        "first_seen": now,
        "last_seen": now,
        "metadata_json": {
            "created_from_source": source_name,
            "creation_match_type": match_type,
            "creation_confidence": confidence,
            "raw_name": raw_name,
        },
        "is_provisional": True,
    }
    
    if context_filters:
        kwargs.update(context_filters)
    if extra_fields:
        kwargs.update(extra_fields)
        
    entry = model(**kwargs)
    db.add(entry)
    db.flush()
    return entry
