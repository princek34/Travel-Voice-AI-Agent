import json
import pytest
from httpx import AsyncClient

from backend.app.agents.intent import IntentClassificationResult, TravelIntent
from backend.app.agents.orchestrator import AgentOrchestrator
from backend.app.agents.providers.mock import MockLLMProvider


@pytest.mark.asyncio
async def test_chat_status_endpoint_reports_provider_without_leaking_keys(client: AsyncClient):
    res = await client.get("/api/v1/chat/status")
    assert res.status_code == 200
    body = res.json()
    assert "provider_name" in body
    assert "model_name" in body
    assert isinstance(body["is_live_llm"], bool)
    assert isinstance(body["keys_configured"], dict)
    assert "gemini" in body["keys_configured"]
    assert isinstance(body["keys_configured"]["gemini"], bool)
    assert body["max_history_turns"] >= 20


@pytest.mark.asyncio
async def test_conversation_history_crud_and_autotitle(client: AsyncClient):
    turn1 = await client.post(
        "/api/v1/chat/message",
        json={"message": "Plan a peaceful 2 day trip to Rishikesh for my parents"},
    )
    assert turn1.status_code == 200
    conv_id = turn1.json()["conversation_id"]

    # List conversations
    lst = await client.get("/api/v1/chat/conversations")
    assert lst.status_code == 200
    found = next((c for c in lst.json() if c["id"] == conv_id), None)
    assert found is not None
    assert "Rishikesh" in found["title"]
    assert found["message_count"] == 2

    # Get detail with full history
    detail = await client.get(f"/api/v1/chat/conversations/{conv_id}")
    assert detail.status_code == 200
    msgs = detail.json()["messages"]
    assert len(msgs) == 2
    assert msgs[0]["role"] == "user"
    assert msgs[1]["role"] == "assistant"

    # Delete conversation
    dele = await client.delete(f"/api/v1/chat/conversations/{conv_id}")
    assert dele.status_code == 204
    missing = await client.get(f"/api/v1/chat/conversations/{conv_id}")
    assert missing.status_code == 404


@pytest.mark.asyncio
async def test_orchestrator_stream_emits_deltas_and_final():
    orch = AgentOrchestrator(provider=MockLLMProvider())
    from backend.app.schemas.conversation import ChatTurnRequest

    events = []
    async for ev in orch.process_turn_stream(ChatTurnRequest(message="Tell me about Kyoto")):
        events.append(ev)

    types = [e["type"] for e in events]
    assert "assistant_stream_start" in types
    assert "assistant_stream_delta" in types
    assert types[-1] == "final"
    streamed = "".join(e["delta"] for e in events if e["type"] == "assistant_stream_delta")
    assert len(streamed) > 0
    assert events[-1]["response"].visual_content == streamed.strip()


@pytest.mark.asyncio
async def test_sse_stream_endpoint_returns_valid_events(client: AsyncClient, monkeypatch):
    from backend.app.api.v1.endpoints import chat as chat_ep
    from backend.tests.conftest import TestSessionLocal

    monkeypatch.setattr(chat_ep, "async_session_factory", TestSessionLocal)

    res = await client.post(
        "/api/v1/chat/stream",
        json={"message": "Hello, what can you help me with?"},
    )
    assert res.status_code == 200
    assert "text/event-stream" in res.headers.get("content-type", "")

    parsed = []
    for line in res.text.splitlines():
        if line.startswith("data:"):
            parsed.append(json.loads(line[5:].strip()))
    ev_types = [e["type"] for e in parsed]
    assert "assistant_stream_start" in ev_types
    assert "assistant_stream_delta" in ev_types
    assert "final" in ev_types


def test_live_llm_spoken_summary_prefers_actual_reply():
    orch = AgentOrchestrator(provider=MockLLMProvider())
    intent_res = IntentClassificationResult(
        intent=TravelIntent.GENERAL_TRAVEL_QUERY,
        raw_query="Compare JR Pass vs single tickets",
    )
    summary = orch._derive_spoken_summary(
        "**For a 10-day Tokyo-Kyoto loop**, single Shinkansen tickets are usually cheaper than a JR Pass.",
        intent_res,
        prefer_visual=True,
    )
    assert "shinkansen" in summary.lower()
    assert "welcome to voyager" not in summary.lower()
