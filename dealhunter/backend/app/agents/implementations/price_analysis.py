"""
Price Analysis Agent (Agent 2)
Analyzes budget and pricing information
"""

import re
from typing import Dict, Any
from datetime import datetime
from decimal import Decimal

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig
from app.services.groq_service import get_groq_service


class PriceAnalysisAgent(BaseAgent):
    """
    Extracts and analyzes budget information from opportunity descriptions.
    
    Identifies:
    - Client budget (fixed or hourly)
    - Currency
    - Project value category
    - Whether it's worth pursuing
    """
    
    name = "price_analysis"
    description = "Analyzes budget and pricing information from opportunities"
    version = "1.0.0"
    
    def __init__(self, config: AgentConfig = None):
        super().__init__(config)
        self.min_worth_pursuing = 100  # Minimum budget to consider
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        """
        Analyze pricing from opportunity data.
        
        Input should include:
        - title: Opportunity title
        - description: Full job description
        - budget_fixed/budget_min/budget_max: If already extracted
        - currency: If known
        """
        start_time = datetime.utcnow()
        
        try:
            description = input_data.get("description", "")
            title = input_data.get("title", "")
            existing_budget = input_data.get("budget_fixed") or input_data.get("budget_max")
            
            # First try to extract using regex patterns
            budget_info = self._extract_budget_regex(description)
            
            # If no clear budget found, use AI
            if not budget_info.get("budget") and description:
                ai_result = await self._analyze_with_ai(description, title)
                if ai_result:
                    budget_info.update(ai_result)
            
            # Determine project value category
            budget = budget_info.get("budget", 0)
            budget_info["project_value"] = self._categorize_value(budget)
            budget_info["worth_pursuing"] = budget >= self.min_worth_pursuing
            
            execution_time = (datetime.utcnow() - start_time).total_seconds()
            
            return AgentResult(
                success=True,
                data=budget_info,
                execution_time=execution_time,
                confidence=0.85
            )
            
        except Exception as e:
            execution_time = (datetime.utcnow() - start_time).total_seconds()
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=execution_time
            )
    
    def _extract_budget_regex(self, text: str) -> Dict[str, Any]:
        """Extract budget information using regex patterns"""
        result = {
            "budget": None,
            "currency": "USD",
            "type": "unknown"  # fixed, hourly, range
        }
        
        if not text:
            return result
        
        # Currency patterns
        currency_patterns = [
            (r'\$(\d+(?:,\d{3})*(?:\.\d+)?)', 'USD'),
            (r'(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:USD|dollars?)', 'USD'),
            (r'(€|EUR)(\d+(?:,\d{3})*(?:\.\d+)?)', 'EUR'),
            (r'(£|GBP)(\d+(?:,\d{3})*(?:\.\d+)?)', 'GBP'),
        ]
        
        for pattern, currency in currency_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                result["currency"] = currency
                # Get the numeric group
                groups = match.groups()
                amount_str = groups[-1] if groups else None
                if amount_str:
                    amount = float(amount_str.replace(',', ''))
                    result["budget"] = amount
                    result["type"] = "fixed"
                    break
        
        # Check for hourly rates
        hourly_match = re.search(r'(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:per\s*hour|\/hr|hourly)', text, re.IGNORECASE)
        if hourly_match:
            result["budget"] = float(hourly_match.group(1).replace(',', ''))
            result["type"] = "hourly"
        
        # Check for ranges
        range_match = re.search(r'\$?(\d+(?:,\d{3})*)\s*[-–to]+\s*\$?(\d+(?:,\d{3})*)', text)
        if range_match:
            low = float(range_match.group(1).replace(',', ''))
            high = float(range_match.group(2).replace(',', ''))
            result["budget_min"] = low
            result["budget_max"] = high
            result["budget"] = (low + high) / 2  # Use average
            result["type"] = "range"
        
        return result
    
    async def _analyze_with_ai(self, description: str, title: str) -> Dict[str, Any]:
        """Use AI to analyze budget when regex fails"""
        groq = get_groq_service()
        
        if not groq.is_available():
            return {}
        
        schema = {
            "budget": 0,
            "currency": "USD",
            "budget_type": "fixed or hourly",
            "is_negotiable": True,
            "additional_costs_mentioned": []
        }
        
        prompt = f"""Analyze this freelance job posting and extract budget information:

Title: {title}
Description: {description}

Extract any budget, price, or payment information mentioned."""

        try:
            result = await groq.extract_json(prompt, schema_example=schema)
            return result
        except Exception:
            return {}
    
    def _categorize_value(self, budget: float) -> str:
        """Categorize project value"""
        if budget < 100:
            return "very_low"
        elif budget < 500:
            return "low"
        elif budget < 1500:
            return "medium"
        elif budget < 5000:
            return "high"
        else:
            return "very_high"
