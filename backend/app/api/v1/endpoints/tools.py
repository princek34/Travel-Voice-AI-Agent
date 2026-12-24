from __future__ import annotations

import re
import time
import httpx
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from backend.app.agents.rag import DestinationKnowledgeEngine
from backend.app.tools.registry import get_default_tool_registry
from backend.app.core.logging import logger

router = APIRouter(prefix="/tools", tags=["Tools Execution & Schemas"])
registry = get_default_tool_registry()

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


def _is_valid_photo_url(url: Optional[str]) -> bool:
    if not url or not url.startswith("http"):
        return False
    return not any(p.search(url) for p in _BLOCKED_IMAGE_PATTERNS)


def _clean_place_query(query: str) -> str:
    # Remove parentheticals & punctuation clutter
    cleaned = re.sub(r"\([^)]*\)", " ", query)
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", " ", cleaned)
    tokens = [w for w in cleaned.split() if len(w) >= 3 and w.lower() not in _PLACE_STOP_WORDS]
    return " ".join(tokens[:6]).strip() or query.strip()


def _extract_tokens(text: str) -> List[str]:
    return [
        w for w in re.sub(r"[^a-z0-9\s]", " ", text.lower()).split()
        if len(w) >= 3 and w not in _PLACE_STOP_WORDS
    ]


class DirectToolExecutionRequest(BaseModel):
    tool_name: str = Field(..., description="Name of registered tool (e.g. 'weather', 'flight_search', 'rag_search')")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Input parameters")


class DirectToolExecutionResponse(BaseModel):
    tool_name: str
    success: bool
    result: Any


class DestinationKnowledgeRequest(BaseModel):
    destination: str = Field(..., min_length=2, description="City or destination name")
    currency: str = Field(default="USD", description="Currency code (USD, EUR, INR, GBP, JPY, etc.)")
    duration_days: int = Field(default=3, ge=1, le=30, description="Duration in days")
    traveler_count: int = Field(default=1, ge=1, le=10, description="Number of travelers")
    travel_style: str = Field(default="balanced", description="Travel pace: 'budget', 'balanced', 'luxury'")


@router.get("", response_model=List[Dict[str, Any]])
async def list_tool_schemas() -> List[Dict[str, Any]]:
    """List all available travel tools and their JSON parameter schemas."""
    return registry.get_schemas()


@router.post("/execute", response_model=DirectToolExecutionResponse)
async def execute_tool_directly(
    request: DirectToolExecutionRequest,
) -> DirectToolExecutionResponse:
    """Execute a single travel tool directly with parameter validation and timeouts."""
    try:
        data = await registry.execute(request.tool_name, request.arguments)
        return DirectToolExecutionResponse(
            tool_name=request.tool_name,
            success=True,
            result=data,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Tool execution failed: {str(exc)}",
        )


@router.get("/place-image")
async def fetch_dynamic_place_image(
    query: str = Query(..., min_length=2, description="Place or landmark name (e.g. 'Hajipur', 'Ramchaura Mandir', 'Patna')"),
    destination: Optional[str] = Query(None, description="Optional parent destination city"),
) -> Dict[str, Any]:
    """
    Fetch authentic high-resolution images & tourist sights for any place or landmark in the world via Wikipedia/Wikimedia API.
    Never returns an unrelated fallback image (returns image_url=None when no verified match is found).
    """
    raw_query = query.strip()
    raw_dest = (destination or "").strip()
    cache_key = f"{raw_query.lower()}::{raw_dest.lower()}"

    cached = _IMAGE_CACHE.get(cache_key)
    if cached and (time.time() - cached[0]) < _IMAGE_CACHE_TTL_SEC:
        return cached[1]

    cleaned_query = _clean_place_query(raw_query)
    dest_tokens = _extract_tokens(raw_dest)
    place_tokens = _extract_tokens(cleaned_query)

    search_candidates: List[str] = []
    if raw_dest and raw_dest.lower() not in cleaned_query.lower():
        search_candidates.append(f"{cleaned_query} {raw_dest}".strip())
    search_candidates.append(cleaned_query)
    if raw_query.lower() != cleaned_query.lower():
        search_candidates.append(raw_query)

    # Deduplicate while preserving order
    seen_terms: set[str] = set()
    unique_candidates = []
    for term in search_candidates:
        if term and term.lower() not in seen_terms:
            seen_terms.add(term.lower())
            unique_candidates.append(term)

    wiki_url = "https://en.wikipedia.org/w/api.php"
    headers = {"User-Agent": "VoyagerTravelVoiceAI/2.0 (https://github.com/princek34/Travel-Voice-AI-Agent)"}

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            for search_term in unique_candidates:
                params = {
                    "action": "query",
                    "generator": "search",
                    "gsrsearch": search_term,
                    "gsrlimit": 8,
                    "prop": "pageimages|extracts",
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

                for page in pages:
                    title = str(page.get("title", ""))
                    title_lower = title.lower()
                    extract = str(page.get("extract", ""))
                    combined = f"{title_lower} {extract.lower()}"

                    if "disambiguation" in title_lower or title_lower.startswith("list of "):
                        continue

                    if dest_tokens and not any(tok in combined for tok in dest_tokens):
                        # Only allow non-dest match when searching a very specific landmark name
                        if len(place_tokens) < 2 or not all(tok in title_lower for tok in place_tokens[:2]):
                            continue

                    if place_tokens and not any(tok in combined for tok in place_tokens):
                        continue

                    thumb = page.get("thumbnail", {}).get("source") or page.get("original", {}).get("source")
                    if not _is_valid_photo_url(thumb):
                        continue

                    if not primary_image:
                        primary_image = thumb
                        primary_title = title

                    sights.append({
                        "title": title,
                        "image_url": thumb,
                        "description": extract,
                    })

                if primary_image:
                    result = {
                        "query": raw_query,
                        "destination": raw_dest or None,
                        "title": primary_title,
                        "image_url": primary_image,
                        "source": "wikimedia_commons",
                        "top_sights": sights[:6],
                    }
                    _IMAGE_CACHE[cache_key] = (time.time(), result)
                    return result
    except Exception as err:
        logger.warning(f"Dynamic image search failed for '{raw_query}': {err}")

    return {
        "query": raw_query,
        "destination": raw_dest or None,
        "title": raw_query,
        "image_url": None,
        "source": "none",
        "top_sights": [],
    }


@router.post("/destination-knowledge")
async def get_destination_knowledge(
    request: DestinationKnowledgeRequest,
) -> Dict[str, Any]:
    """Retrieve grounded RAG travel intelligence and place-accurate pricing estimates."""
    try:
        pricing = DestinationKnowledgeEngine.calculate_grounded_pricing(
            destination=request.destination,
            duration_days=request.duration_days,
            traveler_count=request.traveler_count,
            target_currency=request.currency,
            travel_style=request.travel_style,
        )
        rag_data = DestinationKnowledgeEngine.rag_search(
            query=request.destination,
            currency=request.currency,
        )
        return {
            "destination": pricing["destination"],
            "currency": pricing["currency"],
            "tier": pricing["tier"],
            "breakdown": pricing["breakdown"],
            "daily_per_person": pricing["daily_per_person"],
            "rapido_transit_rates": pricing.get("rapido_transit_rates"),
            "tiers_overview": pricing["tiers_overview"],
            "grounded_intel": pricing["grounded_intel"],
            "attractions": rag_data["attractions"],
            "hotels": rag_data["hotels"],
            "food_specialties": rag_data["food_specialties"],
            "free_or_langar": rag_data.get("free_or_langar"),
        }
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to retrieve destination knowledge: {str(exc)}",
        )
