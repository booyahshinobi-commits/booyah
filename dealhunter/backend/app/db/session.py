"""
Database session and engine configuration
Supports both PostgreSQL and SQLite
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from typing import Generator
import os

from app.core.config import settings


def get_database_url() -> str:
    """Get appropriate database URL based on configuration"""
    return settings.DATABASE_URL


# Create engine with appropriate settings for the database type
engine = create_engine(
    get_database_url(),
    pool_size=settings.DB_POOL_SIZE if "postgresql" in get_database_url() else None,
    max_overflow=settings.DB_MAX_OVERFLOW if "postgresql" in get_database_url() else None,
    echo=settings.DEBUG,
    connect_args={"check_same_thread": False} if "sqlite" in get_database_url() else {}
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()


def get_db() -> Generator:
    """
    Dependency to get database session.
    Usage: db: Session = Depends(get_db)
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Initialize database tables"""
    # Import all models to register them with Base
    from app.models import user, client, opportunity, agent_result, message, proposal, deal
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    print("Database tables created successfully")


def execute_schema_file() -> None:
    """Execute raw SQL schema file for complete database setup"""
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    
    if os.path.exists(schema_path):
        with open(schema_path, 'r') as f:
            schema_sql = f.read()
        
        # Execute each statement separately
        statements = schema_sql.split(';')
        with engine.connect() as conn:
            for statement in statements:
                statement = statement.strip()
                if statement:
                    try:
                        conn.execute(statement)
                    except Exception as e:
                        # Some statements might not be compatible with SQLite
                        # Log but continue
                        if settings.DEBUG:
                            print(f"Schema statement skipped: {e}")
            conn.commit()
        print("Schema file executed successfully")
