import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_root_endpoint(client: AsyncClient):
    response = await client.get("/")
    assert response.status_code == 200
    if "application/json" in response.headers.get("content-type", ""):
        data = response.json()
        assert data["status"] == "operational"
        assert "app" in data
    else:
        assert "Voyager AI" in response.text


@pytest.mark.asyncio
async def test_pwa_manifest_and_assets_served_when_built(client: AsyncClient):
    for path in ("/manifest.webmanifest", "/sw.js", "/compass.svg", "/icon-192.png", "/icon-512.png"):
        res = await client.get(path)
        assert res.status_code == 200, f"Expected 200 for {path}, got {res.status_code}"


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"
    assert "llm_provider" in data
    assert "timestamp" in data


@pytest.mark.asyncio
async def test_database_ping_endpoint(client: AsyncClient):
    response = await client.get("/api/v1/health/db")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert data["ping_result"] == 1
    assert "latency_ms" in data
