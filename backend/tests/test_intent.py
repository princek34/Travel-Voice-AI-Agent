import pytest
from backend.app.agents.intent import IntentClassifier, TravelIntent


@pytest.mark.asyncio
async def test_intent_destination_search():
    res = await IntentClassifier.classify("Tell me about the best attractions in Kyoto")
    assert res.intent in [TravelIntent.DESTINATION_SEARCH, TravelIntent.GENERAL_TRAVEL_QUERY]
    assert res.entities.destination is not None
    assert "kyoto" in res.entities.destination.lower()


@pytest.mark.asyncio
async def test_intent_trip_planning_with_entities():
    prompt = "Plan a 5 day trip to Goa for two people under 30,000 rupees."
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.TRIP_PLANNING
    assert res.entities.destination is not None
    assert "goa" in res.entities.destination.lower()
    assert res.entities.duration_days == 5
    assert res.entities.traveler_count == 2
    assert res.entities.budget_amount == 30000.0
    assert res.entities.currency == "INR"


@pytest.mark.asyncio
async def test_intent_flight_search():
    prompt = "Find flights from SFO to Tokyo next Friday"
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.FLIGHT_SEARCH
    assert res.entities.origin is not None
    assert "sfo" in res.entities.origin.lower()
    assert res.entities.destination is not None
    assert "tokyo" in res.entities.destination.lower()


@pytest.mark.asyncio
async def test_intent_hotel_search():
    prompt = "Search hotels in Paris near the Eiffel Tower"
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.HOTEL_SEARCH
    assert res.entities.destination is not None
    assert "paris" in res.entities.destination.lower()


@pytest.mark.asyncio
async def test_intent_weather_query():
    prompt = "What is the weather forecast in Rome during October?"
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.WEATHER_QUERY
    assert res.entities.destination is not None
    assert "rome" in res.entities.destination.lower()


@pytest.mark.asyncio
async def test_intent_itinerary_update():
    prompt = "Make day 3 less hectic and swap lunch to vegan"
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.ITINERARY_UPDATE
    assert res.entities.target_day == 3
    assert res.entities.modification_instruction is not None


@pytest.mark.asyncio
async def test_intent_currency_query():
    prompt = "What is the exchange rate for USD to EUR?"
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.CURRENCY_QUERY


@pytest.mark.asyncio
async def test_intent_follow_up():
    prompt = "Sounds good, what else do you suggest?"
    res = await IntentClassifier.classify(prompt)
    assert res.intent == TravelIntent.FOLLOW_UP


@pytest.mark.asyncio
async def test_intent_unknown_query():
    prompt = "xyz987qwe random non travel string"
    res = await IntentClassifier.classify(prompt)
    assert res.intent in [TravelIntent.UNKNOWN, TravelIntent.GENERAL_TRAVEL_QUERY]
