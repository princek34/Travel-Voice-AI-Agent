import React, { useState, useEffect } from "react";
import { Hotel, Plane, Compass, Star, Utensils, ShieldCheck, Info, Shield, ExternalLink } from "lucide-react";
import { Badge } from "../common/Badge";
import { DynamicPlaceImage } from "../common/DynamicPlaceImage";

interface DestinationHighlightsWidgetProps {
  destination: string;
  currency: string;
  totalDays: number;
  totalBudget: number;
}

interface RAGDestinationData {
  destination: string;
  currency: string;
  tier: string;
  breakdown: {
    accommodation: number;
    flights_and_transit: number;
    dining_and_food: number;
    activities_and_tickets: number;
    emergency_buffer: number;
    total: number;
  };
  daily_per_person: {
    hotel_night: number;
    food_daily: number;
    transit_daily: number;
  };
  grounded_intel: {
    best_season: string;
    weather_summary: string;
    local_transit_tip: string;
    cultural_etiquette: string;
    safety_rating: string;
    happiness_quote: string;
  };
  attractions: Array<{
    title: string;
    cost_usd: number;
    time_slot: string;
    category: string;
    desc: string;
  }>;
  hotels: Array<{
    name: string;
    type: string;
    price_per_night_usd: number;
    rating: number;
    desc: string;
  }>;
  food_specialties: Array<{
    item: string;
    cost_usd: number;
    meal_type: string;
  }>;
  free_or_langar?: {
    title: string;
    timing: string;
    menu: string;
    location: string;
  };
  verification_status?: string;
  source_name?: string;
  source_url?: string;
  verification_note?: string;
  verification_links?: {
    hotels?: string;
    dharamshala?: string;
    flights?: string;
    maps?: string;
    info?: string;
  };
  stay_overview?: {
    cheapest_per_night: number;
    comfort_per_night: number;
    luxury_per_night: number;
    local_shraddhalu_search_url?: string;
  };
}

const EXCHANGE_RATES: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.79,
  INR: 83.5,
  JPY: 155.0,
  CAD: 1.37,
  AUD: 1.53,
  AED: 3.67,
  SGD: 1.35,
  CHF: 0.91,
  THB: 36.5,
  IDR: 16200.0,
};

function convertFromUsd(amountUsd: number, currency: string): string {
  if (!amountUsd || amountUsd <= 0) return "Free";
  const rate = EXCHANGE_RATES[currency.toUpperCase()] ?? 1.0;
  const converted = amountUsd * rate;
  const formatted = converted >= 100 ? Math.round(converted).toLocaleString() : converted.toFixed(2);
  return `${currency.toUpperCase()} ${formatted}`;
}

export const DestinationHighlightsWidget: React.FC<DestinationHighlightsWidgetProps> = ({
  destination,
  currency,
  totalDays,
  totalBudget,
}) => {
  const [activeTab, setActiveTab] = useState<"places" | "langar" | "hotels" | "travel" | "intel">("places");
  const [hotelTierFilter, setHotelTierFilter] = useState<"all" | "shraddhalu" | "mid" | "luxury">("all");
  const [ragData, setRagData] = useState<RAGDestinationData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Fetch grounded RAG destination knowledge from backend
  useEffect(() => {
    let isMounted = true;
    const fetchKnowledge = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/v1/tools/destination-knowledge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            destination,
            currency,
            duration_days: totalDays,
            traveler_count: 1,
            travel_style: "balanced",
          }),
        });
        if (res.ok && isMounted) {
          const data = await res.json();
          setRagData(data);
          // Prevent blank tab when switching from a langar city to one without langar
          if (!data.free_or_langar) {
            setActiveTab((prev) => (prev === "langar" ? "places" : prev));
          }
        }
      } catch (err) {
        console.warn("Using offline destination data", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchKnowledge();
    return () => {
      isMounted = false;
    };
  }, [destination, currency, totalDays]);

  const intel = ragData?.grounded_intel;
  const attractions = ragData?.attractions || [];
  const hotels = ragData?.hotels || [];
  const foods = ragData?.food_specialties || [];
  const langar = ragData?.free_or_langar;

  return (
    <div className="bg-bg-surface/90 backdrop-blur-md border border-border-subtle hover:border-amber-400/30 transition-all rounded-2xl p-3 sm:p-4 md:p-5 shadow-xl space-y-3 sm:space-y-4">
      {/* Header with Grounded Destination Intelligence */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle/80">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-300 text-bg-primary flex items-center justify-center font-bold shadow-sm">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm md:text-base font-bold text-text-primary font-display flex items-center gap-2">
              <span>{destination}: Sights, Stays & Food Intelligence</span>
              {ragData?.tier && (
                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-mono px-2 py-0.5 rounded-full border border-amber-500/40 capitalize">
                  {ragData.tier.replace("_", " ")} Tier
                </span>
              )}
            </h3>
            <p className="text-[11px] text-text-muted italic line-clamp-1">
              "{intel?.happiness_quote || `Explore top landmarks, authentic dining, and cozy accommodations in ${destination}.`}"
            </p>
          </div>
        </div>

        {/* Tab switchers — all options visible in one row on small screens */}
        <div
          className={`grid ${
            langar ? "grid-cols-5" : "grid-cols-4"
          } sm:flex sm:items-center gap-1 bg-bg-elevated p-1 rounded-xl w-full sm:w-auto sm:self-auto border border-border-subtle`}
        >
          <button
            type="button"
            onClick={() => setActiveTab("places")}
            className={`px-1 sm:px-2.5 py-1.5 sm:py-1 text-[9px] sm:text-xs font-semibold rounded-lg transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              activeTab === "places" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Compass className="w-3 h-3 shrink-0" />
            <span>Sights</span>
          </button>

          {langar && (
            <button
              type="button"
              onClick={() => setActiveTab("langar")}
              className={`px-1 sm:px-2.5 py-1.5 sm:py-1 text-[9px] sm:text-xs font-semibold rounded-lg transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
                activeTab === "langar" ? "bg-emerald-500 text-bg-primary shadow-sm" : "text-emerald-400 hover:text-emerald-300"
              }`}
            >
              <Utensils className="w-3 h-3 shrink-0" />
              <span>Langar</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("hotels")}
            className={`px-1 sm:px-2.5 py-1.5 sm:py-1 text-[9px] sm:text-xs font-semibold rounded-lg transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              activeTab === "hotels" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Hotel className="w-3 h-3 shrink-0" />
            <span>Hotels</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("travel")}
            className={`px-1 sm:px-2.5 py-1.5 sm:py-1 text-[9px] sm:text-xs font-semibold rounded-lg transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              activeTab === "travel" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Plane className="w-3 h-3 shrink-0" />
            <span>Transit</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("intel")}
            className={`px-1 sm:px-2.5 py-1.5 sm:py-1 text-[9px] sm:text-xs font-semibold rounded-lg transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
              activeTab === "intel" ? "bg-amber-500 text-bg-primary shadow-sm" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Info className="w-3 h-3 shrink-0" />
            <span>Tips</span>
          </button>
        </div>
      </div>

      {/* Daily Price Benchmark Bar */}
      {ragData?.daily_per_person && (
        <div className="grid grid-cols-3 gap-1 sm:gap-2 bg-bg-elevated/50 p-2 sm:p-2.5 rounded-xl border border-border-subtle text-[10px] sm:text-xs">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <Hotel className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block truncate">Stay/N</span>
              <span className="font-mono font-semibold text-text-primary truncate block">
                {currency} {ragData.daily_per_person.hotel_night.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 border-x border-border-subtle/50 px-1.5 sm:px-2 min-w-0">
            <Utensils className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-orange-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block truncate">Food/D</span>
              <span className="font-mono font-semibold text-text-primary truncate block">
                {currency} {ragData.daily_per_person.food_daily.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2 pl-1 sm:pl-2 min-w-0">
            <Plane className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block truncate">Transit</span>
              <span className="font-mono font-semibold text-text-primary truncate block">
                {currency} {ragData.daily_per_person.transit_daily.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: Must-Visit Sights */}
      {activeTab === "places" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {attractions.length > 0 ? (
            attractions.map((place, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-bg-elevated/50 hover:bg-bg-elevated border border-border-subtle hover:border-amber-400/40 transition-all duration-150 flex gap-3"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-border-subtle/70">
                  <DynamicPlaceImage
                    query={place.title}
                    destination={destination}
                    fallbackCategory={place.category}
                    alt={place.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-1.5">
                      <h4 className="text-xs font-bold text-text-primary font-display line-clamp-1">
                        {place.title}
                      </h4>
                      <span className="text-[10px] font-mono text-emerald-400 font-semibold bg-emerald-950/40 px-1.5 py-0.5 rounded shrink-0">
                        {convertFromUsd(place.cost_usd, currency)}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5 line-clamp-2 leading-snug">
                      {place.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-text-muted pt-1 border-t border-border-subtle/40 mt-1">
                    <span className="bg-bg-surface px-1.5 py-0.5 rounded text-amber-300 font-medium capitalize">
                      {place.category}
                    </span>
                    <span className="font-mono">{place.time_slot} Slot</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 p-6 text-center text-xs text-text-muted bg-bg-elevated/30 rounded-xl">
              Loading grounded attractions for {destination}...
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Free Langar & Community Offerings */}
      {activeTab === "langar" && langar && (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-bg-elevated to-bg-surface border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-300 font-display">
                  {langar.title}
                </h4>
                <p className="text-xs text-text-muted">{langar.location}</p>
              </div>
            </div>
            <Badge variant="success">
              <ShieldCheck className="w-3 h-3 inline mr-1" />
              100% Free Prasad
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-500/20 text-xs">
            <div className="bg-bg-surface/80 p-3 rounded-xl border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-mono block">Serving Timings</span>
              <span className="font-semibold text-text-primary mt-0.5 block">{langar.timing}</span>
            </div>
            <div className="bg-bg-surface/80 p-3 rounded-xl border border-border-subtle">
              <span className="text-[10px] text-text-muted uppercase font-mono block">Blessed Mahaprasad Menu</span>
              <span className="font-semibold text-text-primary mt-0.5 block">{langar.menu}</span>
            </div>
          </div>
          <p className="text-[11px] text-emerald-400/90 italic">
            💡 Devotees of all faiths, castes, and backgrounds are welcomed with warm unconditional love. Seva (voluntary service) is warmly encouraged.
          </p>
        </div>
      )}

      {/* Tab 3: Recommended Stays & Hotels (Shraddhalu/Cheapest -> Comfort -> Luxury) */}
      {activeTab === "hotels" && (() => {
        const classifyHotel = (h: { name: string; type: string; price_per_night_usd: number }) => {
          const low = `${h.name} ${h.type}`.toLowerCase();
          if (/(dharamshala|ashram|yatri|sarai|trust|pilgrim|niwas|bhakta|camp|avas)/.test(low)) {
            return { key: "shraddhalu" as const, label: "🙏 Shraddhalu / Pilgrim", badge: "bg-emerald-950/80 text-emerald-300 border-emerald-600/50" };
          }
          if (h.price_per_night_usd <= 25) {
            return { key: "shraddhalu" as const, label: "💰 Cheapest / Budget", badge: "bg-emerald-950/80 text-emerald-300 border-emerald-600/50" };
          }
          if (h.price_per_night_usd >= 90) {
            return { key: "luxury" as const, label: "👑 Luxury / 5★", badge: "bg-amber-950/80 text-amber-300 border-amber-500/50" };
          }
          return { key: "mid" as const, label: "🏨 Comfort / Mid-Range", badge: "bg-sky-950/80 text-sky-300 border-sky-600/50" };
        };

        const sortedHotels = [...hotels].sort((a, b) => a.price_per_night_usd - b.price_per_night_usd);
        const filteredHotels = sortedHotels.filter((h) =>
          hotelTierFilter === "all" ? true : classifyHotel(h).key === hotelTierFilter
        );

        return (
          <div className="space-y-3">
            {/* Stay Tier Price Comparison Strip */}
            {ragData?.stay_overview && (
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-700/40">
                  <span className="text-[10px] text-emerald-300 block font-medium">🙏 Cheapest / Shraddhalu</span>
                  <span className="font-mono font-bold text-text-primary">
                    ~{currency} {ragData.stay_overview.cheapest_per_night.toLocaleString()}
                    <span className="text-[10px] font-normal text-text-muted"> /n</span>
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-950/30 border border-sky-700/40">
                  <span className="text-[10px] text-sky-300 block font-medium">🏨 Comfort / Family</span>
                  <span className="font-mono font-bold text-text-primary">
                    ~{currency} {ragData.stay_overview.comfort_per_night.toLocaleString()}
                    <span className="text-[10px] font-normal text-text-muted"> /n</span>
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-700/40">
                  <span className="text-[10px] text-amber-300 block font-medium">👑 Luxury / 5★</span>
                  <span className="font-mono font-bold text-text-primary">
                    ~{currency} {ragData.stay_overview.luxury_per_night.toLocaleString()}
                    <span className="text-[10px] font-normal text-text-muted"> /n</span>
                  </span>
                </div>
              </div>
            )}

            {/* Filter Pills + Local Dharamshala Map Link */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
              <div className="grid grid-cols-4 sm:flex sm:items-center gap-1 w-full sm:w-auto">
                {(
                  [
                    { id: "all", label: "All Stays", short: "All" },
                    { id: "shraddhalu", label: "🙏 Shraddhalu / Cheapest", short: "🙏 Budget" },
                    { id: "mid", label: "🏨 Comfort", short: "🏨 Comfort" },
                    { id: "luxury", label: "👑 Luxury", short: "👑 Luxury" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHotelTierFilter(t.id)}
                    className={`px-1 sm:px-2.5 py-1 rounded-lg text-[9px] sm:text-[10px] font-semibold border transition-colors text-center truncate ${
                      hotelTierFilter === t.id
                        ? "bg-amber-500 text-bg-primary border-amber-400"
                        : "bg-bg-elevated text-text-secondary border-border-subtle hover:text-text-primary"
                    }`}
                  >
                    <span className="sm:hidden">{t.short}</span>
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                ))}
              </div>

              {(ragData?.stay_overview?.local_shraddhalu_search_url || ragData?.verification_links?.dharamshala) && (
                <a
                  href={ragData?.stay_overview?.local_shraddhalu_search_url || ragData?.verification_links?.dharamshala}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10px] font-semibold text-emerald-300 hover:underline flex items-center gap-1"
                >
                  <span>Find Dharamshala & Local Pilgrim Stays</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(filteredHotels.length > 0 ? filteredHotels : sortedHotels).map((hotel, idx) => {
                const tierInfo = classifyHotel(hotel);
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-bg-elevated/50 border border-border-subtle hover:border-amber-400/40 transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div className="h-28 w-full relative overflow-hidden">
                      <DynamicPlaceImage
                        query={hotel.name}
                        destination={destination}
                        fallbackCategory="hotel"
                        alt={hotel.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2">
                        <span className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border backdrop-blur-sm ${tierInfo.badge}`}>
                          {tierInfo.label}
                        </span>
                      </div>
                      <div className="absolute top-2 right-2">
                        <Badge variant="gold">
                          <Star className="w-2.5 h-2.5 fill-current inline mr-0.5" />
                          {hotel.rating}
                        </Badge>
                      </div>
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider block mb-0.5">
                          {hotel.type}
                        </span>
                        <h4 className="text-xs font-bold text-text-primary font-display">
                          {hotel.name}
                        </h4>
                        <p className="text-[11px] text-text-muted mt-1 leading-snug">
                          {hotel.desc}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-border-subtle/50 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-mono text-xs font-bold text-accent-coral">
                              {convertFromUsd(hotel.price_per_night_usd, currency)}
                            </span>
                            <span className="text-[10px] text-text-muted"> / night</span>
                          </div>
                          <span className="text-[10px] font-mono text-text-muted">
                            ~{convertFromUsd(hotel.price_per_night_usd * Math.max(1, totalDays), currency)} ({totalDays}n)
                          </span>
                        </div>
                        <a
                          href={`https://www.booking.com/searchresults.html?ss=${encodeURIComponent(`${hotel.name} ${destination}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] text-accent-cyan hover:underline flex items-center gap-1"
                        >
                          <span>Verify live rates on Booking.com</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Tab 4: Travel & Transit Advice */}
      {activeTab === "travel" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-bg-elevated/50 border border-border-subtle flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <Plane className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-text-primary">Local Transit & Commute Tip</h4>
              <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                {intel?.local_transit_tip || "Use official contactless transit passes and licensed ride apps."}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-bg-elevated/50 border border-border-subtle flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-text-primary">Safety & Traveler Guidelines</h4>
              <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                {intel?.safety_rating || "Safe for solo and family travelers."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Cultural & Seasonal Intelligence */}
      {activeTab === "intel" && (
        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-bg-elevated/50 border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase font-mono block">Best Season to Visit</span>
            <span className="font-semibold text-text-primary mt-0.5 block">{intel?.best_season || "Spring & Autumn"}</span>
            <span className="text-[11px] text-text-muted mt-0.5 block">{intel?.weather_summary || "Pleasant weather"}</span>
          </div>

          <div className="p-3 rounded-xl bg-bg-elevated/50 border border-border-subtle">
            <span className="text-[10px] text-text-muted uppercase font-mono block">Cultural Etiquette & Customs</span>
            <span className="font-semibold text-text-primary mt-0.5 block">{intel?.cultural_etiquette || "Follow local dress codes and respect cultural traditions."}</span>
          </div>
        </div>
      )}

      {/* Trust & Verification Footer */}
      <div className="pt-2 border-t border-border-subtle/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-text-muted">
        <div className="flex items-center gap-1.5">
          <Info className="w-3 h-3 text-amber-400 shrink-0" />
          <span>
            {ragData?.verification_note || "Reference estimates — verify live pricing, opening hours, and availability before booking."}
          </span>
        </div>
        {ragData?.verification_links && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            {ragData.verification_links.hotels && (
              <a href={ragData.verification_links.hotels} target="_blank" rel="noreferrer" className="text-accent-cyan hover:underline flex items-center gap-0.5">
                Hotels <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
            {ragData.verification_links.flights && (
              <a href={ragData.verification_links.flights} target="_blank" rel="noreferrer" className="text-accent-cyan hover:underline flex items-center gap-0.5">
                Flights <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
            {ragData.verification_links.maps && (
              <a href={ragData.verification_links.maps} target="_blank" rel="noreferrer" className="text-accent-cyan hover:underline flex items-center gap-0.5">
                Maps <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
            {ragData.verification_links.info && (
              <a href={ragData.verification_links.info} target="_blank" rel="noreferrer" className="text-accent-cyan hover:underline flex items-center gap-0.5">
                Wiki <ExternalLink className="w-2.5 h-2.5" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
