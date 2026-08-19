import pytest

from app.tools.providers.base import ProviderResponseError
from app.tools.providers.mock import MockTravelProvider


@pytest.fixture
def provider() -> MockTravelProvider:
    return MockTravelProvider()


@pytest.mark.asyncio
async def test_mock_provider_health_check(provider):
    assert await provider.health_check() is True


@pytest.mark.asyncio
async def test_mock_weather(provider):
    result = await provider.request(
        "weather",
        {
            "city": "Delhi",
            "days": 3,
        },
    )

    assert result["provider"] == "mock"
    assert result["city"] == "Delhi"
    assert result["days"] == 3
    assert len(result["forecast"]) == 3


@pytest.mark.asyncio
async def test_mock_currency(provider):
    result = await provider.request(
        "currency",
        {
            "amount": 100,
            "from_currency": "USD",
            "to_currency": "INR",
        },
    )

    assert result["provider"] == "mock"
    assert result["from_currency"] == "USD"
    assert result["to_currency"] == "INR"
    assert result["rate"] == 83.0
    assert result["converted_amount"] == 8300.0


@pytest.mark.asyncio
async def test_mock_destination(provider):
    result = await provider.request(
        "destination",
        {
            "destination": "Goa",
        },
    )

    assert result["provider"] == "mock"
    assert result["destination"] == "Goa"
    assert len(result["highlights"]) > 0
    assert len(result["neighborhoods"]) > 0


@pytest.mark.asyncio
async def test_mock_maps(provider):
    result = await provider.request(
        "maps",
        {
            "origin": "Delhi",
            "destination": "Agra",
        },
    )

    assert result["provider"] == "mock"
    assert result["origin"] == "Delhi"
    assert result["destination"] == "Agra"
    assert result["distance_km"] > 0
    assert result["duration_minutes"] > 0


@pytest.mark.asyncio
async def test_mock_flight(provider):
    result = await provider.request(
        "flight",
        {
            "origin": "DEL",
            "destination": "BOM",
        },
    )

    assert result["provider"] == "mock"
    assert result["origin"] == "DEL"
    assert result["destination"] == "BOM"
    assert result["currency"] == "INR"
    assert len(result["results"]) >= 1


@pytest.mark.asyncio
async def test_mock_hotel(provider):
    result = await provider.request(
        "hotel",
        {
            "city": "Goa",
        },
    )

    assert result["provider"] == "mock"
    assert result["city"] == "Goa"
    assert result["currency"] == "INR"
    assert len(result["results"]) >= 1


@pytest.mark.asyncio
async def test_unsupported_operation(provider):
    with pytest.raises(ProviderResponseError):
        await provider.request(
            "unsupported_operation",
            {},
        )