from __future__ import annotations

from typing import Any, ClassVar, List, Optional
from pydantic import BaseModel, Field

import asyncio
from urllib.parse import quote_plus
from backend.app.tools.base import BaseTool
from backend.app.tools.providers.base import BaseTravelProvider
from backend.app.tools.providers.live import build_verification_meta
from backend.app.tools.providers.mock import MockTravelProvider
from backend.app.agents.rag import DestinationKnowledgeEngine, EXCHANGE_RATES
from backend.app.services.image_service import resolve_place_image


class HotelSearchInput(BaseModel):
    city: str = Field(..., min_length=2, max_length=100, description="Destination city name or district (e.g. 'Tokyo', 'Rome Centro')")
    check_in_date: Optional[str] = Field(default=None, description="Check-in date (YYYY-MM-DD)")
    check_out_date: Optional[str] = Field(default=None, description="Check-out date (YYYY-MM-DD)")
    nights: int = Field(default=3, ge=1, le=30, description="Number of nights for stay calculation")
    guests: int = Field(default=2, ge=1, le=10, description="Number of guests")
    rooms: int = Field(default=1, ge=1, le=5, description="Number of rooms required")
    max_price_per_night: Optional[float] = Field(default=None, ge=10.0, description="Budget cap per night")
    min_rating: float = Field(default=3.5, ge=1.0, le=5.0, description="Minimum guest rating threshold (1.0-5.0)")
    amenities: Optional[List[str]] = Field(default=None, description="Desired amenities like 'Wi-Fi', 'Breakfast', 'Pool', 'Spa'")
    neighborhood: Optional[str] = Field(default=None, description="Preferred neighborhood or district")
    currency: Optional[str] = Field(default=None, description="Preferred currency code")


class HotelSearchTool(BaseTool[HotelSearchInput, dict]):
    """
    Search and recommend accommodations, boutique stays, and luxury hotels
    filtered by price, amenities, rating, and neighborhood.
    """

    name: ClassVar[str] = "hotel_search"
    description: ClassVar[str] = (
        "Search hotels, boutique stays, and accommodations in a destination city "
        "by price per night, guest rating, location, and amenities."
    )
    input_model: ClassVar[type[BaseModel]] = HotelSearchInput
    timeout_seconds: ClassVar[float] = 6.0

    def __init__(self, provider: Optional[BaseTravelProvider] = None) -> None:
        self.provider = provider or MockTravelProvider()

    async def _run(self, input_data: HotelSearchInput) -> dict[str, Any]:
        grounded = DestinationKnowledgeEngine.get_grounded_or_inferred(input_data.city)
        target_currency = (input_data.currency or grounded.currency_code or "USD").upper()
        rate = EXCHANGE_RATES.get(target_currency, 1.0)

        hotel_images = [
            "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&auto=format&fit=crop&q=80",
        ]

        candidates = []
        for idx, h in enumerate(grounded.recommended_accommodations):
            price_usd = float(h.get("price_per_night_usd", 70.0))
            price_converted = round(price_usd * rate, 2)
            rating = float(h.get("rating", 4.7))

            if rating < input_data.min_rating:
                continue
            if input_data.max_price_per_night and price_converted > input_data.max_price_per_night:
                continue
            candidates.append((idx, h, price_converted, rating))

        # Resolve hotel images concurrently instead of sequentially
        img_results = await asyncio.gather(
            *(
                resolve_place_image(
                    h.get("name", f"Boutique {input_data.city.title()} Stay"),
                    destination=grounded.name,
                    timeout_seconds=2.0,
                )
                for _, h, _, _ in candidates
            ),
            return_exceptions=True,
        )

        hotel_list = []
        for (idx, h, price_converted, rating), img_res in zip(candidates, img_results):
            h_name = h.get("name", f"Boutique {input_data.city.title()} Stay")
            h_type = h.get("type", "Boutique Hotel")
            low_meta = f"{h_name} {h_type}".lower()
            price_usd = float(h.get("price_per_night_usd", 70.0))

            if any(k in low_meta for k in ("dharamshala", "ashram", "yatri", "sarai", "trust", "pilgrim", "niwas", "bhakta", "camp", "avas")):
                stay_tier = "shraddhalu_pilgrim"
                stay_tier_label = "Shraddhalu / Pilgrim Stay"
            elif price_usd <= max(25.0, grounded.cost_profile.hotel_per_night_usd.get("budget", 20.0) * 1.4):
                stay_tier = "budget"
                stay_tier_label = "Cheapest / Budget"
            elif price_usd >= max(90.0, grounded.cost_profile.hotel_per_night_usd.get("luxury", 180.0) * 0.7):
                stay_tier = "luxury"
                stay_tier_label = "Luxury / 5★"
            else:
                stay_tier = "mid_range"
                stay_tier_label = "Comfort / Mid-Range"

            total_stay = round(price_converted * input_data.nights * input_data.rooms, 2)
            img_idx = (idx + sum(ord(ch) for ch in input_data.city)) % len(hotel_images)

            img_meta = img_res if isinstance(img_res, dict) else {}
            resolved_img = img_meta.get("image_url") or hotel_images[img_idx]
            hotel_list.append({
                "name": h_name,
                "neighborhood": input_data.neighborhood or f"Central {grounded.name} ({grounded.region})",
                "rating": rating,
                "type": h_type,
                "stay_tier": stay_tier,
                "stay_tier_label": stay_tier_label,
                "price_per_night": price_converted,
                "total_stay_price": total_stay,
                "currency": target_currency,
                "amenities": ["Clean Rooms", "Wi-Fi", "24/7 Front Desk"] if stay_tier in ("shraddhalu_pilgrim", "budget") else ["High-speed Wi-Fi", "Breakfast Included", "City/Scenic View", "24/7 Front Desk"],
                "description": h.get("desc", "Clean, comfortable accommodation in top-rated location."),
                "image_url": resolved_img,
                "image_source": img_meta.get("source") if img_meta.get("image_url") else "fallback_pool",
                "image_verified": bool(img_meta.get("is_verified")),
                "booking_url": f"https://www.booking.com/searchresults.html?ss={quote_plus(f'{h_name} {input_data.city}')}",
            })

        # Sort cheapest -> most luxurious so shraddhalu/budget options appear right at the top
        hotel_list.sort(key=lambda item: item["price_per_night"])

        if not hotel_list:
            cp = grounded.cost_profile
            default_std_usd = cp.hotel_per_night_usd.get("standard", 70.0)
            default_price = round(default_std_usd * rate, 2)
            hotel_list = [
                {
                    "name": f"The Grand {input_data.city.title()} Hotel",
                    "neighborhood": input_data.neighborhood or "Historic Center",
                    "rating": 4.6,
                    "type": "Comfort 3-4★ Hotel",
                    "stay_tier": "mid_range",
                    "stay_tier_label": "Comfort / Mid-Range",
                    "price_per_night": default_price,
                    "total_stay_price": round(default_price * input_data.nights * input_data.rooms, 2),
                    "currency": target_currency,
                    "amenities": ["High-speed Wi-Fi", "Breakfast Included", "City View"],
                    "description": f"Comfortable, top-rated hotel in central {input_data.city.title()}.",
                    "image_url": hotel_images[0],
                    "image_source": "fallback_pool",
                    "image_verified": False,
                    "booking_url": f"https://www.booking.com/searchresults.html?ss={quote_plus(input_data.city)}",
                }
            ]

        cp = grounded.cost_profile
        stay_overview = {
            "cheapest_per_night": round(cp.hotel_per_night_usd.get("budget", 12.0) * rate, 2),
            "comfort_per_night": round(cp.hotel_per_night_usd.get("standard", 40.0) * rate, 2),
            "luxury_per_night": round(cp.hotel_per_night_usd.get("luxury", 150.0) * rate, 2),
            "currency": target_currency,
            "local_shraddhalu_search_url": f"https://www.google.com/maps/search/?api=1&query={quote_plus(f'dharamshala guest house pilgrim stay in {input_data.city}')}",
        }

        return {
            "provider": "grounded_rag_reference",
            "city": input_data.city,
            "nights": input_data.nights,
            "guests": input_data.guests,
            "rooms": input_data.rooms,
            "currency": target_currency,
            "total_accommodations_found": len(hotel_list),
            "stay_overview": stay_overview,
            "hotels": hotel_list,
            **build_verification_meta(
                is_live=False,
                verification_status="reference_estimate",
                source_name="Voyager Curated Reference KB (Static Estimate)",
                source_url=f"https://www.booking.com/searchresults.html?ss={quote_plus(input_data.city)}",
                verification_note="Hotel names, shraddhalu/pilgrim stays, and nightly rates are reference estimates — verify live room availability and exact rates via Booking.com or Google Maps.",
            ),
        }
