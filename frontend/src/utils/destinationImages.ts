// Neutral, ZERO-WRONG-IMAGE destination metadata & clean fallback helpers.
// Real photos are ALWAYS loaded dynamically from verified Wikipedia/Wikimedia Commons (100% free, zero API key)
// or optional Unsplash/Pexels keys. We NEVER substitute unrelated monuments like Taj Mahal for another city!

export interface DestinationInfo {
  image: string;
  tag: string;
  joyQuote: string;
  category: "temple" | "mountain" | "beach" | "heritage" | "city" | "nature" | "desert" | "hotel" | "dining" | "cafe" | "leisure" | "shopping";
  topLandmarks?: Array<{ name: string; image: string; tag: string }>;
}

// Neutral SVG data-URI placeholders (0ms load, 100% offline/app-safe, NEVER shows the wrong landmark!)
const CATEGORY_GRADIENTS: Record<string, [string, string, string, string]> = {
  temple: ["#1a1423", "#7c2d12", "#f59e0b", "Sacred Place"],
  heritage: ["#18181b", "#451a03", "#d97706", "Heritage Site"],
  desert: ["#1c1917", "#78350f", "#fbbf24", "Desert Destination"],
  mountain: ["#0f172a", "#1e3a5f", "#38bdf8", "Mountain Escape"],
  beach: ["#042f2e", "#0e7490", "#22d3ee", "Coastal Destination"],
  dining: ["#1c1917", "#7c2d12", "#fb923c", "Local Cuisine"],
  cafe: ["#1c1917", "#431407", "#d97706", "Cafe & Bakery"],
  hotel: ["#0f172a", "#1e293b", "#f59e0b", "Accommodation"],
  shopping: ["#1e1b4b", "#4c1d95", "#a78bfa", "Local Market"],
  leisure: ["#0b1220", "#134e4a", "#2dd4bf", "Scenic Spot"],
  nature: ["#052e16", "#14532d", "#4ade80", "Nature Spot"],
  city: ["#0b0f17", "#1e293b", "#22d3ee", "Destination"],
};

export function makeNeutralPlaceholder(label: string, category: string = "city"): string {
  const [c1, c2, accent, defaultLabel] = CATEGORY_GRADIENTS[category.toLowerCase()] || CATEGORY_GRADIENTS.city;
  const safeText = (label || defaultLabel)
    .replace(/[<>&"']/g, "")
    .slice(0, 32);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>` +
    `</linearGradient></defs>` +
    `<rect width="800" height="500" fill="url(#g)"/>` +
    `<circle cx="680" cy="110" r="140" fill="${accent}" opacity="0.12"/>` +
    `<circle cx="140" cy="400" r="180" fill="${accent}" opacity="0.08"/>` +
    `<text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" ` +
    `fill="#f8fafc" font-family="system-ui,-apple-system,sans-serif" font-size="34" font-weight="700">${safeText}</text>` +
    `<text x="50%" y="58%" dominant-baseline="middle" text-anchor="middle" ` +
    `fill="${accent}" font-family="system-ui,-apple-system,sans-serif" font-size="16" letter-spacing="2" opacity="0.9">${defaultLabel.toUpperCase()}</text>` +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Keep map exported for compatibility — intentionally contains NO misleading cross-city stock images.
export const REAL_DESTINATION_PHOTOS: Record<string, DestinationInfo> = {};

function detectCategory(text: string, fallback: string = "city"): DestinationInfo["category"] {
  const clean = (text || "").toLowerCase();
  if (/jaisalmer|desert|dune|thar|bikaner|jodhpur|sahara|dubai/.test(clean)) return "desert";
  if (/temple|mandir|ghat|dham|shrine|darshan|gurudwara|mosque|church|monastery|stupa/.test(clean)) return "temple";
  if (/fort|palace|haveli|mahal|museum|heritage|memorial|monument|castle|historic|ruin/.test(clean)) return "heritage";
  if (/hill|mountain|darjeeling|shimla|manali|ladakh|kashmir|snow|alps|peak|valley|trek|kedarnath/.test(clean)) return "mountain";
  if (/beach|island|sea|goa|maldives|phuket|bali|kerala|ocean|bay/.test(clean)) return "beach";
  if (/hotel|resort|dharamshala|ashram|yatri|niwas|sarai|stay|hostel|villa/.test(clean)) return "hotel";
  if (/coffee|cafe|bakery|tea|matcha|breakfast/.test(clean)) return "cafe";
  if (/food|dining|lunch|dinner|thali|langar|prasad|market|restaurant|ramen|pizza|litti|street food/.test(clean)) return "dining";
  if (/shop|bazaar|mall/.test(clean)) return "shopping";
  if (/lake|garden|park|sunset|boat|cruise|walk|waterfall|falls/.test(clean)) return "leisure";
  const valid = new Set(Object.keys(CATEGORY_GRADIENTS));
  return (valid.has(fallback.toLowerCase()) ? fallback.toLowerCase() : "city") as DestinationInfo["category"];
}

export function getDestinationPhotoInfo(destination: string): DestinationInfo {
  const name = (destination || "").trim() || "Destination";
  const category = detectCategory(name, "city");
  const tagMap: Record<string, string> = {
    desert: `Golden Desert & Heritage — ${name}`,
    temple: `Sacred Heritage — ${name}`,
    heritage: `Historic Landmarks — ${name}`,
    mountain: `Scenic Mountains — ${name}`,
    beach: `Coastal Escape — ${name}`,
    city: `Explore ${name}`,
  };
  return {
    image: makeNeutralPlaceholder(name, category),
    tag: tagMap[category] || `Explore ${name}`,
    joyQuote: `Discover iconic sights, culture, local stays, and authentic experiences in ${name}.`,
    category,
    topLandmarks: [],
  };
}

export function getActivityPhotoInfo(
  title: string,
  destination: string = "",
  category: string = ""
): string {
  const cat = detectCategory(`${title} ${category}`, category || detectCategory(destination, "city"));
  return makeNeutralPlaceholder(title || destination || "Place", cat);
}
