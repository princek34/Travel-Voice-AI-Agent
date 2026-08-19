import pytest
from sqlalchemy.ext.asyncio import AsyncSession
from backend.app.models.user import User, UserPreferences
from backend.app.models.conversation import Conversation, Message
from backend.app.models.trip import Trip, Itinerary, ItineraryDay, ItineraryActivity
from backend.app.models.tool_execution import ToolExecution
from backend.app.repositories.trip_repository import TripRepository
from backend.app.repositories.conversation_repository import ConversationRepository
from backend.app.repositories.user_repository import UserRepository


@pytest.mark.asyncio
async def test_user_and_preferences_creation(db_session: AsyncSession):
    user_repo = UserRepository(db_session)
    user = await user_repo.create_user_with_preferences(
        email="traveler@example.com",
        full_name="Alex Rivera",
        home_currency="EUR",
        travel_style="luxury"
    )

    assert user.id is not None
    assert user.email == "traveler@example.com"
    assert user.preferences is not None
    assert user.preferences.home_currency == "EUR"
    assert user.preferences.travel_style == "luxury"


@pytest.mark.asyncio
async def test_trip_and_versioned_itinerary_creation(db_session: AsyncSession):
    trip_repo = TripRepository(db_session)
    trip = Trip(
        title="Kyoto Autumn Adventure",
        destination="Kyoto, Japan",
        origin="SFO",
        traveler_count=2,
        total_budget=3500.0,
        currency="USD"
    )
    trip = await trip_repo.create(trip)
    trip_id = trip.id
    assert trip_id is not None

    # Create Itinerary version 1
    days_data = [
        {
            "day_number": 1,
            "theme": "Arashiyama Bamboo & River",
            "weather_summary": "☀️ 20°C Sunny",
            "day_estimated_cost": 150.0,
            "activities": [
                {
                    "time_slot": "Morning",
                    "start_time": "09:00 AM",
                    "title": "Arashiyama Bamboo Grove",
                    "description": "Morning walk through the bamboo path.",
                    "duration_minutes": 90,
                    "estimated_cost": 0.0,
                    "category": "attraction"
                },
                {
                    "time_slot": "Afternoon",
                    "start_time": "12:30 PM",
                    "title": "Tenryu-ji Temple Garden Lunch",
                    "description": "Vegetarian temple cuisine lunch.",
                    "duration_minutes": 60,
                    "estimated_cost": 45.0,
                    "category": "dining"
                }
            ]
        }
    ]

    itinerary_v1 = await trip_repo.create_itinerary_version(
        trip_id=trip_id,
        days_data=days_data,
        total_estimated_cost=150.0,
        budget_breakdown={"activities": 50.0, "dining": 100.0}
    )

    assert itinerary_v1.version == 1
    assert itinerary_v1.is_active is True
    assert len(itinerary_v1.days) == 1
    assert len(itinerary_v1.days[0].activities) == 2

    # Expire session cache and re-query trip with full nested eager relations using trip_id string
    db_session.expire_all()
    fetched_trip = await trip_repo.get_with_itineraries(trip_id)
    assert fetched_trip is not None
    assert len(fetched_trip.itineraries) == 1
    assert fetched_trip.itineraries[0].days[0].activities[0].title == "Arashiyama Bamboo Grove"


@pytest.mark.asyncio
async def test_conversation_and_tool_logging(db_session: AsyncSession):
    conv_repo = ConversationRepository(db_session)
    conv = Conversation(title="Planning Rome 2026")
    conv = await conv_repo.create(conv)

    msg = await conv_repo.add_message(
        conversation_id=conv.id,
        role="user",
        content="Search flights to Rome",
        spoken_text="Search flights to Rome"
    )
    assert msg.id is not None
    assert msg.conversation_id == conv.id

    tool_log = await conv_repo.log_tool_execution(
        conversation_id=conv.id,
        tool_name="flight_search",
        input_parameters={"destination": "FCO", "origin": "JFK"},
        output_result={"found_flights": 3},
        execution_time_ms=120,
        is_success=True
    )
    assert tool_log.id is not None
    assert tool_log.tool_name == "flight_search"
