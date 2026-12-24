import pytest
from backend.app.agents.providers.base import LLMMessage, LLMResponse, ProviderStatus
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.agents.providers.openai import OpenAIProvider
from backend.app.agents.providers.gemini import GeminiProvider
from backend.app.agents.providers.factory import get_llm_provider
from backend.app.core.config import Settings
from pydantic import BaseModel


class SampleSchema(BaseModel):
    destination: str
    days: int


@pytest.mark.asyncio
async def test_mock_llm_provider_generate_text():
    provider = MockLLMProvider()
    messages = [
        LLMMessage(role="system", content="You are a travel assistant."),
        LLMMessage(role="user", content="Tell me about Tokyo"),
    ]
    response = await provider.generate_text(messages)
    assert isinstance(response, LLMResponse)
    assert "Tokyo" in response.content
    assert response.spoken_text is not None
    assert response.finish_reason == "stop"


@pytest.mark.asyncio
async def test_mock_llm_provider_generate_structured():
    provider = MockLLMProvider()
    messages = [LLMMessage(role="user", content="Plan trip")]
    structured = await provider.generate_structured(messages, SampleSchema)
    assert isinstance(structured, SampleSchema)
    assert structured.destination is not None
    assert structured.days >= 1


@pytest.mark.asyncio
async def test_mock_llm_provider_tools():
    provider = MockLLMProvider()
    messages = [LLMMessage(role="user", content="Check the weather in Tokyo")]
    response = await provider.chat_with_tools(messages)
    assert response.finish_reason == "tool_calls"
    assert len(response.tool_calls) > 0
    assert response.tool_calls[0].name == "weather_tool"


@pytest.mark.asyncio
async def test_mock_llm_provider_health():
    provider = MockLLMProvider()
    status = await provider.check_health()
    assert isinstance(status, ProviderStatus)
    assert status.is_healthy is True
    assert status.provider_name == "MockLLMProvider"


def test_provider_factory():
    # Test mock selection
    p_mock = get_llm_provider("mock")
    assert isinstance(p_mock, MockLLMProvider)

    # Test openai configuration
    custom_cfg = Settings(
        LLM_PROVIDER="openai",
        OPENAI_API_KEY="sk-test-key",
        OPENAI_MODEL="gpt-4o-mini",
    )
    p_openai = get_llm_provider("openai", custom_settings=custom_cfg)
    assert isinstance(p_openai, OpenAIProvider)
    assert p_openai.model == "gpt-4o-mini"

    # Test gemini configuration
    gemini_cfg = Settings(
        LLM_PROVIDER="gemini",
        GEMINI_API_KEY="sk-test-gemini-key",
        GEMINI_MODEL="gemini-1.5-flash",
    )
    p_gemini = get_llm_provider("gemini", custom_settings=gemini_cfg)
    assert isinstance(p_gemini, GeminiProvider)

    # Test unknown provider fallback
    p_unknown = get_llm_provider("non_existent_provider")
    assert isinstance(p_unknown, MockLLMProvider)
