"""
Messages API endpoints
Manage communication history
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Message, Opportunity, User
from app.schemas import MessageCreate, MessageResponse
from app.api.auth import get_current_user


router = APIRouter()


@router.get("/", response_model=List[MessageResponse])
async def list_messages(
    skip: int = 0,
    limit: int = 50,
    opportunity_id: Optional[int] = None,
    direction: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """List all messages with filtering options"""
    query = db.query(Message)
    
    if opportunity_id:
        query = query.filter(Message.opportunity_id == opportunity_id)
    
    if direction:
        query = query.filter(Message.direction == direction)
    
    messages = query.order_by(Message.created_at.desc()).offset(skip).limit(limit).all()
    
    return messages


@router.get("/{message_id}", response_model=MessageResponse)
async def get_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get a specific message by ID"""
    message = db.query(Message).filter(Message.id == message_id).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    return message


@router.post("/", response_model=MessageResponse)
async def create_message(
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Create a new message"""
    # Verify opportunity exists
    opportunity = db.query(Opportunity).filter(Opportunity.id == message.opportunity_id).first()
    if not opportunity:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    
    db_message = Message(
        opportunity_id=message.opportunity_id,
        direction=message.direction,
        content=message.content,
        sender=message.sender or current_user.username,
        recipient=message.recipient,
        platform=message.platform or opportunity.platform,
        message_type=message.message_type,
        is_generated=message.is_generated,
        generated_by_agent=message.generated_by_agent,
        requires_approval=message.requires_approval
    )
    
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    
    return db_message


@router.post("/{message_id}/approve")
async def approve_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Approve a message for sending"""
    from datetime import datetime
    
    message = db.query(Message).filter(Message.id == message_id).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    message.approved_by = current_user.id
    message.approved_at = datetime.utcnow()
    
    db.commit()
    db.refresh(message)
    
    return {"message": "Message approved", "message_id": message_id}


@router.post("/{message_id}/send")
async def send_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Mark message as sent.
    
    Note: Actual sending would integrate with platform APIs.
    """
    from datetime import datetime
    
    message = db.query(Message).filter(Message.id == message_id).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    message.sent_at = datetime.utcnow()
    
    db.commit()
    db.refresh(message)
    
    return {"message": "Message sent", "message_id": message_id}


@router.delete("/{message_id}")
async def delete_message(
    message_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Delete a message"""
    message = db.query(Message).filter(Message.id == message_id).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    db.delete(message)
    db.commit()
    
    return {"message": "Message deleted successfully"}
