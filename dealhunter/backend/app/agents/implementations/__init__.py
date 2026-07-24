"""
Agent Implementations
All 10 DealHunter agents
"""

from .opportunity_finder import OpportunityFinderAgent
from .price_analysis import PriceAnalysisAgent
from .competition_analysis import CompetitionAnalysisAgent
from .client_quality import ClientQualityAgent
from .website_need import WebsiteNeedAnalyzerAgent
from .profit_calculator import ProfitCalculatorAgent
from .proposal_writer import ProposalWriterAgent
from .negotiation_assistant import NegotiationAssistantAgent
from .deal_ranking import DealRankingAgent
from .strategy_agent import StrategyAgent


def register_all_agents():
    """Register all agents with the global registry"""
    from app.agents.registry import get_agent_registry
    
    registry = get_agent_registry()
    
    # Register all agents
    registry.register(OpportunityFinderAgent())
    registry.register(PriceAnalysisAgent())
    registry.register(CompetitionAnalysisAgent())
    registry.register(ClientQualityAgent())
    registry.register(WebsiteNeedAnalyzerAgent())
    registry.register(ProfitCalculatorAgent())
    registry.register(ProposalWriterAgent())
    registry.register(NegotiationAssistantAgent())
    registry.register(DealRankingAgent())
    registry.register(StrategyAgent())


__all__ = [
    "OpportunityFinderAgent",
    "PriceAnalysisAgent",
    "CompetitionAnalysisAgent", 
    "ClientQualityAgent",
    "WebsiteNeedAnalyzerAgent",
    "ProfitCalculatorAgent",
    "ProposalWriterAgent",
    "NegotiationAssistantAgent",
    "DealRankingAgent",
    "StrategyAgent",
    "register_all_agents"
]
