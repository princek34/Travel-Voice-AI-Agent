from __future__ import annotations

import asyncio
import re
import time
from typing import Any, Dict, List, Optional
import httpx

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.tools.providers.live import is_configured_key

_BLOCKED_IMAGE_PATTERNS = [
    re.compile(p, re.IGNORECASE)
    for p in [
        r"\.svg(\?|$)",
        r"flag",
        r"map",
        r"locator",
        r"logo",
        r"coat[_ -]?of[_ -]?arms",
        r"emblem",
        r"seal",
        r"icon",
        r"symbol",
        r"blank",
        r"silhouette",
        r"disambig",
        r"commons-logo",
        r"wikimedia[-_ ]logo",
        r"wikimediafoundation",
        r"question_book",
        r"stub",
    ]
]

_PLACE_STOP_WORDS = {
    "the", "and", "for", "with", "from", "near", "tour", "visit", "walk", "walking",
    "day", "morning", "afternoon", "evening", "night", "sunrise", "sunset", "local",
    "traditional", "authentic", "historic", "central", "famous", "best", "top",
    "explore", "exploration", "trip", "stay", "free", "guide", "tasting", "lunch",
    "dinner", "breakfast", "view", "viewpoint", "scenic", "panoramic", "heritage",
    "grand", "early", "peaceful", "mesmerizing", "holy", "sacred", "divine",
    "darshan", "mahaprasad", "prasad", "langar", "welcome", "farewell", "regional",
    "specialty", "artisan", "contemporary", "boutique", "recommended",
}

_IMAGE_CACHE: Dict[str, tuple[float, Dict[str, Any]]] = {}
_IMAGE_CACHE_TTL_SEC = 6 * 3600
_IMAGE_CACHE_MAX_SIZE = 500


def clear_image_cache() -> None:
    _IMAGE_CACHE.clear()


def _cache_get(key: str) -> Optional[Dict[str, Any]]:
    item = _IMAGE_CACHE.get(key)
    if not item:
        return None
    ts, val = item
    if (time.time() - ts) < _IMAGE_CACHE_TTL_SEC:
        return val
    _IMAGE_CACHE.pop(key, None)
    return None


def _cache_set(key: str, val: Dict[str, Any]) -> None:
    if len(_IMAGE_CACHE) >= _IMAGE_CACHE_MAX_SIZE:
        # Evict oldest entry
        oldest_key = min(_IMAGE_CACHE.items(), key=lambda kv: kv[1][0])[0]
        _IMAGE_CACHE.pop(oldest_key, None)
    _IMAGE_CACHE[key] = (time.time(), val)


def _is_valid_photo_url(url: Optional[str]) -> bool:
    if not url or not url.startswith("http"):
        return False
    return not any(p.search(url) for p in _BLOCKED_IMAGE_PATTERNS)


def _clean_place_query(query: str) -> str:
    cleaned = re.sub(r"\([^)]*\)", " ", query)
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", " ", cleaned)
    tokens = [w for w in cleaned.split() if len(w) >= 3 and w.lower() not in _PLACE_STOP_WORDS]
    return " ".join(tokens[:6]).strip() or query.strip()


def _extract_tokens(text: str) -> List[str]:
    return [
        w for w in re.sub(r"[^a-z0-9\s]", " ", text.lower()).split()
        if len(w) >= 3 and w not in _PLACE_STOP_WORDS
    ]


async def _fetch_unsplash(client: httpx.AsyncClient, query: str, raw_query: str, raw_dest: str) -> Optional[Dict[str, Any]]:
    if not is_configured_key(settings.UNSPLASH_ACCESS_KEY):
        return None
    try:
        resp = await client.get(
            "https://api.unsplash.com/search/photos",
            params={"query": query, "per_page": 6, "orientation": "landscape", "content_filter": "high"},
            headers={"Authorization": f"Client-ID {settings.UNSPLASH_ACCESS_KEY}"},
        )
        if resp.status_code != 200:
            return None
        results = resp.json().get("results") or []
        if not results:
            return None
        sights = []
        for item in results:
            img_url = (item.get("urls") or {}).get("regular") or (item.get("urls") or {}).get("small")
            if not _is_valid_photo_url(img_url):
                continue
            author = (item.get("user") or {}).get("name") or "Unsplash"
            desc = item.get("description") or item.get("alt_description") or raw_query
            page_url = (item.get("links") or {}).get("html")
            sights.append({
                "title": str(desc)[:90],
                "image_url": img_url,
                "description": str(desc)[:200],
                "attribution": f"Photo by {author} on Unsplash",
                "source_url": page_url,
            })
        if not sights:
            return None
        primary = sights[0]
        return {
            "query": raw_query,
            "destination": raw_dest or None,
            "title": raw_query,
            "image_url": primary["image_url"],
            "source": "unsplash",
            "source_url": primary.get("source_url"),
            "attribution": primary.get("attribution"),
            "is_verified": True,
            "top_sights": sights[:6],
        }
    except Exception as err:
        logger.debug(f"Unsplash image search failed for '{query}': {err}")
        return None


async def _fetch_pexels(client: httpx.AsyncClient, query: str, raw_query: str, raw_dest: str) -> Optional[Dict[str, Any]]:
    if not is_configured_key(settings.PEXELS_API_KEY):
        return None
    try:
        resp = await client.get(
            "https://api.pexels.com/v1/search",
            params={"query": query, "per_page": 6, "orientation": "landscape"},
            headers={"Authorization": settings.PEXELS_API_KEY},
        )
        if resp.status_code != 200:
            return None
        photos = resp.json().get("photos") or []
        if not photos:
            return None
        sights = []
        for p in photos:
            img_url = (p.get("src") or {}).get("large") or (p.get("src") or {}).get("medium")
            if not _is_valid_photo_url(img_url):
                continue
            author = p.get("photographer") or "Pexels"
            alt = p.get("alt") or raw_query
            sights.append({
                "title": str(alt)[:90],
                "image_url": img_url,
                "description": str(alt)[:200],
                "attribution": f"Photo by {author} on Pexels",
                "source_url": p.get("url"),
            })
        if not sights:
            return None
        primary = sights[0]
        return {
            "query": raw_query,
            "destination": raw_dest or None,
            "title": raw_query,
            "image_url": primary["image_url"],
            "source": "pexels",
            "source_url": primary.get("source_url"),
            "attribution": primary.get("attribution"),
            "is_verified": True,
            "top_sights": sights[:6],
        }
    except Exception as err:
        logger.debug(f"Pexels image search failed for '{query}': {err}")
        return None


async def _fetch_wikimedia(
    client: httpx.AsyncClient,
    unique_candidates: List[str],
    raw_query: str,
    raw_dest: str,
    place_tokens: List[str],
    dest_tokens: List[str],
) -> Optional[Dict[str, Any]]:
    wiki_url = "https://en.wikipedia.org/w/api.php"
    headers = {"User-Agent": "VoyagerTravelVoiceAI/2.0 (https://github.com/princek34/Travel-Voice-AI-Agent)"}

    for search_term in unique_candidates:
        params = {
            "action": "query",
            "generator": "search",
            "gsrsearch": search_term,
            "gsrlimit": 8,
            "prop": "pageimages|extracts|info",
            "inprop": "url",
            "exintro": 1,
            "explaintext": 1,
            "exchars": 240,
            "piprop": "thumbnail|original",
            "pithumbsize": 1200,
            "format": "json",
        }
        resp = await client.get(wiki_url, params=params, headers=headers)
        if resp.status_code != 200:
            continue

        data = resp.json()
        pages = list(data.get("query", {}).get("pages", {}).values())
        pages.sort(key=lambda p: p.get("index", 999))

        sights = []
        primary_image = None
        primary_title = raw_query
        primary_url = None

        for page in pages:
            title = str(page.get("title", ""))
            title_lower = title.lower()
            extract = str(page.get("extract", ""))
            combined = f"{title_lower} {extract.lower()}"

            if "disambiguation" in title_lower or title_lower.startswith("list of "):
                continue

            if dest_tokens and not any(tok in combined for tok in dest_tokens):
                if len(place_tokens) < 2 or not all(tok in title_lower for tok in place_tokens[:2]):
                    continue

            if place_tokens and not any(tok in combined for tok in place_tokens):
                continue

            thumb = page.get("thumbnail", {}).get("source") or page.get("original", {}).get("source")
            if not _is_valid_photo_url(thumb):
                continue

            page_url = page.get("fullurl") or f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"
            if not primary_image:
                primary_image = thumb
                primary_title = title
                primary_url = page_url

            sights.append({
                "title": title,
                "image_url": thumb,
                "description": extract,
                "attribution": f"Wikimedia Commons / Wikipedia ({title})",
                "source_url": page_url,
            })

        if primary_image:
            return {
                "query": raw_query,
                "destination": raw_dest or None,
                "title": primary_title,
                "image_url": primary_image,
                "source": "wikimedia_commons",
                "source_url": primary_url,
                "attribution": f"Wikimedia Commons / Wikipedia ({primary_title})",
                "is_verified": True,
                "top_sights": sights[:6],
            }
    return None


async def resolve_place_image(
    query: str,
    destination: Optional[str] = None,
    timeout_seconds: float = 4.5,
) -> Dict[str, Any]:
    """
    Resolves a verified, location-matched photo for a place, landmark, or hotel.
    Provider priority:
      1. Unsplash API (when UNSPLASH_ACCESS_KEY is configured)
      2. Pexels API (when PEXELS_API_KEY is configured)
      3. Wikipedia / Wikimedia Commons API (free, zero-key verified match)
    Never returns an unrelated fallback image — returns image_url=None if no verified match is found.
    """
    raw_query = (query or "").strip()
    raw_dest = (destination or "").strip()
    if len(raw_query) < 2:
        return {
            "query": raw_query,
            "destination": raw_dest or None,
            "title": raw_query,
            "image_url": None,
            "source": "none",
            "is_verified": False,
            "top_sights": [],
        }

    # Respect offline/disabled live free API toggle when no keyed image API is set
    if (
        not settings.PREFER_LIVE_FREE_APIS
        and not is_configured_key(settings.UNSPLASH_ACCESS_KEY)
        and not is_configured_key(settings.PEXELS_API_KEY)
    ):
        return {
            "query": raw_query,
            "destination": raw_dest or None,
            "title": raw_query,
            "image_url": None,
            "source": "none",
            "source_url": None,
            "attribution": None,
            "is_verified": False,
            "top_sights": [],
        }

    cache_key = f"{raw_query.lower()}::{raw_dest.lower()}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    cleaned_query = _clean_place_query(raw_query)
    dest_tokens = _extract_tokens(raw_dest)
    place_tokens = _extract_tokens(cleaned_query)

    search_candidates: List[str] = []
    if raw_dest and raw_dest.lower() not in cleaned_query.lower():
        search_candidates.append(f"{cleaned_query} {raw_dest}".strip())
    search_candidates.append(cleaned_query)
    if raw_query.lower() != cleaned_query.lower():
        search_candidates.append(raw_query)

    seen_terms: set[str] = set()
    unique_candidates = []
    for term in search_candidates:
        if term and term.lower() not in seen_terms:
            seen_terms.add(term.lower())
            unique_candidates.append(term)

    primary_search = unique_candidates[0] if unique_candidates else raw_query

    try:
        async with httpx.AsyncClient(timeout=timeout_seconds) as client:
            # 1. Unsplash API key
            unsplash_res = await _fetch_unsplash(client, primary_search, raw_query, raw_dest)
            if unsplash_res:
                _cache_set(cache_key, unsplash_res)
                return unsplash_res

            # 2. Pexels API key
            pexels_res = await _fetch_pexels(client, primary_search, raw_query, raw_dest)
            if pexels_res:
                _cache_set(cache_key, pexels_res)
                return pexels_res

            # 3. Wikimedia Commons / Wikipedia verified search
            wiki_res = await _fetch_wikimedia(client, unique_candidates, raw_query, raw_dest, place_tokens, dest_tokens)
            if wiki_res:
                _cache_set(cache_key, wiki_res)
                return wiki_res
    except Exception as err:
        logger.warning(f"Dynamic image search failed for '{raw_query}': {err}")

    return {
        "query": raw_query,
        "destination": raw_dest or None,
        "title": raw_query,
        "image_url": None,
        "source": "none",
        "source_url": None,
        "attribution": None,
        "is_verified": False,
        "top_sights": [],
    }


async def enrich_itinerary_images(itinerary_dict: Dict[str, Any]) -> Dict[str, Any]:
    """
    Concurrently enriches an itinerary dict with verified location-matched image URLs
    for the hero destination and every scheduled activity.
    """
    dest = str(itinerary_dict.get("destination") or "").strip()
    if not dest:
        return itinerary_dict

    tasks: List[tuple[str, Any]] = []
    # Hero image
    tasks.append(("hero", resolve_place_image(dest, destination=dest, timeout_seconds=3.0)))

    act_refs: List[Dict[str, Any]] = []
    for day in itinerary_dict.get("days") or []:
        for act in day.get("activities") or []:
            if not act.get("image_url"):
                title = str(act.get("title") or "").strip()
                if title:
                    act_refs.append(act)
                    tasks.append(("act", resolve_place_image(title, destination=dest, timeout_seconds=3.0)))

    results = await asyncio.gather(*(t[1] for t in tasks), return_exceptions=True)

    # Apply hero
    hero_res = results[0] if results else None
    if isinstance(hero_res, dict) and hero_res.get("image_url"):
        itinerary_dict["image_url"] = hero_res["image_url"]
        itinerary_dict["image_source"] = hero_res.get("source")
        itinerary_dict["image_attribution"] = hero_res.get("attribution")
        itinerary_dict["image_verified"] = bool(hero_res.get("is_verified"))

    # Apply activities
    for act, res in zip(act_refs, results[1:]):
        if isinstance(res, dict) and res.get("image_url"):
            act["image_url"] = res["image_url"]
            act["image_source"] = res.get("source")
            act["image_attribution"] = res.get("attribution")
            act["image_verified"] = bool(res.get("is_verified"))
            if res.get("source_url"):
                act["source_url"] = res["source_url"]

    return itinerary_dict
