from __future__ import annotations

from typing import Dict, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """
    Standard service health check response schema.
    """
    status: str = Field(default="healthy", description="Application health status")
    app_name: str = Field(..., description="Application name")
    environment: str = Field(..., description="Active environment (development/production)")
    version: str = Field(default="1.0.0", description="Application version")
    database: str = Field(default="connected", description="Database connection status")
    llm_provider: str = Field(..., description="Configured active LLM provider")
    mock_mode: bool = Field(..., description="Whether travel tools are in mock mode")
    timestamp: str = Field(..., description="UTC timestamp of the health check")
