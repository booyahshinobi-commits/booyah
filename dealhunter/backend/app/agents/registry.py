"""
Agent Registry for managing and discovering agents
Provides centralized agent management and execution
"""

from typing import Dict, List, Optional, Type, Any
import logging

from .base_agent import BaseAgent, AgentResult


logger = logging.getLogger(__name__)


class AgentRegistry:
    """
    Central registry for all agents.
    
    Features:
    - Register/unregister agents
    - Get agent by name
    - List all available agents
    - Run multiple agents in sequence or parallel
    """
    
    _instance: Optional["AgentRegistry"] = None
    _agents: Dict[str, BaseAgent]
    
    def __new__(cls) -> "AgentRegistry":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._agents = {}
        return cls._instance
    
    def register(self, agent: BaseAgent) -> None:
        """Register an agent instance"""
        if agent.name in self._agents:
            logger.warning(f"Agent {agent.name} already registered, replacing")
        self._agents[agent.name] = agent
        logger.info(f"Agent {agent.name} registered")
    
    def unregister(self, agent_name: str) -> bool:
        """Unregister an agent by name"""
        if agent_name in self._agents:
            del self._agents[agent_name]
            logger.info(f"Agent {agent_name} unregistered")
            return True
        logger.warning(f"Agent {agent_name} not found")
        return False
    
    def get(self, agent_name: str) -> Optional[BaseAgent]:
        """Get an agent by name"""
        return self._agents.get(agent_name)
    
    def list_agents(self) -> List[Dict[str, Any]]:
        """List all registered agents with their status"""
        return [agent.get_status() for agent in self._agents.values()]
    
    def get_enabled_agents(self) -> List[BaseAgent]:
        """Get all enabled agents"""
        return [agent for agent in self._agents.values() if agent.config.enabled]
    
    async def run_agent(
        self,
        agent_name: str,
        input_data: Dict[str, Any]
    ) -> Optional[AgentResult]:
        """Run a specific agent with given input"""
        agent = self.get(agent_name)
        if not agent:
            logger.error(f"Agent {agent_name} not found")
            return None
        
        return await agent.execute(input_data)
    
    async def run_agents_sequential(
        self,
        agent_names: List[str],
        initial_input: Dict[str, Any],
        pass_results: bool = True
    ) -> List[AgentResult]:
        """
        Run multiple agents in sequence.
        
        Args:
            agent_names: List of agent names to run in order
            initial_input: Initial input data
            pass_results: If True, pass previous results to next agent
            
        Returns:
            List of AgentResult from each agent
        """
        results = []
        current_input = initial_input
        
        for agent_name in agent_names:
            agent = self.get(agent_name)
            if not agent:
                logger.warning(f"Agent {agent_name} not found, skipping")
                continue
            
            result = await agent.execute(current_input)
            results.append(result)
            
            if pass_results and result.success:
                # Pass result data to next agent
                current_input = {**current_input, **result.data}
        
        return results
    
    async def run_agents_parallel(
        self,
        agent_names: List[str],
        input_data: Dict[str, Any]
    ) -> Dict[str, AgentResult]:
        """
        Run multiple agents in parallel.
        
        Args:
            agent_names: List of agent names to run
            input_data: Input data for all agents
            
        Returns:
            Dictionary mapping agent names to their results
        """
        import asyncio
        
        async def run_single(name: str) -> tuple:
            agent = self.get(name)
            if not agent:
                return name, None
            result = await agent.execute(input_data)
            return name, result
        
        tasks = [run_single(name) for name in agent_names]
        completed = await asyncio.gather(*tasks, return_exceptions=True)
        
        results = {}
        for item in completed:
            if isinstance(item, Exception):
                logger.error(f"Agent execution failed: {item}")
            else:
                name, result = item
                if result:
                    results[name] = result
        
        return results
    
    async def run_all_agents(
        self,
        input_data: Dict[str, Any],
        exclude: Optional[List[str]] = None
    ) -> Dict[str, AgentResult]:
        """
        Run all enabled agents in parallel.
        
        Args:
            input_data: Input data for all agents
            exclude: List of agent names to exclude
            
        Returns:
            Dictionary mapping agent names to their results
        """
        exclude = exclude or []
        agent_names = [
            agent.name for agent in self.get_enabled_agents()
            if agent.name not in exclude
        ]
        
        return await self.run_agents_parallel(agent_names, input_data)
    
    def get_agent_statuses(self) -> List[Dict[str, Any]]:
        """Get status information for all agents"""
        return self.list_agents()
    
    def clear(self) -> None:
        """Clear all registered agents"""
        self._agents.clear()
        logger.info("All agents cleared from registry")


# Global registry instance
_registry: Optional[AgentRegistry] = None


def get_agent_registry() -> AgentRegistry:
    """Get the global agent registry instance"""
    if _registry is None:
        _registry = AgentRegistry()
    return _registry


def register_agent(agent: BaseAgent) -> None:
    """Convenience function to register an agent"""
    get_agent_registry().register(agent)


def get_agent(agent_name: str) -> Optional[BaseAgent]:
    """Convenience function to get an agent"""
    return get_agent_registry().get(agent_name)
