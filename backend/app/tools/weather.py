from __future__ import annotations

from typing import Any, ClassVar, List, Optional
from pydantic import BaseModel, Field

from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.mock import MockTravelProvider


class WeatherInput(BaseModel):
    city: str = Field(..., min_length=2, description="Target city or destination name (e.g. 'Tokyo', 'Paris')")
    days: int = Field(default=3, ge=1, le=14, description="Forecast duration in days (1-14)")
    units: str = Field(default="celsius", description="Temperature unit: 'celsius' or 'fahrenheit'")
    start_date: Optional[str] = Field(default=None, description="Optional starting date (YYYY-MM-DD)")


class WeatherTool(BaseTool[WeatherInput, dict]):
    """
    Weather tool fetching multi-day weather forecasts and temperature ranges
    for travel destinations to optimize indoor/outdoor trip scheduling.
    """

    name: ClassVar[str] = "weather"
    description: ClassVar[str] = (
        "Fetch weather forecasts, temperature ranges, and precipitation probability "
        "for a destination city across multiple days."
    )
    input_model: ClassVar[type[BaseModel]] = WeatherInput
    timeout_seconds: ClassVar[float] = 4.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider or MockTravelProvider()

    async def _run(self, input_data: WeatherInput) -> dict[str, Any]:
        payload = {
            "city": input_data.city,
            "days": input_data.days,
            "units": input_data.units,
            "start_date": input_data.start_date,
        }

        raw_res = await self.provider.request("weather", payload)
        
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

        return {
            "provider": getattr(self.provider, "name", "mock"),
            "city": input_data.city,
            "days": input_data.days,
            "units": input_data.units,
            "is_live": getattr(self.provider, "is_live", False),
            "current_temp": avg_temp,
            "current_condition": forecast_list[0]["condition"] if forecast_list else "Clear",
            "forecast": forecast_list,
            "travel_advice": advice,
        }
