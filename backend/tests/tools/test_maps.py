import pytest
from backend.app.tools.maps import MapsTool, MapsInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_maps_tool_execution():
    tool = MapsTool()
    res = await tool.execute({
        "origin": "Shibuya",
        "destination": "Asakusa",
        "mode": "transit"
    })
    
    assert res["origin"] == "Shibuya"
    assert res["destination"] == "Asakusa"
    assert res["mode"] == "transit"
    assert res["distance_km"] > 0
    assert res["duration_minutes"] > 0
    assert "duration_formatted" in res


@pytest.mark.asyncio
async def test_maps_tool_validation():
    tool = MapsTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({
            "origin": "A",
            "destination": ""
        })


def test_maps_tool_schema():
    tool = MapsTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "maps_route"
