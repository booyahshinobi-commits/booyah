"""
Analytics API endpoints
Dashboard metrics and trend analysis
"""

from typing import List, Dict, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.session import get_db
from app.models import Opportunity, Deal, AgentResult, Client
from app.schemas import AnalyticsResponse, DashboardOverview, OpportunityTrend, SourceBreakdown
from app.api.auth import get_current_user


router = APIRouter()


@router.get("/overview", response_model=DashboardOverview)
async def get_dashboard_overview(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get dashboard overview metrics.
    
    Shows total opportunities, hot deals, average budget, and potential revenue.
    """
    # Total opportunities (non-archived)
    total_opportunities = db.query(Opportunity).filter(
        Opportunity.is_archived == False
    ).count()
    
    # Hot deals (high score opportunities - would need agent results)
    # For now, count opportunities with budget > threshold
    from app.core.config import settings
    hot_deals = db.query(Opportunity).filter(
        Opportunity.is_archived == False,
        Opportunity.budget_fixed >= 500
    ).count()
    
    # Average budget
    avg_budget_result = db.query(func.avg(Opportunity.budget_fixed)).filter(
        Opportunity.is_archived == False,
        Opportunity.budget_fixed != None
    ).first()
    average_budget = float(avg_budget_result[0]) if avg_budget_result[0] else 0.0
    
    # Potential revenue (sum of all budgets)
    potential_revenue_result = db.query(func.sum(Opportunity.budget_fixed)).filter(
        Opportunity.is_archived == False,
        Opportunity.budget_fixed != None
    ).first()
    potential_revenue = float(potential_revenue_result[0]) if potential_revenue_result[0] else 0.0
    
    # Pending proposals
    pending_proposals = db.query(Opportunity).filter(
        Opportunity.status == "pending_proposal"
    ).count()
    
    # Won deals
    won_deals_count = db.query(Deal).filter(
        Deal.status == "won"
    ).count()
    
    # Total revenue from won deals
    total_revenue_result = db.query(func.sum(Deal.deal_value)).filter(
        Deal.status == "won"
    ).first()
    total_revenue = float(total_revenue_result[0]) if total_revenue_result[0] else 0.0
    
    return DashboardOverview(
        total_opportunities=total_opportunities,
        hot_deals=hot_deals,
        average_budget=average_budget,
        potential_revenue=potential_revenue,
        pending_proposals=pending_proposals,
        won_deals_count=won_deals_count,
        total_revenue=total_revenue
    )


@router.get("/trends")
async def get_opportunity_trends(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get opportunity trends over time.
    
    Returns daily counts and average budgets for the specified period.
    """
    from sqlalchemy import extract
    
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    
    # Group by date
    trends = db.query(
        func.date(Opportunity.created_at).label('date'),
        func.count(Opportunity.id).label('count'),
        func.avg(Opportunity.budget_fixed).label('avg_budget')
    ).filter(
        Opportunity.created_at >= cutoff_date,
        Opportunity.is_archived == False
    ).group_by(
        func.date(Opportunity.created_at)
    ).order_by(
        func.date(Opportunity.created_at)
    ).all()
    
    return [
        {
            "date": str(t.date),
            "count": t.count,
            "average_budget": float(t.avg_budget) if t.avg_budget else 0.0
        }
        for t in trends
    ]


@router.get("/sources")
async def get_source_breakdown(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get breakdown of opportunities by source/platform.
    """
    total = db.query(Opportunity).filter(Opportunity.is_archived == False).count()
    
    if total == 0:
        return []
    
    sources = db.query(
        Opportunity.source_type.label('source'),
        func.count(Opportunity.id).label('count')
    ).filter(
        Opportunity.is_archived == False
    ).group_by(
        Opportunity.source_type
    ).all()
    
    return [
        {
            "source": s.source or "unknown",
            "count": s.count,
            "percentage": round((s.count / total) * 100, 2)
        }
        for s in sources
    ]


@router.get("/platforms")
async def get_platform_breakdown(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get breakdown of opportunities by platform.
    """
    total = db.query(Opportunity).filter(Opportunity.is_archived == False).count()
    
    if total == 0:
        return []
    
    platforms = db.query(
        Opportunity.platform.label('platform'),
        func.count(Opportunity.id).label('count')
    ).filter(
        Opportunity.is_archived == False,
        Opportunity.platform != None
    ).group_by(
        Opportunity.platform
    ).all()
    
    return [
        {
            "platform": p.platform,
            "count": p.count,
            "percentage": round((p.count / total) * 100, 2)
        }
        for p in platforms
    ]


@router.get("/agent-performance")
async def get_agent_performance(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get performance metrics for each agent.
    """
    from sqlalchemy import desc
    
    agent_stats = db.query(
        AgentResult.agent_name,
        func.count(AgentResult.id).label('total_runs'),
        func.sum(func.cast(AgentResult.status == 'completed', db.Integer)).label('successful_runs'),
        func.avg(AgentResult.execution_time_seconds).label('avg_execution_time'),
        func.avg(AgentResult.confidence_score).label('avg_confidence')
    ).group_by(
        AgentResult.agent_name
    ).order_by(
        desc(func.count(AgentResult.id))
    ).all()
    
    return [
        {
            "agent_name": stat.agent_name,
            "total_runs": stat.total_runs,
            "successful_runs": stat.successful_runs or 0,
            "success_rate": round((stat.successful_runs / stat.total_runs * 100) if stat.total_runs > 0 else 0, 2),
            "avg_execution_time": float(stat.avg_execution_time) if stat.avg_execution_time else 0.0,
            "avg_confidence": float(stat.avg_confidence) if stat.avg_confidence else 0.0
        }
        for stat in agent_stats
    ]


@router.get("/top-opportunities")
async def get_top_opportunities(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get top scoring opportunities.
    """
    opportunities = db.query(Opportunity).filter(
        Opportunity.is_archived == False
    ).order_by(
        Opportunity.budget_fixed.desc().nullslast(),
        Opportunity.created_at.desc()
    ).limit(limit).all()
    
    return opportunities
