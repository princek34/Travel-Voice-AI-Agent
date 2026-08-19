from __future__ import annotations

from typing import Any, Dict, List, Optional, Type, TypeVar
from pydantic import BaseModel

from backend.app.agents.providers.base import (
    BaseLLMProvider,
    LLMFunctionCall,
    LLMMessage,
    LLMResponse,
    ProviderStatus,
)

T = TypeVar("T", bound=BaseModel)


class MockLLMProvider(BaseLLMProvider):
    """
    Deterministic Mock LLM Provider for local testing and CI/CD without API keys.
    """
    def __init__(
        self,
        model: str = "mock-travel-model",
        default_reply: str = "I can help you plan your journey. Where would you like to explore?",
        default_spoken: str = "I can help plan your trip. Where would you like to go?",
        mock_tool_calls: Optional[List[LLMFunctionCall]] = None,
    ):
        super().__init__(model=model, temperature=0.0, max_tokens=500)
        self.default_reply = default_reply
        self.default_spoken = default_spoken
        self.mock_tool_calls = mock_tool_calls or []
        self.call_history: List[List[LLMMessage]] = []

    async def generate_text(
        self,
        messages: List[LLMMessage],
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> LLMResponse:
        self.call_history.append(messages)
        last_msg = messages[-1].content.lower() if messages else ""

        # Context-aware mock replies
        reply = self.default_reply
        spoken = self.default_spoken

        if "tokyo" in last_msg or "japan" in last_msg:
            reply = "Tokyo offers historic temples, modern neon, and world-class ramen. I've prepared recommendations for your trip."
            spoken = "Tokyo is an amazing destination with rich culture and delicious food. Check out the plan on your screen."
        elif "paris" in last_msg or "france" in last_msg:
            reply = "Paris is perfect for art, cuisine, and romantic walks along the Seine."
            spoken = "Paris is a classic choice for art and food lovers. Here is what I suggest."
        elif "goa" in last_msg:
            reply = "Goa features vibrant beaches, Portuguese architecture, and coastal seafood."
            spoken = "Goa is great for beaches and seafood. I've noted your preferences."
        elif "rome" in last_msg or "italy" in last_msg:
            reply = "Rome is filled with ancient history, stunning basilicas, and delicious trattorias."
            spoken = "Rome is timeless and captivating. Let's look at your options."

        return LLMResponse(
            content=reply,
            spoken_text=spoken,
            model=self.model,
            finish_reason="stop",
            usage={"prompt_tokens": 10, "completion_tokens": 20, "total_tokens": 30},
        )

    async def generate_structured(
        self,
        messages: List[LLMMessage],
        response_model: Type[T],
        temperature: Optional[float] = None,
    ) -> T:
        self.call_history.append(messages)
        
        # Populate dummy dictionary conforming to model fields
        dummy_data: Dict[str, Any] = {}
        for field_name, field_info in response_model.model_fields.items():
            ann_str = str(field_info.annotation).lower()
            if "str" in ann_str:
                dummy_data[field_name] = "Mock Destination"
            elif "int" in ann_str:
                dummy_data[field_name] = 3
            elif "float" in ann_str:
                dummy_data[field_name] = 1500.0
            elif "bool" in ann_str:
                dummy_data[field_name] = True
            elif "list" in ann_str:
                dummy_data[field_name] = []
            elif "dict" in ann_str:
                dummy_data[field_name] = {}
            else:
                dummy_data[field_name] = None
                
        return response_model.model_validate(dummy_data)

    async def chat_with_tools(
        self,
        messages: List[LLMMessage],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: Optional[float] = None,
    ) -> LLMResponse:
        self.call_history.append(messages)
        last_msg = messages[-1].content.lower() if messages else ""

        # If mock tool calls are preset, return them
        if self.mock_tool_calls:
            return LLMResponse(
                content="Executing travel tools to gather verified details.",
                spoken_text="Checking flights and weather for you now.",
                tool_calls=self.mock_tool_calls,
                model=self.model,
                finish_reason="tool_calls",
            )

        # Dynamic mock tool calling detection
        tool_calls = []
        if "weather" in last_msg:
            tool_calls.append(
                LLMFunctionCall(id="call_mock_weather", name="weather_tool", arguments={"location": "Tokyo"})
            )
        elif "flight" in last_msg:
            tool_calls.append(
                LLMFunctionCall(id="call_mock_flight", name="flight_search_tool", arguments={"destination": "TYO"})
            )

        finish_reason = "tool_calls" if tool_calls else "stop"
        return LLMResponse(
            content="Gathering requested travel information...",
            spoken_text="Looking up the details for your request.",
            tool_calls=tool_calls,
            model=self.model,
            finish_reason=finish_reason,
        )

    async def check_health(self) -> ProviderStatus:
        return ProviderStatus(
            provider_name="MockLLMProvider",
            model=self.model,
            is_healthy=True,
            latency_ms=1.5,
        )
