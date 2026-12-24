// Dynamic Live Image Fetching Service
// Uses backend /api/v1/tools/place-image proxy first (proper Wikimedia User-Agent + server cache),
// falls back to direct Wikipedia fetch, and NEVER poisons localStorage with fallback images.

import { getActivityPhotoInfo, getDestinationPhotoInfo, REAL_DESTINATION_PHOTOS } from "./destinationImages";

const IMAGE_CACHE_KEY = "voyager_dynamic_image_cache_v5";
const LEGACY_CACHE_KEYS = ["voyager_dynamic_image_cache_v4", "voyager_dynamic_image_cache_v3", "voyager_dynamic_image_cache_v2"];

interface ImageCacheItem {
  imageUrl: string;
  title: string;
  timestamp: number;
  isLive: boolean;
}

const memoryCache: Record<string, ImageCacheItem> = {};
const inflightRequests: Map<string, Promise<string>> = new Map();

const BLOCKED_IMAGE_PATTERNS = [
  /\.svg(\?|$)/i,
  /flag/i,
  /map/i,
  /locator/i,
  /logo/i,
  /coat[_ -]?of[_ -]?arms/i,
  /emblem/i,
  /seal/i,
  /icon/i,
  /symbol/i,
  /blank/i,
  /silhouette/i,
  /disambig/i,
  /commons-logo/i,
];

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "near", "tour", "visit", "walk", "walking",
  "day", "morning", "afternoon", "evening", "night", "sunrise", "sunset", "local",
  "traditional", "authentic", "historic", "central", "famous", "best", "top",
  "explore", "exploration", "trip", "stay", "free", "guide", "tasting", "lunch",
  "dinner", "breakfast", "view", "viewpoint", "scenic", "panoramic", "heritage",
  "grand", "early", "peaceful", "holy", "sacred", "divine", "darshan", "mahaprasad",
  "prasad", "langar", "welcome", "farewell", "regional", "specialty", "artisan",
]);

// One-time cleanup of poisoned legacy caches
try {
  for (const oldKey of LEGACY_CACHE_KEYS) {
    localStorage.removeItem(oldKey);
  }
} catch {}

function getStoredCache(): Record<string, ImageCacheItem> {
  try {
    const raw = localStorage.getItem(IMAGE_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLivePhotoToCache(key: string, imageUrl: string, title: string) {
  const item: ImageCacheItem = { imageUrl, title, timestamp: Date.now(), isLive: true };
  memoryCache[key] = item;
  try {
    const db = getStoredCache();
    db[key] = item;
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(db));
  } catch {}
}

function extractTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function isValidPhotoUrl(url?: string | null): url is string {
  if (!url || !url.startsWith("http")) return false;
  return !BLOCKED_IMAGE_PATTERNS.some((pat) => pat.test(url));
}

function isRelevantPage(page: any, placeTokens: string[], destTokens: string[]): boolean {
  const title = String(page.title || "").toLowerCase();
  const extract = String(page.extract || "").toLowerCase();
  const combined = `${title} ${extract}`;

  if (title.includes("disambiguation") || title.startsWith("list of ")) return false;

  const matchesDest = destTokens.length === 0 || destTokens.some((tok) => combined.includes(tok));
  if (!matchesDest) {
    if (placeTokens.length < 2 || !placeTokens.slice(0, 2).every((tok) => title.includes(tok))) {
      return false;
    }
  }

  if (placeTokens.length > 0) {
    return placeTokens.some((tok) => combined.includes(tok));
  }
  return true;
}

function findExactCuratedPhoto(placeName: string, destination: string): string | null {
  const destKey = Object.keys(REAL_DESTINATION_PHOTOS).find(
    (k) => k.toLowerCase() === destination.trim().toLowerCase()
  );
  if (!destKey) return null;

  const entry = REAL_DESTINATION_PHOTOS[destKey];
  const cleanPlace = placeName.trim().toLowerCase();
  if (!cleanPlace || cleanPlace === destKey.toLowerCase()) {
    return entry.image;
  }

  if (entry.topLandmarks && entry.topLandmarks.length > 0) {
    for (const lm of entry.topLandmarks) {
      const lmLower = lm.name.toLowerCase();
      if (lmLower.includes(cleanPlace) || cleanPlace.includes(lmLower)) {
        return lm.image;
      }
    }
  }
  return null;
}

async function fetchFromBackendProxy(safePlace: string, safeDest: string): Promise<string | null> {
  try {
    const params = new URLSearchParams({ query: safePlace });
    if (safeDest) params.set("destination", safeDest);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`/api/v1/tools/place-image?${params.toString()}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const allowedSources = new Set(["unsplash", "pexels", "wikimedia_commons"]);
      if (allowedSources.has(data.source) && isValidPhotoUrl(data.image_url)) {
        return data.image_url;
      }
    }
  } catch {
    // Backend unavailable; fall through to direct Wikipedia fetch
  }
  return null;
}

async function fetchFromWikipediaDirect(safePlace: string, safeDest: string): Promise<string | null> {
  const destTokens = extractTokens(safeDest);
  const placeTokens = extractTokens(safePlace);
  const cleanedPlace = placeTokens.slice(0, 5).join(" ") || safePlace;
  const searchTerm =
    safeDest && cleanedPlace && !cleanedPlace.toLowerCase().includes(safeDest.toLowerCase())
      ? `${cleanedPlace} ${safeDest}`.trim()
      : cleanedPlace || safeDest;

  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      searchTerm
    )}&gsrlimit=6&prop=pageimages|extracts&exintro=1&explaintext=1&exchars=300&piprop=thumbnail|original&pithumbsize=1200&origin=*&format=json`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(wikiUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const pages = Object.values(data.query?.pages || {}) as any[];
      pages.sort((a, b) => (a.index || 999) - (b.index || 999));

      for (const page of pages) {
        if (!isRelevantPage(page, placeTokens, destTokens)) continue;
        const img = page.thumbnail?.source || page.original?.source;
        if (isValidPhotoUrl(img)) {
          return img;
        }
      }
    }
  } catch {
    // Offline or rate-limited
  }
  return null;
}

export async function fetchDynamicPlacePhoto(
  placeName: string,
  destination: string = "",
  fallbackCategory: string = ""
): Promise<string> {
  const safePlace = (placeName || "").trim();
  const safeDest = (destination || "").trim();

  if (!safePlace && !safeDest) {
    return getDestinationPhotoInfo("").image;
  }

  const queryKey = `${safePlace}::${safeDest}`.toLowerCase();

  // 1. Check in-memory / localStorage cache (only LIVE verified Wikimedia photos are cached)
  if (memoryCache[queryKey]?.isLive && isValidPhotoUrl(memoryCache[queryKey].imageUrl)) {
    return memoryCache[queryKey].imageUrl;
  }
  const storedDb = getStoredCache();
  if (
    storedDb[queryKey]?.isLive &&
    Date.now() - storedDb[queryKey].timestamp < 7 * 86400000 &&
    isValidPhotoUrl(storedDb[queryKey].imageUrl)
  ) {
    memoryCache[queryKey] = storedDb[queryKey];
    return storedDb[queryKey].imageUrl;
  }

  // Deduplicate concurrent requests for the same query
  const existingPromise = inflightRequests.get(queryKey);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async () => {
    // 2. Backend Wikimedia proxy (preferred — proper User-Agent & server cache)
    const proxyImg = await fetchFromBackendProxy(safePlace || safeDest, safeDest);
    if (proxyImg) {
      saveLivePhotoToCache(queryKey, proxyImg, safePlace || safeDest);
      return proxyImg;
    }

    // 3. Direct browser Wikipedia API fallback
    const wikiImg = await fetchFromWikipediaDirect(safePlace, safeDest);
    if (wikiImg) {
      saveLivePhotoToCache(queryKey, wikiImg, safePlace || safeDest);
      return wikiImg;
    }

    // 4. Exact curated city/landmark match (NOT persisted to localStorage so live fetch retries next session)
    const exactCurated = findExactCuratedPhoto(safePlace, safeDest || safePlace);
    if (exactCurated) {
      return exactCurated;
    }

    // 5. Diverse category-aware fallback (never cached, varies uniquely per card)
    return (
      getActivityPhotoInfo(safePlace, safeDest, fallbackCategory) ||
      getDestinationPhotoInfo(safeDest || safePlace).image
    );
  })();

  inflightRequests.set(queryKey, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(queryKey);
  }
}
