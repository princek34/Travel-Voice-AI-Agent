import pytest
from backend.app.tools.destination import DestinationSearchTool, DestinationInput
from backend.app.tools.base import ToolValidationError


@pytest.mark.asyncio
async def test_destination_tool_execution():
    tool = DestinationSearchTool()
    res = await tool.execute({
        "destination": "Kyoto",
        "interests": ["art", "temples", "food"]
    })
    
    assert res["destination"] == "Kyoto"
    assert len(res["top_attractions"]) > 0
    assert len(res["neighborhoods"]) > 0
    assert len(res["cultural_tips"]) > 0


@pytest.mark.asyncio
async def test_destination_tool_validation():
    tool = DestinationSearchTool()
    with pytest.raises(ToolValidationError):
        await tool.execute({"destination": "K"})


def test_destination_tool_schema():
    tool = DestinationSearchTool()
    schema = tool.get_schema()
    assert schema["type"] == "function"
    assert schema["function"]["name"] == "destination_search"
