import React, { useState } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { UserProfileModal } from "./UserProfileModal";
import { AuthModal } from "../auth/AuthModal";
import { useTripStore } from "../../store/tripStore";
import { ChatStream } from "../chat/ChatStream";
import { ChatInput } from "../chat/ChatInput";
import { ItineraryView } from "../itinerary/ItineraryView";
import { OrbVisualizer } from "../voice/OrbVisualizer";
import { useWebSocket } from "../../hooks/useWebSocket";
import { MessageSquare, Calendar, Compass } from "lucide-react";

export const MainLayout: React.FC = () => {
  // Connect real-time WebSocket voice & chat stream
  useWebSocket();

  const [activeMobileTab, setActiveMobileTab] = useState<"chat" | "itinerary">("chat");

  return (
    <div className="flex h-screen w-screen bg-bg-primary text-text-primary overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main App Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header */}
        <Header />

        {/* Mobile Tab Switcher */}
        <div className="flex md:hidden border-b border-border-subtle bg-bg-surface">
          <button
            onClick={() => setActiveMobileTab("chat")}
            className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeMobileTab === "chat"
                ? "border-accent-cyan text-accent-cyan"
                : "border-transparent text-text-muted hover:text-text-secondary"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Chat & Voice</span>
          </button>
          <button
            onClick={() => setActiveMobileTab("itinerary")}
            className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
              activeMobileTab === "itinerary"
                ? "border-accent-cyan text-accent-cyan"
                : "border-transparent text-text-muted hover:text-text-secondary"
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Itinerary & Plan</span>
          </button>
        </div>

        {/* Dual-Pane Workspace */}
        <main className="flex-1 flex overflow-hidden">
          {/* Left Pane: Chat & Voice Interaction (40% width) */}
          <section
            className={`w-full md:w-[42%] lg:w-[38%] border-r border-border-subtle flex flex-col h-full bg-bg-primary/70 ${
              activeMobileTab === "chat" ? "flex" : "hidden md:flex"
            }`}
          >
            {/* Ambient Voice Orb Top Visualizer */}
            <div className="py-4 px-6 border-b border-border-subtle/60 bg-gradient-to-b from-bg-surface/50 to-transparent flex items-center justify-center shrink-0">
              <OrbVisualizer size="sm" />
            </div>

            {/* Chat Stream History */}
            <ChatStream />

            {/* Bottom Combined Input & Voice Trigger */}
            <ChatInput />
          </section>

          {/* Right Pane: Itinerary & Destination Hub (60% width) */}
          <section
            className={`flex-1 flex flex-col h-full bg-bg-surface/30 ${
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
          isOpen={useTripStore((state) => state.isAuthModalOpen)}
          onClose={() => useTripStore.getState().setAuthModalOpen(false)}
        />
      </div>
    </div>
  );
};
