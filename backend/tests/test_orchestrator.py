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
    assert len(response.tool_calls) > 0
    assert len(response.tool_results) > 0


@pytest.mark.asyncio
async def test_orchestrator_tool_dispatching_weather_and_currency():
    mock_provider = MockLLMProvider()
    orchestrator = AgentOrchestrator(provider=mock_provider)

    # Weather check
    req_weather = ChatTurnRequest(message="What is the weather forecast for Rome?")
    res_weather = await orchestrator.process_turn(req_weather)
    assert any(tc.name == "weather" for tc in res_weather.tool_calls)
    assert len(res_weather.spoken_text.split()) <= 45

    # Currency conversion
    req_curr = ChatTurnRequest(message="Convert 100 USD to EUR")
    res_curr = await orchestrator.process_turn(req_curr)
    assert any(tc.name == "currency_convert" for tc in res_curr.tool_calls)
    assert len(res_curr.spoken_text.split()) <= 45


@pytest.mark.asyncio
async def test_orchestrator_itinerary_modification():
    mock_provider = MockLLMProvider()
    orchestrator = AgentOrchestrator(provider=mock_provider)

    # 1. Plan trip
    plan_req = ChatTurnRequest(message="Plan a 3 day trip to Kyoto under $1500")
    plan_res = await orchestrator.process_turn(plan_req)
    assert plan_res.itinerary is not None
    itin_dict = plan_res.itinerary.model_dump()

    # 2. Modify day 2
    mod_req = ChatTurnRequest(
        message="Swap afternoon on day 2 to matcha tea ceremony",
        trip_id=plan_res.active_trip_id
    )
    mod_res = await orchestrator.process_turn(mod_req, active_trip_context={"destination": "Kyoto", "itinerary": itin_dict})
    assert mod_res.itinerary is not None
    assert mod_res.itinerary.version >= 2
    assert len(mod_res.spoken_text.split()) <= 45


@pytest.mark.asyncio
async def test_orchestrator_error_handling_resilience():
    error_provider = ErrorThrowingProvider()
    orchestrator = AgentOrchestrator(provider=error_provider)

    # 1. Trip planning with error provider
    req = ChatTurnRequest(
        message="Plan a trip to Rome",
        is_voice=True,
    )
    response = await orchestrator.process_turn(req)

    # Agent should gracefully return fallback without crashing
    assert isinstance(response, ChatTurnResponse)
    assert len(response.visual_content) > 0
    assert len(response.spoken_text) > 0
    assert len(response.spoken_text.split()) <= 45

    # 2. Greeting with error provider
    greet_req = ChatTurnRequest(message="hello")
    greet_res = await orchestrator.process_turn(greet_req)
    assert isinstance(greet_res, ChatTurnResponse)
    assert len(greet_res.visual_content) > 0
    assert len(greet_res.spoken_text) > 0

    # 3. Modification with error provider
    mod_req = ChatTurnRequest(message="make day 1 less hectic")
    mod_res = await orchestrator.process_turn(mod_req)
    assert isinstance(mod_res, ChatTurnResponse)
    assert len(mod_res.visual_content) > 0
    assert len(mod_res.spoken_text) > 0
