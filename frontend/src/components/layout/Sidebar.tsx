import React, { useEffect } from "react";
import { useTripStore } from "../../store/tripStore";
import { useItineraryStore } from "../../store/itineraryStore";
import { useChatStore } from "../../store/chatStore";
import { ApiService } from "../../services/api";
import { MapPin, Calendar, Compass, Settings, X } from "lucide-react";

export const Sidebar: React.FC = () => {
  const { trips, setTrips, activeTripId, setActiveTripId, isSidebarOpen, setSidebarOpen, preferences, updatePreferences } = useTripStore();
  const { setItinerary } = useItineraryStore();
  const { addMessage } = useChatStore();

  useEffect(() => {
    // Load persisted trips on mount
    ApiService.listTrips()
      .then((data) => setTrips(data))
      .catch((err) => console.warn("Failed to fetch past trips:", err));
  }, [setTrips]);

  const handleSelectTrip = async (tripId: string) => {
    setActiveTripId(tripId);
    try {
      const trip = await ApiService.getTrip(tripId);
      if (trip.active_itinerary) {
        setItinerary(trip.active_itinerary);
        addMessage({
          id: `load-${Date.now()}`,
          role: "assistant",
          content: `Loaded saved trip for **${trip.destination}** (${trip.active_itinerary.total_days} days).`,
          timestamp: new Date(),
        });
      }
    } catch (err) {
      console.warn("Failed to load active itinerary:", err);
    }
  };

  if (!isSidebarOpen) return null;

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-30 md:hidden"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className="fixed md:static inset-y-0 left-0 w-72 bg-bg-surface border-r border-border-subtle z-40 flex flex-col justify-between shrink-0 transition-all duration-200">
        {/* Header */}
        <div className="p-4 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-text-muted">
            <Compass className="w-4 h-4 text-accent-cyan" />
            <span>Trip History</span>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 rounded-lg text-text-muted hover:text-text-primary md:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trips List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {trips.length > 0 ? (
            trips.map((t) => (
              <button
                key={t.id}
                onClick={() => handleSelectTrip(t.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex flex-col gap-1 ${
                  activeTripId === t.id
                    ? "bg-bg-elevated border-accent-cyan/60 text-text-primary shadow-sm"
                    : "bg-bg-primary/50 hover:bg-bg-elevated border-border-subtle text-text-secondary hover:text-text-primary"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-text-primary font-display flex items-center gap-1.5 truncate">
                    <MapPin className="w-3 h-3 text-accent-teal shrink-0" />
                    <span className="truncate">{t.destination}</span>
                  </span>
                  <span className="text-[10px] font-mono text-text-muted">
                    {t.currency} {t.total_budget?.toLocaleString() || ""}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[10px] text-text-muted">
                  <Calendar className="w-3 h-3" />
                  <span>{new Date(t.created_at).toLocaleDateString()}</span>
                  <span>•</span>
                  <span className="capitalize">{t.status}</span>
                </div>
              </button>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-text-muted">
              No previous trips found. Plan your first adventure above!
            </div>
          )}
        </div>

        {/* User Travel Preferences Card */}
        <div className="p-4 border-t border-border-subtle bg-bg-primary/40 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-text-primary font-display">
            <span className="flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-accent-cyan" />
              Travel Preferences
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <label className="text-[11px] text-text-muted block mb-1">Currency</label>
              <select
                value={preferences.home_currency}
                onChange={(e) => updatePreferences({ home_currency: e.target.value })}
                className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-active"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="JPY">JPY (¥)</option>
                <option value="INR">INR (₹)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-text-muted block mb-1">Travel Pace</label>
              <select
                value={preferences.travel_style}
                onChange={(e) => updatePreferences({ travel_style: e.target.value as any })}
                className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-active"
              >
                <option value="relaxed">Relaxed & Leisurely</option>
                <option value="balanced">Balanced Sightseeing</option>
                <option value="fast_paced">Fast-Paced Explorer</option>
              </select>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
