"""
FastAPI Main Application
DealHunter - Multi-Agent Freelance Deal Discovery Platform
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging

from app.core.config import settings
from app.db.session import init_db
from app.api import auth, opportunities, agents, analytics, proposals, messages
from app.agents.registry import get_agent_registry

# Configure logging
logging.basicConfig(
    level=logging.INFO if settings.DEBUG else logging.WARNING,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)

logger = logging.getLogger(__name__)


def create_application() -> FastAPI:
    """Create and configure FastAPI application"""
    
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="Multi-Agent Freelance Deal Discovery and Sales Intelligence Platform",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json"
    )
    
    # CORS Middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Exception Handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger.error(f"Unhandled exception: {str(exc)}")
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error"}
        )
    
    # Register routers
    app.include_router(auth.router, prefix=f"{settings.API_PREFIX}/auth", tags=["Authentication"])
    app.include_router(opportunities.router, prefix=f"{settings.API_PREFIX}/opportunities", tags=["Opportunities"])
    app.include_router(agents.router, prefix=f"{settings.API_PREFIX}/agents", tags=["Agents"])
    app.include_router(analytics.router, prefix=f"{settings.API_PREFIX}/analytics", tags=["Analytics"])
    app.include_router(proposals.router, prefix=f"{settings.API_PREFIX}/proposals", tags=["Proposals"])
    app.include_router(messages.router, prefix=f"{settings.API_PREFIX}/messages", tags=["Messages"])
    
    # Startup event
    @app.on_event("startup")
    async def startup_event():
        logger.info("Starting up DealHunter...")
        
        # Initialize database
        try:
            init_db()
            logger.info("Database initialized")
        except Exception as e:
            logger.error(f"Database initialization failed: {e}")
        
        # Register all agents
        from app.agents.implementations import register_all_agents
        register_all_agents()
        logger.info("All agents registered")
        
        logger.info("DealHunter started successfully")
    
    # Shutdown event
    @app.on_event("shutdown")
    async def shutdown_event():
        logger.info("Shutting down DealHunter...")
        # Cleanup resources if needed
    
    # Root endpoint
    @app.get("/")
    async def root():
        return {
            "name": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "description": "Multi-Agent Freelance Deal Discovery Platform",
            "docs": "/docs",
            "status": "running"
        }
    
    # Health check endpoint
    @app.get("/health")
    async def health_check():
        return {
            "status": "healthy",
            "version": settings.APP_VERSION
        }
    
    return app


# Create application instance
app = create_application()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG
    )
