import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserPreferencesBase(BaseModel):
    home_currency: str = Field(default="USD", description="Default currency")
    default_origin: Optional[str] = Field(default=None, description="Default home airport/city")
    travel_style: str = Field(default="balanced", description="luxury | budget | adventure | relaxed | balanced")
    dietary_restrictions: Optional[str] = Field(default=None, description="Dietary restrictions (vegan, halal, gluten-free)")
    preferences_json: dict = Field(default_factory=dict, description="Additional arbitrary user preferences")


class UserPreferencesRead(UserPreferencesBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    updated_at: datetime.datetime


class UserCreate(BaseModel):
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    full_name: Optional[str] = None
    password: Optional[str] = None
    avatar_url: Optional[str] = None
    home_city: Optional[str] = "New Delhi"
    is_guest: bool = False
    preferences: Optional[UserPreferencesBase] = None


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, description="User's full name")
    email: EmailStr = Field(..., description="User's email address")
    phone_number: Optional[str] = Field(default=None, description="Optional phone number")
    password: str = Field(..., min_length=6, description="Password (min 6 chars)")
    home_city: Optional[str] = Field(default="New Delhi", description="Home base city")
    home_currency: Optional[str] = Field(default="INR", description="Preferred currency code")
    travel_style: Optional[str] = Field(default="balanced", description="Preferred travel pace")
    avatar_url: Optional[str] = Field(default=None, description="Profile picture URL or Base64 data")


class SendOTPRequest(BaseModel):
    email: EmailStr = Field(..., description="Email address to receive OTP")


class VerifyOTPRequest(BaseModel):
    email: EmailStr = Field(..., description="User email")
    otp_code: str = Field(..., min_length=4, max_length=10, description="OTP code received")


class LoginRequest(BaseModel):
    email: EmailStr = Field(..., description="User email")
    password: Optional[str] = Field(default=None, description="User password (if password login)")
    otp_code: Optional[str] = Field(default=None, description="OTP code (if OTP login)")


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    avatar_url: Optional[str] = None
    home_city: Optional[str] = None
    home_currency: Optional[str] = None
    travel_style: Optional[str] = None
    dietary_restrictions: Optional[str] = None


class AvatarUploadRequest(BaseModel):
    avatar_base64: str = Field(..., description="Base64 encoded profile image data")


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: Optional[str] = None
    phone_number: Optional[str] = None
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    home_city: Optional[str] = None
    is_verified: bool = False
    is_guest: bool = False
    created_at: datetime.datetime
    preferences: Optional[UserPreferencesRead] = None


class AuthResponse(BaseModel):
    success: bool
    message: str
    token: Optional[str] = None
    user: Optional[UserRead] = None
    dev_otp: Optional[str] = Field(default=None, description="Development mode OTP for quick testing")
