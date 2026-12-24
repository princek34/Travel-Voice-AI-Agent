import pytest
from backend.app.agents.rag import DestinationKnowledgeEngine
from backend.app.tools.rag import RAGSearchTool, RAGSearchInput


@pytest.mark.asyncio
async def test_destination_knowledge_engine_indexed():
    pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
        destination="Tokyo",
        duration_days=4,
        traveler_count=2,
        target_currency="USD",
        travel_style="balanced",
    )
    assert pricing["destination"] == "Tokyo"
    assert pricing["tier"] == "high"
    assert "accommodation" in pricing["breakdown"]
    assert "flights_and_transit" in pricing["breakdown"]
    assert "dining_and_food" in pricing["breakdown"]
    assert "activities_and_tickets" in pricing["breakdown"]
    assert pricing["breakdown"]["total"] > 0


@pytest.mark.asyncio
async def test_destination_knowledge_engine_inferred():
    pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
        destination="Zurich",
        duration_days=3,
        traveler_count=1,
        target_currency="EUR",
        travel_style="luxury",
    )
    assert pricing["destination"] == "Zurich"
    assert pricing["tier"] == "high"
    assert pricing["breakdown"]["total"] > 0


@pytest.mark.asyncio
async def test_rag_tool_execution():
    tool = RAGSearchTool()
    res = await tool.execute({
        "query": "Paris",
        "currency": "EUR",
        "duration_days": 3,
        "traveler_count": 1,
        "travel_style": "balanced",
    })
    assert res["destination"] == "Paris"
    assert res["currency"] == "EUR"
    assert "calculated_breakdown" in res
    assert len(res["top_attractions"]) > 0
    assert len(res["recommended_hotels"]) > 0
