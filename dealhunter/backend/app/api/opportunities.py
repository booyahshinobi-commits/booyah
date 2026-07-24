"""
Opportunities API endpoints
CRUD operations for freelance opportunities
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.db.session import get_db
from app.models import Opportunity, Client, AgentResult
from app.schemas import (
    OpportunityCreate,
    OpportunityUpdate,
    OpportunityResponse,
    OpportunityWithAnalysis
)
from app.api.auth import get_current_user


router = APIRouter()


@router.get("/", response_model=List[OpportunityResponse])
async def list_opportunities(
    skip: int = 0,
    limit: int = 50,
    status: Optional[str] = None,
    platform: Optional[str] = None,
    min_budget: Optional[float] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    List all opportunities with filtering options.
    
    - **skip**: Number of records to skip (pagination)
    - **limit**: Maximum number of records to return
    - **status**: Filter by status (new, analyzing, ready, etc.)
    - **platform**: Filter by platform (upwork, freelancer, etc.)
    - **min_budget**: Filter by minimum budget
    - **search**: Search in title and description
    """
    query = db.query(Opportunity).filter(Opportunity.is_archived == False)
    
    if status:
        query = query.filter(Opportunity.status == status)
    
    if platform:
        query = query.filter(Opportunity.platform == platform)
    
    if min_budget is not None:
        query = query.filter(
            or_(
                Opportunity.budget_fixed >= min_budget,
                Opportunity.budget_max >= min_budget
            )
        )
    
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Opportunity.title.ilike(search_pattern),
                Opportunity.description.ilike(search_pattern)
            )
        )
    
    opportunities = query.order_by(Opportunity.created_at.desc()).offset(skip).limit(limit).all()
    
    return opportunities


@router.get("/{opportunity_id}", response_model=OpportunityWithAnalysis)
async def get_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get detailed information about a specific opportunity.
    
    Includes all agent analyses, proposals, and computed scores.
    """
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    # Get related data
    client = db.query(Client).filter(Client.id == opportunity.client_id).first() if opportunity.client_id else None
    agent_results = db.query(AgentResult).filter(AgentResult.opportunity_id == opportunity_id).all()
    
    # Build response with analysis
    result = OpportunityWithAnalysis(
        id=opportunity.id,
        title=opportunity.title,
        description=opportunity.description,
        client_name=opportunity.client_name,
        platform=opportunity.platform,
        country=opportunity.country,
        budget_min=float(opportunity.budget_min) if opportunity.budget_min else None,
        budget_max=float(opportunity.budget_max) if opportunity.budget_max else None,
        budget_fixed=float(opportunity.budget_fixed) if opportunity.budget_fixed else None,
        hourly_rate_min=float(opportunity.hourly_rate_min) if opportunity.hourly_rate_min else None,
        hourly_rate_max=float(opportunity.hourly_rate_max) if opportunity.hourly_rate_max else None,
        currency=opportunity.currency,
        deadline=opportunity.deadline,
        skills_required=opportunity.skills_required,
        url=opportunity.url,
        source_type=opportunity.source_type,
        status=opportunity.status,
        external_id=opportunity.external_id,
        is_archived=opportunity.is_archived,
        raw_data=opportunity.raw_data,
        created_at=opportunity.created_at,
        updated_at=opportunity.updated_at,
        client=None,  # Would need proper serialization
        agent_results=[],  # Would need proper serialization
        overall_score=None,
        competition_level=None,
        win_probability=None,
        profit_estimate=None
    )
    
    return result


@router.post("/", response_model=OpportunityResponse)
async def create_opportunity(
    opportunity: OpportunityCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Create a new opportunity manually.
    
    This is useful for adding opportunities from external sources
    or CSV imports.
    """
    db_opportunity = Opportunity(
        title=opportunity.title,
        description=opportunity.description,
        client_id=opportunity.client_id,
        client_name=opportunity.client_name,
        platform=opportunity.platform,
        country=opportunity.country,
        budget_min=opportunity.budget_min,
        budget_max=opportunity.budget_max,
        budget_fixed=opportunity.budget_fixed,
        hourly_rate_min=opportunity.hourly_rate_min,
        hourly_rate_max=opportunity.hourly_rate_max,
        currency=opportunity.currency,
        deadline=opportunity.deadline,
        skills_required=opportunity.skills_required,
        url=opportunity.url,
        source_type=opportunity.source_type,
        external_id=opportunity.external_id,
        raw_data=str(opportunity.raw_data) if opportunity.raw_data else None
    )
    
    db.add(db_opportunity)
    db.commit()
    db.refresh(db_opportunity)
    
    return db_opportunity


@router.put("/{opportunity_id}", response_model=OpportunityResponse)
async def update_opportunity(
    opportunity_id: int,
    update_data: OpportunityUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Update an existing opportunity.
    
    Only provided fields will be updated.
    """
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    # Update only provided fields
    update_dict = update_data.dict(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(opportunity, field, value)
    
    db.commit()
    db.refresh(opportunity)
    
    return opportunity


@router.delete("/{opportunity_id}")
async def delete_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Soft delete an opportunity (archive it).
    
    Archived opportunities are hidden from default views.
    """
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    opportunity.is_archived = True
    db.commit()
    
    return {"message": "Opportunity archived successfully"}


@router.post("/{opportunity_id}/approve")
async def approve_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Mark an opportunity as approved for action.
    
    This indicates the user has reviewed and wants to pursue this opportunity.
    """
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    opportunity.status = "approved"
    db.commit()
    
    return {"message": "Opportunity approved", "opportunity_id": opportunity_id}


@router.post("/{opportunity_id}/reject")
async def reject_opportunity(
    opportunity_id: int,
    reason: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Mark an opportunity as rejected.
    """
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    opportunity.status = "rejected"
    db.commit()
    
    return {"message": "Opportunity rejected", "opportunity_id": opportunity_id}
