import React, { useState, useMemo, useEffect } from "react";
import { Search, MapPin, Sparkles, Navigation, Calendar, DollarSign, Heart, Compass, Check, Utensils, Hotel, Plane, Shield, ArrowRight } from "lucide-react";
import { useChatStore } from "../../store/chatStore";
import { wsClient } from "../../services/ws";
import { DynamicPlaceImage } from "../common/DynamicPlaceImage";

interface DestinationItem {
  name: string;
  country: string;
  category: "temples" | "beach" | "culture" | "mountains" | "world";
  emoji: string;
  vibe: string;
  highlights: string;
  langarAvailable?: boolean;
}

const ALL_DESTINATIONS: DestinationItem[] = [
  // Sacred Temples & Pilgrimage
  { name: "Hajipur", country: "India", category: "temples", emoji: "🛕", vibe: "Kaunhara Ghat Sangam, Ramchaura Mandir & Chiniya Bananas", highlights: "Kaunhara Ghat, Ramchaura Temple, Nepali Mandir", langarAvailable: true },
  { name: "Patna", country: "India", category: "culture", emoji: "🌉", vibe: "JP Ganga Path Marine Drive, Takht Sri Patna Sahib & Golghar", highlights: "Patna Sahib Gurudwara, Marine Drive, Mahavir Mandir", langarAvailable: true },
  { name: "Vaishali", country: "India", category: "culture", emoji: "🕊️", vibe: "World Peace Pagoda, Ashoka Pillar & Buddha Relic Stupa", highlights: "Vishwa Shanti Stupa, Ashokan Pillar, Buddha Relics", langarAvailable: true },
  { name: "Varanasi", country: "India", category: "temples", emoji: "🛕", vibe: "Kashi Vishwanath, Ganga Aarti & Annapurna Langar", highlights: "Kashi Vishwanath, Dashashwamedh Ghat, Sarnath", langarAvailable: true },
  { name: "Amritsar", country: "India", category: "temples", emoji: "🛕", vibe: "Golden Temple, 24/7 Guru Ka Langar & Wagah Border", highlights: "Sri Harmandir Sahib, Amrit Sarovar, Jallianwala Bagh", langarAvailable: true },
  { name: "Ayodhya", country: "India", category: "temples", emoji: "🛕", vibe: "Ram Janmabhoomi, Sarayu Aarti & Ram Rasoi", highlights: "Ram Mandir, Hanuman Garhi, Kanak Bhawan", langarAvailable: true },
  { name: "Agra", country: "India", category: "culture", emoji: "🏰", vibe: "Taj Mahal Wonder of World & Agra Fort", highlights: "Taj Mahal, Agra Red Fort, Mehtab Bagh", langarAvailable: false },
  { name: "Tirupati", country: "India", category: "temples", emoji: "🛕", vibe: "Tirumala Balaji Darshan & Free Nitya Annadanam", highlights: "Venkateswara Swamy, Padmavathi Temple, Kapila Theertham", langarAvailable: true },
  { name: "Puri", country: "India", category: "temples", emoji: "🛕", vibe: "Shri Jagannath Temple & 56 Bhog Mahaprasad", highlights: "Jagannath Mandir, Ananda Bazar, Golden Beach", langarAvailable: true },
  { name: "Haridwar", country: "India", category: "temples", emoji: "🛕", vibe: "Har Ki Pauri Ganga Aarti & Shantikunj Ashram", highlights: "Brahma Kund, Mansa Devi, Rishikesh Ghats", langarAvailable: true },
  { name: "Shirdi", country: "India", category: "temples", emoji: "🛕", vibe: "Sai Baba Samadhi & Mega Solar Prasadalaya", highlights: "Samadhi Mandir, Dwarkamai, Chavadi", langarAvailable: true },
  { name: "Mathura", country: "India", category: "temples", emoji: "🛕", vibe: "Krishna Janmabhoomi, Banke Bihari & Prem Mandir", highlights: "Janmabhoomi, Vrindavan Temples, Yamuna Ghats", langarAvailable: true },
  { name: "Kedarnath", country: "India", category: "temples", emoji: "🛕", vibe: "Himalayan Jyotirlinga, Snow Peaks & Ashrams", highlights: "Kedarnath Temple, Bhairavnath, GMVN Base", langarAvailable: true },
  { name: "Ujjain", country: "India", category: "temples", emoji: "🛕", vibe: "Mahakaleshwar Bhasma Aarti & Shipra Ghats", highlights: "Mahakal Jyotirlinga, Harsiddhi, Ram Ghat", langarAvailable: true },
  { name: "Rameswaram", country: "India", category: "temples", emoji: "🛕", vibe: "Ramanathaswamy Temple & 22 Holy Theerthams", highlights: "Agni Theertham, Pamban Bridge, Dhanushkodi", langarAvailable: true },
  { name: "Madurai", country: "India", category: "temples", emoji: "🛕", vibe: "Meenakshi Amman Grand Sculpted Towers", highlights: "Meenakshi Temple, Thousand Pillar Hall, Nayakar Palace", langarAvailable: true },
  { name: "Somnath", country: "India", category: "temples", emoji: "🛕", vibe: "First Jyotirlinga on Arabian Sea Shore & Light Show", highlights: "Somnath Temple, Triveni Sangam, Bhalka Tirth", langarAvailable: true },
  { name: "Dwarka", country: "India", category: "temples", emoji: "🛕", vibe: "Dwarkadhish Temple, Gomti Ghat & Bet Dwarka", highlights: "Dwarkadhish Mandir, Nageshwar Jyotirlinga, Rukmini Temple", langarAvailable: true },
  { name: "Vaishno Devi", country: "India", category: "temples", emoji: "🛕", vibe: "Maa Vaishno Devi Holy Cave & Trikuta Hills", highlights: "Bhavan Darshan, Ardhkuwari, Bhairon Temple", langarAvailable: true },
  { name: "Bodh Gaya", country: "India", category: "temples", emoji: "🛕", vibe: "Mahabodhi Temple & Bodhi Tree Enlightenment", highlights: "Mahabodhi Temple, 80ft Buddha Statue, Thai Monastery", langarAvailable: true },
  { name: "Rishikesh", country: "India", category: "temples", emoji: "🛕", vibe: "Yoga Capital, Beatles Ashram & Parmarth Ganga Aarti", highlights: "Triveni Ghat, Ram Jhula, Laxman Jhula, Ashrams", langarAvailable: true },

  // Beaches & Islands
  { name: "Goa", country: "India", category: "beach", emoji: "🌴", vibe: "Sun, Golden Beaches & Seafood Shacks", highlights: "Baga Beach, Fort Aguada, Old Goa Churches", langarAvailable: false },
  { name: "Bali", country: "Indonesia", category: "beach", emoji: "🏖️", vibe: "Waterfalls, Sacred Temples & Seaside Spas", highlights: "Uluwatu Temple, Ubud Terraces, Tanah Lot", langarAvailable: false },
  { name: "Maldives", country: "Indian Ocean", category: "beach", emoji: "🏝️", vibe: "Overwater Bungalows & Turquoise Lagoons", highlights: "Coral Reefs, Sunset Cruises, Water Sports", langarAvailable: false },
  { name: "Phuket", country: "Thailand", category: "beach", emoji: "🌊", vibe: "Big Buddha, Phi Phi Islands & Night Markets", highlights: "Patong, Kata Beach, Old Phuket Town", langarAvailable: false },

  // World Cities & Heritage
  { name: "Tokyo", country: "Japan", category: "world", emoji: "🌸", vibe: "Senso-ji Temple, Neon Skylines & Ramen", highlights: "Shibuya Crossing, Asakusa, teamLab", langarAvailable: false },
  { name: "Kyoto", country: "Japan", category: "world", emoji: "⛩️", vibe: "1,000 Torii Gates, Golden Pavilion & Bamboo Groves", highlights: "Fushimi Inari, Kinkaku-ji, Gion", langarAvailable: false },
  { name: "Paris", country: "France", category: "world", emoji: "🗼", vibe: "The Louvre, Eiffel Tower & Fresh Bakeries", highlights: "Eiffel Tower, Louvre, Montmartre", langarAvailable: false },
  { name: "Rome", country: "Italy", category: "world", emoji: "🏛️", vibe: "Colosseum, Vatican Basilica & Trattorias", highlights: "Colosseum, Vatican, Trevi Fountain", langarAvailable: false },
  { name: "Dubai", country: "UAE", category: "world", emoji: "🏙️", vibe: "Burj Khalifa, Desert Safaris & Grand Souks", highlights: "Dubai Mall, Fountain Show, Marina", langarAvailable: false },
  { name: "London", country: "UK", category: "world", emoji: "🌉", vibe: "Big Ben, Westminster Abbey & Royal Parks", highlights: "British Museum, London Eye, Tower Bridge", langarAvailable: false },
  { name: "Bangkok", country: "Thailand", category: "world", emoji: "🏯", vibe: "Wat Phra Kaew, Wat Arun & Floating Markets", highlights: "Grand Palace, Emerald Buddha, Chao Phraya", langarAvailable: false },
  { name: "Zurich", country: "Switzerland", category: "world", emoji: "🇨🇭", vibe: "Alpine Lakes, Historic Altstadt & Fondue", highlights: "Lake Zurich, Uetliberg, Old Town", langarAvailable: false },

  // Mountains & Nature
  { name: "Manali", country: "India", category: "mountains", emoji: "⛰️", vibe: "Snow Valleys, Hadimba Temple & Rohtang Pass", highlights: "Solang Valley, Hadimba Devi Mandir, Old Manali", langarAvailable: false },
  { name: "Shimla", country: "India", category: "mountains", emoji: "🌲", vibe: "The Ridge, Jakhoo Peak & Pine Forests", highlights: "Mall Road, Christ Church, Jakhoo Hill", langarAvailable: false },
  { name: "Jaipur", country: "India", category: "culture", emoji: "🏰", vibe: "Amber Fort, Hawa Mahal & Govind Dev Ji Temple", highlights: "City Palace, Jantar Mantar, Nahargarh", langarAvailable: false },
  { name: "Udaipur", country: "India", category: "culture", emoji: "👑", vibe: "City Palace, Lake Pichola & Jagdish Temple", highlights: "Lake Palace, Jagdish Mandir, Saheliyon Ki Bari", langarAvailable: false },
];

const CATEGORY_TABS = [
  { id: "all", label: "All Destinations", short: "🌍 All" },
  { id: "temples", label: "🛕 Sacred Temples", short: "🛕 Temples" },
  { id: "beach", label: "🏖️ Beach & Islands", short: "🏖️ Beach" },
  { id: "world", label: "🗼 World Cities", short: "🗼 World" },
  { id: "mountains", label: "⛰️ Mountains", short: "⛰️ Hills" },
  { id: "culture", label: "🏰 Royal Heritage", short: "🏰 Heritage" },
];

const VIBE_OPTIONS = [
  { id: "temples", label: "Sacred Darshan & Peace", icon: "🛕", desc: "Holy aartis, temple darshans & divine bliss" },
  { id: "langar", label: "Langar & Annakshetra", icon: "🍲", desc: "Free blessed temple food, ashram stays & seva" },
  { id: "joyful", label: "Joyful Sightseeing", icon: "✨", desc: "Relaxed walks, viewpoints & happy moments" },
  { id: "foodie", label: "Food & Night Markets", icon: "🍜", desc: "Authentic regional food tasting & local cafes" },
  { id: "nature", label: "Scenic Nature & Serenity", icon: "🌿", desc: "Lush greenery, calm waters & peaceful views" },
];

interface DestinationPlannerCardProps {
  onPlanCreated?: () => void;
  compact?: boolean;
}

export const DestinationPlannerCard: React.FC<DestinationPlannerCardProps> = ({ onPlanCreated, compact = false }) => {
  const [selectedDestination, setSelectedDestination] = useState("Varanasi");
  const [customDestination, setCustomDestination] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("temples");
  const [durationDays, setDurationDays] = useState(3);
  const [budget, setBudget] = useState(15000);
  const [currency, setCurrency] = useState("INR");
  const [selectedVibe, setSelectedVibe] = useState("temples");
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  
  // Real-time grounded estimated breakdown state
  const [groundedPreview, setGroundedPreview] = useState<{
    stay: number;
    transit: number;
    food: number;
    activities: number;
    total: number;
    tier: string;
  } | null>(null);

  const { addMessage, conversationId } = useChatStore();

  const currentDest = customDestination.trim() || selectedDestination;

  // Filter destinations based on category tab & search query
  const filteredDestinations = useMemo(() => {
    return ALL_DESTINATIONS.filter((d) => {
      const matchCat = activeCategory === "all" || d.category === activeCategory;
      const q = customDestination.trim().toLowerCase();
      const matchQuery = !q || d.name.toLowerCase().includes(q) || d.vibe.toLowerCase().includes(q) || d.country.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [activeCategory, customDestination]);

  const getDefaultCurrencyForCountry = (country: string, cityName: string): string => {
    const c = country.toLowerCase();
    const n = cityName.toLowerCase();
    if (c === "india") return "INR";
    if (c === "japan") return "JPY";
    if (c === "france" || c === "italy") return "EUR";
    if (c === "uk" || c === "united kingdom") return "GBP";
    if (c === "uae") return "AED";
    if (c === "switzerland" || n.includes("zurich")) return "CHF";
    if (c === "thailand") return "THB";
    return "USD";
  };

  // Recalculate realistic grounded estimates whenever destination, duration, or currency changes
  useEffect(() => {
    let active = true;
    const fetchEstimate = async () => {
      try {
        const res = await fetch("/api/v1/tools/destination-knowledge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            destination: currentDest,
            currency,
            duration_days: durationDays,
            traveler_count: 1,
            travel_style: "balanced",
          }),
        });
        if (res.ok && active) {
          const data = await res.json();
          if (data.breakdown) {
            setGroundedPreview({
              stay: data.breakdown.accommodation,
              transit: data.breakdown.flights_and_transit,
              food: data.breakdown.dining_and_food,
              activities: data.breakdown.activities_and_tickets,
              total: data.breakdown.total,
              tier: data.tier,
            });
            setBudget(Math.round(data.breakdown.total));
          }
        }
      } catch {
        // Fallback local calculation
        const rate = currency === "INR" ? 83.5 : currency === "EUR" ? 0.92 : 1.0;
        const total = Math.round(180 * durationDays * rate);
        if (active) {
          setGroundedPreview({
            stay: Math.round(total * 0.4),
            transit: Math.round(total * 0.25),
            food: Math.round(total * 0.22),
            activities: Math.round(total * 0.13),
            total,
            tier: "moderate",
          });
        }
      }
    };

    fetchEstimate();
    return () => {
      active = false;
    };
  }, [currentDest, durationDays, currency]);

  // Detect user location
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("Geolocation not supported by browser.");
      return;
    }

    setIsLocating(true);
    setLocationStatus("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
          if (res.ok) {
            const data = await res.json();
            const city = data.address?.city || data.address?.town || data.address?.state || data.address?.country;
            if (city) {
              setCustomDestination(city);
              setSelectedDestination(city);
              setLocationStatus(`📍 Located near ${city}`);
            } else {
              setLocationStatus("Could not determine city name.");
            }
          }
        } catch {
          setLocationStatus("Location found, ready to plan!");
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setLocationStatus("Permission denied or location unavailable.");
      }
    );
  };

  const handleGeneratePlan = () => {
    const dest = customDestination.trim() || selectedDestination;
    if (!dest) return;

    const vibeObj = VIBE_OPTIONS.find((v) => v.id === selectedVibe);
    const vibeDesc = vibeObj ? vibeObj.label : "Sacred Darshan & Sightseeing";

    const prompt = `Plan a ${durationDays}-day trip to ${dest} focused on ${vibeDesc.toLowerCase()} with famous temples, holy aartis, ashram/hotel stays, and free langar/annakshetra details for a budget of ${currency} ${budget.toLocaleString()}`;

    addMessage({
      id: `usr-${Date.now()}`,
      role: "user",
      content: prompt,
      timestamp: new Date(),
    });

    wsClient.sendTextMessage(prompt, conversationId || undefined);

    if (onPlanCreated) {
      onPlanCreated();
    }
  };

  return (
    <div className={`w-full bg-bg-surface/90 backdrop-blur-md border border-border-subtle hover:border-amber-400/30 transition-all rounded-2xl p-3 sm:p-5 md:p-6 shadow-xl ${compact ? "max-w-xl" : "max-w-2xl mx-auto"} space-y-3.5 sm:space-y-5`}>
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-border-subtle/80">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-accent-cyan flex items-center justify-center text-white shadow-md shrink-0">
            <Compass className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-text-primary font-display flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span>Destination & Trip Planner</span>
              <span className="text-[9px] sm:text-[10px] bg-amber-500/20 text-amber-300 font-mono px-1.5 sm:px-2 py-0.5 rounded-full border border-amber-500/30">
                RAG Powered
              </span>
            </h3>
            <p className="text-[10px] sm:text-xs text-text-muted">
              Live place-specific cost calculations for stays, transit, food & sights
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={isLocating}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-bg-elevated hover:bg-bg-primary text-text-secondary hover:text-accent-cyan border border-border-subtle text-[10px] sm:text-xs font-medium transition-colors shrink-0"
          title="Detect current location"
        >
          <Navigation className={`w-3.5 h-3.5 ${isLocating ? "animate-spin text-accent-cyan" : "text-accent-teal"}`} />
          <span>{isLocating ? "Locating..." : "Use My Location"}</span>
        </button>
      </div>

      {locationStatus && (
        <div className="text-xs font-mono text-accent-cyan bg-accent-cyan/10 border border-accent-cyan/20 px-3 py-1.5 rounded-lg">
          {locationStatus}
        </div>
      )}

      {/* Destination Search & Live Input */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-text-primary uppercase tracking-wider font-mono flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-accent-cyan" />
            <span>Search or Enter Any Destination</span>
          </span>
          {groundedPreview?.tier && (
            <span className="text-[10px] text-amber-300 capitalize font-normal">
              {groundedPreview.tier.replace("_", " ")} Cost Tier
            </span>
          )}
        </label>
        
        <div className="relative">
          <input
            type="text"
            placeholder="Type any city or shrine (e.g. Varanasi, Tokyo, Paris, Ayodhya, Bali, Zurich, Goa...)"
            value={customDestination}
            onChange={(e) => {
              setCustomDestination(e.target.value);
              setSelectedDestination(e.target.value);
            }}
            className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl py-3 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-accent-cyan transition-all"
          />
          <MapPin className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Category Tabs Filter — all 6 options visible at once on mobile */}
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center gap-1 sm:gap-1.5 pb-1">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveCategory(tab.id)}
            className={`px-1.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-semibold transition-all flex items-center justify-center gap-1 truncate ${
              activeCategory === tab.id
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm"
                : "bg-bg-elevated/60 text-text-secondary hover:text-text-primary border border-border-subtle"
            }`}
          >
            <span className="sm:hidden truncate">{tab.short}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Destination Pills Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 bg-bg-elevated/30 rounded-xl border border-border-subtle">
        {filteredDestinations.map((dest) => {
          const isSelected = selectedDestination.toLowerCase() === dest.name.toLowerCase();
          return (
            <button
              key={dest.name}
              type="button"
              onClick={() => {
                setSelectedDestination(dest.name);
                setCustomDestination(dest.name);
                setCurrency(getDefaultCurrencyForCountry(dest.country, dest.name));
              }}
              className={`p-2 rounded-xl text-left border transition-all flex flex-col justify-between gap-1 ${
                isSelected
                  ? "bg-amber-500/25 border-amber-400 text-text-primary shadow-sm"
                  : "bg-bg-surface hover:bg-bg-elevated text-text-secondary hover:text-text-primary border-border-subtle"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm">{dest.emoji}</span>
                {dest.langarAvailable && (
                  <span className="text-[9px] font-mono bg-emerald-950/70 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-700/50 flex items-center gap-0.5">
                    <Utensils className="w-2.5 h-2.5" />
                    <span>Langar</span>
                  </span>
                )}
              </div>
              <div>
                <span className="font-bold text-xs text-text-primary block line-clamp-1">{dest.name}</span>
                <span className="text-[10px] text-text-muted block line-clamp-1">{dest.vibe}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Grounded Price Preview Bar with Dynamic API Photo */}
      {groundedPreview && (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-bg-elevated via-bg-surface to-bg-elevated border border-accent-cyan/20 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-border-subtle/80 shadow-sm">
              <DynamicPlaceImage
                query={currentDest}
                destination={currentDest}
                alt={currentDest}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold text-text-primary uppercase tracking-wider flex items-center gap-1 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-accent-cyan shrink-0" />
                  <span className="truncate">Grounded Cost Preview: {currentDest}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setBudget(groundedPreview.total)}
                  className="text-[10px] font-mono text-accent-cyan hover:underline flex items-center gap-0.5 shrink-0"
                >
                  <span>Apply {currency} {groundedPreview.total.toLocaleString()}</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </button>
              </div>
              <p className="text-[10px] text-text-muted mt-0.5 line-clamp-1">
                Authentic prices calibrated for {currentDest} (Stay, Rapido transit & food)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 sm:gap-1.5 text-center">
            <div className="bg-bg-surface/80 p-1.5 sm:p-2 rounded-lg border border-border-subtle/60 min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block">🏨 Stay</span>
              <span className="font-mono font-semibold text-amber-400 text-[9px] sm:text-xs block truncate">
                {currency} {groundedPreview.stay.toLocaleString()}
              </span>
            </div>
            <div className="bg-bg-surface/80 p-1.5 sm:p-2 rounded-lg border border-border-subtle/60 min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block">🚆 Transit</span>
              <span className="font-mono font-semibold text-blue-400 text-[9px] sm:text-xs block truncate">
                {currency} {groundedPreview.transit.toLocaleString()}
              </span>
            </div>
            <div className="bg-bg-surface/80 p-1.5 sm:p-2 rounded-lg border border-border-subtle/60 min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block">🍲 Food</span>
              <span className="font-mono font-semibold text-orange-400 text-[9px] sm:text-xs block truncate">
                {currency} {groundedPreview.food.toLocaleString()}
              </span>
            </div>
            <div className="bg-bg-surface/80 p-1.5 sm:p-2 rounded-lg border border-border-subtle/60 min-w-0">
              <span className="text-[9px] sm:text-[10px] text-text-muted block">🎟️ Sights</span>
              <span className="font-mono font-semibold text-emerald-400 text-[9px] sm:text-xs block truncate">
                {currency} {groundedPreview.activities.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Trip Configuration Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-bg-elevated/40 border border-border-subtle">
        {/* Duration Days */}
        <div>
          <label className="text-xs font-semibold text-text-muted block mb-2 flex items-center gap-1.5 font-mono">
            <Calendar className="w-3.5 h-3.5 text-accent-gold" />
            <span>Trip Duration</span>
          </label>
          <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
            {[2, 3, 5, 7].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setDurationDays(days)}
                className={`py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold border transition-colors ${
                  durationDays === days
                    ? "bg-accent-gold/20 text-accent-gold border-accent-gold/60"
                    : "bg-bg-surface text-text-secondary border-border-subtle hover:text-text-primary"
                }`}
              >
                {days} Days
              </button>
            ))}
          </div>
        </div>

        {/* Budget & Currency */}
        <div>
          <label className="text-xs font-semibold text-text-muted block mb-2 flex items-center gap-1.5 font-mono">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span>Estimated Budget & Currency</span>
          </label>
          <div className="flex gap-2">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="bg-bg-surface border border-border-subtle text-text-primary text-xs font-mono rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-accent-cyan"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="AED">AED (د.إ)</option>
              <option value="JPY">JPY (¥)</option>
              <option value="CHF">CHF (Fr)</option>
              <option value="THB">THB (฿)</option>
            </select>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value) || 2000)}
              className="flex-1 bg-bg-surface border border-border-subtle text-text-primary text-xs font-mono rounded-lg px-3 py-1.5 focus:outline-none focus:border-accent-cyan"
              step="500"
              min="100"
            />
          </div>
        </div>
      </div>

      {/* Travel Vibe Selector */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-text-muted block font-mono flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-rose-400" />
          <span>Select Travel Style & Focus</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {VIBE_OPTIONS.map((vibe) => {
            const isSelected = selectedVibe === vibe.id;
            return (
              <button
                key={vibe.id}
                type="button"
                onClick={() => setSelectedVibe(vibe.id)}
                className={`p-2.5 rounded-xl border text-left transition-all duration-150 flex flex-col gap-0.5 ${
                  isSelected
                    ? "bg-amber-500/20 border-amber-400 text-text-primary shadow-sm"
                    : "bg-bg-elevated/60 border-border-subtle hover:bg-bg-elevated text-text-secondary hover:text-text-primary"
                }`}
              >
                <span className="text-sm">{vibe.icon}</span>
                <span className="font-semibold text-xs text-text-primary">{vibe.label}</span>
                <span className="text-[10px] text-text-muted line-clamp-1">{vibe.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Generate Trip Button */}
      <button
        type="button"
        onClick={handleGeneratePlan}
        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-accent-cyan text-bg-primary font-bold text-sm shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
      >
        <Sparkles className="w-4 h-4 fill-current" />
        <span>Generate Grounded {durationDays}-Day Plan for {currentDest}</span>
      </button>
    </div>
  );
};
