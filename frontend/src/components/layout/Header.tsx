import React from "react";
import { Compass, Volume2, VolumeX, Menu, PlusCircle, ShieldCheck } from "lucide-react";
import { useVoiceStore } from "../../store/voiceStore";
import { useTripStore } from "../../store/tripStore";
import { useItineraryStore } from "../../store/itineraryStore";
import { useChatStore } from "../../store/chatStore";

export const Header: React.FC = () => {
  const { isMuted, toggleMute } = useVoiceStore();
  const { toggleSidebar, userProfile } = useTripStore();
  const { itinerary, clearItinerary } = useItineraryStore();
  const { clearChat } = useChatStore();

  const handleNewPlan = () => {
    clearItinerary();
    clearChat();
  };

  return (
    <header className="h-14 sm:h-16 px-3 sm:px-5 bg-[#0b1220]/85 border-b border-slate-800/80 backdrop-blur-xl flex items-center justify-between gap-2 z-20 shrink-0">
      {/* Left: Menu + Brand */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          className="w-9 h-9 rounded-xl border border-slate-700/70 bg-slate-900/70 text-slate-300 hover:text-white hover:border-cyan-400/50 flex items-center justify-center transition-colors shrink-0"
          title="Toggle Trips & Passport"
          aria-label="Toggle Trips & Passport"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-500 via-cyan-400 to-sky-400 flex items-center justify-center shadow-[0_0_20px_-4px_rgba(6,182,212,0.55)] shrink-0">
            <Compass className="w-4 h-4 text-slate-950 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-sm sm:text-base text-white tracking-tight truncate leading-tight">
              Voyager AI
            </h1>
            <p className="hidden sm:block text-[10px] text-slate-400 font-mono uppercase tracking-wider truncate">
              Voice Travel Concierge
            </p>
          </div>
        </div>
      </div>

      {/* Center: Active Trip Context Pill */}
      {itinerary && (
        <div className="hidden lg:flex items-center gap-2 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-slate-700/70 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold text-white">{itinerary.destination}</span>
          <span className="text-[11px] font-mono text-cyan-300 pl-1.5 border-l border-slate-700">
            {itinerary.total_days}D · {itinerary.currency} {itinerary.total_estimated_cost?.toLocaleString()}
          </span>
        </div>
      )}

      {/* Right: Clean Touch-Friendly Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => useTripStore.getState().setAuthModalOpen(true)}
          className="h-9 px-2.5 sm:px-3 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/35 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          title="Register or Log in with OTP"
          aria-label="Register or Log in with OTP"
        >
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Sign In</span>
        </button>

        <button
          type="button"
          onClick={() => useTripStore.getState().setUserProfileModalOpen(true)}
          className="h-9 px-1.5 sm:px-2.5 rounded-xl bg-slate-900/75 hover:bg-slate-800 text-slate-200 border border-slate-700/70 hover:border-slate-500 text-xs font-medium inline-flex items-center gap-2 transition-colors"
          title="Travel Passport & Profile"
          aria-label="Travel Passport & Profile"
        >
          <span className="w-6 h-6 rounded-lg overflow-hidden bg-cyan-500/20 border border-cyan-400/40 shrink-0">
            <img
              src={
                userProfile.avatar_url ||
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
              }
              alt={userProfile.name}
              className="w-full h-full object-cover"
            />
          </span>
          <span className="hidden sm:inline font-semibold max-w-[84px] truncate">
            {userProfile.name.split(" ")[0]}
          </span>
        </button>

        <button
          type="button"
          onClick={handleNewPlan}
          className="h-9 px-2.5 sm:px-3 rounded-xl bg-slate-900/75 hover:bg-slate-800 text-slate-200 border border-slate-700/70 hover:border-cyan-400/50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          title="Start a new travel plan"
          aria-label="Start a new travel plan"
        >
          <PlusCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="hidden sm:inline">New Plan</span>
        </button>

        <button
          type="button"
          onClick={toggleMute}
          className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-colors shrink-0 ${
            isMuted
              ? "bg-rose-500/15 border-rose-500/45 text-rose-300"
              : "bg-slate-900/75 border-slate-700/70 text-slate-300 hover:text-white hover:border-slate-500"
          }`}
          title={isMuted ? "Unmute Voice Playback" : "Mute Voice Playback"}
          aria-label={isMuted ? "Unmute Voice Playback" : "Mute Voice Playback"}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
