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
import { MessageSquare, Map } from "lucide-react";

export const MainLayout: React.FC = () => {
  useWebSocket();

  const [activeMobileTab, setActiveMobileTab] = useState<"chat" | "itinerary">("chat");
  const itinerary = useItineraryStore((state) => state.itinerary);
  const isAuthModalOpen = useTripStore((state) => state.isAuthModalOpen);

  return (
    <div className="flex h-[100dvh] w-full text-text-primary overflow-hidden">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <Header />

        {/* Mobile Segmented Workspace Switcher */}
        <div className="flex md:hidden px-3 py-2 border-b border-slate-800/80 bg-[#0b1220]/90 backdrop-blur-md shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800 w-full">
            <button
              type="button"
              onClick={() => setActiveMobileTab("chat")}
              className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                activeMobileTab === "chat"
                  ? "bg-gradient-to-r from-cyan-500/20 to-teal-500/20 text-cyan-200 border border-cyan-400/35 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Concierge</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMobileTab("itinerary")}
              className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                activeMobileTab === "itinerary"
                  ? "bg-gradient-to-r from-cyan-500/20 to-teal-500/20 text-cyan-200 border border-cyan-400/35 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <Map className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {itinerary ? itinerary.destination : "Roadmap"}
              </span>
              {itinerary && activeMobileTab !== "itinerary" && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Dual-Pane Workspace */}
        <main className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left: Voice & Chat Concierge Studio */}
          <section
            className={`w-full md:w-[41%] lg:w-[37%] xl:w-[35%] min-w-0 md:border-r border-slate-800/80 flex flex-col h-full bg-[#090f19]/75 ${
              activeMobileTab === "chat" ? "flex" : "hidden md:flex"
            }`}
          >
            {/* Compact State-Aware Voice Control Deck */}
            <div className="px-4 py-3 border-b border-slate-800/70 bg-gradient-to-b from-slate-900/70 to-transparent shrink-0">
              <OrbVisualizer
                size="sm"
                onClick={() => window.dispatchEvent(new Event("voyager:toggle-mic"))}
              />
            </div>

            <ChatStream />
            <ChatInput />
          </section>

          {/* Right: Visual Roadmap & Destination Hub */}
          <section
            className={`flex-1 min-w-0 flex flex-col h-full bg-transparent ${
              activeMobileTab === "itinerary" ? "flex" : "hidden md:flex"
            }`}
          >
            <ItineraryView />
          </section>
        </main>

        <StatusBar />

        <UserProfileModal />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => useTripStore.getState().setAuthModalOpen(false)}
        />
      </div>
    </div>
  );
};
