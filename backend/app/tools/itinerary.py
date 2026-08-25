from __future__ import annotations

import copy
import uuid
from typing import Any, ClassVar, Dict, List, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool


class ItineraryInput(BaseModel):
    action: str = Field(default="create", description="Action to perform: 'create', 'modify', 'recalculate'")
    destination: Optional[str] = Field(default="Tokyo", description="Destination city name")
    total_days: int = Field(default=3, ge=1, le=14, description="Number of itinerary days")
    currency: str = Field(default="USD", description="Budget currency code")
    total_budget: float = Field(default=1500.0, ge=100.0, description="Total budget for the trip")
    travel_style: str = Field(default="balanced", description="Travel pace: 'relaxed', 'balanced', 'fast_paced'")
    interests: Optional[List[str]] = Field(default=None, description="Interests: ['art', 'food', 'nature', 'shopping', 'history']")
    
    # Delta modification parameters
    target_day: Optional[int] = Field(default=None, ge=1, le=14, description="Target day number for delta update")
    modification_type: Optional[str] = Field(default=None, description="'add_activity', 'remove_activity', 'replace_activity', 'repace'")
    slot: Optional[str] = Field(default=None, description="Time slot: 'Morning', 'Afternoon', 'Evening'")
    activity_title: Optional[str] = Field(default=None, description="Title for new or replacement activity")
    activity_description: Optional[str] = Field(default=None, description="Description for activity")
    activity_cost: Optional[float] = Field(default=None, ge=0.0, description="Estimated cost for activity")
    activity_category: Optional[str] = Field(default=None, description="Category: 'attraction', 'dining', 'leisure', 'shopping'")
    existing_itinerary: Optional[Dict[str, Any]] = Field(default=None, description="Existing itinerary JSON for delta modification")


class ItineraryTool(BaseTool[ItineraryInput, dict]):
    """
    Itinerary Planner & Delta Mutation Engine.
    Creates structured day-by-day itineraries and performs surgical delta edits
    without altering untouched days, maintaining version numbers and budget consistency.
    """

    name: ClassVar[str] = "itinerary_planner"
    description: ClassVar[str] = (
        "Generate multi-day travel itineraries and perform conversational delta edits "
        "(add, remove, or swap activities on specific days) with automatic cost recalculations."
    )
    input_model: ClassVar[type[BaseModel]] = ItineraryInput
    timeout_seconds: ClassVar[float] = 4.0

    async def _run(self, input_data: ItineraryInput) -> dict[str, Any]:
        if input_data.action == "modify" and input_data.existing_itinerary:
            return self._modify_itinerary(input_data)
        
        return self._create_itinerary(input_data)

    def _create_itinerary(self, input_data: ItineraryInput) -> dict[str, Any]:
        dest = (input_data.destination or "Tokyo").title()
        days_count = input_data.total_days
        budget = input_data.total_budget
        curr = input_data.currency.upper()
        
        day_cost = round(budget / days_count, 2)
        interests = input_data.interests or ["Culture", "Dining", "Sightseeing"]

        days = []
        for d in range(1, days_count + 1):
            if d == 1:
                theme = f"Arrival & Historic Heart of {dest}"
                m_title = f"{dest} Historic Landmark & Central Plaza"
                m_desc = f"Orientation walk and exploration of {dest}'s iconic central heritage landmark."
                m_cost = 15.0
                a_title = f"Local Flavor Tasting Lunch & Market"
                a_desc = f"Sample renowned local specialties at the vibrant central food market."
                a_cost = 30.0
                e_title = f"Sunset Vista & Welcome Dinner"
                e_desc = f"Panoramic rooftop views of {dest} followed by an authentic dinner."
                e_cost = 45.0
            elif d == 2:
                theme = f"Art, Modern Architecture & Vibrant Districts"
                m_title = f"{dest} Contemporary Arts Museum"
                m_desc = f"Explore curated modern art exhibitions and architectural highlights."
                m_cost = 20.0
                a_title = f"Artisan Coffee & Boutique Quarter Walk"
                a_desc = f"Leisurely stroll through charming boutique lanes and specialty cafes."
                a_cost = 25.0
                e_title = f"Traditional Dining Experience"
                e_desc = f"Multi-course culinary journey at a highly-rated local bistro."
                e_cost = 50.0
            elif d == 3:
                theme = f"Scenic Day Excursion & Nature Retreat"
                m_title = f"Scenic Nature Trail & Botanical Garden"
                m_desc = f"Morning excursion into lush greenery and picturesque viewpoints."
                m_cost = 10.0
                a_title = f"Riverside Picnic & Historic Village"
                a_desc = f"Relaxing lunch along the scenic riverbank followed by village crafts."
                a_cost = 25.0
                e_title = f"Night Market Discovery"
                e_desc = f"Lively evening stroll through street stalls with souvenir shopping."
                e_cost = 30.0
            else:
                theme = f"Hidden Gems & Local Culture - Day {d}"
                m_title = f"Neighborhood Discovery Walk in {dest}"
                m_desc = f"Off-the-beaten-path exploration of local craft studios and courtyards."
                m_cost = 15.0
                a_title = f"Regional Cuisine Masterclass / Tasting"
                a_desc = f"Interactive food sampling and culinary exploration."
                a_cost = 35.0
                e_title = f"Farewell Evening Promenade"
                e_desc = f"Reflective evening walk along illuminated plazas with dessert."
                e_cost = 35.0

            activities = [
                {
                    "id": str(uuid.uuid4()),
                    "time_slot": "Morning",
                    "start_time": "09:00 AM",
                    "title": m_title,
                    "description": m_desc,
                    "duration_minutes": 120,
                    "estimated_cost": m_cost,
                    "category": "attraction",
                    "location_name": f"Central {dest}",
                    "latitude": 35.6762,
                    "longitude": 139.6503,
                    "weather_suitable": "Indoor / Outdoor",
                    "sort_order": 1,
                },
                {
                    "id": str(uuid.uuid4()),
                    "time_slot": "Afternoon",
                    "start_time": "01:00 PM",
                    "title": a_title,
                    "description": a_desc,
                    "duration_minutes": 90,
                    "estimated_cost": a_cost,
                    "category": "dining",
                    "location_name": f"{dest} District",
                    "latitude": 35.6895,
                    "longitude": 139.6917,
                    "weather_suitable": "Indoor",
                    "sort_order": 2,
                },
                {
                    "id": str(uuid.uuid4()),
                    "time_slot": "Evening",
                    "start_time": "06:30 PM",
                    "title": e_title,
                    "description": e_desc,
                    "duration_minutes": 120,
                    "estimated_cost": e_cost,
                    "category": "dining",
                    "location_name": f"{dest} Riverside",
                    "latitude": 35.6580,
                    "longitude": 139.7514,
                    "weather_suitable": "Outdoor",
                    "sort_order": 3,
                },
            ]

            days.append({
                "day_number": d,
                "theme": theme,
                "weather_summary": "☀️ 22°C Clear & Pleasant",
                "day_estimated_cost": sum(a["estimated_cost"] for a in activities),
                "activities": activities,
            })

        breakdown = {
            "accommodation": round(budget * 0.40, 2),
            "flights_and_transit": round(budget * 0.30, 2),
            "dining_and_food": round(budget * 0.18, 2),
            "activities_and_tickets": round(budget * 0.12, 2),
            "emergency_buffer": 0.0,
            "total": budget,
        }

        return {
            "trip_id": str(uuid.uuid4()),
            "destination": dest,
            "total_days": days_count,
            "currency": curr,
            "total_estimated_cost": budget,
            "version": 1,
            "budget_breakdown": breakdown,
            "days": days,
            "notes": f"Curated {days_count}-day itinerary for {dest} emphasizing {', '.join(interests)}.",
        }

    def _modify_itinerary(self, input_data: ItineraryInput) -> dict[str, Any]:
        """
        Surgically patches the targeted day and activities while preserving all other days.
        """
        itin = copy.deepcopy(input_data.existing_itinerary or {})
        target_day = input_data.target_day or 1
        mod_type = input_data.modification_type or "replace_activity"
        slot = input_data.slot or "Afternoon"

        days = itin.get("days", [])
        modified_day_obj = None

        for day in days:
            if day.get("day_number") == target_day:
                modified_day_obj = day
                break

        if modified_day_obj is None and days:
            modified_day_obj = days[0]

        if modified_day_obj:
            activities = modified_day_obj.get("activities", [])
            new_title = input_data.activity_title or "Updated Custom Activity"
            new_desc = input_data.activity_description or f"Customized activity in {slot.lower()} slot."
            new_cost = input_data.activity_cost if input_data.activity_cost is not None else 25.0
            new_cat = input_data.activity_category or "leisure"

            if mod_type == "add_activity":
                activities.append({
                    "id": str(uuid.uuid4()),
                    "time_slot": slot,
                    "start_time": "04:00 PM" if slot == "Afternoon" else "11:00 AM",
                    "title": new_title,
                    "description": new_desc,
                    "duration_minutes": 60,
                    "estimated_cost": new_cost,
                    "category": new_cat,
                    "location_name": f"{itin.get('destination', 'City')} Center",
                    "latitude": 35.6800,
                    "longitude": 139.7000,
                    "weather_suitable": "Indoor / Outdoor",
                    "sort_order": len(activities) + 1,
                    "is_recently_modified": True,
                })
            elif mod_type == "remove_activity":
                for idx, a in enumerate(activities):
                    if a.get("time_slot", "").lower() == slot.lower():
                        activities.pop(idx)
                        break
            else:  # replace_activity or modify
                found = False
                for a in activities:
                    if a.get("time_slot", "").lower() == slot.lower():
                        a["title"] = new_title
                        a["description"] = new_desc
                        a["estimated_cost"] = new_cost
                        a["category"] = new_cat
                        a["is_recently_modified"] = True
                        found = True
                        break
                if not found and activities:
                    activities[0]["title"] = new_title
                    activities[0]["description"] = new_desc
                    activities[0]["estimated_cost"] = new_cost
                    activities[0]["is_recently_modified"] = True

            # Recalculate day cost
            modified_day_obj["day_estimated_cost"] = sum(float(a.get("estimated_cost", 0.0)) for a in activities)
            modified_day_obj["activities"] = activities

        # Increment itinerary version
        current_version = itin.get("version", 1)
        itin["version"] = current_version + 1
        itin["last_modified_day"] = target_day

        return itin
