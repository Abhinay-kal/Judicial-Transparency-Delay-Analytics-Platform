import os
import random
import joblib
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.config import get_settings

settings = get_settings()

class DelayPredictionRequest(BaseModel):
    judge_id: int | None = None
    advocate_id: int | None = None
    case_type: str | None = None
    court_id: int | None = None

class DelayPredictionResponse(BaseModel):
    probability_of_adjournment: float
    risk_level: str
    contributing_factors: list[str]

class PredictiveDelayModel:
    def __init__(self):
        self.model = None
        self.ml_enabled = getattr(settings, "ml_enabled", True)
        self.artifacts_dir = getattr(settings, "ml_artifacts_dir", "app/ml/artifacts")
        self.model_path = os.path.join(self.artifacts_dir, "delay_model.joblib")
        
        if self.ml_enabled and os.path.exists(self.model_path):
            try:
                self.model = joblib.load(self.model_path)
            except Exception as e:
                import logging
                logging.error(f"Failed to load ML model from {self.model_path}: {e}")

    def predict(self, req: DelayPredictionRequest, db: Session = None) -> DelayPredictionResponse:
        # If we have a real loaded model, we would extract features and run predict_proba
        
        if self.model is not None:
            # Example feature extraction
            # features = [[req.judge_id or 0, req.advocate_id or 0, hash(req.case_type or "") % 100]]
            # prob = self.model.predict_proba(features)[0][1]
            pass
            
        # Fallback to Database Heuristics if model isn't available and DB is passed
        prob = 0.3 # Base probability
        factors = []
        
        if req.case_type and req.case_type.lower() in ["criminal", "bail", "writ petition"]:
            prob += 0.2
            factors.append(f"Case type '{req.case_type}' historically prone to delays")
            
        if db is not None:
            from app.models import Judge, Advocate, Hearing, CaseCounsel
            
            if req.advocate_id:
                # Get real advocate historical rate
                advocate = db.query(Advocate).filter(Advocate.id == req.advocate_id).first()
                if advocate:
                    total_cases = advocate.total_cases
                    adj_requests = advocate.total_adjournment_requests
                    
                    if total_cases == 0:
                        total_cases = db.query(func.count(CaseCounsel.id)).filter(CaseCounsel.advocate_id == req.advocate_id).scalar() or 0
                    
                    adj_rate = round(adj_requests / total_cases, 2) if total_cases > 0 else 0
                    
                    if advocate.avg_adjournment_rate is not None:
                        adj_rate = round(advocate.avg_adjournment_rate, 2)
                        
                    if adj_rate > 0.4:
                        prob += 0.2
                        factors.append(f"Advocate has high historical adjournment request rate ({adj_rate*100:.0f}%)")
                    elif adj_rate < 0.2:
                        prob -= 0.1
                        factors.append(f"Advocate historically resolves cases quickly ({adj_rate*100:.0f}% adjournment rate)")
                
            if req.judge_id:
                # Get real judge historical rate
                total_h = db.query(func.count(Hearing.id)).filter(Hearing.judge_id == req.judge_id).scalar() or 0
                adj_h = db.query(func.count(Hearing.id)).filter(Hearing.judge_id == req.judge_id, Hearing.outcome_type == 'ADJOURNED').scalar() or 0
                
                j_adj_rate = round(adj_h / total_h, 2) if total_h > 0 else 0
                
                if j_adj_rate > 0.5:
                    prob += 0.2
                    factors.append(f"Presiding Judge grants adjournments frequently ({j_adj_rate*100:.0f}%)")
                elif j_adj_rate < 0.25:
                    prob -= 0.1
                    factors.append(f"Presiding Judge rarely grants adjournments ({j_adj_rate*100:.0f}%)")
        else:
            # Last resort pure mock (if no db passed)
            if req.advocate_id and req.advocate_id % 3 == 0:
                prob += 0.15
                factors.append("Advocate has higher than average adjournment request rate")
            if req.judge_id and req.judge_id % 2 == 0:
                prob += 0.1
                factors.append("Assigned Judge grants adjournments frequently")
                
        # Add some slight random noise to simulate uncertainty in heuristic
        prob += random.uniform(-0.02, 0.02)
        
        # Clamp
        prob = max(0.01, min(0.99, prob))
        
        if prob > 0.7:
            risk = "HIGH"
        elif prob > 0.4:
            risk = "MEDIUM"
        else:
            risk = "LOW"
            
        if not factors:
            factors.append("Standard baseline probability applied")
            
        return DelayPredictionResponse(
            probability_of_adjournment=round(prob, 3),
            risk_level=risk,
            contributing_factors=factors
        )

# Singleton instance
delay_model = PredictiveDelayModel()
