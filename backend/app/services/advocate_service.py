"""Advocate service for managing advocate records."""

import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models import Advocate
from app.services.entity_resolution import normalize_name


class AdvocateService:
    """Service for managing advocate records."""
    
    @staticmethod
    def create_advocate(session: Session, name: str, bar_council_id: str | None = None, **kwargs) -> Advocate:
        """Create a new advocate record."""
        if "advocate_uid" not in kwargs:
            kwargs["advocate_uid"] = str(uuid.uuid4())
            
        advocate = Advocate(
            full_name=name,
            canonical_name=normalize_name(name),
            bar_council_id=bar_council_id,
            **kwargs
        )
        session.add(advocate)
        session.commit()
        session.refresh(advocate)
        return advocate
    
    @staticmethod
    def get_advocate(session: Session, advocate_id: int) -> Optional[Advocate]:
        """Get an advocate by ID."""
        return session.query(Advocate).filter(Advocate.id == advocate_id).first()
    
    @staticmethod
    def get_advocates_by_bar_council_id(session: Session, bar_council_id: str) -> Optional[Advocate]:
        """Get an advocate by bar council id."""
        return session.query(Advocate).filter(
            Advocate.bar_council_id == bar_council_id
        ).first()
    
    @staticmethod
    def list_advocates(session: Session, is_active: bool = True, limit: int = 100) -> List[Advocate]:
        """List advocates with optional filtering."""
        query = session.query(Advocate)
        # Using deleted_at for soft delete pattern
        if is_active:
            query = query.filter(Advocate.deleted_at.is_(None))
        return query.limit(limit).all()
    
    @staticmethod
    def update_advocate(session: Session, advocate_id: int, **kwargs) -> Optional[Advocate]:
        """Update an advocate record."""
        advocate = AdvocateService.get_advocate(session, advocate_id)
        if not advocate:
            return None
        
        for key, value in kwargs.items():
            if hasattr(advocate, key):
                setattr(advocate, key, value)
        
        session.commit()
        session.refresh(advocate)
        return advocate
    
    @staticmethod
    def deactivate_advocate(session: Session, advocate_id: int) -> Optional[Advocate]:
        """Deactivate an advocate by soft deleting."""
        advocate = AdvocateService.get_advocate(session, advocate_id)
        if not advocate:
            return None
        from datetime import datetime
        advocate.deleted_at = datetime.utcnow()
        session.commit()
        session.refresh(advocate)
        return advocate
