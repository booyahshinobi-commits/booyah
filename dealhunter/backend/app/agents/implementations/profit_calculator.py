"""
Profit Calculator Agent (Agent 6)
Calculates potential profit margins
"""

from typing import Dict, Any
from datetime import datetime
from decimal import Decimal

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig


class ProfitCalculatorAgent(BaseAgent):
    """
    Calculates potential profit for opportunities.
    
    Considers:
    - Revenue (budget)
    - Estimated costs
    - Time investment
    - Hourly return rate
    """
    
    name = "profit_calculator"
    description = "Calculates potential profit margins and hourly returns"
    version = "1.0.0"
    
    def __init__(self, config: AgentConfig = None):
        super().__init__(config)
        self.hourly_rate_target = 50  # Target hourly rate
        self.overhead_percentage = 0.10  # 10% overhead
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            revenue = float(input_data.get("budget", 0))
            estimated_hours = int(input_data.get("estimated_hours", 40))
            
            # Calculate costs
            labor_cost = estimated_hours * self.hourly_rate_target
            overhead = revenue * self.overhead_percentage
            total_cost = labor_cost + overhead
            
            # Calculate profit
            profit = revenue - total_cost
            profit_margin = (profit / revenue * 100) if revenue > 0 else 0
            hourly_return = profit / estimated_hours if estimated_hours > 0 else 0
            
            result = {
                "revenue": round(revenue, 2),
                "estimated_cost": round(total_cost, 2),
                "profit": round(profit, 2),
                "profit_margin_percent": round(profit_margin, 2),
                "hourly_return": round(hourly_return, 2),
                "is_profitable": profit > 0,
                "meets_hourly_target": hourly_return >= self.hourly_rate_target,
                "breakdown": {
                    "labor_cost": round(labor_cost, 2),
                    "overhead": round(overhead, 2)
                }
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
