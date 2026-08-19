import datetime
from typing import List, Optional
from pydantic import BaseModel, Field
from backend.app.schemas.itinerary import ItinerarySchema


class TripBase(BaseModel):
    title: str = Field(..., description="Trip title")
    destination: str = Field(..., description="Destination city/region")
    origin: Optional[str] = Field(default=None, description="Origin city/airport")
    start_date: Optional[datetime.date] = Field(default=None, description="Trip start date")
    end_date: Optional[datetime.date] = Field(default=None, description="Trip end date")
    traveler_count: int = Field(default=1, ge=1, le=50, description="Number of travelers")
    total_budget: Optional[float] = Field(default=None, ge=0, description="Target total budget")
    currency: str = Field(default="USD", description="Currency code (USD, EUR, etc.)")


class TripCreate(TripBase):
    user_id: Optional[str] = Field(default=None, description="Owner user ID")


class TripUpdate(BaseModel):
    title: Optional[str] = None
    destination: Optional[str] = None
    origin: Optional[str] = None
    start_date: Optional[datetime.date] = None
    end_date: Optional[datetime.date] = None
    traveler_count: Optional[int] = None
    total_budget: Optional[float] = None
    currency: Optional[str] = None
    status: Optional[str] = None


class TripRead(TripBase):
    id: str
    user_id: Optional[str] = None
    status: str = "planning"
    created_at: datetime.datetime
    updated_at: datetime.datetime
    active_itinerary: Optional[ItinerarySchema] = None

    class Config:
        from_attributes = True
