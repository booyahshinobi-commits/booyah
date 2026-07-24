"""
Competition Analysis Agent (Agent 3)
Estimates competition level for opportunities
"""

from typing import Dict, Any
from datetime import datetime

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig


class CompetitionAnalysisAgent(BaseAgent):
    """
    Analyzes competition level for freelance opportunities.
    
    Considers:
    - Number of applicants
    - Job age (how long posted)
    - Required skills complexity
    - Client history
    """
    
    name = "competition_analysis"
    description = "Estimates competition level and win probability"
    version = "1.0.0"
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            applicants = input_data.get("applicants_count", 0)
            job_age_hours = input_data.get("job_age_hours", 24)
            skills_complexity = input_data.get("skills_complexity", "medium")
            
            # Calculate competition level
            if applicants < 5:
                competition = "low"
                win_probability = 75
            elif applicants < 15:
                competition = "medium"
                win_probability = 50
            elif applicants < 30:
                competition = "high"
                win_probability = 30
            else:
                competition = "very_high"
                win_probability = 15
            
            reasons = []
            if job_age_hours < 24:
                reasons.append("New posting - early applicant advantage")
            if applicants < 10:
                reasons.append("Low applicant count")
            if skills_complexity == "high":
                reasons.append("Specialized skills reduce competition")
            
            result = {
                "competition": competition,
                "win_probability": win_probability,
                "applicants_count": applicants,
                "reasons": reasons
            }
            
            return AgentResult(
                success=True,
                data=result,
                execution_time=(datetime.utcnow() - start_time).total_seconds(),
                confidence=0.80
            )
            
        except Exception as e:
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=(datetime.utcnow() - start_time).total_seconds()
            )
