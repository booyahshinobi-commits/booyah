"""
Negotiation Assistant Agent (Agent 8)
Helps respond to client messages and negotiations
"""

from typing import Dict, Any
from datetime import datetime

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig
from app.services.groq_service import get_groq_service


class NegotiationAssistantAgent(BaseAgent):
    """
    Assists with client negotiations and responses.
    
    Analyzes:
    - Client messages
    - Price negotiations
    - Scope discussions
    
    Generates:
    - Suggested replies
    - Counter-offer recommendations
    - Negotiation strategies
    """
    
    name = "negotiation_assistant"
    description = "Provides negotiation strategies and suggested responses"
    version = "1.0.0"
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            client_message = input_data.get("client_message", "")
            current_price = float(input_data.get("current_price", 0))
            min_acceptable = float(input_data.get("min_price", 0))
            scope_details = input_data.get("scope_details", "")
            
            groq = get_groq_service()
            
            if groq.is_available():
                response = await self._analyze_with_ai(client_message, current_price, min_acceptable, scope_details, groq)
            else:
                response = self._generate_basic_response(client_message, current_price, min_acceptable)
            
            return AgentResult(
                success=True,
                data=response,
                execution_time=(datetime.utcnow() - start_time).total_seconds(),
                confidence=0.80
            )
            
        except Exception as e:
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=(datetime.utcnow() - start_time).total_seconds()
            )
    
    async def _analyze_with_ai(self, message: str, price: float, min_price: float, scope: str, groq) -> Dict[str, Any]:
        """Analyze negotiation with AI"""
        schema = {
            "suggested_reply": "string",
            "recommended_counter_offer": 0,
            "negotiation_strategy": "string",
            "key_points_to_address": ["string"],
            "walk_away_recommendation": False
        }
        
        prompt = f"""Analyze this client negotiation message and provide response guidance:

Client Message: {message}
Current Offer: ${price}
Minimum Acceptable: ${min_price}
Project Scope: {scope}

Provide a professional counter-response strategy."""

        result = await groq.extract_json(prompt, schema_example=schema)
        
        return {
            "analysis": result,
            "requires_review": True
        }
    
    def _generate_basic_response(self, message: str, price: float, min_price: float) -> Dict[str, Any]:
        """Generate basic response without AI"""
        message_lower = message.lower()
        
        # Detect if client is asking for lower price
        if any(word in message_lower for word in ["cheaper", "lower", "discount", "less", "reduce"]):
            counter_offer = max(min_price, price * 0.85)  # 15% reduction max
            strategy = "Polite pushback with value justification"
            reply = f"""Thank you for your interest. I understand budget considerations, however the quoted price of ${price} reflects the quality and scope of work required. 

I can offer ${counter_offer:.2f} if we can adjust the scope slightly. Alternatively, I can explain the value you're receiving at the original price.

What aspects are most important to you?"""
        else:
            counter_offer = price
            strategy = "Standard professional response"
            reply = """Thank you for your message. I'd be happy to discuss the project details further. Please let me know if you have any specific questions or concerns about the proposal."""
        
        return {
            "suggested_reply": reply,
            "recommended_counter_offer": counter_offer,
            "negotiation_strategy": strategy,
            "key_points_to_address": ["Value proposition", "Scope clarity", "Timeline"],
            "walk_away_recommendation": price < min_price * 0.7,
            "requires_review": True
        }
