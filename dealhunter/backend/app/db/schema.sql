-- DealHunter Database Schema
-- PostgreSQL / SQLite Compatible

-- Users table for admin authentication
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    is_superuser BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Clients table to store client information
CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255),
    company_name VARCHAR(255),
    country VARCHAR(100),
    platform VARCHAR(100),
    platform_id VARCHAR(255),
    verification_status VARCHAR(50) DEFAULT 'unknown',
    payment_verified BOOLEAN DEFAULT FALSE,
    total_spent DECIMAL(12, 2) DEFAULT 0,
    total_jobs_posted INTEGER DEFAULT 0,
    average_rating DECIMAL(3, 2) DEFAULT 0,
    reviews_count INTEGER DEFAULT 0,
    risk_level VARCHAR(20) DEFAULT 'unknown',
    scam_score INTEGER DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(platform, platform_id)
);

-- Opportunities table for discovered freelance jobs
CREATE TABLE IF NOT EXISTS opportunities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    client_id INTEGER REFERENCES clients(id),
    client_name VARCHAR(255),
    platform VARCHAR(100),
    country VARCHAR(100),
    budget_min DECIMAL(12, 2),
    budget_max DECIMAL(12, 2),
    budget_fixed DECIMAL(12, 2),
    hourly_rate_min DECIMAL(10, 2),
    hourly_rate_max DECIMAL(10, 2),
    currency VARCHAR(10) DEFAULT 'USD',
    deadline TIMESTAMP,
    skills_required TEXT,
    url VARCHAR(1000),
    source_type VARCHAR(50) DEFAULT 'manual',
    status VARCHAR(50) DEFAULT 'new',
    is_archived BOOLEAN DEFAULT FALSE,
    external_id VARCHAR(255),
    raw_data JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Agent results table to store all agent analyses
CREATE TABLE IF NOT EXISTS agent_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    opportunity_id INTEGER REFERENCES opportunities(id) ON DELETE CASCADE,
    agent_name VARCHAR(100) NOT NULL,
    agent_version VARCHAR(20) DEFAULT '1.0',
    status VARCHAR(50) DEFAULT 'pending',
    input_data JSON,
    result_data JSON,
    error_message TEXT,
    execution_time_seconds DECIMAL(10, 3),
    tokens_used INTEGER DEFAULT 0,
    model_used VARCHAR(100),
    confidence_score DECIMAL(5, 4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP
);

-- Messages table for communication history
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    opportunity_id INTEGER REFERENCES opportunities(id),
    direction VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    sender VARCHAR(255),
    recipient VARCHAR(255),
    platform VARCHAR(100),
    message_type VARCHAR(50) DEFAULT 'text',
    is_generated BOOLEAN DEFAULT FALSE,
    generated_by_agent VARCHAR(100),
    requires_approval BOOLEAN DEFAULT TRUE,
    approved_by INTEGER REFERENCES users(id),
    approved_at TIMESTAMP,
    sent_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Proposals table for generated proposals
CREATE TABLE IF NOT EXISTS proposals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    opportunity_id INTEGER REFERENCES opportunities(id) ON DELETE CASCADE,
    title VARCHAR(500),
    introduction TEXT,
    technical_plan TEXT,
    timeline TEXT,
    pricing DECIMAL(12, 2),
    currency VARCHAR(10) DEFAULT 'USD',
    validity_days INTEGER DEFAULT 30,
    terms_conditions TEXT,
    questions_for_client TEXT,
    status VARCHAR(50) DEFAULT 'draft',
    generated_by_agent VARCHAR(100),
    approved_by INTEGER REFERENCES users(id),
    approved_at TIMESTAMP,
    sent_at TIMESTAMP,
    template_used VARCHAR(100),
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Deals table for won opportunities
CREATE TABLE IF NOT EXISTS deals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    opportunity_id INTEGER REFERENCES opportunities(id),
    proposal_id INTEGER REFERENCES proposals(id),
    client_id INTEGER REFERENCES clients(id),
    deal_value DECIMAL(12, 2),
    currency VARCHAR(10) DEFAULT 'USD',
    estimated_hours INTEGER,
    actual_hours INTEGER,
    profit_margin DECIMAL(8, 4),
    start_date DATE,
    end_date DATE,
    status VARCHAR(50) DEFAULT 'negotiating',
    contract_url VARCHAR(1000),
    notes TEXT,
    won_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Agent runs log for tracking agent executions
CREATE TABLE IF NOT EXISTS agent_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_name VARCHAR(100) NOT NULL,
    run_type VARCHAR(50) DEFAULT 'manual',
    status VARCHAR(50) DEFAULT 'running',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    opportunities_processed INTEGER DEFAULT 0,
    results_created INTEGER DEFAULT 0,
    errors_count INTEGER DEFAULT 0,
    execution_time_seconds DECIMAL(10, 3),
    error_message TEXT
);

-- Analytics cache for dashboard performance
CREATE TABLE IF NOT EXISTS analytics_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric_name VARCHAR(100) NOT NULL,
    metric_value JSON NOT NULL,
    period_start DATE,
    period_end DATE,
    cached_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    UNIQUE(metric_name, period_start, period_end)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status);
CREATE INDEX IF NOT EXISTS idx_opportunities_created_at ON opportunities(created_at);
CREATE INDEX IF NOT EXISTS idx_opportunities_budget ON opportunities(budget_max);
CREATE INDEX IF NOT EXISTS idx_agent_results_opportunity ON agent_results(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_agent_results_agent ON agent_results(agent_name);
CREATE INDEX IF NOT EXISTS idx_messages_opportunity ON messages(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_proposals_opportunity ON proposals(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_deals_status ON deals(status);
CREATE INDEX IF NOT EXISTS idx_clients_platform ON clients(platform);

-- Trigger to update updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_users_updated_at 
AFTER UPDATE ON users 
BEGIN
    UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_clients_updated_at 
AFTER UPDATE ON clients 
BEGIN
    UPDATE clients SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_opportunities_updated_at 
AFTER UPDATE ON opportunities 
BEGIN
    UPDATE opportunities SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_proposals_updated_at 
AFTER UPDATE ON proposals 
BEGIN
    UPDATE proposals SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_deals_updated_at 
AFTER UPDATE ON deals 
BEGIN
    UPDATE deals SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
