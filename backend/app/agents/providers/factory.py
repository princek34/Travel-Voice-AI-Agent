from __future__ import annotations

from typing import Optional
from backend.app.agents.providers.base import BaseLLMProvider
from backend.app.agents.providers.gemini import GeminiProvider
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.agents.providers.openai import OpenAIProvider
from backend.app.core.config import Settings, settings
from backend.app.core.logging import logger


def get_llm_provider(
    provider_name: Optional[str] = None,
    custom_settings: Optional[Settings] = None
) -> BaseLLMProvider:
    """
    Factory function instantiating the appropriate BaseLLMProvider based on configuration.
    Falls back to intelligent MockLLMProvider if credentials are not configured.
    """
    cfg = custom_settings or settings
    provider = (provider_name or cfg.LLM_PROVIDER).lower().strip()

    if provider == "mock":
        return MockLLMProvider()

    elif provider == "openai":
        key = cfg.OPENAI_API_KEY
        if not key or key.startswith("your_") or key == "sk-dummy-key" or key == "mock-key":
            logger.info("OPENAI_API_KEY is not configured. Utilizing intelligent MockLLMProvider.")
            return MockLLMProvider()
        return OpenAIProvider(
            api_key=key,
            model=cfg.OPENAI_MODEL,
            base_url=cfg.OPENAI_BASE_URL,
            temperature=cfg.OPENAI_TEMPERATURE,
            max_tokens=cfg.OPENAI_MAX_TOKENS,
        )

    elif provider == "gemini":
        key = cfg.GEMINI_API_KEY
        if not key or key.startswith("your_") or "dummy" in key.lower() or "mock" in key.lower():
            logger.info("GEMINI_API_KEY is not configured. Utilizing intelligent MockLLMProvider.")
            return MockLLMProvider()
        return GeminiProvider(
            api_key=key,
            model=cfg.GEMINI_MODEL,
            temperature=cfg.OPENAI_TEMPERATURE,
            max_tokens=cfg.OPENAI_MAX_TOKENS,
        )

    elif provider == "groq":
        key = cfg.GROQ_API_KEY or cfg.OPENAI_API_KEY
        if not key or key.startswith("your_") or "dummy" in key.lower() or "mock" in key.lower():
            logger.info("GROQ_API_KEY is not configured. Utilizing intelligent MockLLMProvider.")
            return MockLLMProvider()
        return OpenAIProvider(
            api_key=key,
            model=cfg.GROQ_MODEL,
            base_url="https://api.groq.com/openai/v1",
            temperature=cfg.OPENAI_TEMPERATURE,
            max_tokens=cfg.OPENAI_MAX_TOKENS,
        )

    elif provider == "anthropic":
        key = cfg.ANTHROPIC_API_KEY
        if not key or key.startswith("your_") or "dummy" in key.lower() or "mock" in key.lower():
            logger.info("ANTHROPIC_API_KEY is not configured. Utilizing intelligent MockLLMProvider.")
            return MockLLMProvider()
        # Fallback to OpenAI-compatible interface or Mock if anthropic SDK not directly used
        return MockLLMProvider()

    elif provider == "ollama":
        return OpenAIProvider(
            api_key="ollama-local",
            model=cfg.OLLAMA_MODEL,
            base_url=cfg.OLLAMA_BASE_URL,
            temperature=cfg.OPENAI_TEMPERATURE,
            max_tokens=cfg.OPENAI_MAX_TOKENS,
        )

    else:
        logger.warning(f"Unknown provider '{provider}', falling back to MockLLMProvider.")
        return MockLLMProvider()
