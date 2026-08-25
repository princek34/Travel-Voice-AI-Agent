import pytest
from backend.app.tools.weather import WeatherTool, WeatherInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_weather_tool_successful_execution():
    tool = WeatherTool()
    res = await tool.execute({"city": "Tokyo", "days": 4})
    
    assert res["city"] == "Tokyo"
    assert res["days"] == 4
    assert len(res["forecast"]) == 4
    assert "current_temp" in res
    assert "travel_advice" in res


@pytest.mark.asyncio
async def test_weather_tool_validation_error():
    tool = WeatherTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({"city": "", "days": 20})


def test_weather_tool_schema():
    tool = WeatherTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "weather"
