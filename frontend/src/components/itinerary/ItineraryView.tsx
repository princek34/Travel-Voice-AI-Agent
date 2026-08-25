import React from "react";
import { useItineraryStore } from "../../store/itineraryStore";
import { useChatStore } from "../../store/chatStore";
import { wsClient } from "../../services/ws";
import { DayTabs } from "./DayTabs";
import { ActivityTimelineCard } from "./ActivityTimelineCard";
import { CostSummaryWidget } from "./CostSummaryWidget";
import { ExportModal } from "./ExportModal";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { Download, Sparkles, MapPin, Compass } from "lucide-react";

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
      <div className="flex-1 h-full flex flex-col items-center justify-center p-8 text-center bg-bg-primary/50">
        <div className="w-16 h-16 rounded-2xl bg-bg-surface border border-border-subtle flex items-center justify-center mb-4 text-accent-cyan shadow-sm">
          <Compass className="w-8 h-8 animate-pulse" />
        </div>
        <h3 className="text-xl font-bold text-text-primary font-display mb-2">
          No Active Itinerary Yet
        </h3>
        <p className="text-sm text-text-secondary max-w-md mb-6 leading-relaxed">
          Speak with Voyager AI using your microphone or type a travel request to generate a structured, multi-day itinerary.
        </p>

        {/* Quick Voice Prompt Suggestions */}
        <div className="flex flex-col gap-2 w-full max-w-md">
          <span className="text-xs font-mono text-text-muted uppercase tracking-wider mb-1">
            Try saying:
          </span>
          {[
            "Plan a 4-day trip to Tokyo focused on art and food for $2,000",
            "3-day romantic getaway to Rome for 2 people",
            "Weekend in Lisbon with hidden cafes and coastal walks",
          ].map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handlePromptClick(prompt)}
              className="text-left text-xs text-text-secondary hover:text-text-primary bg-bg-surface hover:bg-bg-elevated border border-border-subtle hover:border-accent-cyan/50 rounded-xl px-4 py-2.5 transition-all duration-150 flex items-center justify-between group"
            >
              <span>"{prompt}"</span>
              <Sparkles className="w-3.5 h-3.5 text-accent-cyan opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const currentDayPlan = itinerary.days.find((d) => d.day_number === activeDay) || itinerary.days[0];

  return (
    <div className="flex-1 h-full flex flex-col overflow-y-auto p-4 md:p-6 space-y-4">
      {/* Itinerary Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-text-primary font-display tracking-tight flex items-center gap-2">
              <MapPin className="w-5 h-5 text-accent-cyan" />
              {itinerary.destination}
            </h2>
            <Badge variant="info">v{itinerary.version}</Badge>
            <Badge variant="gold">{itinerary.total_days} Days</Badge>
          </div>
          <p className="text-xs text-text-secondary">
            Structured timeline & verified travel recommendations
          </p>
        </div>

        {/* Export Button */}
        <Button
          size="sm"
          variant="secondary"
          onClick={openExportModal}
          icon={<Download className="w-4 h-4 text-accent-cyan" />}
        >
          Export / Share
        </Button>
      </div>

      {/* Budget Progress Bar Breakdown */}
      <CostSummaryWidget
        totalBudget={itinerary.total_estimated_cost}
        currency={itinerary.currency}
        breakdown={itinerary.budget_breakdown}
      />

      {/* Interactive Day Tabs */}
      <DayTabs
        days={itinerary.days}
        activeDay={activeDay}
        onSelectDay={setActiveDay}
      />

      {/* Active Day Headline & Weather */}
      <div className="flex items-center justify-between py-1">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-text-primary font-display">
            Day {currentDayPlan.day_number}: {currentDayPlan.theme}
          </h3>
          {currentDayPlan.weather_summary && (
            <p className="text-xs text-text-muted">{currentDayPlan.weather_summary}</p>
          )}
        </div>

        <span className="font-mono text-xs font-semibold text-text-primary bg-bg-surface px-2.5 py-1 rounded-lg border border-border-subtle">
          Est. Day Cost: {itinerary.currency} {currentDayPlan.day_estimated_cost?.toLocaleString() || 0}
        </span>
      </div>

      {/* Activity Timeline Cards */}
      <div className="space-y-3">
        {currentDayPlan.activities && currentDayPlan.activities.length > 0 ? (
          currentDayPlan.activities.map((activity, idx) => (
            <ActivityTimelineCard
              key={activity.id || idx}
              activity={activity}
              currency={itinerary.currency}
            />
          ))
        ) : (
          <div className="p-8 text-center bg-bg-surface border border-border-subtle rounded-xl text-xs text-text-muted">
            No activities scheduled for this day yet.
          </div>
        )}
      </div>

      {/* Concierge Notes & Tips */}
      {itinerary.notes && (
        <div className="bg-bg-surface/60 border border-border-subtle rounded-xl p-4 text-xs text-text-secondary mt-4">
          <h4 className="font-semibold text-text-primary mb-1 flex items-center gap-1.5 font-display">
            <Sparkles className="w-3.5 h-3.5 text-accent-gold" />
            Concierge Advice & Notes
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
