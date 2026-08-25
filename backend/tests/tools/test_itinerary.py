import pytest
from backend.app.tools.itinerary import ItineraryTool, ItineraryInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_itinerary_tool_create():
    tool = ItineraryTool()
    res = await tool.execute({
        "action": "create",
        "destination": "Florence",
        "total_days": 4,
        "total_budget": 2000.0,
        "currency": "EUR"
    })
    
    assert res["destination"] == "Florence"
    assert res["total_days"] == 4
    assert res["total_estimated_cost"] == 2000.0
    assert len(res["days"]) == 4
    assert res["version"] == 1
    assert "budget_breakdown" in res
    assert res["budget_breakdown"]["accommodation"] > 0


@pytest.mark.asyncio
async def test_itinerary_tool_delta_modify():
    tool = ItineraryTool()
    
    # 1. Create baseline itinerary
    initial = await tool.execute({
        "action": "create",
        "destination": "Florence",
        "total_days": 3,
        "total_budget": 1800.0
    })
    
    # 2. Delta modify Day 2 afternoon
    modified = await tool.execute({
        "action": "modify",
        "target_day": 2,
        "slot": "Afternoon",
        "modification_type": "replace_activity",
        "activity_title": "Tuscan Wine & Olive Oil Tasting",
        "activity_description": "Private sommelier-led wine pairing in Chianti hillside.",
        "activity_cost": 65.0,
        "existing_itinerary": initial
    })
    
    assert modified["version"] == 2
    assert modified["last_modified_day"] == 2
    
    # Verify Day 2 afternoon was updated
    day_2 = next(d for d in modified["days"] if d["day_number"] == 2)
    afternoon_act = next(a for a in day_2["activities"] if a["time_slot"] == "Afternoon")
    assert afternoon_act["title"] == "Tuscan Wine & Olive Oil Tasting"
    assert afternoon_act["estimated_cost"] == 65.0
    assert afternoon_act.get("is_recently_modified") is True
    
    # Verify Day 1 and Day 3 remain untouched
    day_1 = next(d for d in modified["days"] if d["day_number"] == 1)
    assert len(day_1["activities"]) == 3


@pytest.mark.asyncio
async def test_itinerary_tool_validation():
    tool = ItineraryTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({
            "total_days": 25,  # Max is 14
            "total_budget": 5.0
        })


def test_itinerary_tool_schema():
    tool = ItineraryTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "itinerary_planner"
