from __future__ import annotations

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ToolCallSchema(BaseModel):
    """
    Representation of a tool invocation requested by the AI agent.
    """
    id: str = Field(..., description="Tool call identifier")
    name: str = Field(..., description="Name of tool being called")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Parsed tool input arguments")


class ToolResultSchema(BaseModel):
    """
    Structured outcome returned by a BaseTool execution.
    """
    tool_name: str = Field(..., description="Name of the tool")
    success: bool = Field(default=True, description="Whether execution succeeded")
    data: Optional[Dict[str, Any]] = Field(default=None, description="Returned payload data")
    error: Optional[str] = Field(default=None, description="Error message if failed")
    is_live_data: bool = Field(default=False, description="True if fetched from live API, False if mock/estimate")
    execution_time_ms: int = Field(default=0, description="Duration of tool execution in ms")
