import React from "react";
import { Compass, Volume2, VolumeX, Menu, PlusCircle, Trash2 } from "lucide-react";
import { useVoiceStore } from "../../store/voiceStore";
import { useTripStore } from "../../store/tripStore";
import { useItineraryStore } from "../../store/itineraryStore";
import { useChatStore } from "../../store/chatStore";

export const Header: React.FC = () => {
  const { isMuted, toggleMute } = useVoiceStore();
  const { toggleSidebar } = useTripStore();
  const { itinerary, clearItinerary } = useItineraryStore();
  const { clearChat } = useChatStore();

  const handleNewPlan = () => {
    clearItinerary();
    clearChat();
  };

  return (
    <header className="h-16 px-4 md:px-6 bg-bg-surface/80 border-b border-border-subtle backdrop-blur-md flex items-center justify-between z-20 shrink-0">
      {/* Brand & Left Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-elevated transition-colors"
          title="Toggle Navigation Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-accent-teal to-accent-cyan flex items-center justify-center shadow-sm">
            <Compass className="w-5 h-5 text-bg-primary" />
          </div>
          <div>
            <h1 className="font-display font-bold text-base text-text-primary tracking-tight">
              Voyager AI
            </h1>
            <p className="text-[10px] text-text-muted font-mono uppercase tracking-wider">
              Voice Travel Concierge
            </p>
          </div>
        </div>
      </div>

      {/* Center Active Trip Badge */}
      {itinerary && (
        <div className="hidden md:flex items-center gap-2 bg-bg-elevated px-3 py-1.5 rounded-full border border-border-subtle">
          <span className="w-2 h-2 rounded-full bg-accent-teal animate-pulse" />
          <span className="text-xs font-semibold text-text-primary">
            {itinerary.destination}
          </span>
          <span className="text-xs text-text-muted">
            ({itinerary.total_days} Days)
          </span>
        </div>
      )}

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* Auth / Register with OTP Button */}
        <button
          onClick={() => useTripStore.getState().setAuthModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-accent-cyan/20 to-accent-teal/20 hover:from-accent-cyan/30 hover:to-accent-teal/30 text-accent-cyan border border-accent-cyan/40 text-xs font-semibold shadow-sm transition-all"
          title="Register or Log in with OTP"
        >
          <span className="w-2 h-2 rounded-full bg-accent-cyan animate-ping hidden sm:inline-block" />
          <span>Register / OTP</span>
        </button>

        {/* User Profile / Passport Button */}
        <button
          onClick={() => useTripStore.getState().setUserProfileModalOpen(true)}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-bg-elevated hover:bg-bg-surface text-text-secondary hover:text-text-primary border border-border-subtle hover:border-accent-cyan/50 text-xs font-medium transition-all"
          title="Open User Travel Passport & Profile"
        >
          <div className="w-5 h-5 rounded-full overflow-hidden bg-accent-cyan/20 border border-accent-cyan/40 shrink-0">
            <img
              src={useTripStore((state) => state.userProfile.avatar_url) || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"}
              alt="User"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="hidden sm:inline font-semibold">{useTripStore((state) => state.userProfile.name).split(" ")[0]}</span>
        </button>

        {/* New Trip Button */}
        <button
          onClick={handleNewPlan}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-elevated hover:bg-bg-surface text-text-secondary hover:text-text-primary border border-border-subtle hover:border-accent-cyan/50 text-xs font-medium transition-all duration-150"
          title="Start a new travel plan"
        >
          <PlusCircle className="w-4 h-4 text-accent-cyan" />
          <span className="hidden sm:inline">New Plan</span>
        </button>

        {/* Audio Mute Toggle */}
        <button
          onClick={toggleMute}
          className={`p-2 rounded-lg border transition-colors ${
            isMuted
              ? "bg-state-error/15 border-state-error/40 text-state-error"
              : "bg-bg-elevated border-border-subtle text-text-secondary hover:text-text-primary"
          }`}
          title={isMuted ? "Unmute Spoken Speech Synthesis" : "Mute Spoken Speech Synthesis"}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
