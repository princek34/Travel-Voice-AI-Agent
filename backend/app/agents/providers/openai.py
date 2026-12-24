from __future__ import annotations

import json
import time
from typing import Any, AsyncIterator, Dict, List, Optional, Type, TypeVar
from pydantic import BaseModel
from openai import AsyncOpenAI, APIError, AuthenticationError, RateLimitError

from backend.app.agents.providers.base import (
    BaseLLMProvider,
    LLMFunctionCall,
    LLMMessage,
    LLMResponse,
    ProviderStatus,
)
from backend.app.core.logging import logger

T = TypeVar("T", bound=BaseModel)


class OpenAIProvider(BaseLLMProvider):
    """
    OpenAI-compatible LLM Provider.
    Supports official OpenAI (GPT-4o, GPT-4o-mini), Groq, OpenRouter, and local Ollama.
    """
    def __init__(
        self,
        api_key: Optional[str] = None,
        model: str = "gpt-4o-mini",
        base_url: str = "https://api.openai.com/v1",
        temperature: float = 0.7,
        max_tokens: int = 1500,
    ):
        super().__init__(model=model, temperature=temperature, max_tokens=max_tokens)
        self.api_key = api_key or "sk-dummy-key"
        self.base_url = base_url
        self.client = AsyncOpenAI(
            api_key=self.api_key,
            base_url=self.base_url,
            timeout=15.0,
            max_retries=2,
        )

    def _convert_messages(self, messages: List[LLMMessage]) -> List[Dict[str, Any]]:
        converted = []
        for msg in messages:
            entry: Dict[str, Any] = {"role": msg.role, "content": msg.content}
            if msg.name:
                entry["name"] = msg.name
            if msg.tool_call_id:
                entry["tool_call_id"] = msg.tool_call_id
            converted.append(entry)
        return converted

    async def generate_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> LLMResponse:
        temp = temperature if temperature is not None else self.temperature
        tokens = max_tokens if max_tokens is not None else self.max_tokens

        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=self._convert_messages(messages),
                temperature=temp,
                max_tokens=tokens,
            )
            choice = response.choices[0]
            content = choice.message.content or ""
            usage = {
                "prompt_tokens": response.usage.prompt_tokens if response.usage else 0,
                "completion_tokens": response.usage.completion_tokens if response.usage else 0,
                "total_tokens": response.usage.total_tokens if response.usage else 0,
            }
            return LLMResponse(
                content=content,
                model=response.model,
                finish_reason=choice.finish_reason or "stop",
                usage=usage,
            )
        except AuthenticationError:
            logger.error("OpenAI authentication failed: Invalid API key.")
            raise RuntimeError("Authentication failed with the configured LLM provider.")
        except RateLimitError:
            logger.warning("OpenAI rate limit hit.")
            raise RuntimeError("LLM rate limit reached. Please retry in a few moments.")
        except APIError as e:
            logger.error(f"OpenAI API error: {e.message}")
            raise RuntimeError(f"LLM generation failed: {e.message}")
        except Exception as e:
            logger.error(f"Unexpected error in OpenAIProvider.generate_text: {e}", exc_info=True)
            raise RuntimeError(f"Failed to generate LLM response: {str(e)}")

    async def stream_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> AsyncIterator[str]:
        """
        Streams OpenAI-compatible tokens live using stream=True.
        """
        temp = temperature if temperature is not None else self.temperature
        tokens = max_tokens if max_tokens is not None else self.max_tokens
        stream = await self.client.chat.completions.create(
            model=self.model,
            messages=self._convert_messages(messages),
            temperature=temp,
            max_tokens=tokens,
            stream=True,
        )
        async for chunk in stream:
            if chunk.choices:
                delta = chunk.choices[0].delta.content
                if delta:
                    yield delta

    async def generate_structured(
        self,
        messages: List[LLMMessage],
        response_model: Type[T],
        temperature: Optional[float] = None,
    ) -> T:
        temp = temperature if temperature is not None else self.temperature

        try:
            # Utilize beta parse for guaranteed Pydantic output when available
            completion = await self.client.beta.chat.completions.parse(
                model=self.model,
                messages=self._convert_messages(messages),
                response_format=response_model,
                temperature=temp,
            )
            parsed = completion.choices[0].message.parsed
            if parsed is None:
                raise ValueError("Model returned empty parsed structure.")
            return parsed
        except Exception as e:
            logger.warning(f"beta.chat.completions.parse fallback triggered: {e}")
            # Fallback to json_object format and manually validate schema
            system_instruction = (
                f"\nYou must output strictly valid JSON matching this schema:\n"
                f"{json.dumps(response_model.model_json_schema())}"
            )
            msgs = list(messages)
            if msgs and msgs[0].role == "system":
                msgs[0] = LLMMessage(role="system", content=msgs[0].content + system_instruction)
            else:
                msgs.insert(0, LLMMessage(role="system", content=system_instruction))

            response = await self.client.chat.completions.create(
                model=self.model,
                messages=self._convert_messages(msgs),
                response_format={"type": "json_object"},
                temperature=temp,
            )
            raw_text = (response.choices[0].message.content or "{}").strip()
            import re
            match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", raw_text)
            if match:
                raw_text = match.group(1).strip()
            else:
                match_obj = re.search(r"(\{[\s\S]*\})", raw_text)
                if match_obj:
                    raw_text = match_obj.group(1).strip()
            return response_model.model_validate_json(raw_text)

    async def chat_with_tools(
        self,
        messages: List[LLMMessage],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: Optional[float] = None,
    ) -> LLMResponse:
        temp = temperature if temperature is not None else self.temperature

        params: Dict[str, Any] = {
            "model": self.model,
            "messages": self._convert_messages(messages),
            "temperature": temp,
            "max_tokens": self.max_tokens,
        }
        if tools:
            params["tools"] = tools
            params["tool_choice"] = "auto"

        try:
            response = await self.client.chat.completions.create(**params)
            choice = response.choices[0]
            content = choice.message.content or ""

            function_calls: List[LLMFunctionCall] = []
            if choice.message.tool_calls:
                for tc in choice.message.tool_calls:
                    if tc.type == "function":
                        try:
                            parsed_args = json.loads(tc.function.arguments)
                        except json.JSONDecodeError:
                            parsed_args = {}
                        function_calls.append(
                            LLMFunctionCall(
                                id=tc.id,
                                name=tc.function.name,
                                arguments=parsed_args,
                            )
                        )

            usage = {
                "prompt_tokens": response.usage.prompt_tokens if response.usage else 0,
                "completion_tokens": response.usage.completion_tokens if response.usage else 0,
                "total_tokens": response.usage.total_tokens if response.usage else 0,
            }

            return LLMResponse(
                content=content,
                tool_calls=function_calls,
                model=response.model,
                finish_reason=choice.finish_reason or "stop",
                usage=usage,
            )
        except Exception as e:
            logger.error(f"OpenAI chat_with_tools failed: {e}", exc_info=True)
            raise RuntimeError(f"Tool calling failed with provider: {str(e)}")

    async def check_health(self) -> ProviderStatus:
        start_time = time.perf_counter()
        try:
            if not self.api_key or self.api_key == "sk-dummy-key":
                return ProviderStatus(
                    provider_name="OpenAIProvider",
                    model=self.model,
                    is_healthy=False,
                    error="Missing or unconfigured OPENAI_API_KEY",
                )
            # Lightweight models query
            await self.client.models.list()
            latency = round((time.perf_counter() - start_time) * 1000, 2)
            return ProviderStatus(
                provider_name="OpenAIProvider",
                model=self.model,
                is_healthy=True,
                latency_ms=latency,
            )
        except Exception as e:
            latency = round((time.perf_counter() - start_time) * 1000, 2)
            return ProviderStatus(
                provider_name="OpenAIProvider",
                model=self.model,
                is_healthy=False,
                latency_ms=latency,
                error=str(e),
            )
