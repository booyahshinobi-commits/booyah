# DealHunter - Multi-Agent Freelance Deal Discovery Platform

## Overview

DealHunter is a sophisticated multi-agent AI platform that discovers, analyzes, and scores freelance web development opportunities. The system uses specialized AI agents working together through a modular architecture to identify profitable projects with good budgets, low competition, and high win probability.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Dashboard                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      FastAPI Backend                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   REST API  │  │ WebSocket   │  │   Task Queue (Celery)   │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌───────────────┐    ┌───────────────┐    ┌───────────────┐
│  PostgreSQL   │    │    Redis      │    │   Groq API    │
│   Database    │    │   Message Q   │    │   (AI Model)  │
└───────────────┘    └───────────────┘    └───────────────┘
```

## Agent System

### Agents Overview

1. **Opportunity Finder Agent** - Discovers freelance jobs from multiple sources
2. **Price Analysis Agent** - Extracts and analyzes budget information
3. **Competition Analysis Agent** - Estimates competition level and win probability
4. **Client Quality Agent** - Evaluates client credibility and risk
5. **Website Need Analyzer** - Determines specific service requirements
6. **Profit Calculator Agent** - Calculates potential profit margins
7. **Proposal Writer Agent** - Generates customized proposals
8. **Negotiation Assistant Agent** - Provides negotiation strategies
9. **Deal Ranking Agent** - Scores and ranks opportunities
10. **Strategy Agent** - Provides daily reports and strategic advice

### Agent Communication Flow

```
Opportunity Finder → Price Analysis → Competition Analysis → Client Quality
                                                                  ↓
Proposal Writer ← Profit Calculator ← Website Need Analyzer ← Deal Ranking
                                                                  ↓
                                                            Strategy Agent
```

## Tech Stack

- **Backend**: Python 3.11+, FastAPI
- **Database**: PostgreSQL (SQLite for development)
- **Frontend**: React 18+ with TypeScript
- **Task Queue**: Redis + Celery
- **AI Provider**: Groq API
- **Authentication**: JWT-based admin login
- **Deployment**: Docker & Docker Compose

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Python 3.11+ (for local development)
- Node.js 18+ (for frontend development)
- Groq API key

### Environment Setup

1. Clone the repository
2. Copy `.env.example` to `.env` and configure:

```bash
cp backend/.env.example backend/.env
```

3. Set your Groq API key in `.env`:

```
GROQ_API_KEY=your_api_key_here
SECRET_KEY=your_secret_key
DATABASE_URL=postgresql://dealhunter:password@db:5432/dealhunter
REDIS_URL=redis://redis:6379/0
```

### Running with Docker

```bash
cd dealhunter
docker-compose up --build
```

Access the application:
- Dashboard: http://localhost:3000
- API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Local Development

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

#### Celery Worker

```bash
cd backend
celery -A app.celery_app worker --loglevel=info
```

#### Celery Beat (Scheduler)

```bash
cd backend
celery -A app.celery_app beat --loglevel=info
```

## Database Schema

See `backend/app/db/schema.sql` for complete schema.

### Core Tables

- `users` - Admin users
- `opportunities` - Discovered freelance opportunities
- `agent_results` - Agent analysis results
- `clients` - Client information
- `messages` - Communication history
- `proposals` - Generated proposals
- `deals` - Won deals tracking

## API Endpoints

### Authentication
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Logout

### Opportunities
- `GET /api/opportunities` - List all opportunities
- `GET /api/opportunities/{id}` - Get opportunity details
- `POST /api/opportunities` - Add manual opportunity
- `PUT /api/opportunities/{id}/approve` - Approve opportunity

### Agents
- `GET /api/agents` - List all agents
- `POST /api/agents/{name}/run` - Run specific agent
- `POST /api/agents/run-all` - Run all agents
- `GET /api/agents/{name}/status` - Get agent status

### Analytics
- `GET /api/analytics/overview` - Dashboard overview
- `GET /api/analytics/trends` - Trend analysis
- `GET /api/analytics/sources` - Source breakdown

## Configuration

### Agent Configuration

Agents can be configured in `backend/app/core/config.py`:

```python
AGENT_SETTINGS = {
    "opportunity_finder": {
        "enabled": True,
        "sources": ["upwork", "freelancer", "custom"],
        "max_results": 50
    },
    "price_analysis": {
        "enabled": True,
        "min_budget": 100,
        "currency_preference": "USD"
    }
}
```

### Custom Sources

Add custom job sources by creating a new source class in `backend/app/services/sources/`:

```python
class CustomSource(BaseSource):
    def fetch(self) -> List[Opportunity]:
        # Implement fetching logic
        pass
```

## Security

- JWT token authentication
- Password hashing with bcrypt
- CORS configuration
- Rate limiting on API endpoints
- SQL injection protection via SQLAlchemy ORM

## Monitoring

- Agent execution logs in `/logs`
- Database query logging (development)
- Celery task monitoring via Flower (optional)

## License

MIT License - See LICENSE file for details
