from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.cache import get_or_set_json
from app.db.session import get_db
from app.models import Advocate
from app.schemas.common import AdvocateOut

router = APIRouter(prefix="/advocates")


@router.get("", response_model=list[AdvocateOut])
def list_advocates(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    def _produce() -> list[dict]:
        advocates = (
            db.query(Advocate)
            .filter(Advocate.is_deleted.is_(False))
            .order_by(Advocate.total_cases.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return [AdvocateOut.model_validate(item).model_dump() for item in advocates]

    return get_or_set_json("advocates", f"page_{page}_size_{page_size}", _produce)


@router.get("/{advocate_id}", response_model=AdvocateOut)
def get_advocate(advocate_id: int, db: Session = Depends(get_db)):
    def _produce() -> dict:
        advocate = db.query(Advocate).filter(Advocate.id == advocate_id, Advocate.is_deleted.is_(False)).one_or_none()
        if not advocate:
            raise HTTPException(status_code=404, detail="Advocate not found")
        return AdvocateOut.model_validate(advocate).model_dump()

    return get_or_set_json("advocate", str(advocate_id), _produce)
