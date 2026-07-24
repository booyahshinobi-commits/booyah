"""
Groq AI Service for interacting with Groq API
Provides LLM capabilities for all agents
"""

from typing import Optional, Dict, Any, List
import logging
import json

from groq import Groq
from app.core.config import settings


logger = logging.getLogger(__name__)


class GroqService:
    """
    Service for interacting with Groq API.
    
    Features:
    - Chat completions
    - JSON-structured outputs
    - Token counting
    - Error handling and retries
    """
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.GROQ_API_KEY
        self.model = settings.GROQ_MODEL
        self.temperature = settings.GROQ_TEMPERATURE
        self.max_tokens = settings.GROQ_MAX_TOKENS
        
        if not self.api_key:
            logger.warning("Groq API key not configured. AI features will be limited.")
            self.client = None
        else:
            self.client = Groq(api_key=self.api_key)
    
    def is_available(self) -> bool:
        """Check if Groq service is available"""
        return self.client is not None
    
    async def chat(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        response_format: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Send chat completion request to Groq.
        
        Args:
            messages: List of message dictionaries with 'role' and 'content'
            model: Model to use (overrides default)
            temperature: Temperature for generation (overrides default)
            max_tokens: Max tokens to generate (overrides default)
            response_format: Expected format ('text' or 'json')
            
        Returns:
            Dictionary with 'content', 'tokens_used', and 'model'
        """
        if not self.client:
            raise RuntimeError("Groq client not initialized. Check API key configuration.")
        
        try:
            response = self.client.chat.completions.create(
                model=model or self.model,
                messages=messages,
                temperature=temperature or self.temperature,
                max_tokens=max_tokens or self.max_tokens,
                response_format={"type": "json_object"} if response_format == "json" else {"type": "text"}
            )
            
            content = response.choices[0].message.content
            tokens_used = response.usage.total_tokens if response.usage else 0
            
            result = {
                "content": content,
                "tokens_used": tokens_used,
                "model": response.model
            }
            
            if response_format == "json":
                result["parsed_json"] = self._parse_json(content)
            
            return result
            
        except Exception as e:
            logger.error(f"Groq API error: {str(e)}")
            raise
    
    async def extract_json(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        schema_example: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Extract structured JSON from text using LLM.
        
        Args:
            prompt: User prompt describing what to extract
            system_prompt: System instructions
            schema_example: Example of expected JSON structure
            
        Returns:
            Parsed JSON dictionary
        """
        messages = []
        
        # Add system prompt
        system_content = "You are a helpful assistant that extracts structured data from text. Always respond with valid JSON."
        if schema_example:
            system_content += f"\n\nExpected JSON structure:\n{json.dumps(schema_example, indent=2)}"
        if system_prompt:
            system_content += f"\n\n{system_prompt}"
        
        messages.append({"role": "system", "content": system_content})
        messages.append({"role": "user", "content": prompt})
        
        response = await self.chat(messages, response_format="json")
        
        if "parsed_json" in response:
            return response["parsed_json"]
        else:
            # Try to parse manually
            parsed = self._parse_json(response["content"])
            if parsed:
                return parsed
            raise ValueError("Failed to parse JSON from response")
    
    async def analyze_text(
        self,
        text: str,
        task: str,
        output_schema: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Analyze text with specific task and output schema.
        
        Args:
            text: Text to analyze
            task: Description of analysis task
            output_schema: Expected output structure
            
        Returns:
            Analysis results as dictionary
        """
        prompt = f"""Analyze the following text and perform this task: {task}

Text to analyze:
{text}

Respond with a JSON object matching this structure:
{json.dumps(output_schema, indent=2)}

Only respond with the JSON object, no additional text."""

        return await self.extract_json(prompt, schema_example=output_schema)
    
    async def generate_proposal(
        self,
        opportunity: Dict[str, Any],
        company_info: Optional[Dict[str, Any]] = None
    ) -> Dict[str, str]:
        """
        Generate a proposal for an opportunity.
        
        Args:
            opportunity: Opportunity details
            company_info: Your company/freelancer information
            
        Returns:
            Proposal sections as dictionary
        """
        schema = {
            "title": "string",
            "introduction": "string",
            "technical_plan": "string",
            "timeline": "string",
            "pricing_rationale": "string",
            "questions_for_client": ["string"]
        }
        
        prompt = f"""Generate a professional proposal for this freelance opportunity:

Opportunity Title: {opportunity.get('title', 'N/A')}
Description: {opportunity.get('description', 'N/A')}
Budget: {opportunity.get('budget_fixed') or f"{opportunity.get('budget_min', 'N/A')} - {opportunity.get('budget_max', 'N/A')}"}
Skills Required: {opportunity.get('skills_required', 'N/A')}
"""
        
        if company_info:
            prompt += f"\n\nCompany Info: {json.dumps(company_info)}"
        
        result = await self.extract_json(
            prompt,
            system_prompt="Write compelling, professional proposals that address the client's needs specifically.",
            schema_example=schema
        )
        
        return result
    
    async def score_opportunity(
        self,
        opportunity: Dict[str, Any],
        analyses: Dict[str, Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Calculate overall opportunity score.
        
        Args:
            opportunity: Opportunity details
            analyses: Results from other agents
            
        Returns:
            Score breakdown and total
        """
        schema = {
            "overall_score": 0,
            "budget_score": 0,
            "competition_score": 0,
            "client_quality_score": 0,
            "skill_match_score": 0,
            "profit_score": 0,
            "recommendation": "string",
            "reasoning": "string"
        }
        
        prompt = f"""Score this opportunity based on all available analyses:

Opportunity: {json.dumps(opportunity, indent=2)}

Analyses Results: {json.dumps(analyses, indent=2)}

Calculate scores (0-100) for each dimension and provide an overall recommendation."""

        result = await self.extract_json(
            prompt,
            system_prompt="Be objective and realistic in scoring. Consider all factors carefully.",
            schema_example=schema
        )
        
        return result
    
    def _parse_json(self, text: str) -> Optional[Dict[str, Any]]:
        """Parse JSON from text with error handling"""
        if not text:
            return None
        
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # Try to extract JSON from markdown
            import re
            match = re.search(r'```(?:json)?\s*({.*?})\s*```', text, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group(1))
                except json.JSONDecodeError:
                    pass
            
            # Try to find JSON in text
            try:
                start = text.find('{')
                end = text.rfind('}') + 1
                if start >= 0 and end > start:
                    return json.loads(text[start:end])
            except json.JSONDecodeError:
                pass
            
            logger.warning(f"Failed to parse JSON: {text[:100]}...")
            return None


# Global service instance
_service: Optional[GroqService] = None


def get_groq_service() -> GroqService:
    """Get the global Groq service instance"""
    global _service
    if _service is None:
        _service = GroqService()
    return _service
