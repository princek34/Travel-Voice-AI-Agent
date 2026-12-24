from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import httpx

from backend.app.core.config import settings
from backend.app.core.logging import logger


def is_configured_key(val: Optional[str]) -> bool:
    if not val:
        return False
    low = val.strip().lower()
    if not low or low.startswith("your_") or "dummy" in low or low in {"mock", "mock-key", "changeme"}:
        return False
    return True


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def build_verification_meta(
    *,
    is_live: bool,
    verification_status: str,
    source_name: str,
    source_url: Optional[str] = None,
    verification_note: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Standardized provenance & verification metadata attached to tool outputs.
    verification_status: 'live_verified' | 'reference_estimate' | 'mock_sample' | 'unavailable'
    """
    return {
        "is_live": is_live,
        "verification_status": verification_status,
        "source_name": source_name,
        "source_url": source_url,
        "last_updated": utc_now_iso(),
        "verification_note": verification_note or (
            "Fetched live from an external authoritative API."
            if is_live
            else "Static reference data — verify live availability and pricing before booking."
        ),
    }


_WMO_WEATHER_CODES: Dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Light rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
}


async def fetch_live_weather(city: str, days: int = 3) -> Optional[Dict[str, Any]]:
    """
    Fetches verifiable live weather forecast for a city.
    Priority:
      1. OpenWeatherMap API (when OPENWEATHER_API_KEY is configured)
      2. Open-Meteo Geocoding + Forecast API (free, no API key required)
    Returns None if unreachable or city cannot be resolved.
    """
    forecast_days = max(1, min(int(days), 14))

    # 1. OpenWeatherMap (keyed upgrade)
    if is_configured_key(settings.OPENWEATHER_API_KEY):
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                res = await client.get(
                    "https://api.openweathermap.org/data/2.5/forecast",
                    params={
                        "q": city,
                        "appid": settings.OPENWEATHER_API_KEY,
                        "units": "metric",
                    },
                )
                if res.status_code == 200:
                    data = res.json()
                    items = data.get("list") or []
                    if items:
                        # Group 3-hourly slices into daily summaries
                        daily_buckets: Dict[str, List[Dict[str, Any]]] = {}
                        for entry in items:
                            dt_txt = str(entry.get("dt_txt", ""))
                            day_key = dt_txt.split(" ")[0]
                            if day_key:
                                daily_buckets.setdefault(day_key, []).append(entry)

                        forecast_list = []
                        for idx, (day_key, bucket) in enumerate(list(daily_buckets.items())[:forecast_days]):
                            temps = [float(x["main"]["temp"]) for x in bucket if "main" in x]
                            lows = [float(x["main"]["temp_min"]) for x in bucket if "main" in x]
                            highs = [float(x["main"]["temp_max"]) for x in bucket if "main" in x]
                            humids = [int(x["main"].get("humidity", 60)) for x in bucket if "main" in x]
                            pops = [int(round(float(x.get("pop", 0.0)) * 100)) for x in bucket]
                            cond = bucket[len(bucket) // 2].get("weather", [{}])[0].get("description", "Clear").title()
                            avg_c = round(sum(temps) / len(temps), 1)
                            forecast_list.append({
                                "day": idx + 1,
                                "date": day_key,
                                "date_offset": idx,
                                "temperature_c": avg_c,
                                "temperature_f": round(avg_c * 9 / 5 + 32, 1),
                                "high_c": round(max(highs), 1),
                                "low_c": round(min(lows), 1),
                                "condition": cond,
                                "humidity_percent": int(round(sum(humids) / len(humids))),
                                "precipitation_chance_pct": max(pops) if pops else 0,
                                "summary": f"{cond}, approx {avg_c}°C ({round(avg_c * 9 / 5 + 32, 1)}°F)",
                            })
                        first = forecast_list[0]
                        city_name = data.get("city", {}).get("name") or city
                        return {
                            "city": city_name,
                            "latitude": data.get("city", {}).get("coord", {}).get("lat"),
                            "longitude": data.get("city", {}).get("coord", {}).get("lon"),
                            "current_temp": first["temperature_c"],
                            "current_condition": first["condition"],
                            "forecast": forecast_list,
                            **build_verification_meta(
                                is_live=True,
                                verification_status="live_verified",
                                source_name="OpenWeatherMap Live API",
                                source_url="https://openweathermap.org/city",
                                verification_note="Live 5-day forecast fetched from OpenWeatherMap.",
                            ),
                        }
        except Exception as exc:
            logger.debug(f"OpenWeatherMap lookup failed for '{city}': {exc}")

    # 2. Open-Meteo (free, zero-key verifiable live forecast)
    if not settings.PREFER_LIVE_FREE_APIS:
        return None

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            geo = await client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": city, "count": 1, "language": "en", "format": "json"},
            )
            if geo.status_code != 200:
                return None
            results = geo.json().get("results") or []
            if not results:
                return None

            place = results[0]
            lat = place["latitude"]
            lon = place["longitude"]
            resolved_name = place.get("name") or city
            country = place.get("country") or ""

            wx = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,weather_code",
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                    "timezone": "auto",
                    "forecast_days": forecast_days,
                },
            )
            if wx.status_code != 200:
                return None
            wdata = wx.json()
            daily = wdata.get("daily") or {}
            dates = daily.get("time") or []
            maxs = daily.get("temperature_2m_max") or []
            mins = daily.get("temperature_2m_min") or []
            codes = daily.get("weather_code") or []
            pops = daily.get("precipitation_probability_max") or []
            current = wdata.get("current") or {}

            if not dates:
                return None

            forecast_list = []
            for idx, day_date in enumerate(dates[:forecast_days]):
                hi = float(maxs[idx]) if idx < len(maxs) and maxs[idx] is not None else 22.0
                lo = float(mins[idx]) if idx < len(mins) and mins[idx] is not None else 15.0
                avg_c = round((hi + lo) / 2, 1)
                code = int(codes[idx]) if idx < len(codes) and codes[idx] is not None else 0
                cond = _WMO_WEATHER_CODES.get(code, "Clear")
                pop = int(pops[idx]) if idx < len(pops) and pops[idx] is not None else 0
                forecast_list.append({
                    "day": idx + 1,
                    "date": day_date,
                    "date_offset": idx,
                    "temperature_c": avg_c,
                    "temperature_f": round(avg_c * 9 / 5 + 32, 1),
                    "high_c": round(hi, 1),
                    "low_c": round(lo, 1),
                    "condition": cond,
                    "humidity_percent": int(current.get("relative_humidity_2m", 60)),
                    "precipitation_chance_pct": pop,
                    "summary": f"{cond}, {round(lo, 1)}–{round(hi, 1)}°C ({pop}% precip.)",
                })

            curr_temp = float(current.get("temperature_2m", forecast_list[0]["temperature_c"]))
            curr_cond = _WMO_WEATHER_CODES.get(int(current.get("weather_code", 0)), forecast_list[0]["condition"])
            display_loc = f"{resolved_name}, {country}".strip(", ")
            return {
                "city": resolved_name,
                "location_label": display_loc,
                "latitude": lat,
                "longitude": lon,
                "current_temp": round(curr_temp, 1),
                "current_condition": curr_cond,
                "forecast": forecast_list,
                **build_verification_meta(
                    is_live=True,
                    verification_status="live_verified",
                    source_name="Open-Meteo Live Forecast",
                    source_url=f"https://open-meteo.com/en/docs#latitude={lat}&longitude={lon}",
                    verification_note=f"Live verified weather forecast for {display_loc} via Open-Meteo.",
                ),
            }
    except Exception as exc:
        logger.debug(f"Open-Meteo lookup failed for '{city}': {exc}")
        return None


async def fetch_live_exchange_rate(from_currency: str, to_currency: str, amount: float) -> Optional[Dict[str, Any]]:
    """
    Fetches verifiable live exchange rate.
    Priority:
      1. ExchangeRate-API (when EXCHANGERATE_API_KEY is configured)
      2. Frankfurter ECB API (free, no API key required)
    Returns None if unreachable or unsupported pair.
    """
    fc = from_currency.upper().strip()
    tc = to_currency.upper().strip()
    if fc == tc:
        return {
            "rate": 1.0,
            "converted_amount": round(amount, 2),
            **build_verification_meta(
                is_live=True,
                verification_status="live_verified",
                source_name="Identity Rate (Same Currency)",
                source_url=None,
                verification_note="Source and target currencies are identical.",
            ),
        }

    # 1. ExchangeRate-API (keyed upgrade)
    if is_configured_key(settings.EXCHANGERATE_API_KEY):
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                res = await client.get(
                    f"https://v6.exchangerate-api.com/v6/{settings.EXCHANGERATE_API_KEY}/pair/{fc}/{tc}/{amount}"
                )
                if res.status_code == 200:
                    data = res.json()
                    if data.get("result") == "success":
                        return {
                            "rate": round(float(data["conversion_rate"]), 6),
                            "converted_amount": round(float(data["conversion_result"]), 2),
                            **build_verification_meta(
                                is_live=True,
                                verification_status="live_verified",
                                source_name="ExchangeRate-API (Live)",
                                source_url="https://www.exchangerate-api.com/",
                                verification_note=f"Updated {data.get('time_last_update_utc', 'recently')}.",
                            ),
                        }
        except Exception as exc:
            logger.debug(f"ExchangeRate-API lookup failed for {fc}->{tc}: {exc}")

    # 2. Frankfurter ECB API (free, zero-key verifiable rates)
    if not settings.PREFER_LIVE_FREE_APIS:
        return None

    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            res = await client.get(
                "https://api.frankfurter.app/latest",
                params={"from": fc, "to": tc, "amount": amount},
            )
            if res.status_code == 200:
                data = res.json()
                rates = data.get("rates") or {}
                if tc in rates:
                    converted = float(rates[tc])
                    rate = converted / max(amount, 1e-9)
                    date_str = data.get("date", "latest")
                    return {
                        "rate": round(rate, 6),
                        "converted_amount": round(converted, 2),
                        **build_verification_meta(
                            is_live=True,
                            verification_status="live_verified",
                            source_name=f"European Central Bank / Frankfurter ({date_str})",
                            source_url=f"https://api.frankfurter.app/latest?from={fc}&to={tc}",
                            verification_note=f"Official ECB reference exchange rate published for {date_str}.",
                        ),
                    }
    except Exception as exc:
        logger.debug(f"Frankfurter lookup failed for {fc}->{tc}: {exc}")

    return None
