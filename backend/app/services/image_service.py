from __future__ import annotations

import asyncio
import json
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional
import httpx

from backend.app.core.config import settings
from backend.app.core.logging import logger

_DISK_CACHE_PATH = Path(__file__).resolve().parents[3] / ".cache" / "verified_place_images.json"
_DISK_CACHE_LOADED = False

# Iconic landmarks belonging strictly to specific cities — NEVER allow them to leak into another city's results!
_EXCLUSIVE_LANDMARK_GUARDS: Dict[str, tuple[str, ...]] = {
    "taj mahal": ("agra", "taj mahal", "taj"),
    "india gate": ("delhi", "new delhi", "india gate"),
    "qutub minar": ("delhi", "new delhi", "qutub"),
    "red fort": ("delhi", "new delhi", "red fort", "lal qila"),
    "hawa mahal": ("jaipur", "hawa mahal"),
    "golden temple": ("amritsar", "harmandir", "golden temple"),
    "eiffel tower": ("paris", "eiffel"),
    "colosseum": ("rome", "colosseum"),
    "burj khalifa": ("dubai", "burj khalifa"),
    "statue of liberty": ("new york", "nyc", "liberty"),
}


def _passes_cross_city_guard(title: str, image_url: str, raw_query: str, raw_dest: str) -> bool:
    ctx = f"{raw_query} {raw_dest}".lower()
    hay = f"{title} {image_url}".lower().replace("_", " ").replace("-", " ")
    for landmark, allowed_tokens in _EXCLUSIVE_LANDMARK_GUARDS.items():
        if landmark in hay and not any(tok in ctx for tok in allowed_tokens):
            return False
    return True


def _is_key_set(val: Optional[str]) -> bool:
    if not val:
        return False
    low = val.strip().lower()
    if not low or low.startswith("your_") or "dummy" in low or low in {"mock", "mock-key", "changeme"}:
        return False
    return True


_NOISY_WIKI_TITLE_PATTERNS = [
    re.compile(p, re.IGNORECASE)
    for p in [
        r"\bdisambiguation\b",
        r"^list of\b",
        r"\brailway station\b",
        r"\bairport\b",
        r"\bdistrict\b",
        r"\bconstituency\b",
        r"\belection\b",
        r"\buniversity\b",
        r"\bcollege\b",
        r"\bschool\b",
        r"\bhospital\b",
        r"\bmunicipality\b",
        r"\bcorporation\b",
        r"\bpolice\b",
        r"\bhighway\b",
        r"\b\(film\)\b",
        r"\b\(song\)\b",
        r"\b\(album\)\b",
        r"\b\(tv series\)\b",
        r"\b\(novel\)\b",
        r"\bpin code\b",
        r"\bkingdom of\b",
    ]
]


def _is_noisy_wiki_title(title: str) -> bool:
    return any(p.search(title) for p in _NOISY_WIKI_TITLE_PATTERNS)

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


def _load_disk_cache() -> None:
    global _DISK_CACHE_LOADED
    if _DISK_CACHE_LOADED:
        return
    _DISK_CACHE_LOADED = True
    try:
        if _DISK_CACHE_PATH.exists():
            data = json.loads(_DISK_CACHE_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                now = time.time()
                for k, v in (data.get("images") or {}).items():
                    if isinstance(v, dict) and v.get("image_url") and _is_valid_photo_url(v.get("image_url")):
                        _IMAGE_CACHE[k] = (now, v)
                for k, v in (data.get("famous") or {}).items():
                    if isinstance(v, list) and v:
                        _FAMOUS_PLACES_CACHE[k] = (now, v)
    except Exception as exc:
        logger.debug(f"Could not load persistent image cache: {exc}")


def _save_disk_cache() -> None:
    try:
        _DISK_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "images": {k: v[1] for k, v in list(_IMAGE_CACHE.items())[-_IMAGE_CACHE_MAX_SIZE:]},
            "famous": {k: v[1] for k, v in list(_FAMOUS_PLACES_CACHE.items())[-200:]},
        }
        _DISK_CACHE_PATH.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    except Exception as exc:
        logger.debug(f"Could not save persistent image cache: {exc}")


def clear_image_cache() -> None:
    _IMAGE_CACHE.clear()
    _FAMOUS_PLACES_CACHE.clear()
    try:
        if _DISK_CACHE_PATH.exists():
            _DISK_CACHE_PATH.unlink()
    except Exception:
        pass


def _cache_get(key: str) -> Optional[Dict[str, Any]]:
    _load_disk_cache()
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
        oldest_key = min(_IMAGE_CACHE.items(), key=lambda kv: kv[1][0])[0]
        _IMAGE_CACHE.pop(oldest_key, None)
    _IMAGE_CACHE[key] = (time.time(), val)
    _save_disk_cache()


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
    if not _is_key_set(settings.UNSPLASH_ACCESS_KEY):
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
    if not _is_key_set(settings.PEXELS_API_KEY):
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


async def _fetch_wiki_exact_title(
    client: httpx.AsyncClient,
    title_query: str,
    headers: Dict[str, str],
    raw_query: str = "",
    raw_dest: str = "",
) -> Optional[Dict[str, Any]]:
    """Fetches the canonical HD (1280px) Wikipedia article hero photo via Action API, then REST Summary fallback."""
    # 1. Action API first so we get crisp 1280px thumbnails (instead of REST Summary's 330px)
    resp = await client.get(
        "https://en.wikipedia.org/w/api.php",
        params={
            "action": "query",
            "titles": title_query,
            "redirects": 1,
            "prop": "pageimages|extracts|info",
            "inprop": "url",
            "exintro": 1,
            "explaintext": 1,
            "exchars": 240,
            "piprop": "thumbnail|original",
            "pithumbsize": 1280,
            "format": "json",
        },
        headers=headers,
    )
    if resp.status_code == 200:
        pages = list((resp.json().get("query") or {}).get("pages", {}).values())
        for page in pages:
            if page.get("missing") is not None:
                continue
            title = str(page.get("title", ""))
            if _is_noisy_wiki_title(title):
                continue
            thumb = (page.get("thumbnail") or {}).get("source") or (page.get("original") or {}).get("source")
            if not _is_valid_photo_url(thumb):
                continue
            if not _passes_cross_city_guard(title, thumb, raw_query or title_query, raw_dest):
                continue
            page_url = page.get("fullurl") or f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"
            return {
                "title": title,
                "image_url": thumb,
                "description": str(page.get("extract", "")),
                "source_url": page_url,
                "attribution": f"Wikimedia Commons / Wikipedia ({title})",
            }

    # 2. REST Summary fallback (use originalimage when larger than small thumbnail)
    try:
        rest_url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{title_query.strip().replace(' ', '_')}"
        r_rest = await client.get(rest_url, headers=headers, follow_redirects=True)
        if r_rest.status_code == 200:
            data = r_rest.json()
            if data.get("type") not in ("disambiguation", "no-extract"):
                title = str(data.get("title", ""))
                thumb = (data.get("originalimage") or {}).get("source") or (data.get("thumbnail") or {}).get("source")
                if (
                    title
                    and not _is_noisy_wiki_title(title)
                    and _is_valid_photo_url(thumb)
                    and _passes_cross_city_guard(title, thumb, raw_query or title_query, raw_dest)
                ):
                    page_url = ((data.get("content_urls") or {}).get("desktop") or {}).get("page") or f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"
                    return {
                        "title": title,
                        "image_url": thumb,
                        "description": str(data.get("extract", ""))[:240],
                        "source_url": page_url,
                        "attribution": f"Wikimedia Commons / Wikipedia ({title})",
                    }
    except Exception:
        pass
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

    # 1. Exact canonical Wikipedia article lookup FIRST (returns the iconic city/landmark photo!)
    exact_titles = [raw_query]
    cleaned = _clean_place_query(raw_query)
    if cleaned and cleaned.lower() != raw_query.lower():
        exact_titles.append(cleaned)
    for t_cand in exact_titles:
        exact = await _fetch_wiki_exact_title(client, t_cand, headers, raw_query=raw_query, raw_dest=raw_dest)
        if exact:
            return {
                "query": raw_query,
                "destination": raw_dest or None,
                "title": exact["title"],
                "image_url": exact["image_url"],
                "source": "wikimedia_commons",
                "source_url": exact["source_url"],
                "attribution": exact["attribution"],
                "is_verified": True,
                "top_sights": [exact],
            }

    # 2. Fallback relevance-filtered Wikipedia search (with strict cross-city monument guard!)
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

            if _is_noisy_wiki_title(title):
                continue

            if dest_tokens and not any(tok in combined for tok in dest_tokens):
                if len(place_tokens) < 2 or not all(tok in title_lower for tok in place_tokens[:2]):
                    continue

            if place_tokens and not any(tok in combined for tok in place_tokens):
                continue

            thumb = page.get("thumbnail", {}).get("source") or page.get("original", {}).get("source")
            if not _is_valid_photo_url(thumb):
                continue
            if not _passes_cross_city_guard(title, thumb, raw_query, raw_dest):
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
        and not _is_key_set(settings.UNSPLASH_ACCESS_KEY)
        and not _is_key_set(settings.PEXELS_API_KEY)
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


_FAMOUS_PLACES_CACHE: Dict[str, tuple[float, List[Dict[str, Any]]]] = {}


async def _suggest_famous_places_via_gemini(destination: str, max_items: int = 6) -> List[Dict[str, str]]:
    """
    Uses the configured Gemini API key to identify the canonical most famous tourist places
    and iconic cultural experiences (e.g., forts, lakes, desert dunes, traditional folk dance)
    for ANY searched city (even with minor typos).
    """
    if not _is_key_set(settings.GEMINI_API_KEY) or not settings.PREFER_LIVE_FREE_APIS:
        return []
    prompt = (
        f"For the travel destination '{destination}', list the {max_items} most famous real tourist landmarks "
        f"and iconic cultural/visual experiences (include signature monuments, nature/desert/beach, and famous local folk dance or festival if applicable). "
        f"Use exact Wikipedia article titles when possible so photos match accurately. "
        f'Return ONLY valid JSON array of objects with keys "name" and "tag" (2-3 word label), e.g.: '
        f'[{{"name": "Jaisalmer Fort", "tag": "Golden Fort"}}, {{"name": "Kalbelia", "tag": "Desert Folk Dance"}}]'
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"
    headers = {"x-goog-api-key": settings.GEMINI_API_KEY, "Content-Type": "application/json"}
    payload = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "maxOutputTokens": 400},
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            res = await client.post(url, json=payload, headers=headers)
            if res.status_code != 200:
                return []
            parts = ((res.json().get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
            raw = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
            m = re.search(r"\[[\s\S]*\]", raw)
            if not m:
                return []
            items = json.loads(m.group(0))
            if not isinstance(items, list):
                return []
            out: List[Dict[str, str]] = []
            for it in items:
                if isinstance(it, dict) and str(it.get("name", "")).strip():
                    out.append({
                        "name": str(it["name"]).strip()[:80],
                        "tag": str(it.get("tag") or "Famous Sight").strip()[:32],
                    })
            return out[:max_items]
    except Exception as exc:
        logger.debug(f"Gemini famous places suggestion failed for '{destination}': {exc}")
        return []


async def resolve_famous_places(destination: str, max_items: int = 6) -> List[Dict[str, Any]]:
    """
    Returns up to `max_items` most famous tourist landmarks & cultural experiences
    for ANY destination with verified, unique location-matched photos.
    """
    clean_dest = (destination or "").strip()
    if len(clean_dest) < 2:
        return []

    if (
        not settings.PREFER_LIVE_FREE_APIS
        and not _is_key_set(settings.UNSPLASH_ACCESS_KEY)
        and not _is_key_set(settings.PEXELS_API_KEY)
    ):
        return []

    cache_key = clean_dest.lower()
    _load_disk_cache()
    cached = _FAMOUS_PLACES_CACHE.get(cache_key)
    if cached and (time.time() - cached[0]) < _IMAGE_CACHE_TTL_SEC:
        return cached[1]

    # 1. Gather candidate famous landmark names (Gemini + RAG KB if indexed)
    candidates: List[Dict[str, str]] = []
    seen_names: set[str] = set()

    def _add_candidate(name: str, tag: str):
        key = name.strip().lower()
        if key and key not in seen_names:
            seen_names.add(key)
            candidates.append({"name": name.strip(), "tag": tag.strip()})

    gemini_items = await _suggest_famous_places_via_gemini(clean_dest, max_items=max_items + 2)
    for g in gemini_items:
        _add_candidate(g["name"], g["tag"])

    if len(candidates) < max_items:
        try:
            from backend.app.agents.rag import DestinationKnowledgeEngine
            grounded = DestinationKnowledgeEngine.get_grounded_or_inferred(clean_dest)
            if grounded.country != "Global":
                for att in grounded.must_visit_attractions:
                    _add_candidate(att.get("title", ""), str(att.get("category", "Famous Sight")).title())
        except Exception:
            pass

    # 2. Always add Wikipedia tourist attractions search if we still need candidates
    if len(candidates) < max_items:
        headers = {"User-Agent": "VoyagerTravelVoiceAI/2.0 (https://github.com/princek34/Travel-Voice-AI-Agent)"}
        try:
            async with httpx.AsyncClient(timeout=4.5) as client:
                resp = await client.get(
                    "https://en.wikipedia.org/w/api.php",
                    params={
                        "action": "query",
                        "generator": "search",
                        "gsrsearch": f"{clean_dest} tourist attractions",
                        "gsrlimit": 10,
                        "prop": "pageimages|info",
                        "inprop": "url",
                        "piprop": "thumbnail",
                        "pithumbsize": 1000,
                        "format": "json",
                    },
                    headers=headers,
                )
                if resp.status_code == 200:
                    pages = sorted(
                        (resp.json().get("query") or {}).get("pages", {}).values(),
                        key=lambda p: p.get("index", 999),
                    )
                    for page in pages:
                        title = str(page.get("title", ""))
                        if _is_noisy_wiki_title(title):
                            continue
                        thumb = (page.get("thumbnail") or {}).get("source")
                        if _is_valid_photo_url(thumb):
                            _add_candidate(title, "Top Attraction")
        except Exception as exc:
            logger.debug(f"Wikipedia famous-places search failed for '{clean_dest}': {exc}")

    # 3. Resolve verified, unique photo per landmark concurrently
    slice_cands = candidates[: max_items + 2]
    resolved_imgs = await asyncio.gather(
        *(resolve_place_image(c["name"], destination=clean_dest, timeout_seconds=3.5) for c in slice_cands),
        return_exceptions=True,
    )

    landmarks: List[Dict[str, Any]] = []
    used_urls: set[str] = set()
    for cand, img_res in zip(slice_cands, resolved_imgs):
        if not isinstance(img_res, dict) or not img_res.get("image_url"):
            continue
        url = img_res["image_url"]
        if url in used_urls:
            continue
        used_urls.add(url)
        landmarks.append({
            "name": cand["name"],
            "title": img_res.get("title") or cand["name"],
            "tag": cand["tag"],
            "image_url": url,
            "source": img_res.get("source"),
            "source_url": img_res.get("source_url"),
            "attribution": img_res.get("attribution"),
            "is_verified": bool(img_res.get("is_verified")),
        })
        if len(landmarks) >= max_items:
            break

    if landmarks:
        if len(_FAMOUS_PLACES_CACHE) >= _IMAGE_CACHE_MAX_SIZE:
            oldest = min(_FAMOUS_PLACES_CACHE.items(), key=lambda kv: kv[1][0])[0]
            _FAMOUS_PLACES_CACHE.pop(oldest, None)
        _FAMOUS_PLACES_CACHE[cache_key] = (time.time(), landmarks)
        _save_disk_cache()

    return landmarks


async def enrich_itinerary_images(itinerary_dict: Dict[str, Any]) -> Dict[str, Any]:
    """
    Concurrently enriches an itinerary dict with verified location-matched image URLs
    for the hero destination, most famous tourist landmarks/cultural highlights, and every scheduled activity.
    """
    dest = str(itinerary_dict.get("destination") or "").strip()
    if not dest:
        return itinerary_dict

    tasks: List[tuple[str, Any]] = [
        ("hero", resolve_place_image(dest, destination=dest, timeout_seconds=3.5)),
        ("famous", resolve_famous_places(dest, max_items=6)),
    ]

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

    # Apply famous landmarks gallery
    famous_res = results[1] if len(results) > 1 else None
    if isinstance(famous_res, list) and famous_res:
        itinerary_dict["top_landmarks"] = famous_res
        # If hero wasn't resolved directly, promote the #1 iconic landmark photo as hero!
        if not itinerary_dict.get("image_url"):
            top = famous_res[0]
            itinerary_dict["image_url"] = top["image_url"]
            itinerary_dict["image_source"] = top.get("source")
            itinerary_dict["image_attribution"] = top.get("attribution")
            itinerary_dict["image_verified"] = bool(top.get("is_verified"))

    # Apply activities
    for act, res in zip(act_refs, results[2:]):
        if isinstance(res, dict) and res.get("image_url"):
            act["image_url"] = res["image_url"]
            act["image_source"] = res.get("source")
            act["image_attribution"] = res.get("attribution")
            act["image_verified"] = bool(res.get("is_verified"))
            if res.get("source_url"):
                act["source_url"] = res["source_url"]

    return itinerary_dict
