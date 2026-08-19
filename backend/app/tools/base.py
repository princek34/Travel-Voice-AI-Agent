from __future__ import annotations

import asyncio
from abc import ABC, abstractmethod
from typing import Any, ClassVar, Generic, TypeVar

from pydantic import BaseModel, ValidationError


InputModelT = TypeVar("InputModelT", bound=BaseModel)
OutputT = TypeVar("OutputT")


class ToolError(Exception):
    """Base exception for travel tool failures."""


class ToolValidationError(ToolError):
    """Raised when tool input validation fails."""


class ToolTimeoutError(ToolError):
    """Raised when a tool exceeds its configured timeout."""


class ToolExecutionError(ToolError):
    """Raised when a tool fails during execution."""


class BaseTool(ABC, Generic[InputModelT, OutputT]):
    """
    Standard asynchronous interface for all Travel Voice AI tools.
    """

    name: ClassVar[str]
    description: ClassVar[str]
    timeout_seconds: ClassVar[float] = 4.0
    input_model: ClassVar[type[BaseModel]]

    @abstractmethod
    async def _run(self, input_data: InputModelT) -> OutputT:
        """Execute the actual tool business logic."""
        raise NotImplementedError

    def validate_input(self, raw_input: dict[str, Any]) -> InputModelT:
        """Validate and normalize raw tool arguments."""
        try:
            return self.input_model.model_validate(raw_input)
        except ValidationError as exc:
            raise ToolValidationError(
                f"Invalid input for tool '{self.name}': {exc}"
            ) from exc

    async def execute(self, raw_input: dict[str, Any]) -> OutputT:
        """Validate and execute the tool with timeout protection."""
        input_data = self.validate_input(raw_input)

        try:
            return await asyncio.wait_for(
                self._run(input_data),
                timeout=self.timeout_seconds,
            )
        except asyncio.TimeoutError as exc:
            raise ToolTimeoutError(
                f"Tool '{self.name}' timed out after "
                f"{self.timeout_seconds:.1f} seconds."
            ) from exc
        except ToolError:
            raise
        except Exception as exc:
            raise ToolExecutionError(
                f"Tool '{self.name}' execution failed: {exc}"
            ) from exc

    def get_schema(self) -> dict[str, Any]:
        """Return an OpenAI-compatible tool schema."""
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.input_model.model_json_schema(),
            },
        }

    def __repr__(self) -> str:
        return (
            f"{self.__class__.__name__}("
            f"name={self.name!r}, "
            f"timeout_seconds={self.timeout_seconds!r})"
        )