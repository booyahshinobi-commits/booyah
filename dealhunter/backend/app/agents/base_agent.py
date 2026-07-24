"""
Base Agent class for all DealHunter agents
Provides common functionality and interface
"""

from abc import ABC, abstractmethod
from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any, List
import json
import time
import logging

from app.core.config import settings


logger = logging.getLogger(__name__)


class AgentConfig:
    """Configuration for agent behavior"""
    
    def __init__(
        self,
        enabled: bool = True,
        timeout_seconds: int = None,
        retry_count: int = None,
        model: str = None,
        temperature: float = None,
        max_tokens: int = None,
        extra_params: Optional[Dict[str, Any]] = None
    ):
        self.enabled = enabled
        self.timeout_seconds = timeout_seconds or settings.AGENT_TIMEOUT_SECONDS
        self.retry_count = retry_count or settings.AGENT_RETRY_COUNT
        self.model = model or settings.GROQ_MODEL
        self.temperature = temperature or settings.GROQ_TEMPERATURE
        self.max_tokens = max_tokens or settings.GROQ_MAX_TOKENS
        self.extra_params = extra_params or {}


class AgentResult:
    """Standardized result from agent execution"""
    
    def __init__(
        self,
        success: bool,
        data: Optional[Dict[str, Any]] = None,
        error: Optional[str] = None,
        execution_time: float = 0.0,
        tokens_used: int = 0,
        confidence: float = 1.0,
        metadata: Optional[Dict[str, Any]] = None
    ):
        self.success = success
        self.data = data or {}
        self.error = error
        self.execution_time = execution_time
        self.tokens_used = tokens_used
        self.confidence = confidence
        self.metadata = metadata or {}
        self.timestamp = datetime.utcnow()
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert result to dictionary"""
        return {
            "success": self.success,
            "data": self.data,
            "error": self.error,
            "execution_time": self.execution_time,
            "tokens_used": self.tokens_used,
            "confidence": self.confidence,
            "metadata": self.metadata,
            "timestamp": self.timestamp.isoformat()
        }
    
    def to_json(self) -> str:
        """Convert result to JSON string"""
        return json.dumps(self.to_dict())
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "AgentResult":
        """Create AgentResult from dictionary"""
        result = cls(
            success=data.get("success", False),
            data=data.get("data"),
            error=data.get("error"),
            execution_time=data.get("execution_time", 0.0),
            tokens_used=data.get("tokens_used", 0),
            confidence=data.get("confidence", 1.0),
            metadata=data.get("metadata")
        )
        if "timestamp" in data:
            result.timestamp = datetime.fromisoformat(data["timestamp"])
        return result


class BaseAgent(ABC):
    """
    Abstract base class for all agents.
    
    Each agent must implement:
    - name: Unique identifier
    - description: Human-readable description
    - run(): Main execution logic
    
    Agents are designed to be:
    - Independent (can run alone)
    - Composable (can run in pipeline)
    - Replaceable (easy to swap implementations)
    """
    
    name: str = "base_agent"
    description: str = "Base agent class"
    version: str = "1.0.0"
    
    def __init__(self, config: Optional[AgentConfig] = None):
        self.config = config or AgentConfig()
        self._last_result: Optional[AgentResult] = None
        self._last_run: Optional[datetime] = None
        self._total_runs: int = 0
        self._successful_runs: int = 0
    
    @abstractmethod
    async def run(self, input_data: Dict[str, Any]) -> AgentResult:
        """
        Execute the agent's main logic.
        
        Args:
            input_data: Dictionary containing input data for the agent
            
        Returns:
            AgentResult with success status and data
        """
        pass
    
    async def execute(self, input_data: Dict[str, Any]) -> AgentResult:
        """
        Execute agent with error handling and timing.
        
        This is the main entry point that should be called externally.
        """
        if not self.config.enabled:
            return AgentResult(
                success=False,
                error=f"Agent {self.name} is disabled",
                execution_time=0.0
            )
        
        start_time = time.time()
        self._last_run = datetime.utcnow()
        
        try:
            # Run with timeout
            result = await self._run_with_timeout(input_data)
            
            # Update statistics
            self._total_runs += 1
            if result.success:
                self._successful_runs += 1
            
            self._last_result = result
            logger.info(f"Agent {self.name} completed in {result.execution_time:.2f}s")
            
            return result
            
        except Exception as e:
            execution_time = time.time() - start_time
            logger.error(f"Agent {self.name} failed: {str(e)}")
            
            result = AgentResult(
                success=False,
                error=str(e),
                execution_time=execution_time
            )
            self._last_result = result
            return result
    
    async def _run_with_timeout(self, input_data: Dict[str, Any]) -> AgentResult:
        """Run agent with timeout protection"""
        import asyncio
        
        try:
            result = await asyncio.wait_for(
                self.run(input_data),
                timeout=self.config.timeout_seconds
            )
            return result
        except asyncio.TimeoutError:
            return AgentResult(
                success=False,
                error=f"Agent {self.name} timed out after {self.config.timeout_seconds}s"
            )
    
    def get_status(self) -> Dict[str, Any]:
        """Get current agent status"""
        success_rate = (
            self._successful_runs / self._total_runs * 100
            if self._total_runs > 0 else 0.0
        )
        
        return {
            "name": self.name,
            "version": self.version,
            "enabled": self.config.enabled,
            "status": "idle" if self._last_result else "never_run",
            "last_run": self._last_run.isoformat() if self._last_run else None,
            "total_runs": self._total_runs,
            "successful_runs": self._successful_runs,
            "success_rate": success_rate
        }
    
    def get_last_result(self) -> Optional[AgentResult]:
        """Get the last execution result"""
        return self._last_result
    
    def enable(self) -> None:
        """Enable the agent"""
        self.config.enabled = True
        logger.info(f"Agent {self.name} enabled")
    
    def disable(self) -> None:
        """Disable the agent"""
        self.config.enabled = False
        logger.info(f"Agent {self.name} disabled")
    
    def _parse_json_response(self, response: str) -> Optional[Dict[str, Any]]:
        """Parse JSON from AI response, handling common formatting issues"""
        try:
            # Try direct parsing first
            return json.loads(response)
        except json.JSONDecodeError:
            # Try to extract JSON from markdown code blocks
            import re
            json_match = re.search(r'```(?:json)?\s*({.*?})\s*```', response, re.DOTALL)
            if json_match:
                try:
                    return json.loads(json_match.group(1))
                except json.JSONDecodeError:
                    pass
            
            # Try to find JSON object in text
            try:
                start = response.find('{')
                end = response.rfind('}') + 1
                if start >= 0 and end > start:
                    return json.loads(response[start:end])
            except json.JSONDecodeError:
                pass
            
            logger.warning(f"Failed to parse JSON from response: {response[:200]}")
            return None
