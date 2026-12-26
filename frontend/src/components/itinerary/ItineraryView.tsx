import React, { useState } from "react";
import { useItineraryStore } from "../../store/itineraryStore";
import { useChatStore } from "../../store/chatStore";
import { wsClient } from "../../services/ws";
import { DayTabs } from "./DayTabs";
import { ActivityTimelineCard } from "./ActivityTimelineCard";
import { CostSummaryWidget } from "./CostSummaryWidget";
import { ExportModal } from "./ExportModal";
import { DestinationPlannerCard } from "../travel/DestinationPlannerCard";
import { DestinationHighlightsWidget } from "../travel/DestinationHighlightsWidget";
import { VisualRoadmapView } from "../travel/VisualRoadmapView";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { Download, Sparkles, MapPin, Search, Map, Calendar, Hotel, ArrowUpRight } from "lucide-react";

const QUICK_PROMPTS = [
  { city: "Paris", text: "Plan a 4-day trip to Paris for romantic cafes and art for $2,000" },
  { city: "Goa", text: "3-day relaxing getaway to Goa beaches and seafood for ₹40,000" },
  { city: "Rome", text: "5-day trip to Rome for ancient sights and pasta for €1,800" },
  { city: "Dubai", text: "Weekend in Dubai for skyline luxury and desert safari for $1,500" },
];

export const ItineraryView: React.FC = () => {
  const {
    itinerary,
    activeDay,
    setActiveDay,
    isExportModalOpen,
    openExportModal,
    closeExportModal,
  } = useItineraryStore();

  const { addMessage, conversationId } = useChatStore();
  const [showPlannerModal, setShowPlannerModal] = useState(false);
  const [viewMode, setViewMode] = useState<"roadmap" | "timeline" | "places">("roadmap");

  const handlePromptClick = (prompt: string) => {
    addMessage({
      id: `usr-${Date.now()}`,
      role: "user",
      content: prompt,
      timestamp: new Date(),
    });
    wsClient.sendTextMessage(prompt, conversationId || undefined);
  };

  if (!itinerary || !itinerary.days || itinerary.days.length === 0) {
    return (
      <div className="flex-1 h-full flex flex-col overflow-y-auto p-3 sm:p-5 md:p-6 space-y-5">
        <DestinationPlannerCard />

        <div className="max-w-2xl mx-auto w-full pt-1">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="h-px flex-1 bg-slate-800" />
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Quick-start prompts
            </span>
            <span className="h-px flex-1 bg-slate-800" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.city}
                type="button"
                onClick={() => handlePromptClick(item.text)}
                className="text-left rounded-2xl p-3.5 bg-slate-900/70 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-400/45 transition-all duration-150 group shadow-sm"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                    {item.city}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition-colors" />
                </div>
                <span className="text-xs text-slate-300 group-hover:text-white leading-relaxed line-clamp-2 block">
                  {item.text}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const currentDayPlan =
    itinerary.days.find((d) => d.day_number === activeDay) || itinerary.days[0];

  const views = [
    { key: "roadmap", label: "Roadmap", full: "Visual Roadmap", Icon: Map },
    { key: "timeline", label: "Timeline", full: "Day Timeline", Icon: Calendar },
    { key: "places", label: "Stays", full: "Sights & Stays", Icon: Hotel },
  ] as const;

  return (
    <div className="flex-1 h-full flex flex-col overflow-y-auto p-3 sm:p-5 md:p-6 space-y-4">
      {/* Trip Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-800/80">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight flex items-center gap-2 min-w-0">
              <MapPin className="w-5 h-5 text-cyan-400 shrink-0" />
              <span className="truncate">{itinerary.destination}</span>
            </h2>
            <Badge variant="info">v{itinerary.version}</Badge>
            <Badge variant="gold">{itinerary.total_days} Days</Badge>
          </div>
          <p className="text-xs text-slate-400">
            Complete stage-by-stage roadmap, verified sights, and estimated expenses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowPlannerModal(!showPlannerModal)}
            icon={<Search className="w-3.5 h-3.5 text-cyan-400" />}
          >
            {showPlannerModal ? "Hide Search" : "Change Destination"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={openExportModal}
            icon={<Download className="w-4 h-4 text-cyan-300" />}
          >
            Export / PDF
          </Button>
        </div>
      </div>

      {showPlannerModal && (
        <div className="animate-in fade-in slide-in-from-top-3 duration-200">
          <DestinationPlannerCard
            onPlanCreated={() => setShowPlannerModal(false)}
            compact={true}
          />
        </div>
      )}

      {/* Clean Segmented View Switcher */}
      <div className="flex items-center justify-between gap-3 p-1 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="grid grid-cols-3 sm:flex sm:items-center gap-1 w-full sm:w-auto">
          {views.map(({ key, label, full, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setViewMode(key)}
              className={`px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                viewMode === key
                  ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/70"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">{label}</span>
              <span className="hidden sm:inline">{full}</span>
            </button>
          ))}
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 pr-3">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>Synced with voice & chat</span>
        </span>
      </div>

      {viewMode === "roadmap" && (
        <VisualRoadmapView
          itinerary={itinerary}
          onJumpToTimeline={(dayNum) => {
            setActiveDay(dayNum);
            setViewMode("timeline");
          }}
        />
      )}

      {viewMode === "timeline" && (
        <div className="space-y-4">
          <CostSummaryWidget
            totalBudget={itinerary.total_estimated_cost}
            currency={itinerary.currency}
            breakdown={itinerary.budget_breakdown}
            destination={itinerary.destination}
            totalDays={itinerary.total_days}
          />

          <DayTabs
            days={itinerary.days}
            activeDay={activeDay}
            onSelectDay={setActiveDay}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 py-1">
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-white font-display">
                Day {currentDayPlan.day_number}: {currentDayPlan.theme}
              </h3>
              {currentDayPlan.weather_summary && (
                <p className="text-xs text-slate-400">{currentDayPlan.weather_summary}</p>
              )}
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-300 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-700/40 whitespace-nowrap">
              Day Cost: {itinerary.currency} {currentDayPlan.day_estimated_cost?.toLocaleString() || 0}
            </span>
          </div>

          <div className="space-y-3">
            {currentDayPlan.activities && currentDayPlan.activities.length > 0 ? (
              currentDayPlan.activities.map((activity, idx) => (
                <ActivityTimelineCard
                  key={activity.id || idx}
                  activity={activity}
                  currency={itinerary.currency}
                  destination={itinerary.destination}
                />
              ))
            ) : (
              <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No activities scheduled for Day {currentDayPlan.day_number} yet. Ask the concierge to add morning, afternoon, or evening stops.
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === "places" && (
        <div className="space-y-4">
          <DestinationHighlightsWidget
            destination={itinerary.destination}
            currency={itinerary.currency}
            totalDays={itinerary.total_days}
            totalBudget={itinerary.total_estimated_cost}
          />
          <CostSummaryWidget
            totalBudget={itinerary.total_estimated_cost}
            currency={itinerary.currency}
            breakdown={itinerary.budget_breakdown}
            destination={itinerary.destination}
            totalDays={itinerary.total_days}
          />
        </div>
      )}

      {itinerary.notes && (
        <div className="glass-card rounded-2xl p-4 text-xs text-slate-300 mt-2">
          <h4 className="font-semibold text-white mb-1 flex items-center gap-1.5 font-display">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Concierge Notes & Tips
          </h4>
          <p className="leading-relaxed">{itinerary.notes}</p>
        </div>
      )}

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={closeExportModal}
        itinerary={itinerary}
      />
    </div>
  );
};
