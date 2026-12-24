import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ActivitySchema(BaseModel):
    """
    Schema for an individual itinerary activity or event.
    """
    id: Optional[str] = Field(default=None, description="Activity unique ID if saved")
    time_slot: str = Field(default="Morning", description="Morning | Afternoon | Evening | Night")
    start_time: Optional[str] = Field(default=None, description="e.g. 09:30 AM")
    title: str = Field(..., description="Activity title")
    description: Optional[str] = Field(default=None, description="Detailed description")
    location_name: Optional[str] = Field(default=None, description="Name of location/venue")
    latitude: Optional[float] = Field(default=None, description="Geo latitude")
    longitude: Optional[float] = Field(default=None, description="Geo longitude")
    duration_minutes: Optional[int] = Field(default=60, description="Duration in minutes")
    estimated_cost: Optional[float] = Field(default=0.0, description="Estimated cost in trip currency")
    category: str = Field(default="attraction", description="attraction | dining | cafe | transit | lodging | leisure")
    is_indoor: Optional[bool] = Field(default=False, description="Whether activity is indoors")
    sort_order: int = Field(default=0, description="Ordering index within the day")
    image_url: Optional[str] = Field(default=None, description="Verified location-matched photo URL")
    image_source: Optional[str] = Field(default=None, description="Image source: unsplash | pexels | wikimedia_commons | none")
    image_attribution: Optional[str] = Field(default=None, description="Photo credit/attribution")
    image_verified: Optional[bool] = Field(default=None, description="True if matched to actual location via image API")
    source_url: Optional[str] = Field(default=None, description="Verifiable reference URL for this place")


class DaySchema(BaseModel):
    """
    Schema for a single day within an itinerary.
    """
    id: Optional[str] = Field(default=None, description="Day unique ID if saved")
    day_number: int = Field(..., description="Day number (1-indexed)")
    date: Optional[datetime.date] = Field(default=None, description="Calendar date of the day")
    theme: str = Field(..., description="Theme/headline for the day")
    weather_summary: Optional[str] = Field(default=None, description="Forecast summary (e.g. ☀️ 22°C Clear)")
    day_estimated_cost: Optional[float] = Field(default=0.0, description="Total estimated cost for this day")
    activities: List[ActivitySchema] = Field(default_factory=list, description="Ordered list of activities")


class BudgetBreakdownSchema(BaseModel):
    """
    Categorized budget allocation estimate.
    """
    accommodation: float = Field(default=0.0, description="Estimated lodging cost")
    flights_and_transit: float = Field(default=0.0, description="Flights, trains, and local transit")
    dining_and_food: float = Field(default=0.0, description="Meals and snacks")
    activities_and_tickets: float = Field(default=0.0, description="Admissions and tours")
    emergency_buffer: float = Field(default=0.0, description="Safety reserve buffer")
    total: float = Field(default=0.0, description="Cumulative total estimate")


class ItinerarySchema(BaseModel):
    """
    Full multi-day structured itinerary schema.
    """
    id: Optional[str] = Field(default=None, description="Itinerary ID")
    trip_id: Optional[str] = Field(default=None, description="Associated trip ID")
    version: int = Field(default=1, description="Version number")
    destination: str = Field(..., description="Primary destination")
    total_days: int = Field(..., description="Number of days in itinerary")
    currency: str = Field(default="USD", description="Currency symbol/code")
    total_estimated_cost: float = Field(default=0.0, description="Total estimated trip cost")
    budget_breakdown: Optional[BudgetBreakdownSchema] = Field(default=None, description="Budget breakdown")
    days: List[DaySchema] = Field(default_factory=list, description="Day-by-day plan")
    notes: Optional[str] = Field(default=None, description="General tips, seasonal advice, or warnings")
    image_url: Optional[str] = Field(default=None, description="Verified destination hero image URL")
    image_source: Optional[str] = Field(default=None, description="Hero image provider source")
    image_attribution: Optional[str] = Field(default=None, description="Hero image attribution")
    image_verified: Optional[bool] = Field(default=None, description="True if hero image verified via image API")
    top_landmarks: List[Dict[str, Any]] = Field(default_factory=list, description="Most famous sights and cultural highlights with verified images")
    verification_status: Optional[str] = Field(default=None, description="live_verified | mixed | reference_estimate")
    data_sources: List[Dict[str, Any]] = Field(default_factory=list, description="Provenance metadata for tools used")
    last_updated: Optional[str] = Field(default=None, description="UTC ISO timestamp of last generation")


class ItineraryDeltaPatch(BaseModel):
    """
    Surgical delta update instruction to modify an existing itinerary.
    """
    target_day: int = Field(..., description="Target day number to modify (1-indexed)")
    action: str = Field(..., description="replace_activity | add_activity | remove_activity | update_day_theme")
    activity_index: Optional[int] = Field(default=None, description="Index of activity to modify/remove")
    new_activity: Optional[ActivitySchema] = Field(default=None, description="New activity object to insert/replace")
    new_theme: Optional[str] = Field(default=None, description="Updated day theme if applicable")
