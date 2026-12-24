import React, { useState } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { UserProfileModal } from "./UserProfileModal";
import { AuthModal } from "../auth/AuthModal";
import { useTripStore } from "../../store/tripStore";
import { useItineraryStore } from "../../store/itineraryStore";
import { ChatStream } from "../chat/ChatStream";
import { ChatInput } from "../chat/ChatInput";
import { ItineraryView } from "../itinerary/ItineraryView";
import { OrbVisualizer } from "../voice/OrbVisualizer";
import { useWebSocket } from "../../hooks/useWebSocket";
import { MessageSquare, Calendar } from "lucide-react";

export const MainLayout: React.FC = () => {
  // Connect real-time WebSocket voice & chat stream
  useWebSocket();

  const [activeMobileTab, setActiveMobileTab] = useState<"chat" | "itinerary">("chat");
  const itinerary = useItineraryStore((state) => state.itinerary);
  const isAuthModalOpen = useTripStore((state) => state.isAuthModalOpen);

  return (
    <div className="flex h-[100dvh] w-full bg-bg-primary text-text-primary overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main App Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        {/* Top Header */}
        <Header />

        {/* Mobile Tab Switcher (all top-level workspace tabs visible in one line) */}
        <div className="flex md:hidden border-b border-border-subtle bg-bg-surface shrink-0">
          <button
            type="button"
            onClick={() => setActiveMobileTab("chat")}
            className={`flex-1 min-w-0 py-2 px-1.5 text-[11px] font-semibold flex items-center justify-center gap-1 border-b-2 transition-colors ${
              activeMobileTab === "chat"
                ? "border-accent-cyan text-accent-cyan bg-accent-cyan/5"
                : "border-transparent text-text-muted hover:text-text-secondary"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Chat & Voice</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMobileTab("itinerary")}
            className={`flex-1 min-w-0 py-2 px-1.5 text-[11px] font-semibold flex items-center justify-center gap-1 border-b-2 transition-colors ${
              activeMobileTab === "itinerary"
                ? "border-accent-cyan text-accent-cyan bg-accent-cyan/5"
                : "border-transparent text-text-muted hover:text-text-secondary"
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {itinerary ? `${itinerary.destination} Plan` : "Itinerary & Plan"}
            </span>
            {itinerary && activeMobileTab !== "itinerary" && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
            )}
          </button>
        </div>

        {/* Dual-Pane Workspace (Stacked tab view on mobile, side-by-side on tablet/desktop) */}
        <main className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Pane: Chat & Voice Interaction */}
          <section
            className={`w-full md:w-[42%] lg:w-[38%] min-w-0 md:border-r border-border-subtle flex flex-col h-full bg-bg-primary/70 ${
              activeMobileTab === "chat" ? "flex" : "hidden md:flex"
            }`}
          >
            {/* Ambient Voice Orb Top Visualizer (compact on mobile so chat gets max space) */}
            <div className="py-2 px-4 md:py-4 md:px-6 border-b border-border-subtle/60 bg-gradient-to-b from-bg-surface/50 to-transparent flex items-center justify-center shrink-0">
              <OrbVisualizer
                size="sm"
                onClick={() => window.dispatchEvent(new Event("voyager:toggle-mic"))}
              />
            </div>

            {/* Chat Stream History */}
            <ChatStream />

            {/* Bottom Combined Input & Voice Trigger */}
            <ChatInput />
          </section>

          {/* Right Pane: Itinerary & Destination Hub */}
          <section
            className={`flex-1 min-w-0 flex flex-col h-full bg-bg-surface/30 ${
              activeMobileTab === "itinerary" ? "flex" : "hidden md:flex"
            }`}
          >
            <ItineraryView />
          </section>
        </main>

        {/* Bottom System Status Bar */}
        <StatusBar />

        {/* User Profile & Passport Modal */}
        <UserProfileModal />

        {/* User Registration & OTP Auth Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => useTripStore.getState().setAuthModalOpen(false)}
        />
      </div>
    </div>
  );
};
