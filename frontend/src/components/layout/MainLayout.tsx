import React, { useEffect, useState } from "react";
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
import { MessageSquare, Map, Briefcase, User } from "lucide-react";

export const MainLayout: React.FC = () => {
  useWebSocket();

  const [activeMobileTab, setActiveMobileTab] = useState<"chat" | "itinerary">(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab === "itinerary" || tab === "plan") return "itinerary";
    }
    return "chat";
  });
  const itinerary = useItineraryStore((state) => state.itinerary);
  const { isAuthModalOpen, isSidebarOpen, toggleSidebar, setUserProfileModalOpen } = useTripStore();

  useEffect(() => {
    const onOpenChat = () => setActiveMobileTab("chat");
    const onOpenPlan = () => setActiveMobileTab("itinerary");
    window.addEventListener("voyager:open-chat", onOpenChat);
    window.addEventListener("voyager:open-plan", onOpenPlan);
    return () => {
      window.removeEventListener("voyager:open-chat", onOpenChat);
      window.removeEventListener("voyager:open-plan", onOpenPlan);
    };
  }, []);

  return (
    <div className="flex h-[100dvh] w-full text-text-primary overflow-hidden bg-[#070b12]">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <Header />

        {/* Dual-Pane Workspace */}
        <main className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left: Voice & Chat Concierge Studio */}
          <section
            className={`w-full md:w-[41%] lg:w-[37%] xl:w-[35%] min-w-0 md:border-r border-slate-800/80 flex flex-col h-full bg-[#090f19]/75 ${
              activeMobileTab === "chat" ? "flex" : "hidden md:flex"
            }`}
          >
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

        {/* Native Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile app navigation"
          className="md:hidden grid grid-cols-4 gap-1 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-[#090f19]/98 border-t border-slate-800/90 backdrop-blur-xl shrink-0 z-30"
        >
          <button
            type="button"
            onClick={() => setActiveMobileTab("chat")}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10.5px] font-semibold transition-all ${
              activeMobileTab === "chat"
                ? "text-cyan-300 bg-cyan-500/12"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span>Concierge</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMobileTab("itinerary")}
            className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10.5px] font-semibold transition-all ${
              activeMobileTab === "itinerary"
                ? "text-cyan-300 bg-cyan-500/12"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <span className="relative">
              <Map className="w-5 h-5" />
              {itinerary && activeMobileTab !== "itinerary" && (
                <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </span>
            <span>Roadmap</span>
          </button>

          <button
            type="button"
            onClick={toggleSidebar}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10.5px] font-semibold transition-all ${
              isSidebarOpen
                ? "text-cyan-300 bg-cyan-500/12"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Briefcase className="w-5 h-5" />
            <span>Trips</span>
          </button>

          <button
            type="button"
            onClick={() => setUserProfileModalOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10.5px] font-semibold text-slate-400 hover:text-slate-200 transition-all"
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </button>
        </nav>

        {/* Desktop Status Bar (hidden on mobile so bottom dock feels native) */}
        <div className="hidden md:block shrink-0">
          <StatusBar />
        </div>

        <UserProfileModal />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => useTripStore.getState().setAuthModalOpen(false)}
        />
      </div>
    </div>
  );
};
