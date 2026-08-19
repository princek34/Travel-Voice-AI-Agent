from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, ClassVar


class ToolProviderError(Exception):
    """Base exception for external travel-data providers."""


class ProviderUnavailableError(ToolProviderError):
    """Raised when a provider is unavailable."""


class ProviderResponseError(ToolProviderError):
    """Raised when a provider returns an invalid response."""


class BaseTravelProvider(ABC):
    """
    Base abstraction for travel-data providers.

    Travel tools depend on this interface rather than directly
    depending on third-party API SDKs.
    """

    name: ClassVar[str]
    is_live: ClassVar[bool] = False

    @abstractmethod
    async def request(
        self,
        operation: str,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        """Execute a provider operation."""
        raise NotImplementedError

    async def health_check(self) -> bool:
        """Return provider availability."""
        return True

    def __repr__(self) -> str:
        return (
            f"{self.__class__.__name__}("
            f"name={self.name!r}, "
            f"is_live={self.is_live!r})"
        )