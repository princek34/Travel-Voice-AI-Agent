import React, { useEffect } from "react";
import { useTripStore } from "../../store/tripStore";
import { useItineraryStore } from "../../store/itineraryStore";
import { useChatStore } from "../../store/chatStore";
import { MapPin, Calendar, Compass, Settings, X, Bookmark, Trash2, Plus, User, Sparkles, DollarSign } from "lucide-react";
import { getDestinationPhotoInfo } from "../../utils/destinationImages";
import { DynamicPlaceImage } from "../common/DynamicPlaceImage";

export const Sidebar: React.FC = () => {
  const {
    trips,
    activeTripId,
    setActiveTripId,
    isSidebarOpen,
    setSidebarOpen,
    userProfile,
    setUserProfileModalOpen,
    saveItineraryToHistory,
    deleteTrip,
    preferences,
    updatePreferences,
  } = useTripStore();

  const { itinerary, setItinerary } = useItineraryStore();
  const { addMessage } = useChatStore();

  const handleSelectTrip = (t: any) => {
    setActiveTripId(t.id);
    if (t.active_itinerary) {
      setItinerary(t.active_itinerary);
      addMessage({
        id: `load-${Date.now()}`,
        role: "assistant",
        content: `Loaded saved journey for **${t.destination}** (${t.active_itinerary.total_days} days). Ready to explore or modify!`,
        timestamp: new Date(),
      });
    } else {
      addMessage({
        id: `load-${Date.now()}`,
        role: "assistant",
        content: `Loaded past trip record for **${t.destination}** (${t.duration_days || 3} days • Budget: ${t.currency} ${t.total_budget?.toLocaleString()}).`,
        timestamp: new Date(),
      });
    }
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleSaveCurrentItinerary = () => {
    if (!itinerary) return;
    const saved = saveItineraryToHistory(itinerary);
    addMessage({
      id: `save-${Date.now()}`,
      role: "assistant",
      content: `✅ Saved **${itinerary.destination} (${itinerary.total_days} Days)** to your trip history!`,
      timestamp: new Date(),
    });
  };

  if (!isSidebarOpen) return null;

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-30 md:hidden"
        onClick={() => setSidebarOpen(false)}
      />

      <aside className="fixed md:static inset-y-0 left-0 w-72 md:w-80 bg-bg-surface/95 backdrop-blur-md border-r border-border-subtle z-40 flex flex-col justify-between shrink-0 transition-all duration-200 shadow-2xl md:shadow-none">
        {/* Top Header: User Profile Passport Card */}
        <div className="p-4 border-b border-border-subtle bg-gradient-to-b from-bg-elevated/70 to-bg-surface">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-accent-cyan">
              <Compass className="w-4 h-4" />
              <span>Travel Passport</span>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded-lg text-text-muted hover:text-text-primary md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User Profile Mini Banner */}
          <div
            onClick={() => setUserProfileModalOpen(true)}
            className="flex items-center justify-between p-2.5 rounded-xl bg-bg-surface hover:bg-bg-elevated border border-border-subtle hover:border-accent-cyan/40 transition-all cursor-pointer group shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-accent-cyan/20 border border-accent-cyan/40 shrink-0">
                <img
                  src={userProfile.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"}
                  alt={userProfile.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="overflow-hidden">
                <h4 className="text-xs font-bold text-text-primary font-display truncate group-hover:text-accent-cyan transition-colors">
                  {userProfile.name}
                </h4>
                <p className="text-[10px] text-text-muted flex items-center gap-1 truncate">
                  <MapPin className="w-2.5 h-2.5 text-amber-400" />
                  <span>{userProfile.home_city}</span>
                  <span>•</span>
                  <span className="font-mono text-accent-gold">{userProfile.home_currency}</span>
                </p>
              </div>
            </div>

            <span className="text-[10px] font-mono text-accent-cyan group-hover:underline">
              Edit
            </span>
          </div>

          {/* Save Current Itinerary Button */}
          {itinerary && (
            <button
              type="button"
              onClick={handleSaveCurrentItinerary}
              className="w-full mt-3 py-2 px-3 rounded-xl bg-accent-cyan/15 hover:bg-accent-cyan/25 border border-accent-cyan/30 text-accent-cyan text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
              <span>Save Current Trip to History</span>
            </button>
          )}
        </div>

        {/* Trips History List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted font-semibold">
              Previous Trips ({trips.length})
            </span>
            <span className="text-[10px] font-mono text-text-muted">Saved on device</span>
          </div>

          {trips.length > 0 ? (
            trips.map((t) => {
              const isSelected = activeTripId === t.id;

              return (
                <div
                  key={t.id}
                  className={`rounded-xl border transition-all overflow-hidden group ${
                    isSelected
                      ? "bg-bg-elevated border-accent-cyan/60 shadow-md ring-1 ring-accent-cyan/30"
                      : "bg-bg-primary/60 hover:bg-bg-elevated/70 border-border-subtle"
                  }`}
                >
                  <div
                    onClick={() => handleSelectTrip(t)}
                    className="p-2.5 flex items-center gap-3 cursor-pointer"
                  >
                    {/* Destination Photo Thumbnail (dynamic, city-accurate) */}
                    <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 relative border border-border-subtle/80">
                      <DynamicPlaceImage
                        query={t.destination}
                        destination={t.destination}
                        alt={t.destination}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-bold text-xs text-text-primary truncate font-display flex items-center gap-1.5">
                          <span className="truncate">{t.destination}</span>
                          {isSelected && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-accent-cyan/20 text-accent-cyan border border-accent-cyan/40 shrink-0">
                              Live
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-accent-cyan shrink-0">
                          {t.currency} {t.total_budget?.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-text-muted">
                        <Calendar className="w-3 h-3 text-text-muted" />
                        <span>{t.duration_days || 3} Days</span>
                        <span>•</span>
                        <span>{new Date(t.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                      </div>
                    </div>

                    {/* Delete button on hover */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTrip(t.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-950/40 text-text-muted hover:text-rose-400 transition-all"
                      title="Delete trip from history"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-6 text-center text-xs text-text-muted bg-bg-elevated/30 rounded-xl">
              No saved journeys yet. Create a plan and save it!
            </div>
          )}
        </div>

        {/* User Travel Preferences Card */}
        <div className="p-3.5 border-t border-border-subtle bg-bg-primary/60 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-text-primary font-display">
            <span className="flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-accent-cyan" />
              <span>Quick Settings</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-text-muted block mb-1 font-mono">Currency</label>
              <select
                value={preferences.home_currency}
                onChange={(e) => updatePreferences({ home_currency: e.target.value })}
                className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-accent-cyan font-mono"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="JPY">JPY (¥)</option>
                <option value="AED">AED (د.إ)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] text-text-muted block mb-1 font-mono">Travel Pace</label>
              <select
                value={preferences.travel_style}
                onChange={(e) => updatePreferences({ travel_style: e.target.value as any })}
                className="w-full bg-bg-elevated border border-border-subtle rounded-lg px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-accent-cyan"
              >
                <option value="relaxed">Relaxed</option>
                <option value="balanced">Balanced</option>
                <option value="fast_paced">Explorer</option>
              </select>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
