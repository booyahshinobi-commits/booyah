"""
Deal Ranking Agent (Agent 9)
Combines all scores to rank opportunities
"""

from typing import Dict, Any
from datetime import datetime

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig


class DealRankingAgent(BaseAgent):
    """
    Combines all analysis scores to rank opportunities.
    
    Formula:
    Opportunity Score = Budget + Low Competition + Client Quality + Profit + Skill Match
    
    Output: 0-100 score with recommendation
    """
    
    name = "deal_ranking"
    description = "Combines all scores to rank and recommend opportunities"
    version = "1.0.0"
    
    def __init__(self, config: AgentConfig = None):
        super().__init__(config)
        # Weights for each factor
        self.weights = {
            "budget": 0.25,
            "competition": 0.20,
            "client_quality": 0.20,
            "profit": 0.20,
            "skill_match": 0.15
        }
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            # Extract scores from various agent results
            budget_score = self._normalize_budget(input_data.get("budget", 0))
            competition_score = self._get_competition_score(input_data.get("win_probability", 50))
            client_score = input_data.get("client_score", 50)
            profit_score = self._normalize_profit(input_data.get("profit_margin_percent", 0))
            skill_score = input_data.get("skill_match_score", 70)
            
            # Calculate weighted total
            overall_score = (
                budget_score * self.weights["budget"] +
                competition_score * self.weights["competition"] +
                client_score * self.weights["client_quality"] +
                profit_score * self.weights["profit"] +
                skill_score * self.weights["skill_match"]
            )
            
            # Round to 0-100
            overall_score = min(100, max(0, overall_score))
            
            # Generate recommendation
            if overall_score >= 80:
                recommendation = "highly_recommended"
                action = "Prioritize - Submit proposal immediately"
            elif overall_score >= 60:
                recommendation = "recommended"
                action = "Good opportunity - Submit proposal"
            elif overall_score >= 40:
                recommendation = "consider"
                action = "Consider if capacity allows"
            else:
                recommendation = "not_recommended"
                action = "Skip - Low probability of success"
            
            result = {
                "overall_score": round(overall_score, 2),
                "recommendation": recommendation,
                "action": action,
                "score_breakdown": {
                    "budget_score": round(budget_score, 2),
                    "competition_score": round(competition_score, 2),
                    "client_score": round(client_score, 2),
                    "profit_score": round(profit_score, 2),
                    "skill_score": round(skill_score, 2)
                },
                "weights_used": self.weights
            }
            
            return AgentResult(
                success=True,
                data=result,
                execution_time=(datetime.utcnow() - start_time).total_seconds(),
                confidence=0.90
            )
            
        except Exception as e:
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=(datetime.utcnow() - start_time).total_seconds()
            )
    
    def _normalize_budget(self, budget: float) -> float:
        """Normalize budget to 0-100 scale"""
        if budget <= 0:
            return 0
        elif budget >= 5000:
            return 100
        else:
            return min(100, (budget / 5000) * 100)
    
    def _get_competition_score(self, win_probability: float) -> float:
        """Convert win probability to competition score"""
        return min(100, win_probability)
    
    def _normalize_profit(self, margin: float) -> float:
        """Normalize profit margin to 0-100 scale"""
        if margin <= 0:
            return 0
        elif margin >= 50:
            return 100
        else:
            return min(100, (margin / 50) * 100)
