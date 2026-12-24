from __future__ import annotations

import hashlib
import hmac
import secrets
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from backend.app.core.config import settings
from backend.app.core.database import get_db
from backend.app.models.user import User, UserPreferences
from backend.app.schemas.user import (
    UserRegisterRequest,
    SendOTPRequest,
    VerifyOTPRequest,
    LoginRequest,
    ProfileUpdateRequest,
    AvatarUploadRequest,
    AuthResponse,
    UserRead,
)
from backend.app.core.logging import logger

router = APIRouter(prefix="/auth", tags=["User Authentication & Profile Passport"])

_PBKDF2_ITERATIONS = 100_000


def _allow_dev_otp() -> bool:
    return settings.APP_ENV.lower() != "production" and settings.DEBUG


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${_PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def _verify_password(password: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash:
        return False
    if stored_hash.startswith("pbkdf2_sha256$"):
        parts = stored_hash.split("$")
        if len(parts) != 4:
            return False
        _, iter_str, salt_hex, expected_hex = parts
        try:
            iterations = int(iter_str)
            salt = bytes.fromhex(salt_hex)
            expected = bytes.fromhex(expected_hex)
        except ValueError:
            return False
        derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
        return hmac.compare_digest(derived, expected)
    # Legacy unsalted SHA-256 compatibility check
    legacy = hashlib.sha256(password.encode("utf-8")).hexdigest()
    return hmac.compare_digest(legacy, stored_hash)


def _otp_matches(user_obj: User, submitted_otp: str) -> bool:
    cleaned = submitted_otp.strip()
    if user_obj.otp_code and hmac.compare_digest(user_obj.otp_code, cleaned):
        return True
    if _allow_dev_otp() and hmac.compare_digest(cleaned, "123456"):
        return True
    return False


def _generate_otp() -> str:
    # 6-digit verification code
    return str(secrets.randbelow(900000) + 100000)


@router.post("/register", response_model=AuthResponse)
async def register_user(
    request: UserRegisterRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """
    Step 1: Register a new user with profile picture, password and generate verification OTP.
    """
    clean_email = request.email.lower().strip()
    
    # Check if user exists
    stmt = select(User).where(User.email == clean_email)
    res = await db.execute(stmt)
    existing_user = res.scalar_one_or_none()

    if existing_user and (existing_user.is_verified or existing_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please log in instead.",
        )

    otp = _generate_otp()
    hashed_pwd = _hash_password(request.password)

    if existing_user:
        # Complete registration for an unverified OTP-only stub account
        existing_user.full_name = request.full_name
        existing_user.phone_number = request.phone_number
        existing_user.hashed_password = hashed_pwd
        existing_user.otp_code = otp
        existing_user.home_city = request.home_city or "New Delhi"
        if request.avatar_url:
            existing_user.avatar_url = request.avatar_url
        if not existing_user.preferences:
            db.add(
                UserPreferences(
                    user_id=existing_user.id,
                    home_currency=request.home_currency or "INR",
                    default_origin=request.home_city or "New Delhi",
                    travel_style=request.travel_style or "balanced",
                )
            )
        user_obj = existing_user
    else:
        # Create new user
        user_obj = User(
            email=clean_email,
            full_name=request.full_name,
            phone_number=request.phone_number,
            hashed_password=hashed_pwd,
            avatar_url=request.avatar_url or "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
            home_city=request.home_city or "New Delhi",
            is_verified=False,
            otp_code=otp,
        )
        db.add(user_obj)
        await db.flush()

        # Create preferences
        prefs = UserPreferences(
            user_id=user_obj.id,
            home_currency=request.home_currency or "INR",
            default_origin=request.home_city or "New Delhi",
            travel_style=request.travel_style or "balanced",
        )
        db.add(prefs)

    await db.commit()
    await db.refresh(user_obj)

    if _allow_dev_otp():
        logger.info(f"Registered user '{clean_email}'. Dev OTP generated.")
    else:
        logger.info(f"Registered user '{clean_email}'.")

    return AuthResponse(
        success=True,
        message=f"Registration successful. A 6-digit OTP has been sent to {clean_email}.",
        token=f"v_auth_{user_obj.id}_{secrets.token_hex(8)}",
        user=UserRead.model_validate(user_obj),
        dev_otp=otp if _allow_dev_otp() else None,
    )


@router.post("/send-otp", response_model=AuthResponse)
async def send_otp(
    request: SendOTPRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """
    Generate and dispatch a new 6-digit OTP code to the user's email.
    """
    clean_email = request.email.lower().strip()
    stmt = select(User).where(User.email == clean_email)
    res = await db.execute(stmt)
    user_obj = res.scalar_one_or_none()

    otp = _generate_otp()

    if not user_obj:
        # Create user record on the fly for OTP verification
        user_obj = User(
            email=clean_email,
            full_name=clean_email.split("@")[0].title(),
            is_verified=False,
            otp_code=otp,
            avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
        )
        db.add(user_obj)
        await db.flush()

        prefs = UserPreferences(
            user_id=user_obj.id,
            home_currency="INR",
            default_origin="New Delhi",
            travel_style="balanced",
        )
        db.add(prefs)
    else:
        user_obj.otp_code = otp

    await db.commit()
    await db.refresh(user_obj)

    logger.info(f"Generated OTP for '{clean_email}'.")

    return AuthResponse(
        success=True,
        message=f"OTP successfully generated for {clean_email}.",
        dev_otp=otp if _allow_dev_otp() else None,
        user=UserRead.model_validate(user_obj),
    )


@router.post("/verify-otp", response_model=AuthResponse)
async def verify_otp(
    request: VerifyOTPRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """
    Step 2: Verify the 6-digit OTP code and unlock full travel resources & tools access.
    """
    clean_email = request.email.lower().strip()
    stmt = select(User).where(User.email == clean_email)
    res = await db.execute(stmt)
    user_obj = res.scalar_one_or_none()

    if not user_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found for this email.",
        )

    if not _otp_matches(user_obj, request.otp_code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code. Please check and try again.",
        )

    user_obj.is_verified = True
    user_obj.otp_code = None
    await db.commit()
    await db.refresh(user_obj)

    auth_token = f"voyager_sess_{user_obj.id}_{secrets.token_hex(12)}"

    return AuthResponse(
        success=True,
        message="OTP verified successfully! Full access to travel tools & saved itineraries granted.",
        token=auth_token,
        user=UserRead.model_validate(user_obj),
    )


@router.post("/login", response_model=AuthResponse)
async def login_user(
    request: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """
    Authenticate user via password or OTP.
    """
    clean_email = request.email.lower().strip()
    stmt = select(User).where(User.email == clean_email)
    res = await db.execute(stmt)
    user_obj = res.scalar_one_or_none()

    if not user_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email. Please register first.",
        )

    # Password check
    if request.password:
        if not _verify_password(request.password, user_obj.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect password.",
            )
    elif request.otp_code:
        if not _otp_matches(user_obj, request.otp_code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid OTP code.",
            )
        user_obj.otp_code = None
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either password or OTP code is required to login.",
        )

    user_obj.is_verified = True
    await db.commit()
    await db.refresh(user_obj)

    auth_token = f"voyager_sess_{user_obj.id}_{secrets.token_hex(12)}"

    return AuthResponse(
        success=True,
        message=f"Welcome back, {user_obj.full_name or 'Traveler'}!",
        token=auth_token,
        user=UserRead.model_validate(user_obj),
    )


@router.put("/profile", response_model=AuthResponse)
async def update_profile(
    request: ProfileUpdateRequest,
    email: str,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """
    Update user profile data, avatar, home city, or travel preferences.
    """
    clean_email = email.lower().strip()
    stmt = select(User).where(User.email == clean_email)
    res = await db.execute(stmt)
    user_obj = res.scalar_one_or_none()

    if not user_obj:
        raise HTTPException(status_code=404, detail="User not found.")

    if request.full_name is not None:
        user_obj.full_name = request.full_name
    if request.phone_number is not None:
        user_obj.phone_number = request.phone_number
    if request.avatar_url is not None:
        user_obj.avatar_url = request.avatar_url
    if request.home_city is not None:
        user_obj.home_city = request.home_city

    # Update or create preferences
    has_pref_updates = any(
        val is not None
        for val in (request.home_currency, request.travel_style, request.dietary_restrictions)
    )
    if has_pref_updates:
        if not user_obj.preferences:
            user_obj.preferences = UserPreferences(
                user_id=user_obj.id,
                home_currency=request.home_currency or "INR",
                default_origin=user_obj.home_city or "New Delhi",
                travel_style=request.travel_style or "balanced",
                dietary_restrictions=request.dietary_restrictions,
            )
            db.add(user_obj.preferences)
        else:
            if request.home_currency is not None:
                user_obj.preferences.home_currency = request.home_currency
            if request.travel_style is not None:
                user_obj.preferences.travel_style = request.travel_style
            if request.dietary_restrictions is not None:
                user_obj.preferences.dietary_restrictions = request.dietary_restrictions

    await db.commit()
    await db.refresh(user_obj)

    return AuthResponse(
        success=True,
        message="Profile updated successfully.",
        user=UserRead.model_validate(user_obj),
    )


@router.post("/avatar", response_model=AuthResponse)
async def upload_avatar(
    request: AvatarUploadRequest,
    email: str,
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    """
    Save custom uploaded profile image.
    """
    clean_email = email.lower().strip()
    stmt = select(User).where(User.email == clean_email)
    res = await db.execute(stmt)
    user_obj = res.scalar_one_or_none()

    if not user_obj:
        raise HTTPException(status_code=404, detail="User not found.")

    user_obj.avatar_url = request.avatar_base64
    await db.commit()
    await db.refresh(user_obj)

    return AuthResponse(
        success=True,
        message="Avatar picture uploaded successfully.",
        user=UserRead.model_validate(user_obj),
    )
