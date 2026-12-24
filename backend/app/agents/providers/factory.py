from __future__ import annotations

from typing import Optional
from backend.app.agents.providers.base import BaseLLMProvider
from backend.app.agents.providers.gemini import GeminiProvider
from backend.app.agents.providers.mock import MockLLMProvider
from backend.app.agents.providers.openai import OpenAIProvider
from backend.app.core.config import Settings, settings
from backend.app.core.logging import logger
from backend.app.tools.providers.live import is_configured_key


def _build_gemini(cfg: Settings) -> GeminiProvider:
    return GeminiProvider(
        api_key=cfg.GEMINI_API_KEY,
        model=cfg.GEMINI_MODEL,
        temperature=cfg.OPENAI_TEMPERATURE,
        max_tokens=max(cfg.OPENAI_MAX_TOKENS, 2048),
        timeout_seconds=cfg.GEMINI_TIMEOUT_SECONDS,
    )


def get_llm_provider(
    provider_name: Optional[str] = None,
    custom_settings: Optional[Settings] = None
) -> BaseLLMProvider:
    """
    Factory function instantiating the appropriate BaseLLMProvider based on configuration.
    Auto-selects GeminiProvider when GEMINI_API_KEY is configured and the default provider key is missing.
    Falls back to intelligent MockLLMProvider if no live LLM credentials are configured.
    """
    cfg = custom_settings or settings
    provider = (provider_name or cfg.LLM_PROVIDER).lower().strip()

    if provider == "mock":
        return MockLLMProvider()

    if provider == "auto":
        if is_configured_key(cfg.GEMINI_API_KEY):
            logger.info("Auto-selected GeminiProvider for long-context conversation.")
            return _build_gemini(cfg)
        if is_configured_key(cfg.OPENAI_API_KEY):
            return OpenAIProvider(
                api_key=cfg.OPENAI_API_KEY,
                model=cfg.OPENAI_MODEL,
                base_url=cfg.OPENAI_BASE_URL,
                temperature=cfg.OPENAI_TEMPERATURE,
                max_tokens=cfg.OPENAI_MAX_TOKENS,
            )
        if is_configured_key(cfg.GROQ_API_KEY):
            return OpenAIProvider(
                api_key=cfg.GROQ_API_KEY,
                model=cfg.GROQ_MODEL,
                base_url="https://api.groq.com/openai/v1",
                temperature=cfg.OPENAI_TEMPERATURE,
                max_tokens=cfg.OPENAI_MAX_TOKENS,
            )
        logger.info("No live LLM API key configured. Utilizing grounded MockLLMProvider.")
        return MockLLMProvider()

    elif provider == "openai":
        key = cfg.OPENAI_API_KEY
        if not is_configured_key(key):
            if provider_name is None and is_configured_key(cfg.GEMINI_API_KEY):
                logger.info("OPENAI_API_KEY is not set; auto-selected configured GEMINI_API_KEY (GeminiProvider).")
                return _build_gemini(cfg)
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
        if not is_configured_key(key):
            logger.info("GEMINI_API_KEY is not configured. Utilizing intelligent MockLLMProvider.")
            return MockLLMProvider()
        return _build_gemini(cfg)

    elif provider == "groq":
        key = cfg.GROQ_API_KEY or cfg.OPENAI_API_KEY
        if not is_configured_key(key):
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
        if not is_configured_key(key):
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
