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
import { Download, Sparkles, MapPin, Compass, Search, Map, Calendar, Hotel, Smile } from "lucide-react";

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

  // If no itinerary is loaded yet, show the interactive Destination & Trip Planner
  if (!itinerary || !itinerary.days || itinerary.days.length === 0) {
    return (
      <div className="flex-1 h-full flex flex-col overflow-y-auto p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
        {/* Interactive Destination & Trip Planner */}
        <DestinationPlannerCard />

        {/* Quick Voice Prompt Suggestions */}
        <div className="max-w-2xl mx-auto w-full pt-2">
          <span className="text-xs font-mono text-text-muted uppercase tracking-wider mb-2 block text-center">
            Or try one-tap voice suggestions:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              "Plan a 4-day trip to Paris for romantic cafes and art for $2,000",
              "3-day relaxing getaway to Goa beaches and seafood for ₹40,000",
              "5-day trip to Rome for ancient sights and pasta for €1,800",
              "Weekend in Dubai for skyline luxury and desert safari for $1,500",
            ].map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handlePromptClick(prompt)}
                className="text-left text-xs text-text-secondary hover:text-text-primary bg-bg-surface hover:bg-bg-elevated border border-border-subtle hover:border-accent-cyan/50 rounded-xl p-3 transition-all duration-150 flex items-center justify-between group shadow-sm"
              >
                <span className="line-clamp-2">"{prompt}"</span>
                <Sparkles className="w-3.5 h-3.5 text-accent-cyan opacity-0 group-hover:opacity-100 shrink-0 ml-2 transition-opacity" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const currentDayPlan = itinerary.days.find((d) => d.day_number === activeDay) || itinerary.days[0];

  return (
    <div className="flex-1 h-full flex flex-col overflow-y-auto p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4">
      {/* Itinerary Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-text-primary font-display tracking-tight flex items-center gap-2 min-w-0">
              <MapPin className="w-5 h-5 text-accent-cyan shrink-0" />
              <span className="truncate">{itinerary.destination}</span>
            </h2>
            <Badge variant="info">v{itinerary.version}</Badge>
            <Badge variant="gold">{itinerary.total_days} Days</Badge>
          </div>
          <p className="text-xs text-text-secondary">
            Visual image roadmap, joyful experiences & estimated travel expenses
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowPlannerModal(!showPlannerModal)}
            icon={<Search className="w-3.5 h-3.5 text-accent-cyan" />}
          >
            {showPlannerModal ? "Hide Search" : "Change Destination"}
          </Button>

          <Button
            size="sm"
            variant="secondary"
            onClick={openExportModal}
            icon={<Download className="w-4 h-4 text-accent-cyan" />}
          >
            Export / Share
          </Button>
        </div>
      </div>

      {/* Optional Collapsible Destination Search & Trip Switcher */}
      {showPlannerModal && (
        <div className="animate-in fade-in slide-in-from-top-3 duration-200">
          <DestinationPlannerCard onPlanCreated={() => setShowPlannerModal(false)} compact={true} />
        </div>
      )}

      {/* View Switcher Bar — all 3 options fit in one row on small screens */}
      <div className="flex items-center justify-between gap-2 bg-bg-surface p-1 sm:p-1.5 rounded-xl border border-border-subtle">
        <div className="grid grid-cols-3 sm:flex sm:items-center gap-1 sm:gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode("roadmap")}
            className={`px-1 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-all ${
              viewMode === "roadmap"
                ? "bg-accent-cyan text-bg-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated"
            }`}
          >
            <Map className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="sm:hidden">Roadmap</span>
            <span className="hidden sm:inline">🗺️ Image Roadmap</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("timeline")}
            className={`px-1 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-all ${
              viewMode === "timeline"
                ? "bg-accent-cyan text-bg-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated"
            }`}
          >
            <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="sm:hidden">Timeline</span>
            <span className="hidden sm:inline">📅 Day Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("places")}
            className={`px-1 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 transition-all ${
              viewMode === "places"
                ? "bg-accent-cyan text-bg-primary shadow-sm"
                : "text-text-secondary hover:text-text-primary hover:bg-bg-elevated"
            }`}
          >
            <Hotel className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="sm:hidden">Sights & Stays</span>
            <span className="hidden sm:inline">🏨 Sights & Hotels</span>
          </button>
        </div>

        <span className="hidden sm:flex items-center gap-1 text-[11px] font-mono text-text-muted pr-2">
          <Sparkles className="w-3 h-3 text-accent-gold" />
          <span>Synced with Chatbox</span>
        </span>
      </div>

      {/* Mode 1: Image-Based Visual Roadmap */}
      {viewMode === "roadmap" && (
        <VisualRoadmapView itinerary={itinerary} />
      )}

      {/* Mode 2: Detailed Day Timeline */}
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
              <h3 className="text-sm sm:text-base font-semibold text-text-primary font-display">
                Day {currentDayPlan.day_number}: {currentDayPlan.theme}
              </h3>
              {currentDayPlan.weather_summary && (
                <p className="text-xs text-text-muted">{currentDayPlan.weather_summary}</p>
              )}
            </div>

            <span className="font-mono text-xs font-semibold text-text-primary bg-bg-surface px-2.5 py-1 rounded-lg border border-border-subtle whitespace-nowrap">
              Est. Day Cost: {itinerary.currency} {currentDayPlan.day_estimated_cost?.toLocaleString() || 0}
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
              <div className="p-8 text-center bg-bg-surface border border-border-subtle rounded-xl text-xs text-text-muted">
                No activities scheduled for this day yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: Must-Visit Sights & Hotel Expenses */}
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

      {/* Concierge Notes & Tips */}
      {itinerary.notes && (
        <div className="bg-bg-surface/60 border border-border-subtle rounded-xl p-4 text-xs text-text-secondary mt-4">
          <h4 className="font-semibold text-text-primary mb-1 flex items-center gap-1.5 font-display">
            <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
            Concierge Advice & Happiness Notes
          </h4>
          <p className="leading-relaxed">{itinerary.notes}</p>
        </div>
      )}

      {/* Export Modal Dialog */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={closeExportModal}
        itinerary={itinerary}
      />
    </div>
  );
};

