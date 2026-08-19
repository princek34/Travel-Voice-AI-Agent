import asyncio

import pytest
from pydantic import BaseModel, Field

from app.tools.base import (
    BaseTool,
    ToolExecutionError,
    ToolTimeoutError,
    ToolValidationError,
)


class WeatherInput(BaseModel):
    city: str = Field(min_length=2)
    days: int = Field(default=3, ge=1, le=7)


class WeatherTool(BaseTool[WeatherInput, dict]):
    name = "weather"
    description = "Get weather information for a destination."
    input_model = WeatherInput

    async def _run(self, input_data: WeatherInput) -> dict:
        return {
            "city": input_data.city,
            "days": input_data.days,
            "status": "mock_success",
        }


class FailingTool(BaseTool[WeatherInput, dict]):
    name = "failing_tool"
    description = "Tool used for execution error testing."
    input_model = WeatherInput

    async def _run(self, input_data: WeatherInput) -> dict:
        raise RuntimeError("simulated failure")


class SlowTool(BaseTool[WeatherInput, dict]):
    name = "slow_tool"
    description = "Tool used for timeout testing."
    input_model = WeatherInput
    timeout_seconds = 0.05

    async def _run(self, input_data: WeatherInput) -> dict:
        await asyncio.sleep(0.2)
        return {"status": "should_not_complete"}


@pytest.mark.asyncio
async def test_base_tool_validates_and_executes():
    tool = WeatherTool()

    result = await tool.execute(
        {
            "city": "Delhi",
            "days": 5,
        }
    )

    assert result["city"] == "Delhi"
    assert result["days"] == 5
    assert result["status"] == "mock_success"


@pytest.mark.asyncio
async def test_base_tool_applies_default_values():
    tool = WeatherTool()

    result = await tool.execute(
        {
            "city": "Paris",
        }
    )

    assert result["days"] == 3


@pytest.mark.asyncio
async def test_base_tool_rejects_invalid_input():
    tool = WeatherTool()

    with pytest.raises(ToolValidationError):
        await tool.execute(
            {
                "city": "A",
                "days": 20,
            }
        )


@pytest.mark.asyncio
async def test_base_tool_timeout():
    tool = SlowTool()

    with pytest.raises(ToolTimeoutError):
        await tool.execute(
            {
                "city": "Delhi",
                "days": 3,
            }
        )


@pytest.mark.asyncio
async def test_base_tool_normalizes_execution_errors():
    tool = FailingTool()

    with pytest.raises(ToolExecutionError):
        await tool.execute(
            {
                "city": "Delhi",
                "days": 3,
            }
        )


def test_base_tool_generates_openai_compatible_schema():
    tool = WeatherTool()

    schema = tool.get_schema()

    assert schema["type"] == "function"
    assert schema["function"]["name"] == "weather"
    assert "description" in schema["function"]
    assert "parameters" in schema["function"]