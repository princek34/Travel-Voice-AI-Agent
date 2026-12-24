import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_auth_registration_and_otp(client: AsyncClient):
    # 1. Register user
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Traveler",
            "email": "test.traveler@example.com",
            "password": "securepassword123",
            "home_city": "Mumbai",
            "home_currency": "INR",
            "travel_style": "balanced",
        },
    )
    assert reg_res.status_code == 200
    data = reg_res.json()
    assert data["success"] is True
    assert "dev_otp" in data
    otp = data["dev_otp"]

    # 2. Verify OTP
    ver_res = await client.post(
        "/api/v1/auth/verify-otp",
        json={
            "email": "test.traveler@example.com",
            "otp_code": otp,
        },
    )
    assert ver_res.status_code == 200
    ver_data = ver_res.json()
    assert ver_data["success"] is True
    assert ver_data["user"]["is_verified"] is True

    # 3. Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "test.traveler@example.com",
            "password": "securepassword123",
        },
    )
    assert login_res.status_code == 200
    assert login_res.json()["success"] is True


@pytest.mark.asyncio
async def test_auth_duplicate_register_rejected_and_wrong_password_blocked(client: AsyncClient):
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Alice Traveler",
            "email": "alice@example.com",
            "password": "originalpassword",
        },
    )
    assert reg_res.status_code == 200

    # Duplicate registration must not overwrite account
    dup_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Attacker",
            "email": "alice@example.com",
            "password": "attackerpassword",
        },
    )
    assert dup_res.status_code == 409

    # Original password still works, attacker password fails
    bad_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "attackerpassword"},
    )
    assert bad_login.status_code == 401

    good_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "originalpassword"},
    )
    assert good_login.status_code == 200


@pytest.mark.asyncio
async def test_auth_otp_only_account_cannot_login_with_password(client: AsyncClient):
    otp_res = await client.post("/api/v1/auth/send-otp", json={"email": "otp.only@example.com"})
    assert otp_res.status_code == 200
    otp = otp_res.json()["dev_otp"]

    bad_pwd = await client.post(
        "/api/v1/auth/login",
        json={"email": "otp.only@example.com", "password": "any-random-password"},
    )
    assert bad_pwd.status_code == 401

    ok_otp = await client.post(
        "/api/v1/auth/login",
        json={"email": "otp.only@example.com", "otp_code": otp},
    )
    assert ok_otp.status_code == 200

    # Reusing consumed OTP must fail
    replay_otp = await client.post(
        "/api/v1/auth/login",
        json={"email": "otp.only@example.com", "otp_code": otp},
    )
    assert replay_otp.status_code == 400
