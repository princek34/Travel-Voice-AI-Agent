import pytest
from backend.app.tools.hotel import HotelSearchTool, HotelSearchInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_hotel_tool_execution():
    tool = HotelSearchTool()
    res = await tool.execute({
        "city": "Rome",
        "nights": 4,
        "guests": 2,
        "min_rating": 4.0
    })
    
    assert res["city"] == "Rome"
    assert res["nights"] == 4
    assert res["guests"] == 2
    assert res["total_accommodations_found"] > 0
    assert len(res["hotels"]) > 0
    assert res["hotels"][0]["price_per_night"] > 0


@pytest.mark.asyncio
async def test_hotel_tool_validation():
    tool = HotelSearchTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({
            "city": "R",
            "nights": 0
        })


def test_hotel_tool_schema():
    tool = HotelSearchTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "hotel_search"
