import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.agents.intent import IntentClassifier, TravelIntent
from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.core.config import Settings
from backend.app.schemas.conversation import ChatTurnRequest
from backend.app.schemas.trip import TripCreate
from backend.app.tools.itinerary import ItineraryTool


def test_cors_origins_parses_json_array_and_csv():
    json_settings = Settings(CORS_ORIGINS='["http://localhost", "http://localhost:80", "http://localhost:5173"]')
    assert json_settings.CORS_ORIGINS == ["http://localhost", "http://localhost:80", "http://localhost:5173"]

    csv_settings = Settings(CORS_ORIGINS="http://a.test, http://b.test")
    assert csv_settings.CORS_ORIGINS == ["http://a.test", "http://b.test"]


@pytest.mark.asyncio
async def test_greeting_with_action_routes_to_trip_planning():
    res = await IntentClassifier.classify("Hi, plan a 3 day trip to Tokyo")
    assert res.intent == TravelIntent.TRIP_PLANNING
    assert res.entities.destination is not None
    assert res.entities.destination.lower() == "tokyo"
    assert res.entities.duration_days == 3


@pytest.mark.asyncio
async def test_currency_query_preserves_target_currency_and_amount():
    orchestrator = AgentOrchestrator(provider=MockLLMProvider())
    res = await orchestrator.process_turn(ChatTurnRequest(message="Convert 250 USD to INR"))
    curr_calls = [tc for tc in res.tool_calls if tc.name == "currency_convert"]
    assert len(curr_calls) == 1
    assert curr_calls[0].arguments["from_currency"] == "USD"
    assert curr_calls[0].arguments["to_currency"] == "INR"
    assert curr_calls[0].arguments["amount"] == 250.0


@pytest.mark.asyncio
async def test_weather_query_does_not_create_itinerary():
    orchestrator = AgentOrchestrator(provider=MockLLMProvider())
    res = await orchestrator.process_turn(ChatTurnRequest(message="What is the weather forecast for Rome?"))
    tool_names = {tc.name for tc in res.tool_calls}
    assert "weather" in tool_names
    assert "itinerary_planner" not in tool_names
    assert res.itinerary is None


@pytest.mark.asyncio
async def test_trip_planning_spoken_summary_not_overridden_by_weather():
    orchestrator = AgentOrchestrator(provider=MockLLMProvider())
    intent_res = await IntentClassifier.classify("Plan a 4 day trip to Paris")
    summary = orchestrator._derive_spoken_summary(
        "Plan ready.",
        intent_res,
        {"weather": {"current_temp": 18, "current_condition": "Sunny"}},
    )
    assert "4-day plan for paris" in summary.lower()


@pytest.mark.asyncio
async def test_itinerary_modify_recalculates_total_and_budget():
    tool = ItineraryTool()
    created = await tool.execute({"action": "create", "destination": "Paris", "total_days": 2, "total_budget": 1000.0})
    original_total = created["total_estimated_cost"]
    modified = await tool.execute({
        "action": "modify",
        "target_day": 1,
        "slot": "Afternoon",
        "modification_type": "add_activity",
        "activity_title": "Private Louvre Tour",
        "activity_cost": 120.0,
        "existing_itinerary": created,
    })
    assert modified["version"] == 2
    assert modified["total_estimated_cost"] != original_total
    assert modified["budget_breakdown"]["total"] == modified["total_estimated_cost"]


@pytest.mark.asyncio
async def test_map_db_itinerary_preserves_destination_and_currency(db_session: AsyncSession):
    from backend.app.services.trip_service import TripService

    trip = await TripService.create_trip(
        db_session,
        TripCreate(
            title="Varanasi Spiritual Trip",
            destination="Varanasi",
            total_budget=25000.0,
            currency="INR",
        ),
    )
    orchestrator = AgentOrchestrator(provider=MockLLMProvider())
    turn = await orchestrator.process_turn(ChatTurnRequest(message="Plan a 2 day trip to Varanasi under 25000 INR"))
    assert turn.itinerary is not None
    saved = await TripService.save_itinerary_version(db_session, str(trip.id), turn.itinerary)
    mapped = TripService.map_db_itinerary_to_schema(saved, trip=trip)
    assert mapped.destination == "Varanasi"
    assert mapped.currency == "INR"


@pytest.mark.asyncio
async def test_chat_endpoint_reloads_trip_with_correct_currency(client: AsyncClient):
    res = await client.post(
        "/api/v1/chat/message",
        json={"message": "Plan a 2 day trip to Varanasi under 20000 rupees", "is_voice": False},
    )
    assert res.status_code == 200
    trip_id = res.json()["active_trip_id"]
    itin_res = await client.get(f"/api/v1/itineraries/trip/{trip_id}")
    assert itin_res.status_code == 200
    assert itin_res.json()["destination"] == "Varanasi"
    assert itin_res.json()["currency"] == "INR"


@pytest.mark.asyncio
async def test_cities_have_unique_itineraries_coords_and_langar():
    from backend.app.agents.rag import DestinationKnowledgeEngine
    from backend.app.tools.hotel import HotelSearchTool

    tool = ItineraryTool()
    jaipur = await tool.execute({"action": "create", "destination": "Jaipur", "total_days": 2, "currency": "INR"})
    london = await tool.execute({"action": "create", "destination": "London", "total_days": 2, "currency": "GBP"})
    ayodhya = await tool.execute({"action": "create", "destination": "Ayodhya", "total_days": 2, "currency": "INR"})

    jaipur_titles = {a["title"] for d in jaipur["days"] for a in d["activities"]}
    london_titles = {a["title"] for d in london["days"] for a in d["activities"]}
    assert jaipur_titles != london_titles
    assert not any("historic landmark & central plaza" in t.lower() for t in jaipur_titles)
    assert not any("historic landmark & central plaza" in t.lower() for t in london_titles)

    # Coordinates must match the city, not Tokyo's 35.6762
    assert jaipur["days"][0]["activities"][0]["latitude"] != london["days"][0]["activities"][0]["latitude"]
    assert abs(jaipur["days"][0]["activities"][0]["latitude"] - 26.91) < 0.2
    assert abs(london["days"][0]["activities"][0]["latitude"] - 51.51) < 0.2

    # Pilgrimage cities featured in the planner must include verified free_or_langar data
    for city in ["Ayodhya", "Tirupati", "Puri", "Haridwar", "Shirdi", "Mathura", "Kedarnath", "Rishikesh"]:
        grounded = DestinationKnowledgeEngine.get_grounded_or_inferred(city)
        assert grounded.free_or_langar_offerings is not None, f"Missing langar info for {city}"

    # Hotels in the same city must not all share one hardcoded image URL
    hotel_tool = HotelSearchTool()
    res = await hotel_tool.execute({"city": "Jaipur", "nights": 2, "guests": 2, "currency": "INR"})
    img_urls = {h["image_url"] for h in res["hotels"]}
    assert len(img_urls) == len(res["hotels"])


@pytest.mark.asyncio
async def test_place_image_endpoint_never_returns_unrelated_varanasi_fallback(client: AsyncClient, monkeypatch):
    import httpx
    from backend.app.api.v1.endpoints import tools as tools_ep

    tools_ep._IMAGE_CACHE.clear()

    real_get = httpx.AsyncClient.get

    async def fake_get(self, url, *args, **kwargs):
        if "wikipedia.org" in str(url):
            raise httpx.ConnectError("offline")
        return await real_get(self, url, *args, **kwargs)

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    res = await client.get("/api/v1/tools/place-image", params={"query": "Nonexistent Place Xyz", "destination": "London"})
    assert res.status_code == 200
    body = res.json()
    assert body["image_url"] is None
    assert body["source"] == "none"


@pytest.mark.asyncio
async def test_intent_does_not_misclassify_currency_or_greeting_action():
    curr_res = await IntentClassifier.classify("Convert 250 USD to INR")
    assert curr_res.intent == TravelIntent.CURRENCY_QUERY
    assert curr_res.entities.destination is None

    langar_res = await IntentClassifier.classify("Hi, tell me about free langar in Amritsar")
    assert langar_res.intent != TravelIntent.GENERAL_TRAVEL_QUERY
    assert langar_res.entities.destination == "Amritsar"

    mod_res = await IntentClassifier.classify("Swap afternoon on day 2 to matcha tea ceremony")
    assert mod_res.intent == TravelIntent.ITINERARY_UPDATE
    assert mod_res.entities.target_day == 2
    assert mod_res.entities.destination is None


@pytest.mark.asyncio
async def test_itinerary_modify_uses_exact_delta_and_remove_activity():
    tool = ItineraryTool()
    created = await tool.execute({
        "action": "create",
        "destination": "Paris",
        "total_days": 3,
        "currency": "USD",
        "total_budget": 1000.0,
    })
    added = await tool.execute({
        "action": "modify",
        "target_day": 1,
        "slot": "Afternoon",
        "modification_type": "add_activity",
        "activity_title": "Cafe Stop",
        "activity_cost": 10.0,
        "existing_itinerary": created,
    })
    assert added["total_estimated_cost"] == 1010.0
    assert added["budget_breakdown"]["total"] == 1010.0

    orch = AgentOrchestrator(provider=MockLLMProvider())
    rem_res = await orch.process_turn(
        ChatTurnRequest(message="Remove afternoon activity on day 2"),
        active_trip_context={"destination": "Paris", "itinerary": created, "currency": "USD", "total_days": 3},
    )
    assert rem_res.itinerary is not None
    day2_slots = [a.time_slot.lower() for a in rem_res.itinerary.days[1].activities]
    assert "afternoon" not in day2_slots


@pytest.mark.asyncio
async def test_switching_destination_creates_new_trip_with_grounded_currency(client: AsyncClient):
    first = await client.post(
        "/api/v1/chat/message",
        json={"message": "Plan a 5 day trip to Paris under 3000 EUR", "is_voice": False},
    )
    assert first.status_code == 200
    conv_id = first.json()["conversation_id"]
    paris_trip_id = first.json()["active_trip_id"]

    second = await client.post(
        "/api/v1/chat/message",
        json={"conversation_id": conv_id, "trip_id": paris_trip_id, "message": "Plan a trip to Tokyo", "is_voice": False},
    )
    assert second.status_code == 200
    tokyo_data = second.json()
    assert tokyo_data["active_trip_id"] != paris_trip_id
    assert tokyo_data["itinerary"]["destination"] == "Tokyo"
    assert tokyo_data["itinerary"]["currency"] == "JPY"
    assert tokyo_data["itinerary"]["total_days"] == 3

    paris_check = await client.get(f"/api/v1/itineraries/trip/{paris_trip_id}")
    assert paris_check.status_code == 200
    assert paris_check.json()["destination"] == "Paris"
    assert paris_check.json()["currency"] == "EUR"


def test_rag_tiers_overview_is_consistent_and_monotonic():
    from backend.app.agents.rag import DestinationKnowledgeEngine

    budget = DestinationKnowledgeEngine.calculate_grounded_pricing("Tokyo", duration_days=4, traveler_count=2, target_currency="USD", travel_style="budget")
    standard = DestinationKnowledgeEngine.calculate_grounded_pricing("Tokyo", duration_days=4, traveler_count=2, target_currency="USD", travel_style="balanced")
    luxury = DestinationKnowledgeEngine.calculate_grounded_pricing("Tokyo", duration_days=4, traveler_count=2, target_currency="USD", travel_style="luxury")

    assert budget["tiers_overview"] == standard["tiers_overview"] == luxury["tiers_overview"]
    ov = standard["tiers_overview"]
    assert ov["budget_total"] < ov["standard_total"] < ov["luxury_total"]


@pytest.mark.asyncio
async def test_export_header_sanitizes_spaces_and_tool_args_persisted(client: AsyncClient, db_session: AsyncSession):
    from sqlalchemy import select
    from backend.app.models.tool_execution import ToolExecution

    res = await client.post(
        "/api/v1/chat/message",
        json={"message": "Plan a 2 day trip to Bodh Gaya", "is_voice": False},
    )
    assert res.status_code == 200
    trip_id = res.json()["active_trip_id"]

    exp = await client.post(f"/api/v1/itineraries/trip/{trip_id}/export?format=markdown")
    assert exp.status_code == 200
    assert "itinerary_bodh_gaya_" in exp.headers["content-disposition"]

    rows = (await db_session.execute(select(ToolExecution))).scalars().all()
    assert any(bool(r.input_parameters) for r in rows)


@pytest.mark.asyncio
async def test_sqlite_schema_migration_adds_missing_user_columns():
    from sqlalchemy import text
    from sqlalchemy.ext.asyncio import create_async_engine
    from backend.app.core.database import _ensure_sqlite_columns
    import backend.app.models  # noqa: F401

    eng = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with eng.begin() as conn:
        await conn.execute(text(
            "CREATE TABLE users ("
            "id VARCHAR(36) PRIMARY KEY, email VARCHAR(255), full_name VARCHAR(255), "
            "is_guest BOOLEAN NOT NULL DEFAULT 0, created_at DATETIME, updated_at DATETIME)"
        ))
        await conn.run_sync(_ensure_sqlite_columns)
        cols = {row[1] for row in (await conn.execute(text('PRAGMA table_info("users")'))).fetchall()}
        for expected in ("phone_number", "avatar_url", "home_city", "hashed_password", "is_verified", "otp_code"):
            assert expected in cols
    await eng.dispose()
