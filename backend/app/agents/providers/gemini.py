from __future__ import annotations

import asyncio
import json
import time
from typing import Any, AsyncIterator, Dict, List, Optional, Type, TypeVar
import httpx
from pydantic import BaseModel

from backend.app.agents.providers.base import (
    BaseLLMProvider,
    LLMFunctionCall,
    LLMMessage,
    LLMResponse,
    ProviderStatus,
)
from backend.app.core.logging import logger

T = TypeVar("T", bound=BaseModel)

_RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


class GeminiProvider(BaseLLMProvider):
    """
    Google Gemini LLM Provider.
    Supports long multi-turn conversations with retry/backoff, configurable timeouts,
    system instructions, and graceful safety/error handling via Gemini Generative Language API.
    """
    def __init__(
        self,
        api_key: Optional[str] = None,
        model: str = "gemini-flash-lite-latest",
        temperature: float = 0.7,
        max_tokens: int = 2048,
        timeout_seconds: float = 30.0,
        max_retries: int = 2,
    ):
        super().__init__(model=model, temperature=temperature, max_tokens=max_tokens)
        self.api_key = api_key or ""
        self.base_url = "https://generativelanguage.googleapis.com/v1beta"
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries

    def _convert_messages(self, messages: List[LLMMessage]) -> tuple[Optional[str], List[Dict[str, Any]]]:
        system_instructions: List[str] = []
        contents: List[Dict[str, Any]] = []
        for msg in messages:
            if not msg.content and msg.role != "assistant":
                continue
            if msg.role == "system":
                system_instructions.append(msg.content)
            elif msg.role == "tool":
                tool_label = f"[TOOL OUTPUT: {msg.name or 'tool'}]\n{msg.content}"
                if contents and contents[-1]["role"] == "user":
                    contents[-1]["parts"].append({"text": tool_label})
                else:
                    contents.append({"role": "user", "parts": [{"text": tool_label}]})
            else:
                role = "user" if msg.role == "user" else "model"
                if contents and contents[-1]["role"] == role:
                    contents[-1]["parts"].append({"text": msg.content})
                else:
                    contents.append({"role": role, "parts": [{"text": msg.content}]})

        # Gemini requires starting with a user message if contents is non-empty
        if contents and contents[0]["role"] == "model":
            contents.insert(0, {"role": "user", "parts": [{"text": "Hello"}]})
        if not contents:
            contents.append({"role": "user", "parts": [{"text": "Hello"}]})

        sys_inst = "\n\n".join(system_instructions) if system_instructions else None
        return sys_inst, contents

    async def generate_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> LLMResponse:
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        system_instruction, contents = self._convert_messages(messages)
        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature if temperature is not None else self.temperature,
                "maxOutputTokens": max_tokens if max_tokens is not None else self.max_tokens,
            },
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        url = f"{self.base_url}/models/{self.model}:generateContent"
        headers = {"x-goog-api-key": self.api_key, "Content-Type": "application/json"}

        last_err: Optional[Exception] = None
        async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
            for attempt in range(self.max_retries + 1):
                try:
                    res = await client.post(url, json=payload, headers=headers)
                    if res.status_code in _RETRYABLE_STATUS_CODES and attempt < self.max_retries:
                        delay = 0.8 * (2 ** attempt)
                        logger.warning(f"Gemini transient HTTP {res.status_code}; retrying in {delay:.1f}s (attempt {attempt + 1}/{self.max_retries})")
                        await asyncio.sleep(delay)
                        continue
                    res.raise_for_status()
                    data = res.json()

                    candidates = data.get("candidates", [])
                    if not candidates:
                        block_reason = (data.get("promptFeedback") or {}).get("blockReason")
                        logger.warning(f"Gemini returned no candidates (blockReason={block_reason}).")
                        return LLMResponse(
                            content="I could not generate a response for that prompt. Please rephrase your travel question.",
                            model=self.model,
                            finish_reason=str(block_reason or "stop").lower(),
                        )

                    content_parts = candidates[0].get("content", {}).get("parts", [])
                    text_content = "".join([p.get("text", "") for p in content_parts if isinstance(p, dict)])
                    finish_reason = str(candidates[0].get("finishReason", "STOP")).lower()

                    usage_meta = data.get("usageMetadata", {})
                    usage = {
                        "prompt_tokens": usage_meta.get("promptTokenCount", 0),
                        "completion_tokens": usage_meta.get("candidatesTokenCount", 0),
                        "total_tokens": usage_meta.get("totalTokenCount", 0),
                    }

                    return LLMResponse(
                        content=text_content,
                        model=self.model,
                        finish_reason=finish_reason,
                        usage=usage,
                    )
                except httpx.HTTPStatusError as e:
                    last_err = e
                    if e.response.status_code in _RETRYABLE_STATUS_CODES and attempt < self.max_retries:
                        await asyncio.sleep(0.8 * (2 ** attempt))
                        continue
                    logger.error(f"Gemini API error {e.response.status_code}: {e.response.text}")
                    raise RuntimeError(f"Gemini API request failed: {e.response.status_code}")
                except (httpx.TimeoutException, httpx.ConnectError) as e:
                    last_err = e
                    if attempt < self.max_retries:
                        await asyncio.sleep(0.8 * (2 ** attempt))
                        continue
                    logger.error(f"Gemini network/timeout error: {e}")
                    raise RuntimeError(f"Failed to reach Gemini API: {str(e)}")
                except Exception as e:
                    last_err = e
                    logger.error(f"Gemini generation failed: {e}", exc_info=True)
                    raise RuntimeError(f"Failed to generate Gemini response: {str(e)}")

        raise RuntimeError(f"Gemini API request failed after retries: {last_err}")

    async def stream_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncIterator[str]:
        """
        Streams Gemini tokens live via :streamGenerateContent?alt=sse.
        """
        if not self.api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        system_instruction, contents = self._convert_messages(messages)
        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature if temperature is not None else self.temperature,
                "maxOutputTokens": max_tokens if max_tokens is not None else self.max_tokens,
            },
        }
        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        url = f"{self.base_url}/models/{self.model}:streamGenerateContent?alt=sse"
        headers = {"x-goog-api-key": self.api_key, "Content-Type": "application/json"}

        async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
            async with client.stream("POST", url, json=payload, headers=headers) as res:
                if res.status_code >= 400:
                    body = await res.aread()
                    logger.error(f"Gemini stream error {res.status_code}: {body.decode('utf-8', errors='ignore')}")
                    raise RuntimeError(f"Gemini streaming request failed: {res.status_code}")

                async for line in res.aiter_lines():
                    if not line or not line.startswith("data:"):
                        continue
                    data_str = line[5:].strip()
                    if not data_str or data_str == "[DONE]":
                        continue
                    try:
                        chunk = json.loads(data_str)
                    except json.JSONDecodeError:
                        continue
                    candidates = chunk.get("candidates") or []
                    if not candidates:
                        continue
                    parts = candidates[0].get("content", {}).get("parts") or []
                    for part in parts:
                        text = part.get("text") if isinstance(part, dict) else None
                        if text:
                            yield text

    async def generate_structured(
        self,
        messages: List[LLMMessage],
        response_model: Type[T],
        temperature: Optional[float] = None,
    ) -> T:
        import re
        schema = response_model.model_json_schema()
        system_instruction = (
            f"You must generate output in strictly valid JSON format matching this JSON schema:\n"
            f"{json.dumps(schema)}"
        )
        msgs = [LLMMessage(role="system", content=system_instruction)] + messages
        response = await self.generate_text(msgs, temperature=temperature)
        
        clean_text = response.content.strip()
        match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", clean_text)
        if match:
            clean_text = match.group(1).strip()
        else:
            match_obj = re.search(r"(\{[\s\S]*\})", clean_text)
            if match_obj:
                clean_text = match_obj.group(1).strip()
            
        return response_model.model_validate_json(clean_text.strip())

    async def chat_with_tools(
        self,
        messages: List[LLMMessage],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: Optional[float] = None,
    ) -> LLMResponse:
        # Fallback to standard text generation if tool definitions not explicitly transformed
        return await self.generate_text(messages, temperature=temperature)

    async def check_health(self) -> ProviderStatus:
        start_time = time.perf_counter()
        if not self.api_key:
            return ProviderStatus(
                provider_name="GeminiProvider",
                model=self.model,
                is_healthy=False,
                error="Missing or unconfigured GEMINI_API_KEY",
            )
        try:
            url = f"{self.base_url}/models/{self.model}"
            headers = {"x-goog-api-key": self.api_key}
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(url, headers=headers)
                res.raise_for_status()
            latency = round((time.perf_counter() - start_time) * 1000, 2)
            return ProviderStatus(
                provider_name="GeminiProvider",
                model=self.model,
                is_healthy=True,
                latency_ms=latency,
            )
        except Exception as e:
            latency = round((time.perf_counter() - start_time) * 1000, 2)
            return ProviderStatus(
                provider_name="GeminiProvider",
                model=self.model,
                is_healthy=False,
                latency_ms=latency,
                error=str(e),
            )
