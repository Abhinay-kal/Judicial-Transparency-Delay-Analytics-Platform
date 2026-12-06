from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from datetime import datetime
from app.db.session import get_db
from app.models.collaboration import CollaborationNote

router = APIRouter()

class NoteCreate(BaseModel):
    user_name: str
    text: str

class NoteOut(BaseModel):
    id: int
    user: str
    text: str
    timestamp: str

@router.get("/notes", response_model=List[NoteOut])
def get_notes(db: Session = Depends(get_db)):
    notes = db.query(CollaborationNote).order_by(CollaborationNote.created_at.asc()).all()
    out = []
    for n in notes:
        out.append({
            "id": n.id,
            "user": n.user_name,
            "text": n.text,
            "timestamp": n.created_at.isoformat()
        })
    return out

@router.post("/notes", response_model=NoteOut)
def create_note(req: NoteCreate, db: Session = Depends(get_db)):
    note = CollaborationNote(user_name=req.user_name, text=req.text)
    db.add(note)
    db.commit()
    db.refresh(note)
    return {
        "id": note.id,
        "user": note.user_name,
        "text": note.text,
        "timestamp": note.created_at.isoformat()
    }
