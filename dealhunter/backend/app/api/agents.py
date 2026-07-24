"""
Agents API endpoints
Control and monitor AI agents
"""

from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import AgentStatus, AgentControlRequest, RunAllAgentsRequest
from app.api.auth import get_current_user
from app.agents.registry import get_agent_registry


router = APIRouter()


@router.get("/", response_model=List[AgentStatus])
async def list_agents(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    List all registered agents with their status.
    
    Shows agent name, enabled status, last run time, and success rate.
    """
    registry = get_agent_registry()
    return registry.get_agent_statuses()


@router.get("/{agent_name}")
async def get_agent_status(
    agent_name: str,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get detailed status of a specific agent.
    """
    registry = get_agent_registry()
    agent = registry.get(agent_name)
    
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent {agent_name} not found")
    
    return agent.get_status()


@router.post("/run/{agent_name}")
async def run_agent(
    agent_name: str,
    request: Optional[AgentControlRequest] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Run a specific agent manually.
    
    The agent will process opportunities based on its configuration.
    Results are stored in the database.
    """
    import asyncio
    from app.models import AgentRun
    from datetime import datetime
    
    registry = get_agent_registry()
    agent = registry.get(agent_name)
    
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent {agent_name} not found")
    
    # Create agent run record
    run = AgentRun(
        agent_name=agent_name,
        run_type="manual",
        status="running",
        started_at=datetime.utcnow()
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    
    try:
        # Prepare input data
        input_data = request.parameters if request else {}
        
        # Run the agent
        result = await agent.execute(input_data)
        
        # Update run record
        run.status = "completed" if result.success else "failed"
        run.completed_at = datetime.utcnow()
        run.results_created = 1 if result.success else 0
        run.errors_count = 0 if result.success else 1
        run.execution_time_seconds = result.execution_time
        
        if not result.success:
            run.error_message = result.error
        
        db.commit()
        
        return {
            "message": f"Agent {agent_name} executed successfully",
            "result": result.to_dict(),
            "run_id": run.id
        }
        
    except Exception as e:
        run.status = "failed"
        run.completed_at = datetime.utcnow()
        run.error_message = str(e)
        db.commit()
        
        raise HTTPException(status_code=500, detail=f"Agent execution failed: {str(e)}")


@router.post("/run-all")
async def run_all_agents(
    request: Optional[RunAllAgentsRequest] = None,
    background_tasks: BackgroundTasks = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Run all enabled agents.
    
    This can be configured to run agents sequentially or in parallel.
    For long-running operations, consider using background tasks.
    """
    import asyncio
    from datetime import datetime
    from app.models import AgentRun
    
    registry = get_agent_registry()
    exclude = request.exclude_agents if request else []
    
    # Get all enabled agents
    agents_to_run = [
        agent for agent in registry.get_enabled_agents()
        if agent.name not in exclude
    ]
    
    if not agents_to_run:
        return {"message": "No agents to run", "results": []}
    
    results = []
    
    # Run agents (simplified - in production use proper async handling)
    for agent in agents_to_run:
        # Create run record
        run = AgentRun(
            agent_name=agent.name,
            run_type="batch",
            status="running",
            started_at=datetime.utcnow()
        )
        db.add(run)
        db.commit()
        
        try:
            result = await agent.execute({})
            
            run.status = "completed" if result.success else "failed"
            run.completed_at = datetime.utcnow()
            run.results_created = 1 if result.success else 0
            run.execution_time_seconds = result.execution_time
            
            if not result.success:
                run.error_message = result.error
            
            results.append({
                "agent": agent.name,
                "success": result.success,
                "execution_time": result.execution_time
            })
            
        except Exception as e:
            run.status = "failed"
            run.completed_at = datetime.utcnow()
            run.error_message = str(e)
            results.append({
                "agent": agent.name,
                "success": False,
                "error": str(e)
            })
        
        db.commit()
    
    return {
        "message": f"Completed running {len(results)} agents",
        "results": results
    }


@router.post("/{agent_name}/enable")
async def enable_agent(
    agent_name: str,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Enable an agent"""
    registry = get_agent_registry()
    agent = registry.get(agent_name)
    
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent {agent_name} not found")
    
    agent.enable()
    return {"message": f"Agent {agent_name} enabled"}


@router.post("/{agent_name}/disable")
async def disable_agent(
    agent_name: str,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Disable an agent"""
    registry = get_agent_registry()
    agent = registry.get(agent_name)
    
    if not agent:
        raise HTTPException(status_code=404, detail=f"Agent {agent_name} not found")
    
    agent.disable()
    return {"message": f"Agent {agent_name} disabled"}


@router.get("/runs")
async def get_agent_runs(
    limit: int = 50,
    agent_name: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Get recent agent execution history"""
    from app.models import AgentRun
    from sqlalchemy import desc
    
    query = db.query(AgentRun)
    
    if agent_name:
        query = query.filter(AgentRun.agent_name == agent_name)
    
    runs = query.order_by(desc(AgentRun.started_at)).limit(limit).all()
    
    return [
        {
            "id": run.id,
            "agent_name": run.agent_name,
            "run_type": run.run_type,
            "status": run.status,
            "started_at": run.started_at.isoformat(),
            "completed_at": run.completed_at.isoformat() if run.completed_at else None,
            "opportunities_processed": run.opportunities_processed,
            "results_created": run.results_created,
            "errors_count": run.errors_count,
            "execution_time_seconds": float(run.execution_time_seconds) if run.execution_time_seconds else None,
            "error_message": run.error_message
        }
        for run in runs
    ]
