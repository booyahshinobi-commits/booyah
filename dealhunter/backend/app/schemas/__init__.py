"""
Pydantic schemas for data validation and serialization
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, EmailStr


# ============= User Schemas =============

class UserBase(BaseModel):
    email: EmailStr
    username: str
    is_active: bool = True
    is_superuser: bool = False


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    username: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class UserResponse(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    username: Optional[str] = None


# ============= Client Schemas =============

class ClientBase(BaseModel):
    name: Optional[str] = None
    company_name: Optional[str] = None
    country: Optional[str] = None
    platform: Optional[str] = None
    platform_id: Optional[str] = None
    verification_status: str = "unknown"
    payment_verified: bool = False
    total_spent: Decimal = Decimal("0")
    total_jobs_posted: int = 0
    average_rating: Decimal = Decimal("0")
    risk_level: str = "unknown"
    scam_score: int = 0


class ClientCreate(ClientBase):
    pass


class ClientResponse(ClientBase):
    id: int
    reviews_count: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# ============= Opportunity Schemas =============

class OpportunityBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    client_name: Optional[str] = None
    platform: Optional[str] = None
    country: Optional[str] = None
    budget_min: Optional[Decimal] = None
    budget_max: Optional[Decimal] = None
    budget_fixed: Optional[Decimal] = None
    hourly_rate_min: Optional[Decimal] = None
    hourly_rate_max: Optional[Decimal] = None
    currency: str = "USD"
    deadline: Optional[datetime] = None
    skills_required: Optional[str] = None
    url: Optional[str] = None
    source_type: str = "manual"
    status: str = "new"
    external_id: Optional[str] = None


class OpportunityCreate(OpportunityBase):
    client_id: Optional[int] = None
    raw_data: Optional[Dict[str, Any]] = None


class OpportunityUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    is_archived: Optional[bool] = None
    client_id: Optional[int] = None


class OpportunityResponse(OpportunityBase):
    id: int
    client_id: Optional[int] = None
    is_archived: bool = False
    raw_data: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class OpportunityWithAnalysis(OpportunityResponse):
    client: Optional[ClientResponse] = None
    agent_results: List["AgentResultResponse"] = []
    proposals: List["ProposalResponse"] = []
    overall_score: Optional[float] = None
    competition_level: Optional[str] = None
    win_probability: Optional[float] = None
    profit_estimate: Optional[Decimal] = None


# ============= Agent Result Schemas =============

class AgentResultBase(BaseModel):
    agent_name: str
    agent_version: str = "1.0"
    status: str = "pending"
    input_data: Optional[Dict[str, Any]] = None
    result_data: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    execution_time_seconds: Optional[Decimal] = None
    tokens_used: int = 0
    model_used: Optional[str] = None
    confidence_score: Optional[Decimal] = None


class AgentResultCreate(AgentResultBase):
    opportunity_id: int


class AgentResultResponse(AgentResultBase):
    id: int
    opportunity_id: int
    created_at: datetime
    processed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True


class AgentRunBase(BaseModel):
    agent_name: str
    run_type: str = "manual"
    status: str = "running"


class AgentRunResponse(AgentRunBase):
    id: int
    started_at: datetime
    completed_at: Optional[datetime] = None
    opportunities_processed: int = 0
    results_created: int = 0
    errors_count: int = 0
    execution_time_seconds: Optional[Decimal] = None
    error_message: Optional[str] = None
    
    class Config:
        from_attributes = True


# ============= Message Schemas =============

class MessageBase(BaseModel):
    direction: str  # 'incoming' or 'outgoing'
    content: str
    sender: Optional[str] = None
    recipient: Optional[str] = None
    platform: Optional[str] = None
    message_type: str = "text"
    is_generated: bool = False
    generated_by_agent: Optional[str] = None
    requires_approval: bool = True


class MessageCreate(MessageBase):
    opportunity_id: int


class MessageResponse(MessageBase):
    id: int
    opportunity_id: int
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============= Proposal Schemas =============

class ProposalBase(BaseModel):
    title: Optional[str] = None
    introduction: Optional[str] = None
    technical_plan: Optional[str] = None
    timeline: Optional[str] = None
    pricing: Optional[Decimal] = None
    currency: str = "USD"
    validity_days: int = 30
    terms_conditions: Optional[str] = None
    questions_for_client: Optional[str] = None
    status: str = "draft"
    template_used: Optional[str] = None


class ProposalCreate(ProposalBase):
    opportunity_id: int
    generated_by_agent: Optional[str] = None


class ProposalUpdate(BaseModel):
    title: Optional[str] = None
    introduction: Optional[str] = None
    technical_plan: Optional[str] = None
    timeline: Optional[str] = None
    pricing: Optional[Decimal] = None
    status: Optional[str] = None
    terms_conditions: Optional[str] = None


class ProposalResponse(ProposalBase):
    id: int
    opportunity_id: int
    generated_by_agent: Optional[str] = None
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    version: int = 1
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# ============= Deal Schemas =============

class DealBase(BaseModel):
    deal_value: Decimal
    currency: str = "USD"
    estimated_hours: Optional[int] = None
    profit_margin: Optional[Decimal] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: str = "negotiating"
    contract_url: Optional[str] = None
    notes: Optional[str] = None


class DealCreate(DealBase):
    opportunity_id: int
    proposal_id: Optional[int] = None
    client_id: Optional[int] = None


class DealUpdate(BaseModel):
    deal_value: Optional[Decimal] = None
    actual_hours: Optional[int] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    won_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class DealResponse(DealBase):
    id: int
    opportunity_id: int
    proposal_id: Optional[int] = None
    client_id: Optional[int] = None
    actual_hours: Optional[int] = None
    won_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


# ============= Analytics Schemas =============

class DashboardOverview(BaseModel):
    total_opportunities: int = 0
    hot_deals: int = 0
    average_budget: Decimal = Decimal("0")
    potential_revenue: Decimal = Decimal("0")
    pending_proposals: int = 0
    won_deals_count: int = 0
    total_revenue: Decimal = Decimal("0")


class OpportunityTrend(BaseModel):
    date: str
    count: int
    average_budget: Decimal


class SourceBreakdown(BaseModel):
    source: str
    count: int
    percentage: float


class AnalyticsResponse(BaseModel):
    overview: DashboardOverview
    trends: List[OpportunityTrend] = []
    sources: List[SourceBreakdown] = []
    top_opportunities: List[OpportunityResponse] = []


# ============= Agent Control Schemas =============

class AgentStatus(BaseModel):
    name: str
    enabled: bool
    last_run: Optional[datetime] = None
    status: str = "idle"
    total_runs: int = 0
    success_rate: float = 0.0


class AgentControlRequest(BaseModel):
    agent_name: str
    parameters: Optional[Dict[str, Any]] = None


class RunAllAgentsRequest(BaseModel):
    exclude_agents: List[str] = []
    priority_order: List[str] = []


# Update forward references
OpportunityWithAnalysis.model_rebuild()
