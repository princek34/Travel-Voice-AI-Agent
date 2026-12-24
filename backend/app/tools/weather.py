from __future__ import annotations

from typing import Any, ClassVar, List, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.live import build_verification_meta, fetch_live_weather
from backend.app.tools.providers.mock import MockTravelProvider


class WeatherInput(BaseModel):
    city: str = Field(..., min_length=2, description="Target city or destination name (e.g. 'Tokyo', 'Paris')")
    days: int = Field(default=3, ge=1, le=14, description="Forecast duration in days (1-14)")
    units: str = Field(default="celsius", description="Temperature unit: 'celsius' or 'fahrenheit'")
    start_date: Optional[str] = Field(default=None, description="Optional starting date (YYYY-MM-DD)")


class WeatherTool(BaseTool[WeatherInput, dict]):
    """
    Weather tool fetching multi-day live weather forecasts (OpenWeatherMap or free Open-Meteo)
    with explicit provenance metadata and graceful reference fallback.
    """

    name: ClassVar[str] = "weather"
    description: ClassVar[str] = (
        "Fetch live weather forecasts, temperature ranges, and precipitation probability "
        "for a destination city across multiple days."
    )
    input_model: ClassVar[type[BaseModel]] = WeatherInput
    timeout_seconds: ClassVar[float] = 7.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider
        self._fallback_provider = provider or MockTravelProvider()

    async def _run(self, input_data: WeatherInput) -> dict[str, Any]:
        # Only query live APIs when no explicit mock provider was injected
        if self.provider is None:
            live = await fetch_live_weather(input_data.city, input_data.days)
            if live:
                avg_temp = float(live["current_temp"])
                advice = (
                    "Ideal for outdoor excursions and walking tours."
                    if 16 <= avg_temp <= 32
                    else "Pack rain/warm layers suited to forecasted temperatures."
                )
                return {
                    "provider": "live",
                    "city": live["city"],
                    "location_label": live.get("location_label", live["city"]),
                    "latitude": live.get("latitude"),
                    "longitude": live.get("longitude"),
                    "days": input_data.days,
                    "units": input_data.units,
                    "current_temp": avg_temp,
                    "current_condition": live["current_condition"],
                    "forecast": live["forecast"],
                    "travel_advice": advice,
                    **{k: live[k] for k in ("is_live", "verification_status", "source_name", "source_url", "last_updated", "verification_note")},
                }

        payload = {
            "city": input_data.city,
            "days": input_data.days,
            "units": input_data.units,
            "start_date": input_data.start_date,
        }

        raw_res = await self._fallback_provider.request("weather", payload)
        
        # Format and normalize the response
        forecast_list = []
        raw_forecast = raw_res.get("forecast", [])
        
        for idx, item in enumerate(raw_forecast):
            temp_c = float(item.get("temperature_c", 22.0))
            temp_f = round(temp_c * 9 / 5 + 32, 1)
            condition = item.get("condition", "Pleasant & Clear")
            
            forecast_list.append({
                "day": idx + 1,
                "date_offset": item.get("date_offset", idx),
                "temperature_c": temp_c,
                "temperature_f": temp_f,
                "high_c": round(temp_c + 3.0, 1),
                "low_c": round(temp_c - 4.0, 1),
                "condition": condition,
                "humidity_percent": item.get("humidity_percent", 60),
                "precipitation_chance_pct": 10 if "cloud" in condition.lower() or "rain" in condition.lower() else 0,
                "summary": f"{condition}, approx {temp_c}°C ({temp_f}°F)"
            })

        avg_temp = forecast_list[0]["temperature_c"] if forecast_list else 22.0
        advice = "Ideal for outdoor excursions and walking tours." if avg_temp >= 18 else "Pack light layers for cooler evening weather."
        is_live = getattr(self._fallback_provider, "is_live", False)

        return {
            "provider": getattr(self._fallback_provider, "name", "mock"),
            "city": input_data.city,
            "days": input_data.days,
            "units": input_data.units,
            "current_temp": avg_temp,
            "current_condition": forecast_list[0]["condition"] if forecast_list else "Clear",
            "forecast": forecast_list,
            "travel_advice": advice,
            **build_verification_meta(
                is_live=is_live,
                verification_status="live_verified" if is_live else "mock_sample",
                source_name="Live Provider" if is_live else "Sample Fallback Forecast (Live Weather API unreachable)",
                source_url="https://open-meteo.com/",
                verification_note=(
                    "Fetched live weather forecast."
                    if is_live
                    else "Live weather service was unreachable; showing sample estimate only. Check Open-Meteo or local forecast before traveling."
                ),
            ),
        }
