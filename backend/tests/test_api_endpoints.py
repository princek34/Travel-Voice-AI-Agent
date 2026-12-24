import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_root_endpoint(client: AsyncClient):
    response = await client.get("/")
    assert response.status_code == 200
    if "application/json" in response.headers.get("content-type", ""):
        data = response.json()
        assert data["status"] == "operational"
    else:
        assert "Voyager AI" in response.text


@pytest.mark.asyncio
async def test_tools_list_endpoint(client: AsyncClient):
    response = await client.get("/api/v1/tools")
    assert response.status_code == 200
    tools = response.json()
    assert len(tools) >= 7
    tool_names = [t["function"]["name"] for t in tools]
    assert "weather" in tool_names
    assert "flight_search" in tool_names
    assert "hotel_search" in tool_names
    assert "currency_convert" in tool_names


@pytest.mark.asyncio
async def test_tool_execute_endpoint(client: AsyncClient):
    response = await client.post(
        "/api/v1/tools/execute",
        json={
            "tool_name": "currency_convert",
            "arguments": {
                "from_currency": "USD",
                "to_currency": "EUR",
                "amount": 150.0
            }
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["result"]["converted_amount"] > 0


@pytest.mark.asyncio
async def test_trip_crud_endpoints(client: AsyncClient):
    # 1. Create Trip
    create_res = await client.post(
        "/api/v1/trips",
        json={
            "title": "Tokyo Adventure",
            "destination": "Tokyo",
            "traveler_count": 2,
            "total_budget": 3000.0,
            "currency": "USD"
        }
    )
    assert create_res.status_code == 201
    trip_data = create_res.json()
    trip_id = trip_data["id"]
    assert trip_data["title"] == "Tokyo Adventure"

    # 2. List Trips
    list_res = await client.get("/api/v1/trips")
    assert list_res.status_code == 200
    trips_list = list_res.json()
    assert len(trips_list) >= 1

    # 3. Get Trip by ID
    get_res = await client.get(f"/api/v1/trips/{trip_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == trip_id

    # 4. Update Trip
    update_res = await client.patch(
        f"/api/v1/trips/{trip_id}",
        json={"title": "Tokyo Adventure 2026", "total_budget": 3500.0}
    )
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Tokyo Adventure 2026"
    assert update_res.json()["total_budget"] == 3500.0

    # 5. Delete Trip
    del_res = await client.delete(f"/api/v1/trips/{trip_id}")
    assert del_res.status_code == 204


@pytest.mark.asyncio
async def test_chat_turn_endpoint(client: AsyncClient):
    response = await client.post(
        "/api/v1/chat/message",
        json={
            "message": "Plan a 3 day trip to Barcelona for 2 people with $2000 budget",
            "is_voice": False
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "assistant"
    assert len(data["spoken_text"]) > 0
    assert len(data["spoken_text"].split()) <= 45
    assert data["itinerary"] is not None
    assert data["itinerary"]["destination"].lower() == "barcelona"
    assert data["active_trip_id"] is not None

    trip_id = data["active_trip_id"]

    # Test export itinerary
    export_res = await client.post(f"/api/v1/itineraries/trip/{trip_id}/export?format=markdown")
    assert export_res.status_code == 200
    assert "# ✈️ Itinerary" in export_res.text
