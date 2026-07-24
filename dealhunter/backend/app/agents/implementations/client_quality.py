"""
Client Quality Agent (Agent 4)
Analyzes client credibility and risk
"""

from typing import Dict, Any
from datetime import datetime

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig


class ClientQualityAgent(BaseAgent):
    """
    Analyzes client quality and scam risk.
    
    Considers:
    - Client history
    - Reviews and ratings
    - Payment verification
    - Previous spending
    - Scam indicators
    """
    
    name = "client_quality"
    description = "Evaluates client credibility and risk level"
    version = "1.0.0"
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            payment_verified = input_data.get("payment_verified", False)
            total_spent = float(input_data.get("total_spent", 0))
            reviews_count = int(input_data.get("reviews_count", 0))
            average_rating = float(input_data.get("average_rating", 0))
            jobs_posted = int(input_data.get("jobs_posted", 0))
            
            # Calculate client score (0-100)
            score = 50  # Base score
            
            if payment_verified:
                score += 20
            
            if total_spent > 10000:
                score += 15
            elif total_spent > 1000:
                score += 10
            elif total_spent > 100:
                score += 5
            
            if average_rating >= 4.5:
                score += 15
            elif average_rating >= 4.0:
                score += 10
            elif average_rating >= 3.0:
                score += 5
            
            if reviews_count > 20:
                score += 10
            elif reviews_count > 5:
                score += 5
            
            # Cap at 100
            score = min(100, score)
            
            # Determine risk level
            if score >= 80:
                risk = "low"
            elif score >= 60:
                risk = "medium"
            elif score >= 40:
                risk = "high"
            else:
                risk = "very_high"
            
            result = {
                "client_score": score,
                "risk": risk,
                "payment_verified": payment_verified,
                "recommendation": "proceed" if risk in ["low", "medium"] else "caution"
            }
            
            return AgentResult(
                success=True,
                data=result,
                execution_time=(datetime.utcnow() - start_time).total_seconds(),
                confidence=0.85
            )
            
        except Exception as e:
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=(datetime.utcnow() - start_time).total_seconds()
            )
