import React, { useState } from "react";
import { Itinerary } from "../../types/itinerary";
import { MapPin, Sparkles, Calendar, DollarSign, Clock, Heart, Hotel, Plane, Star, Smile, ExternalLink, Compass } from "lucide-react";
import { Badge } from "../common/Badge";
import { getDestinationPhotoInfo } from "../../utils/destinationImages";

interface VisualRoadmapViewProps {
  itinerary: Itinerary;
}

export const VisualRoadmapView: React.FC<VisualRoadmapViewProps> = ({ itinerary }) => {
  const [expandedDay, setExpandedDay] = useState<number | null>(1);

  const hero = getDestinationPhotoInfo(itinerary.destination);

  return (
    <div className="space-y-6">
      {/* 1. Visual Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-border-subtle group">
        <div className="h-56 sm:h-64 w-full relative">
          <img
            src={hero.image}
            alt={itinerary.destination}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-90"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/50 to-transparent" />
        </div>

        {/* Floating Badges on Hero */}
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <Badge variant="gold">
            <Smile className="w-3.5 h-3.5 inline mr-1 text-amber-300" />
            98% Happiness Score
          </Badge>
          <Badge variant="info">{hero.tag}</Badge>
        </div>

        {/* Banner Details */}
        <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-mono text-accent-cyan uppercase tracking-wider font-semibold">
              Visual Journey Roadmap
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-display flex items-center gap-2">
              <MapPin className="w-6 h-6 text-accent-cyan" />
              <span>{itinerary.destination}</span>
            </h2>
            <p className="text-xs text-gray-300 italic mt-0.5 line-clamp-1">
              "{hero.joyQuote}"
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-3 bg-bg-surface/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-border-subtle shrink-0">
            <div className="text-left">
              <span className="text-[10px] text-text-muted uppercase block font-mono">Duration</span>
              <span className="text-xs font-bold text-text-primary font-mono">{itinerary.total_days} Days</span>
            </div>
            <div className="h-6 w-px bg-border-subtle" />
            <div className="text-left">
              <span className="text-[10px] text-text-muted uppercase block font-mono">Total Budget</span>
              <span className="text-xs font-bold text-accent-coral font-mono">
                {itinerary.currency} {itinerary.total_estimated_cost.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Visual Stage-by-Stage Journey Roadmap */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-gold" />
            <h3 className="text-base font-bold text-text-primary font-display">
              Day-by-Day Visual Travel Roadmap
            </h3>
          </div>
          <span className="text-xs text-text-muted font-mono">
            {itinerary.days.length} Connected Stages
          </span>
        </div>

        {/* Roadmap Stages Container */}
        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-accent-cyan via-accent-teal to-accent-coral">
          {itinerary.days.map((day) => {
            const isSelected = expandedDay === day.day_number;
            return (
              <div key={day.day_number} className="relative group">
                {/* Connecting Node Pin */}
                <div
                  onClick={() => setExpandedDay(isSelected ? null : day.day_number)}
                  className={`absolute -left-6 top-1.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer border-2 transition-all duration-200 z-10 ${
                    isSelected
                      ? "bg-accent-cyan border-white text-bg-primary shadow-lg shadow-cyan-500/50 scale-110"
                      : "bg-bg-surface border-accent-cyan/60 text-accent-cyan hover:scale-105"
                  }`}
                >
                  <span className="text-[10px] font-bold font-mono">{day.day_number}</span>
                </div>

                {/* Day Roadmap Card */}
                <div
                  className={`rounded-2xl border transition-all duration-200 overflow-hidden shadow-sm ${
                    isSelected
                      ? "bg-bg-surface border-accent-cyan/60 ring-1 ring-accent-cyan/30"
                      : "bg-bg-surface/70 border-border-subtle hover:border-border-active/60"
                  }`}
                >
                  {/* Day Header Trigger */}
                  <div
                    onClick={() => setExpandedDay(isSelected ? null : day.day_number)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-bg-elevated/40 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono font-bold text-accent-cyan bg-accent-cyan/10 px-2 py-0.5 rounded">
                          Stage {day.day_number}
                        </span>
                        <span className="text-xs text-text-muted font-mono">
                          {day.weather_summary || "☀️ 22°C Clear"}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-text-primary font-display">
                        {day.theme}
                      </h4>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded border border-emerald-800/40">
                        {itinerary.currency} {day.day_estimated_cost?.toLocaleString() || 0}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Activities List */}
                  {isSelected && (
                    <div className="p-4 pt-0 space-y-3 border-t border-border-subtle/50 bg-bg-elevated/20">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-3">
                        {day.activities.map((act, i) => (
                          <div
                            key={act.id || i}
                            className="p-3 rounded-xl bg-bg-elevated border border-border-subtle flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between text-[10px] font-mono text-accent-gold mb-1">
                                <span className="uppercase font-semibold">{act.time_slot}</span>
                                <span>{act.start_time || "09:00 AM"}</span>
                              </div>
                              <h5 className="text-xs font-bold text-text-primary leading-snug font-display">
                                {act.title}
                              </h5>
                              {act.description && (
                                <p className="text-[11px] text-text-secondary mt-1 line-clamp-2">
                                  {act.description}
                                </p>
                              )}
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-border-subtle/50 flex items-center justify-between text-[10px]">
                              <span className="text-text-muted flex items-center gap-1">
                                <Clock className="w-3 h-3 text-accent-cyan" />
                                {act.duration_minutes || 90}m
                              </span>
                              <span className="font-mono font-bold text-text-primary">
                                {act.estimated_cost ? `${itinerary.currency} ${act.estimated_cost}` : "Free"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
