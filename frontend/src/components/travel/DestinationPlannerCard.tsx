import React, { useState, useMemo } from "react";
import { Search, MapPin, Sparkles, Navigation, Calendar, DollarSign, Heart, Compass, Check, Utensils } from "lucide-react";
import { useChatStore } from "../../store/chatStore";
import { wsClient } from "../../services/ws";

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
  { name: "Varanasi", country: "India", category: "temples", emoji: "🛕", vibe: "Kashi Vishwanath, Ganga Aarti & Annapurna Langar", highlights: "Kashi Vishwanath, Dashashwamedh Ghat, Sarnath", langarAvailable: true },
  { name: "Amritsar", country: "India", category: "temples", emoji: "🛕", vibe: "Golden Temple, 24/7 Guru Ka Langar & Wagah Border", highlights: "Sri Harmandir Sahib, Amrit Sarovar, Jallianwala Bagh", langarAvailable: true },
  { name: "Ayodhya", country: "India", category: "temples", emoji: "🛕", vibe: "Ram Janmabhoomi, Sarayu Aarti & Ram Rasoi", highlights: "Ram Mandir, Hanuman Garhi, Kanak Bhawan", langarAvailable: true },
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

  // Mountains & Nature
  { name: "Manali", country: "India", category: "mountains", emoji: "⛰️", vibe: "Snow Valleys, Hadimba Temple & Rohtang Pass", highlights: "Solang Valley, Hadimba Devi Mandir, Old Manali", langarAvailable: false },
  { name: "Jaipur", country: "India", category: "culture", emoji: "🏰", vibe: "Amber Fort, Hawa Mahal & Govind Dev Ji Temple", highlights: "City Palace, Jantar Mantar, Nahargarh", langarAvailable: false },
  { name: "Udaipur", country: "India", category: "culture", emoji: "👑", vibe: "City Palace, Lake Pichola & Jagdish Temple", highlights: "Lake Palace, Jagdish Mandir, Saheliyon Ki Bari", langarAvailable: false },
];

const CATEGORY_TABS = [
  { id: "all", label: "All Destinations", icon: "🌍" },
  { id: "temples", label: "🛕 Sacred Temples", icon: "🛕" },
  { id: "beach", label: "🏖️ Beach & Islands", icon: "🏖️" },
  { id: "world", label: "🗼 World Cities", icon: "🗼" },
  { id: "mountains", label: "⛰️ Mountains", icon: "⛰️" },
  { id: "culture", label: "🏰 Royal Heritage", icon: "🏰" },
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

  const { addMessage, conversationId } = useChatStore();

  // Filter destinations based on category tab & search query
  const filteredDestinations = useMemo(() => {
    return ALL_DESTINATIONS.filter((d) => {
      const matchCat = activeCategory === "all" || d.category === activeCategory;
      const q = customDestination.trim().toLowerCase();
      const matchQuery = !q || d.name.toLowerCase().includes(q) || d.vibe.toLowerCase().includes(q) || d.country.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [activeCategory, customDestination]);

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
    <div className={`w-full bg-bg-surface border border-border-subtle rounded-2xl p-5 md:p-6 shadow-xl ${compact ? "max-w-xl" : "max-w-2xl mx-auto"}`}>
      {/* Card Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border-subtle/80 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-accent-cyan flex items-center justify-center text-white shadow-sm">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-text-primary font-display flex items-center gap-2">
              <span>Destination & Temple Trip Planner</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 font-mono px-2 py-0.5 rounded-full border border-amber-500/30">
                🛕 Langar & Darshan Mode
              </span>
            </h3>
            <p className="text-xs text-text-muted">
              Search holy temple towns, world destinations, ashrams & free food annakshetra
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={isLocating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-elevated hover:bg-bg-primary text-text-secondary hover:text-accent-cyan border border-border-subtle text-xs font-medium transition-colors"
          title="Detect current location"
        >
          <Navigation className={`w-3.5 h-3.5 ${isLocating ? "animate-spin text-accent-cyan" : "text-accent-teal"}`} />
          <span>{isLocating ? "Locating..." : "Use My Location"}</span>
        </button>
      </div>

      {locationStatus && (
        <div className="mb-4 text-xs font-mono text-accent-cyan bg-accent-cyan/10 border border-accent-cyan/20 px-3 py-1.5 rounded-lg">
          {locationStatus}
        </div>
      )}

      {/* Destination Search & Live Input */}
      <div className="space-y-3 mb-4">
        <label className="text-xs font-semibold text-text-primary uppercase tracking-wider font-mono flex items-center gap-1.5">
          <Search className="w-3.5 h-3.5 text-accent-cyan" />
          <span>Search or Enter Any Destination / Temple City</span>
        </label>
        
        <div className="relative">
          <input
            type="text"
            placeholder="Search any temple or city (e.g. Varanasi, Amritsar, Ayodhya, Tirupati, Puri, Haridwar, Kedarnath, Paris...)"
            value={customDestination}
            onChange={(e) => {
              setCustomDestination(e.target.value);
              setSelectedDestination(e.target.value);
            }}
            className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl py-2.5 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-accent-cyan transition-all"
          />
          <MapPin className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Category Tabs Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3 scrollbar-none">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveCategory(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeCategory === tab.id
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-sm"
                : "bg-bg-elevated/60 text-text-secondary hover:text-text-primary border border-border-subtle"
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Destination Pills Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2 bg-bg-elevated/30 rounded-xl border border-border-subtle mb-5">
        {filteredDestinations.map((dest) => {
          const isSelected = selectedDestination.toLowerCase() === dest.name.toLowerCase();
          return (
            <button
              key={dest.name}
              type="button"
              onClick={() => {
                setSelectedDestination(dest.name);
                setCustomDestination(dest.name);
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

      {/* Trip Configuration Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5 p-4 rounded-xl bg-bg-elevated/40 border border-border-subtle">
        {/* Duration Days */}
        <div>
          <label className="text-xs font-semibold text-text-muted block mb-2 flex items-center gap-1.5 font-mono">
            <Calendar className="w-3.5 h-3.5 text-accent-gold" />
            <span>Trip Duration</span>
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[2, 3, 5, 7].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setDurationDays(days)}
                className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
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
            </select>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value) || 2000)}
              className="flex-1 bg-bg-surface border border-border-subtle text-text-primary text-xs font-mono rounded-lg px-3 py-1.5 focus:outline-none focus:border-accent-cyan"
              step="500"
              min="500"
            />
          </div>
        </div>
      </div>

      {/* Travel Vibe Selector */}
      <div className="space-y-2 mb-6">
        <label className="text-xs font-semibold text-text-muted block font-mono flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-rose-400" />
          <span>Select Pilgrimage / Travel Focus</span>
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
        <span>Create {durationDays}-Day Trip Plan for {customDestination.trim() || selectedDestination}</span>
      </button>
    </div>
  );
};

