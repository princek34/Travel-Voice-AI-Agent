import httpx
import pytest

from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.agents.providers.base import LLMMessage
from backend.app.agents.providers.factory import get_llm_provider
from backend.app.agents.providers.gemini import GeminiProvider
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.core.config import Settings
from backend.app.schemas.conversation import ChatTurnRequest
from backend.app.services import image_service
from backend.app.tools.currency import CurrencyTool
from backend.app.tools.destination import DestinationSearchTool
from backend.app.tools.flight import FlightSearchTool
from backend.app.tools.hotel import HotelSearchTool
from backend.app.tools.maps import MapsTool
from backend.app.tools.providers import live
from backend.app.tools.rag import RAGSearchTool
from backend.app.tools.weather import WeatherTool


@pytest.mark.asyncio
async def test_static_tools_report_honest_verification_metadata(monkeypatch):
    monkeypatch.setattr(image_service, "resolve_place_image", _fake_no_image)

    hotel_res = await HotelSearchTool().execute({"city": "Jaipur", "nights": 2})
    assert hotel_res["is_live"] is False
    assert hotel_res["verification_status"] == "reference_estimate"
    assert "booking.com" in (hotel_res["source_url"] or "")

    dest_res = await DestinationSearchTool().execute({"destination": "Jaipur"})
    assert dest_res["is_live"] is False
    assert dest_res["verification_status"] == "reference_estimate"
    assert dest_res["source_name"]

    rag_res = await RAGSearchTool().execute({"query": "Jaipur"})
    assert rag_res["is_live"] is False
    assert rag_res["verification_status"] == "reference_estimate"

    flight_res = await FlightSearchTool().execute({"origin": "DEL", "destination": "BOM"})
    assert flight_res["is_live"] is False
    assert flight_res["verification_status"] == "mock_sample"
    assert "google.com/travel/flights" in (flight_res["source_url"] or "")

    maps_res = await MapsTool().execute({"origin": "Hawa Mahal", "destination": "Amber Fort"})
    assert maps_res["is_live"] is False
    assert maps_res["verification_status"] == "mock_sample"
    assert "google.com/maps" in (maps_res["source_url"] or "")


async def _fake_no_image(query: str, destination=None, timeout_seconds: float = 4.5):
    return {
        "query": query,
        "destination": destination,
        "title": query,
        "image_url": None,
        "source": "none",
        "is_verified": False,
        "top_sights": [],
    }


@pytest.mark.asyncio
async def test_live_weather_and_currency_mark_live_verified(monkeypatch):
    class FakeResp:
        def __init__(self, payload, status_code=200):
            self._payload = payload
            self.status_code = status_code

        def json(self):
            return self._payload

    async def fake_get(self, url, params=None, headers=None):
        u = str(url)
        if "geocoding-api.open-meteo.com" in u:
            return FakeResp({"results": [{"name": "Paris", "country": "France", "latitude": 48.85, "longitude": 2.35}]})
        if "api.open-meteo.com" in u:
            return FakeResp({
                "current": {"temperature_2m": 19.4, "relative_humidity_2m": 58, "weather_code": 1},
                "daily": {
                    "time": ["2026-12-25", "2026-12-26"],
                    "temperature_2m_max": [21.0, 20.0],
                    "temperature_2m_min": [12.0, 11.0],
                    "weather_code": [1, 2],
                    "precipitation_probability_max": [10, 20],
                },
            })
        if "api.frankfurter.app" in u:
            return FakeResp({"date": "2026-12-24", "rates": {"INR": 8400.0}})
        return FakeResp({}, status_code=404)

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)
    monkeypatch.setattr(live.settings, "PREFER_LIVE_FREE_APIS", True)

    wx = await WeatherTool().execute({"city": "Paris", "days": 2})
    assert wx["is_live"] is True
    assert wx["verification_status"] == "live_verified"
    assert "Open-Meteo" in wx["source_name"]
    assert wx["current_temp"] == 19.4

    fx = await CurrencyTool().execute({"from_currency": "USD", "to_currency": "INR", "amount": 100.0})
    assert fx["is_live"] is True
    assert fx["verification_status"] == "live_verified"
    assert "Frankfurter" in fx["source_name"]
    assert fx["converted_amount"] == 8400.0


@pytest.mark.asyncio
async def test_image_service_uses_unsplash_api_key_when_configured(monkeypatch):
    image_service.clear_image_cache()
    monkeypatch.setattr(image_service.settings, "UNSPLASH_ACCESS_KEY", "test-unsplash-key")

    class FakeResp:
        status_code = 200

        def json(self):
            return {
                "results": [
                    {
                        "urls": {"regular": "https://images.unsplash.com/photo-paris-real"},
                        "alt_description": "Eiffel Tower Paris sunset",
                        "user": {"name": "Jane Doe"},
                        "links": {"html": "https://unsplash.com/photos/abc"},
                    }
                ]
            }

    async def fake_get(self, url, params=None, headers=None):
        assert "api.unsplash.com" in str(url)
        assert headers["Authorization"] == "Client-ID test-unsplash-key"
        return FakeResp()

    monkeypatch.setattr(httpx.AsyncClient, "get", fake_get)

    res = await image_service.resolve_place_image("Eiffel Tower", destination="Paris")
    assert res["source"] == "unsplash"
    assert res["is_verified"] is True
    assert res["image_url"] == "https://images.unsplash.com/photo-paris-real"
    assert "Jane Doe" in res["attribution"]
    image_service.clear_image_cache()


def test_factory_auto_selects_gemini_when_openai_key_missing():
    cfg = Settings(
        LLM_PROVIDER="openai",
        OPENAI_API_KEY="",
        GEMINI_API_KEY="AIzaRealConfiguredKeyValue12345",
        GEMINI_MODEL="gemini-flash-lite-latest",
    )
    provider = get_llm_provider(custom_settings=cfg)
    assert isinstance(provider, GeminiProvider)
    assert provider.model == "gemini-flash-lite-latest"
    assert provider.timeout_seconds == 30.0


def test_gemini_convert_messages_handles_long_turns_and_tool_role():
    g = GeminiProvider(api_key="test-key")
    sys_inst, contents = g._convert_messages([
        LLMMessage(role="system", content="Be truthful."),
        LLMMessage(role="assistant", content="Hi!"),
        LLMMessage(role="user", content="Plan Tokyo"),
        LLMMessage(role="tool", name="weather", content='{"temp": 20}'),
        LLMMessage(role="assistant", content="It is 20C in Tokyo."),
    ])
    assert sys_inst == "Be truthful."
    assert contents[0]["role"] == "user"
    assert any("[TOOL OUTPUT: weather]" in p["text"] for c in contents for p in c["parts"])


@pytest.mark.asyncio
async def test_orchestrator_preserves_earlier_memory_in_long_conversations(monkeypatch):
    monkeypatch.setattr(image_service, "resolve_place_image", _fake_no_image)
    mock = MockLLMProvider()
    orch = AgentOrchestrator(provider=mock)

    history = [
        {"role": "user" if i % 2 == 0 else "assistant", "content": f"Turn {i}: I am strictly vegetarian and traveling with parents"}
        for i in range(50)
    ]
    await orch.process_turn(
        ChatTurnRequest(message="Suggest dinner options in Jaipur"),
        conversation_history=history,
    )
    sys_prompt = mock.call_history[-1][0].content
    assert "--- EARLIER CONVERSATION MEMORY ---" in sys_prompt
    assert "strictly vegetarian" in sys_prompt


@pytest.mark.asyncio
async def test_jaisalmer_stay_tiers_include_shraddhalu_cheapest_and_luxury(monkeypatch):
    monkeypatch.setattr(image_service, "resolve_place_image", _fake_no_image)
    res = await HotelSearchTool().execute({"city": "Jaisalmer", "nights": 2, "currency": "INR"})
    hotels = res["hotels"]
    assert len(hotels) >= 3
    # Sorted cheapest -> most luxurious
    prices = [h["price_per_night"] for h in hotels]
    assert prices == sorted(prices)
    tiers = {h["stay_tier"] for h in hotels}
    assert "shraddhalu_pilgrim" in tiers
    assert "luxury" in tiers
    assert "dharamshala" in res["stay_overview"]["local_shraddhalu_search_url"].lower()


def test_cross_city_guard_blocks_taj_mahal_for_jaisalmer_and_fuzzy_matches_typo():
    from backend.app.agents.intent import IntentClassifier
    from backend.app.services.image_service import _passes_cross_city_guard

    assert _passes_cross_city_guard("Taj Mahal", "https://upload.wikimedia.org/Taj_Mahal.jpg", "Jaisalmer", "Jaisalmer") is False
    assert _passes_cross_city_guard("India Gate", "https://upload.wikimedia.org/India_Gate.jpg", "Jaisalmer", "Jaisalmer") is False
    assert _passes_cross_city_guard("Jaisalmer Fort", "https://upload.wikimedia.org/Jaisalmer_Fort.jpg", "Jaisalmer", "Jaisalmer") is True
    assert _passes_cross_city_guard("Taj Mahal", "https://upload.wikimedia.org/Taj_Mahal.jpg", "Agra", "Agra") is True

    typo_res = IntentClassifier.parse_fast_rules("Plan a trip to jasilemern rajsthan")
    assert typo_res is not None
    assert typo_res.entities.destination == "Jaisalmer"


@pytest.mark.asyncio
async def test_export_card_notes_endpoint_returns_structured_short_notes(client):
    res = await client.post(
        "/api/v1/itineraries/export-card-notes",
        json={
            "destination": "Jaisalmer",
            "total_days": 3,
            "currency": "INR",
            "total_estimated_cost": 12000.0,
            "activities_summary": ["Jaisalmer Fort", "Gadisar Lake", "Kalbelia"],
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["destination"] == "Jaisalmer"
    assert body["tagline"]
    assert len(body["quick_tips"]) >= 3
    assert len(body["packing_checklist"]) >= 4
    assert "cheapest" in body["stay_summary"]
    assert "luxury" in body["stay_summary"]
