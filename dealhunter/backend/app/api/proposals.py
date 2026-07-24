"""
Proposals API endpoints
Generate and manage proposals
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Proposal, Opportunity, User
from app.schemas import ProposalCreate, ProposalUpdate, ProposalResponse
from app.api.auth import get_current_user


router = APIRouter()


@router.get("/", response_model=List[ProposalResponse])
async def list_proposals(
    skip: int = 0,
    limit: int = 50,
    status: Optional[str] = None,
    opportunity_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """List all proposals with filtering options"""
    query = db.query(Proposal)
    
    if status:
        query = query.filter(Proposal.status == status)
    
    if opportunity_id:
        query = query.filter(Proposal.opportunity_id == opportunity_id)
    
    proposals = query.order_by(Proposal.created_at.desc()).offset(skip).limit(limit).all()
    
    return proposals


@router.get("/{proposal_id}", response_model=ProposalResponse)
async def get_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get a specific proposal by ID"""
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    return proposal


@router.post("/", response_model=ProposalResponse)
async def create_proposal(
    proposal: ProposalCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Create a new proposal"""
    # Verify opportunity exists
    opportunity = db.query(Opportunity).filter(Opportunity.id == proposal.opportunity_id).first()
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    db_proposal = Proposal(
        opportunity_id=proposal.opportunity_id,
        title=proposal.title,
        introduction=proposal.introduction,
        technical_plan=proposal.technical_plan,
        timeline=proposal.timeline,
        pricing=proposal.pricing,
        currency=proposal.currency,
        validity_days=proposal.validity_days,
        terms_conditions=proposal.terms_conditions,
        questions_for_client=proposal.questions_for_client,
        status=proposal.status,
        generated_by_agent=proposal.generated_by_agent,
        template_used=proposal.template_used
    )
    
    db.add(db_proposal)
    db.commit()
    db.refresh(db_proposal)
    
    return db_proposal


@router.put("/{proposal_id}", response_model=ProposalResponse)
async def update_proposal(
    proposal_id: int,
    update_data: ProposalUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Update an existing proposal"""
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    update_dict = update_data.dict(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(proposal, field, value)
    
    db.commit()
    db.refresh(proposal)
    
    return proposal


@router.delete("/{proposal_id}")
async def delete_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Delete a proposal"""
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    db.delete(proposal)
    db.commit()
    
    return {"message": "Proposal deleted successfully"}


@router.post("/{proposal_id}/approve")
async def approve_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Approve a proposal for sending"""
    from datetime import datetime
    
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    proposal.status = "approved"
    proposal.approved_by = current_user.id
    proposal.approved_at = datetime.utcnow()
    
    db.commit()
    db.refresh(proposal)
    
    return {"message": "Proposal approved", "proposal_id": proposal_id}


@router.post("/{proposal_id}/send")
async def send_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Mark proposal as sent.
    
    Note: Actual sending would integrate with platform APIs.
    This endpoint records the action in the database.
    """
    from datetime import datetime
    from app.models import Message
    
    proposal = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    
    if not proposal:
        raise HTTPException(status_code=404, detail="Proposal not found")
    
    if proposal.status != "approved":
        raise HTTPException(status_code=400, detail="Proposal must be approved before sending")
    
    proposal.status = "sent"
    proposal.sent_at = datetime.utcnow()
    
    # Create message record
    opportunity = db.query(Opportunity).filter(Opportunity.id == proposal.opportunity_id).first()
    if opportunity:
        message = Message(
            opportunity_id=proposal.opportunity_id,
            direction="outgoing",
            content=f"Proposal sent: {proposal.title}",
            sender=current_user.username,
            recipient=opportunity.client_name,
            platform=opportunity.platform,
            is_generated=False,
            requires_approval=False,
            sent_at=datetime.utcnow()
        )
        db.add(message)
    
    db.commit()
    
    return {"message": "Proposal sent", "proposal_id": proposal_id}
