"""
Website Need Analyzer Agent (Agent 5)
Determines specific website service requirements
"""

from typing import Dict, Any
from datetime import datetime

from app.agents.base_agent import BaseAgent, AgentResult, AgentConfig


class WebsiteNeedAnalyzerAgent(BaseAgent):
    """
    Determines what type of website service the client needs.
    
    Identifies:
    - New website vs redesign
    - Ecommerce requirements
    - Booking system needs
    - SEO requirements
    - Estimated hours and difficulty
    """
    
    name = "website_need_analyzer"
    description = "Analyzes client's specific website service requirements"
    version = "1.0.0"
    
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        start_time = datetime.utcnow()
        
        try:
            title = input_data.get("title", "").lower()
            description = input_data.get("description", "").lower()
            
            service = self._determine_service(title, description)
            estimated_hours = self._estimate_hours(service)
            difficulty = self._assess_difficulty(description, service)
            
            features = self._identify_features(description)
            
            result = {
                "service": service,
                "estimated_hours": estimated_hours,
                "difficulty": difficulty,
                "features": features,
                "technologies_suggested": self._suggest_technologies(service, features)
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
    
    def _determine_service(self, title: str, description: str) -> str:
        """Determine the primary service needed"""
        combined = f"{title} {description}"
        
        if any(word in combined for word in ["redesign", "revamp", "update", "modernize"]):
            return "website redesign"
        elif any(word in combined for word in ["ecommerce", "shop", "store", "sell products"]):
            return "ecommerce website"
        elif any(word in combined for word in ["landing page", "one page", "single page"]):
            return "landing page"
        elif any(word in combined for word in ["blog", "wordpress", "cms"]):
            return "blog/CMS website"
        elif any(word in combined for word in ["booking", "appointment", "reservation"]):
            return "booking system website"
        elif any(word in combined for word in ["portfolio", "showcase"]):
            return "portfolio website"
        else:
            return "custom website development"
    
    def _estimate_hours(self, service: str) -> int:
        """Estimate hours based on service type"""
        estimates = {
            "landing page": 8,
            "portfolio website": 20,
            "blog/CMS website": 30,
            "website redesign": 40,
            "custom website development": 50,
            "booking system website": 60,
            "ecommerce website": 80
        }
        return estimates.get(service, 40)
    
    def _assess_difficulty(self, description: str, service: str) -> str:
        """Assess project difficulty"""
        complexity_indicators = [
            "complex", "advanced", "enterprise", "scalable",
            "integration", "API", "database", "custom"
        ]
        
        count = sum(1 for word in complexity_indicators if word in description.lower())
        
        if count >= 3:
            return "high"
        elif count >= 1:
            return "medium"
        else:
            return "low"
    
    def _identify_features(self, description: str) -> list:
        """Identify required features"""
        features = []
        
        feature_keywords = {
            "responsive design": ["responsive", "mobile-friendly", "mobile"],
            "SEO optimization": ["SEO", "search engine"],
            "contact form": ["contact form", "inquiry form"],
            "payment integration": ["payment", "stripe", "paypal"],
            "user authentication": ["login", "register", "user account"],
            "admin panel": ["admin", "dashboard", "CMS"],
            "multilingual": ["multilingual", "translation", "multiple languages"],
            "analytics": ["analytics", "tracking", "google analytics"]
        }
        
        for feature, keywords in feature_keywords.items():
            if any(kw in description for kw in keywords):
                features.append(feature)
        
        return features
    
    def _suggest_technologies(self, service: str, features: list) -> list:
        """Suggest appropriate technologies"""
        tech_stack = ["HTML5", "CSS3", "JavaScript"]
        
        if "ecommerce" in service:
            tech_stack.extend(["React/Vue", "Node.js", "Stripe API"])
        elif "booking" in service:
            tech_stack.extend(["React", "Calendar API", "Backend framework"])
        elif "CMS" in service or "blog" in service:
            tech_stack.extend(["WordPress", "PHP", "MySQL"])
        
        if "admin panel" in features:
            tech_stack.append("Admin dashboard framework")
        
        return tech_stack
