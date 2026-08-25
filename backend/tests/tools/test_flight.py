import pytest
from backend.app.tools.flight import FlightSearchTool, FlightSearchInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_flight_tool_execution():
    tool = FlightSearchTool()
    res = await tool.execute({
        "origin": "NYC",
        "destination": "TYO",
        "passengers": 2,
        "cabin_class": "economy"
    })
    
    assert res["origin"] == "NYC"
    assert res["destination"] == "TYO"
    assert res["passengers"] == 2
    assert res["total_options_found"] > 0
    assert len(res["options"]) > 0
    assert res["options"][0]["total_price"] > 0


@pytest.mark.asyncio
async def test_flight_tool_validation():
    tool = FlightSearchTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({
            "origin": "N",
            "destination": "",
            "passengers": 0
        })


def test_flight_tool_schema():
    tool = FlightSearchTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "flight_search"
