import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserPreferencesBase(BaseModel):
    home_currency: str = Field(default="USD", description="Default currency")
    default_origin: Optional[str] = Field(default=None, description="Default home airport/city")
    travel_style: str = Field(default="balanced", description="luxury | budget | adventure | relaxed | balanced")
    dietary_restrictions: Optional[str] = Field(default=None, description="Dietary restrictions (vegan, halal, gluten-free)")
    preferences_json: dict = Field(default_factory=dict, description="Additional arbitrary user preferences")


class UserPreferencesRead(UserPreferencesBase):
    id: str
    user_id: str
    updated_at: datetime.datetime

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    is_guest: bool = False
    preferences: Optional[UserPreferencesBase] = None


class UserRead(BaseModel):
    id: str
    email: Optional[str] = None
    full_name: Optional[str] = None
    is_guest: bool = False
    created_at: datetime.datetime
    preferences: Optional[UserPreferencesRead] = None

    class Config:
        from_attributes = True
