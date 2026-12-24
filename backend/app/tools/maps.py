from __future__ import annotations

from typing import Any, ClassVar, List, Optional
from pydantic import BaseModel, Field

from urllib.parse import quote_plus
from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.live import build_verification_meta
from backend.app.tools.providers.mock import MockTravelProvider


class MapsInput(BaseModel):
    origin: str = Field(..., min_length=2, max_length=150, description="Starting location or attraction name")
    destination: str = Field(..., min_length=2, max_length=150, description="Destination location or attraction name")
    mode: str = Field(default="transit", description="Transit mode: 'walking', 'transit', 'driving', 'bicycling'")
    waypoints: Optional[List[str]] = Field(default=None, description="Optional intermediate stops")


class MapsTool(BaseTool[MapsInput, dict]):
    """
    Geographic proximity and route estimation tool for travel scheduling.
    Calculates walking/transit durations and distance between attractions.
    """

    name: ClassVar[str] = "maps_route"
    description: ClassVar[str] = (
        "Calculate distance, transit times, and route feasibility between points of interest "
        "by walking, subway/public transit, or driving."
    )
    input_model: ClassVar[type[BaseModel]] = MapsInput
    timeout_seconds: ClassVar[float] = 4.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider or MockTravelProvider()

    async def _run(self, input_data: MapsInput) -> dict[str, Any]:
        payload = {
            "origin": input_data.origin,
            "destination": input_data.destination,
            "mode": input_data.mode,
            "waypoints": input_data.waypoints or [],
        }

        raw_res = await self.provider.request("maps", payload)
        dist_km = float(raw_res.get("distance_km", 4.2))
        dur_mins = int(raw_res.get("duration_minutes", 25))

        # Format readable duration
        if dur_mins >= 60:
            hrs = dur_mins // 60
            mins = dur_mins % 60
            dur_str = f"{hrs}h {mins}m" if mins > 0 else f"{hrs}h"
        else:
            dur_str = f"{dur_mins} mins"

        steps = [
            f"Depart from {input_data.origin}.",
            f"Follow main transit corridor ({input_data.mode.capitalize()} mode).",
            f"Arrive safely at {input_data.destination} in approx {dur_str} ({dist_km} km)."
        ]

        is_live = getattr(self.provider, "is_live", False)
        maps_url = (
            f"https://www.google.com/maps/dir/?api=1"
            f"&origin={quote_plus(input_data.origin)}"
            f"&destination={quote_plus(input_data.destination)}"
            f"&travelmode={quote_plus(input_data.mode)}"
        )
        return {
            "provider": getattr(self.provider, "name", "mock"),
            "origin": input_data.origin,
            "destination": input_data.destination,
            "mode": input_data.mode,
            "distance_km": dist_km,
            "duration_minutes": dur_mins,
            "duration_formatted": dur_str,
            "route_summary": f"{input_data.origin} to {input_data.destination} via {input_data.mode} ({dur_str}, {dist_km} km)",
            "navigation_steps": steps,
            **build_verification_meta(
                is_live=is_live,
                verification_status="live_verified" if is_live else "mock_sample",
                source_name="Live Maps Provider" if is_live else "Estimated Route (Connect Mapbox/Google Maps API for live traffic)",
                source_url=maps_url,
                verification_note=(
                    "Fetched live route duration and distance."
                    if is_live
                    else "Indicative route estimate — check live directions and traffic in Google Maps."
                ),
            ),
        }
