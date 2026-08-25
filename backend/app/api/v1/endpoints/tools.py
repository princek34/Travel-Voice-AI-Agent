from __future__ import annotations

from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.app.tools.registry import get_default_tool_registry

router = APIRouter(prefix="/tools", tags=["Tools Execution & Schemas"])
registry = get_default_tool_registry()


class DirectToolExecutionRequest(BaseModel):
    tool_name: str = Field(..., description="Name of registered tool (e.g. 'weather', 'flight_search')")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Input parameters")


class DirectToolExecutionResponse(BaseModel):
    tool_name: str
    success: bool
    result: Any


@router.get("", response_model=List[Dict[str, Any]])
async def list_tool_schemas() -> List[Dict[str, Any]]:
    """List all available travel tools and their JSON parameter schemas."""
    return registry.get_schemas()


@router.post("/execute", response_model=DirectToolExecutionResponse)
async def execute_tool_directly(
    request: DirectToolExecutionRequest,
) -> DirectToolExecutionResponse:
    """Execute a single travel tool directly with parameter validation and timeouts."""
    try:
        data = await registry.execute(request.tool_name, request.arguments)
        return DirectToolExecutionResponse(
            tool_name=request.tool_name,
            success=True,
            result=data,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Tool execution failed: {str(exc)}",
        )
