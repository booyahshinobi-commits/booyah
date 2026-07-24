"""
Strategy Agent (Agent 10)
Acts as business advisor providing daily reports and strategic advice
"""

from typing import Dict, Any, List
from datetime import datetime, timedelta

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig


class StrategyAgent(BaseAgent):
    """
    Business advisor agent providing strategic insights.
    
    Generates:
    - Daily opportunity reports
    - Top opportunities summary
    - Trend analysis
    - Strategic recommendations
    """
    
    name = "strategy_agent"
    description = "Provides daily reports and strategic business advice"
    version = "1.0.0"
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            opportunities = input_data.get("opportunities", [])
            date_range = input_data.get("date_range", "today")
            
            # Generate report
            report = self._generate_daily_report(opportunities, date_range)
            
            return AgentResult(
                success=True,
                data=report,
                execution_time=(datetime.utcnow() - start_time).total_seconds(),
                confidence=0.95
            )
            
        except Exception as e:
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=(datetime.utcnow() - start_time).total_seconds()
            )
    
    def _generate_daily_report(self, opportunities: List[Dict], date_range: str) -> Dict[str, Any]:
        """Generate daily strategy report"""
        total_count = len(opportunities)
        
        if total_count == 0:
            return {
                "report_type": "daily_summary",
                "date": datetime.utcnow().strftime("%Y-%m-%d"),
                "summary": "No new opportunities found today.",
                "recommendation": "Consider expanding search criteria or checking new sources."
            }
        
        # Calculate statistics
        budgets = [opp.get("budget_fixed", 0) or opp.get("budget_max", 0) for opp in opportunities]
        avg_budget = sum(budgets) / len(budgets) if budgets else 0
        high_score_opps = [opp for opp in opportunities if opp.get("overall_score", 0) >= 70]
        
        # Get top 3 opportunities
        sorted_opps = sorted(
            opportunities,
            key=lambda x: x.get("overall_score", 0),
            reverse=True
        )[:3]
        
        top_opportunities = []
        for opp in sorted_opps:
            top_opportunities.append({
                "title": opp.get("title", "Unknown"),
                "budget": f"${opp.get('budget_fixed', opp.get('budget_max', 0))}",
                "competition": opp.get("competition_level", "unknown"),
                "win_chance": f"{opp.get('win_probability', 0)}%",
                "score": opp.get("overall_score", 0)
            })
        
        # Generate strategic advice
        advice = self._generate_advice(total_count, avg_budget, len(high_score_opps))
        
        return {
            "report_type": "daily_summary",
            "date": datetime.utcnow().strftime("%Y-%m-%d"),
            "summary": f"Today you found {total_count} opportunities.",
            "statistics": {
                "total_opportunities": total_count,
                "average_budget": round(avg_budget, 2),
                "high_quality_count": len(high_score_opps),
                "potential_revenue": round(sum(budgets), 2)
            },
            "top_opportunities": top_opportunities,
            "strategic_advice": advice,
            "action_items": self._generate_action_items(opportunities)
        }
    
    def _generate_advice(self, count: int, avg_budget: float, high_quality: int) -> str:
        """Generate strategic advice based on metrics"""
        advice_parts = []
        
        if count < 5:
            advice_parts.append("Low volume detected. Consider expanding your search criteria or adding more sources.")
        elif count > 20:
            advice_parts.append("High volume - focus on quality over quantity. Prioritize opportunities with scores above 70.")
        
        if avg_budget < 500:
            advice_parts.append("Average budget is low. Consider targeting higher-value clients or specialized services.")
        elif avg_budget > 2000:
            advice_parts.append("Excellent budget range. Ensure your proposals reflect premium quality.")
        
        if high_quality < 2:
            advice_parts.append("Few high-quality opportunities. Review your filtering criteria.")
        else:
            advice_parts.append(f"You have {high_quality} strong opportunities. Focus your efforts there.")
        
        return " ".join(advice_parts)
    
    def _generate_action_items(self, opportunities: List[Dict]) -> List[str]:
        """Generate actionable items"""
        actions = []
        
        high_priority = [opp for opp in opportunities if opp.get("overall_score", 0) >= 80]
        if high_priority:
            actions.append(f"Submit proposals to {len(high_priority)} high-priority opportunities today")
        
        pending = [opp for opp in opportunities if opp.get("status") == "pending_proposal"]
        if pending:
            actions.append(f"Follow up on {len(pending)} pending proposals")
        
        if not actions:
            actions.append("Review and score new opportunities")
            actions.append("Update proposal templates")
        
        return actions
