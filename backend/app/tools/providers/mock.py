from __future__ import annotations

from typing import Any, ClassVar

from .base import (
    BaseTravelProvider,
    ProviderResponseError,
)


class MockTravelProvider(BaseTravelProvider):
    """
    Deterministic mock provider for local development and testing.

    No external API calls are made.

    The provider returns structured data for the core travel
    operations used by the Travel Voice AI Agent.
    """

    name: ClassVar[str] = "mock"
    is_live: ClassVar[bool] = False

    async def request(
        self,
        operation: str,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        """
        Execute a mock travel operation.

        Supported operations:
        - weather
        - currency
        - destination
        - maps
        - flight
        - hotel
        """
        handlers = {
            "weather": self._weather,
            "currency": self._currency,
            "destination": self._destination,
            "maps": self._maps,
            "flight": self._flight,
            "hotel": self._hotel,
        }

        handler = handlers.get(operation)

        if handler is None:
            raise ProviderResponseError(
                f"Unsupported mock operation: '{operation}'."
            )

        return handler(payload)

    async def health_check(self) -> bool:
        """Mock provider is always available."""
        return True

    @staticmethod
    def _weather(payload: dict[str, Any]) -> dict[str, Any]:
        city = payload.get("city", "Delhi")
        days = payload.get("days", 3)

        return {
            "provider": "mock",
            "city": city,
            "days": days,
            "forecast": [
                {
                    "date_offset": day,
                    "temperature_c": 28 + day,
                    "condition": "Partly cloudy",
                    "humidity_percent": 65,
                }
                for day in range(days)
            ],
        }

    @staticmethod
    def _currency(payload: dict[str, Any]) -> dict[str, Any]:
        amount = float(payload.get("amount", 1))
        from_currency = payload.get("from_currency", "USD").upper()
        to_currency = payload.get("to_currency", "INR").upper()

        usd_base_rates = {
            "USD": 1.0,
            "EUR": 0.92,
            "GBP": 0.79,
            "JPY": 155.0,
            "CAD": 1.36,
            "AUD": 1.52,
            "INR": 83.0,
            "CHF": 0.90,
            "SGD": 1.35,
        }

        if from_currency == to_currency:
            rate = 1.0
        elif from_currency in usd_base_rates and to_currency in usd_base_rates:
            rate = round(usd_base_rates[to_currency] / usd_base_rates[from_currency], 4)
        else:
            raise ProviderResponseError(
                f"No mock exchange rate for {from_currency}->{to_currency}."
            )

        return {
            "provider": "mock",
            "from_currency": from_currency,
            "to_currency": to_currency,
            "amount": amount,
            "rate": rate,
            "converted_amount": round(amount * rate, 2),
        }

    @staticmethod
    def _destination(payload: dict[str, Any]) -> dict[str, Any]:
        destination = payload.get("destination", "Goa")

        return {
            "provider": "mock",
            "destination": destination,
            "highlights": [
                "Local culture",
                "Popular attractions",
                "Regional cuisine",
            ],
            "neighborhoods": [
                "City Center",
                "Old Town",
                "Waterfront",
            ],
            "travel_tips": [
                "Check local weather before outdoor activities.",
                "Keep identification and important documents secure.",
                "Prefer licensed transportation services.",
            ],
        }

    @staticmethod
    def _maps(payload: dict[str, Any]) -> dict[str, Any]:
        origin = payload.get("origin", "Delhi")
        destination = payload.get("destination", "Agra")

        return {
            "provider": "mock",
            "origin": origin,
            "destination": destination,
            "distance_km": 230.0,
            "duration_minutes": 240,
            "mode": payload.get("mode", "driving"),
        }

    @staticmethod
    def _flight(payload: dict[str, Any]) -> dict[str, Any]:
        origin = payload.get("origin", "DEL")
        destination = payload.get("destination", "BOM")

        return {
            "provider": "mock",
            "origin": origin,
            "destination": destination,
            "currency": "INR",
            "results": [
                {
                    "airline": "Demo Airways",
                    "flight_number": "DA101",
                    "departure": "09:00",
                    "arrival": "11:15",
                    "price": 5500,
                    "stops": 0,
                },
                {
                    "airline": "Demo Air",
                    "flight_number": "DA202",
                    "departure": "14:30",
                    "arrival": "17:00",
                    "price": 4800,
                    "stops": 1,
                },
            ],
        }

    @staticmethod
    def _hotel(payload: dict[str, Any]) -> dict[str, Any]:
        city = payload.get("city", "Goa")

        return {
            "provider": "mock",
            "city": city,
            "currency": "INR",
            "results": [
                {
                    "name": "Demo Beach Hotel",
                    "rating": 4.3,
                    "price_per_night": 3500,
                    "amenities": [
                        "Wi-Fi",
                        "Breakfast",
                        "Pool",
                    ],
                },
                {
                    "name": "Demo City Stay",
                    "rating": 4.0,
                    "price_per_night": 2600,
                    "amenities": [
                        "Wi-Fi",
                        "Parking",
                    ],
                },
            ],
        }