import pytest
from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.schemas.conversation import ChatTurnRequest, ChatTurnResponse


class ErrorThrowingProvider(MockLLMProvider):
    async def generate_text(self, messages, temperature=None, max_tokens=None):
        raise ConnectionError("Simulated LLM network timeout or authentication outage")


@pytest.mark.asyncio
async def test_orchestrator_conversational_turn():
    mock_provider = MockLLMProvider()
    orchestrator = AgentOrchestrator(provider=mock_provider)

    req = ChatTurnRequest(
        message="Tell me about things to do in Tokyo",
        is_voice=True,
    )
    response = await orchestrator.process_turn(req)

    assert isinstance(response, ChatTurnResponse)
    assert response.conversation_id is not None
    assert response.message_id is not None
    assert response.role == "assistant"
    assert len(response.visual_content) > 0
    assert len(response.spoken_text) > 0
    # Voice brevity check: spoken text should be concise
    assert len(response.spoken_text.split()) <= 45


@pytest.mark.asyncio
async def test_orchestrator_trip_planning_dual_output():
    mock_provider = MockLLMProvider()
    orchestrator = AgentOrchestrator(provider=mock_provider)

    req = ChatTurnRequest(
        message="Plan a 3 day trip to Paris for 2 people under $2000",
        is_voice=False,
    )
    response = await orchestrator.process_turn(req)

    assert response.itinerary is not None
    assert response.itinerary.destination.lower() == "paris"
    assert response.itinerary.total_days == 3
    assert len(response.itinerary.days) == 3
    assert response.itinerary.budget_breakdown is not None
    assert response.itinerary.budget_breakdown.total == 2000.0
    assert len(response.spoken_text.split()) <= 45


@pytest.mark.asyncio
async def test_orchestrator_error_handling_resilience():
    error_provider = ErrorThrowingProvider()
    orchestrator = AgentOrchestrator(provider=error_provider)

    req = ChatTurnRequest(
        message="Plan a trip to Rome",
        is_voice=True,
    )
    response = await orchestrator.process_turn(req)

    # Agent should gracefully return fallback without crashing
    assert isinstance(response, ChatTurnResponse)
    assert "connection issue" in response.visual_content.lower() or "temporary" in response.visual_content.lower()
    assert len(response.spoken_text) > 0
    assert len(response.spoken_text.split()) <= 45
