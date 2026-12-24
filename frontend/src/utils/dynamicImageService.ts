// Permanent Zero-Cost Location-Verified Image Fetching Service
// Priority:
//   1. Backend /api/v1/tools/place-image (persistent disk cache + Wikipedia REST/Action API + optional Unsplash/Pexels)
//   2. Direct browser Wikipedia REST Summary API (works even if backend cache is cold)
//   3. Neutral branded SVG placeholder (NEVER shows a wrong monument like Taj Mahal for Jaisalmer!)

import { getActivityPhotoInfo } from "./destinationImages";

const IMAGE_CACHE_KEY = "voyager_dynamic_image_cache_v6";
const LEGACY_CACHE_KEYS = [
  "voyager_dynamic_image_cache_v5",
  "voyager_dynamic_image_cache_v4",
  "voyager_dynamic_image_cache_v3",
  "voyager_dynamic_image_cache_v2",
];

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
  /railway[_ -]?station/i,
];

// Purge ALL legacy poisoned caches that may have stored wrong stock photos (e.g. Taj Mahal for Jaisalmer)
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

function isValidPhotoUrl(url?: string | null): url is string {
  if (!url || !url.startsWith("http")) return false;
  return !BLOCKED_IMAGE_PATTERNS.some((pat) => pat.test(url));
}

async function fetchFromBackendProxy(safePlace: string, safeDest: string): Promise<string | null> {
  try {
    const params = new URLSearchParams({ query: safePlace });
    if (safeDest) params.set("destination", safeDest);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`/api/v1/tools/place-image?${params.toString()}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const allowedSources = new Set(["unsplash", "pexels", "wikimedia_commons", "wikipedia_rest"]);
      if (data.is_verified && allowedSources.has(data.source) && isValidPhotoUrl(data.image_url)) {
        return data.image_url;
      }
    }
  } catch {
    // Backend unavailable; fall through to direct Wikipedia REST lookup
  }
  return null;
}

async function fetchFromWikipediaRest(safePlace: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(safePlace.replace(/\s+/g, "_"))}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const type = String(data.type || "");
      if (type === "disambiguation" || type === "no-extract") return null;
      const img = data.thumbnail?.source || data.originalimage?.source;
      if (isValidPhotoUrl(img)) {
        return img;
      }
    }
  } catch {
    // Offline or not found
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
    return getActivityPhotoInfo("", "", fallbackCategory);
  }

  const queryKey = `${safePlace}::${safeDest}`.toLowerCase();

  // 1. Check in-memory / localStorage cache (only VERIFIED live photos are cached)
  if (memoryCache[queryKey]?.isLive && isValidPhotoUrl(memoryCache[queryKey].imageUrl)) {
    return memoryCache[queryKey].imageUrl;
  }
  const storedDb = getStoredCache();
  if (
    storedDb[queryKey]?.isLive &&
    Date.now() - storedDb[queryKey].timestamp < 14 * 86400000 &&
    isValidPhotoUrl(storedDb[queryKey].imageUrl)
  ) {
    memoryCache[queryKey] = storedDb[queryKey];
    return storedDb[queryKey].imageUrl;
  }

  // Deduplicate concurrent requests
  const existingPromise = inflightRequests.get(queryKey);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async () => {
    // 2. Backend verified image proxy (persistent disk cache + strict cross-city filter + Gemini/Wiki)
    const proxyImg = await fetchFromBackendProxy(safePlace || safeDest, safeDest);
    if (proxyImg) {
      saveLivePhotoToCache(queryKey, proxyImg, safePlace || safeDest);
      return proxyImg;
    }

    // 3. Direct Wikipedia REST Summary lookup (only for exact city/landmark title!)
    if (safePlace && safePlace.split(/\s+/).length <= 4) {
      const restImg = await fetchFromWikipediaRest(safePlace);
      if (restImg) {
        saveLivePhotoToCache(queryKey, restImg, safePlace);
        return restImg;
      }
    }

    // 4. Honest neutral branded placeholder (NEVER a wrong city's monument!)
    return getActivityPhotoInfo(safePlace, safeDest, fallbackCategory);
  })();

  inflightRequests.set(queryKey, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(queryKey);
  }
}
