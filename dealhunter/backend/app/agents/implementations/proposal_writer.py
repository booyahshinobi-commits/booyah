"""
Proposal Writer Agent (Agent 7)
Generates customized proposals
"""

from typing import Dict, Any
from datetime import datetime

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig
from app.services.groq_service import get_groq_service


class ProposalWriterAgent(BaseAgent):
    """
    Generates professional proposals for opportunities.
    
    Creates:
    - Personalized introduction
    - Technical plan
    - Timeline estimate
    - Pricing rationale
    - Questions for client
    """
    
    name = "proposal_writer"
    description = "Generates customized proposals for opportunities"
    version = "1.0.0"
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            title = input_data.get("title", "")
            description = input_data.get("description", "")
            budget = input_data.get("budget", 0)
            skills = input_data.get("skills_required", "")
            
            groq = get_groq_service()
            
            if groq.is_available():
                proposal = await self._generate_with_ai(title, description, budget, skills, groq)
            else:
                proposal = self._generate_template(title, description, budget, skills)
            
            return AgentResult(
                success=True,
                data=proposal,
                execution_time=(datetime.utcnow() - start_time).total_seconds(),
                confidence=0.85
            )
            
        except Exception as e:
            return AgentResult(
                success=False,
                error=str(e),
                execution_time=(datetime.utcnow() - start_time).total_seconds()
            )
    
    async def _generate_with_ai(self, title: str, description: str, budget: float, skills: str, groq) -> Dict[str, Any]:
        """Generate proposal using AI"""
        schema = {
            "title": "string",
            "introduction": "string",
            "technical_plan": "string",
            "timeline": "string",
            "pricing_rationale": "string",
            "questions_for_client": ["string"]
        }
        
        prompt = f"""Write a professional freelance proposal for this project:

Project Title: {title}
Description: {description}
Budget: ${budget}
Required Skills: {skills}

The proposal should be personalized, address the client's needs, and demonstrate expertise."""

        result = await groq.extract_json(prompt, schema_example=schema)
        
        return {
            "proposal": result,
            "generated_by": "AI",
            "requires_review": True
        }
    
    def _generate_template(self, title: str, description: str, budget: float, skills: str) -> Dict[str, Any]:
        """Generate proposal from template when AI unavailable"""
        return {
            "title": f"Proposal for {title}",
            "introduction": f"Hello! I'm excited about your project: {title}. With my expertise in web development, I can help bring your vision to life.",
            "technical_plan": f"Based on your requirements ({skills}), I will implement a modern, responsive solution using industry best practices.",
            "timeline": "Estimated timeline: 2-4 weeks depending on specific requirements and feedback cycles.",
            "pricing_rationale": f"The budget of ${budget} aligns with the scope described. This covers design, development, testing, and deployment.",
            "questions_for_client": [
                "Do you have any existing branding or design preferences?",
                "What is your preferred timeline for completion?",
                "Will you need ongoing maintenance after launch?"
            ],
            "generated_by": "template",
            "requires_review": True
        }
