from __future__ import annotations

from typing import Any, Dict, Iterable, List, Optional

from backend.app.tools.base import BaseTool, ToolError
from backend.app.tools.weather import WeatherTool
from backend.app.tools.flight import FlightSearchTool
from backend.app.tools.hotel import HotelSearchTool
from backend.app.tools.destination import DestinationSearchTool
from backend.app.tools.maps import MapsTool
from backend.app.tools.currency import CurrencyTool
from backend.app.tools.itinerary import ItineraryTool
from backend.app.tools.rag import RAGSearchTool


class ToolNotFoundError(ToolError):
    """Raised when a requested tool is not registered."""


class DuplicateToolError(ToolError):
    """Raised when a tool with the same name is registered twice."""


class ToolRegistry:
    """
    Central registry for all Travel Voice AI tools.

    Responsibilities:
    - Register tools
    - Prevent duplicate registrations
    - Look up tools by name
    - Execute tools dynamically with validation and timeout protection
    - Expose OpenAI-compatible tool schemas
    """

    def __init__(self) -> None:
        self._tools: dict[str, BaseTool[Any, Any]] = {}

    def register(self, tool: BaseTool[Any, Any]) -> None:
        """Register a tool using its unique name."""
        if tool.name in self._tools:
            raise DuplicateToolError(
                f"Tool '{tool.name}' is already registered."
            )

        self._tools[tool.name] = tool

    def register_many(
        self,
        tools: Iterable[BaseTool[Any, Any]],
    ) -> None:
        """Register multiple tools."""
        for tool in tools:
            self.register(tool)

    def unregister(self, tool_name: str) -> None:
        """Remove a registered tool."""
        if tool_name not in self._tools:
            raise ToolNotFoundError(
                f"Tool '{tool_name}' is not registered."
            )

        del self._tools[tool_name]

    def get(self, tool_name: str) -> BaseTool[Any, Any]:
        """Return a registered tool by name."""
        try:
            return self._tools[tool_name]
        except KeyError as exc:
            raise ToolNotFoundError(
                f"Tool '{tool_name}' is not registered."
            ) from exc

    def has(self, tool_name: str) -> bool:
        """Check whether a tool is registered."""
        return tool_name in self._tools

    def list_names(self) -> list[str]:
        """Return registered tool names in deterministic order."""
        return sorted(self._tools.keys())

    def count(self) -> int:
        """Return the number of registered tools."""
        return len(self._tools)

    async def execute(
        self,
        tool_name: str,
        arguments: dict[str, Any],
    ) -> Any:
        """
        Dynamically execute a registered tool.

        Input validation, timeout handling, and execution
        error normalization remain inside BaseTool.
        """
        tool = self.get(tool_name)
        return await tool.execute(arguments)

    def get_schemas(self) -> list[dict[str, Any]]:
        """
        Return OpenAI-compatible schemas for all registered tools.
        """
        return [
            self._tools[name].get_schema()
            for name in sorted(self._tools)
        ]

    def clear(self) -> None:
        """Remove all registered tools."""
        self._tools.clear()

    def __len__(self) -> int:
        return len(self._tools)

    def __contains__(self, tool_name: str) -> bool:
        return self.has(tool_name)

    def __repr__(self) -> str:
        return (
            f"ToolRegistry("
            f"tools={self.list_names()!r})"
        )


def get_default_tool_registry() -> ToolRegistry:
    """
    Factory creating a ToolRegistry pre-populated with all 7 core travel tools.
    """
    registry = ToolRegistry()
    registry.register(WeatherTool())
    registry.register(FlightSearchTool())
    registry.register(HotelSearchTool())
    registry.register(DestinationSearchTool())
    registry.register(MapsTool())
    registry.register(CurrencyTool())
    registry.register(ItineraryTool())
    registry.register(RAGSearchTool())
    return registry