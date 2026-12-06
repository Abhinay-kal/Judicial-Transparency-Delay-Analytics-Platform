import logging
import spacy

logger = logging.getLogger(__name__)

# Ponytail: Lazy load the model so we don't blow up memory unless it's actually used.
_nlp = None

def get_ner_model():
    global _nlp
    if _nlp is None:
        try:
            logger.info("Loading spacy model en_core_web_trf...")
            _nlp = spacy.load("en_core_web_trf")
        except OSError:
            logger.warning("Spacy model not found. Downloading...")
            import subprocess
            import sys
            subprocess.check_call([sys.executable, "-m", "spacy", "download", "en_core_web_trf"])
            _nlp = spacy.load("en_core_web_trf")
    return _nlp

def extract_entities(text: str) -> dict:
    """
    Extracts PERSON, ORG, and GPE entities from text.
    Returns a dictionary of entity lists.
    """
    if not text:
        return {"PERSON": [], "ORG": [], "GPE": []}
    
    nlp = get_ner_model()
    doc = nlp(text)
    
    entities = {"PERSON": set(), "ORG": set(), "GPE": set()}
    for ent in doc.ents:
        if ent.label_ in entities:
            entities[ent.label_].add(ent.text)
            
    # Convert sets to sorted lists for JSON serialization
    return {k: sorted(list(v)) for k, v in entities.items()}
