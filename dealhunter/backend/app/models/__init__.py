"""
SQLAlchemy ORM models for DealHunter database
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Numeric, UniqueConstraint, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.session import Base


class User(Base):
    """Admin user model for authentication"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    approved_messages = relationship("Message", back_populates="approver", foreign_keys="Message.approved_by")
    approved_proposals = relationship("Proposal", back_populates="approver")


class Client(Base):
    """Client information model"""
    __tablename__ = "clients"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    company_name = Column(String(255))
    country = Column(String(100))
    platform = Column(String(100), index=True)
    platform_id = Column(String(255))
    verification_status = Column(String(50), default="unknown")
    payment_verified = Column(Boolean, default=False)
    total_spent = Column(Numeric(12, 2), default=0)
    total_jobs_posted = Column(Integer, default=0)
    average_rating = Column(Numeric(3, 2), default=0)
    reviews_count = Column(Integer, default=0)
    risk_level = Column(String(20), default="unknown")
    scam_score = Column(Integer, default=0)
    notes = Column(Text)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Constraints
    __table_args__ = (
        UniqueConstraint('platform', 'platform_id', name='uq_client_platform_id'),
    )
    
    # Relationships
    opportunities = relationship("Opportunity", back_populates="client")
    deals = relationship("Deal", back_populates="client")


class Opportunity(Base):
    """Freelance opportunity model"""
    __tablename__ = "opportunities"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text)
    client_id = Column(Integer, ForeignKey("clients.id"), index=True)
    client_name = Column(String(255))
    platform = Column(String(100))
    country = Column(String(100))
    budget_min = Column(Numeric(12, 2))
    budget_max = Column(Numeric(12, 2))
    budget_fixed = Column(Numeric(12, 2))
    hourly_rate_min = Column(Numeric(10, 2))
    hourly_rate_max = Column(Numeric(10, 2))
    currency = Column(String(10), default="USD")
    deadline = Column(DateTime)
    skills_required = Column(Text)
    url = Column(String(1000))
    source_type = Column(String(50), default="manual")
    status = Column(String(50), default="new", index=True)
    is_archived = Column(Boolean, default=False)
    external_id = Column(String(255))
    raw_data = Column(Text)  # JSON stored as text
    created_at = Column(DateTime, default=func.now(), index=True)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    client = relationship("Client", back_populates="opportunities")
    agent_results = relationship("AgentResult", back_populates="opportunity", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="opportunity")
    proposals = relationship("Proposal", back_populates="opportunity", cascade="all, delete-orphan")
    deal = relationship("Deal", back_populates="opportunity", uselist=False)


class AgentResult(Base):
    """Agent analysis results model"""
    __tablename__ = "agent_results"
    
    id = Column(Integer, primary_key=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("opportunities.id", ondelete="CASCADE"), index=True)
    agent_name = Column(String(100), nullable=False, index=True)
    agent_version = Column(String(20), default="1.0")
    status = Column(String(50), default="pending")
    input_data = Column(Text)  # JSON
    result_data = Column(Text)  # JSON
    error_message = Column(Text)
    execution_time_seconds = Column(Numeric(10, 3))
    tokens_used = Column(Integer, default=0)
    model_used = Column(String(100))
    confidence_score = Column(Numeric(5, 4))
    created_at = Column(DateTime, default=func.now())
    processed_at = Column(DateTime)
    
    # Relationships
    opportunity = relationship("Opportunity", back_populates="agent_results")


class Message(Base):
    """Communication message model"""
    __tablename__ = "messages"
    
    id = Column(Integer, primary_key=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("opportunities.id"), index=True)
    direction = Column(String(20), nullable=False)  # 'incoming' or 'outgoing'
    content = Column(Text, nullable=False)
    sender = Column(String(255))
    recipient = Column(String(255))
    platform = Column(String(100))
    message_type = Column(String(50), default="text")
    is_generated = Column(Boolean, default=False)
    generated_by_agent = Column(String(100))
    requires_approval = Column(Boolean, default=True)
    approved_by = Column(Integer, ForeignKey("users.id"))
    approved_at = Column(DateTime)
    sent_at = Column(DateTime)
    created_at = Column(DateTime, default=func.now())
    
    # Relationships
    opportunity = relationship("Opportunity", back_populates="messages")
    approver = relationship("User", back_populates="approved_messages", foreign_keys=[approved_by])


class Proposal(Base):
    """Proposal model for job applications"""
    __tablename__ = "proposals"
    
    id = Column(Integer, primary_key=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("opportunities.id", ondelete="CASCADE"), index=True)
    title = Column(String(500))
    introduction = Column(Text)
    technical_plan = Column(Text)
    timeline = Column(Text)
    pricing = Column(Numeric(12, 2))
    currency = Column(String(10), default="USD")
    validity_days = Column(Integer, default=30)
    terms_conditions = Column(Text)
    questions_for_client = Column(Text)
    status = Column(String(50), default="draft")
    generated_by_agent = Column(String(100))
    approved_by = Column(Integer, ForeignKey("users.id"))
    approved_at = Column(DateTime)
    sent_at = Column(DateTime)
    template_used = Column(String(100))
    version = Column(Integer, default=1)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    opportunity = relationship("Opportunity", back_populates="proposals")
    approver = relationship("User", back_populates="approved_proposals")
    deals = relationship("Deal", back_populates="proposal")


class Deal(Base):
    """Won deal model"""
    __tablename__ = "deals"
    
    id = Column(Integer, primary_key=True, index=True)
    opportunity_id = Column(Integer, ForeignKey("opportunities.id"), index=True)
    proposal_id = Column(Integer, ForeignKey("proposals.id"))
    client_id = Column(Integer, ForeignKey("clients.id"), index=True)
    deal_value = Column(Numeric(12, 2))
    currency = Column(String(10), default="USD")
    estimated_hours = Column(Integer)
    actual_hours = Column(Integer)
    profit_margin = Column(Numeric(8, 4))
    start_date = Column(DateTime)
    end_date = Column(DateTime)
    status = Column(String(50), default="negotiating", index=True)
    contract_url = Column(String(1000))
    notes = Column(Text)
    won_at = Column(DateTime)
    completed_at = Column(DateTime)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    # Relationships
    opportunity = relationship("Opportunity", back_populates="deal")
    proposal = relationship("Proposal", back_populates="deals")
    client = relationship("Client", back_populates="deals")


class AgentRun(Base):
    """Agent execution log model"""
    __tablename__ = "agent_runs"
    
    id = Column(Integer, primary_key=True, index=True)
    agent_name = Column(String(100), nullable=False)
    run_type = Column(String(50), default="manual")
    status = Column(String(50), default="running")
    started_at = Column(DateTime, default=func.now())
    completed_at = Column(DateTime)
    opportunities_processed = Column(Integer, default=0)
    results_created = Column(Integer, default=0)
    errors_count = Column(Integer, default=0)
    execution_time_seconds = Column(Numeric(10, 3))
    error_message = Column(Text)


class AnalyticsCache(Base):
    """Cached analytics data for dashboard performance"""
    __tablename__ = "analytics_cache"
    
    id = Column(Integer, primary_key=True, index=True)
    metric_name = Column(String(100), nullable=False)
    metric_value = Column(Text, nullable=False)  # JSON
    period_start = Column(DateTime)
    period_end = Column(DateTime)
    cached_at = Column(DateTime, default=func.now())
    expires_at = Column(DateTime)
    
    __table_args__ = (
        UniqueConstraint('metric_name', 'period_start', 'period_end', name='uq_metric_period'),
    )
