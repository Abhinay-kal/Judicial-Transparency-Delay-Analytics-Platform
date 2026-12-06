from celery import shared_task
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.models.entities import Case, CaseEntity
from app.ml.ner import extract_entities
from app.core.config import settings

logger = logging.getLogger(__name__)

engine = create_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@shared_task(name="tasks.extract_case_entities", bind=True, max_retries=3)
def extract_case_entities(self, case_id: int):
    """
    Background task to run NER on case source text.
    """
    logger.info(f"Starting entity extraction for case {case_id}")
    
    with SessionLocal() as db:
        case = db.query(Case).filter(Case.id == case_id).first()
        if not case:
            logger.error(f"Case {case_id} not found.")
            return False
            
        # Compile text from whatever fields exist
        text_payload = " ".join([
            case.source_fields.get("petitioner_name", ""),
            case.source_fields.get("respondent_name", ""),
            case.source_fields.get("summary", ""),
            case.judges_text or ""
        ])
        
        if not text_payload.strip():
            logger.info(f"Case {case_id} has no text to parse.")
            return True
            
        try:
            entities = extract_entities(text_payload)
            
            # Clear old entities for this case
            db.query(CaseEntity).filter(CaseEntity.case_id == case_id).delete()
            
            # Insert new entities
            for label, texts in entities.items():
                for text in texts:
                    db.add(CaseEntity(
                        case_id=case_id,
                        entity_text=text,
                        entity_label=label,
                        confidence=1.0  # spacy rule-based/trf entities don't have easy probability scores attached per ent
                    ))
            
            db.commit()
            logger.info(f"Successfully extracted and saved entities for case {case_id}")
            return True
            
        except Exception as exc:
            logger.error(f"Failed to extract entities for case {case_id}: {exc}")
            db.rollback()
            raise self.retry(exc=exc, countdown=60)
