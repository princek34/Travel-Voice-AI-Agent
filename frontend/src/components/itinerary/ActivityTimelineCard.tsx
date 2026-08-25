import React from "react";
import { Activity } from "../../types/itinerary";
import { Clock, DollarSign, MapPin, Sun, Utensils, Landmark, Coffee, Compass, ShoppingBag } from "lucide-react";

interface ActivityTimelineCardProps {
  activity: Activity;
  currency?: string;
}

export const ActivityTimelineCard: React.FC<ActivityTimelineCardProps> = ({
  activity,
  currency = "USD",
}) => {
  const getCategoryIcon = () => {
    switch (activity.category?.toLowerCase()) {
      case "dining":
      case "food":
        return <Utensils className="w-4 h-4 text-amber-400" />;
      case "cafe":
      case "coffee":
        return <Coffee className="w-4 h-4 text-orange-400" />;
      case "attraction":
      case "historic":
      case "culture":
        return <Landmark className="w-4 h-4 text-teal-400" />;
      case "shopping":
        return <ShoppingBag className="w-4 h-4 text-purple-400" />;
      case "leisure":
      case "scenic":
        return <Sun className="w-4 h-4 text-cyan-400" />;
      default:
        return <Compass className="w-4 h-4 text-text-secondary" />;
    }
  };

  const getTimeSlotColor = () => {
    const slot = activity.time_slot?.toLowerCase() || "";
    if (slot.includes("morning")) return "border-l-accent-gold";
    if (slot.includes("afternoon")) return "border-l-accent-cyan";
    if (slot.includes("evening") || slot.includes("night")) return "border-l-indigo-500";
    return "border-l-accent-teal";
  };

  return (
    <div
      className={`relative bg-bg-surface border border-border-subtle border-l-4 ${getTimeSlotColor()} rounded-xl p-4 transition-all duration-300 hover:border-border-active/60 hover:bg-bg-elevated/70 ${
        activity.is_recently_modified ? "animate-delta-flash ring-1 ring-state-success" : ""
      }`}
    >
      {/* Top Header: Time Slot & Duration */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-bg-elevated text-text-primary border border-border-subtle">
            {activity.start_time || activity.time_slot}
          </span>
          <span className="text-xs text-text-muted capitalize">{activity.time_slot}</span>
        </div>

        {/* Cost Badge */}
        <div className="flex items-center gap-1 text-xs font-mono font-medium text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
          <DollarSign className="w-3 h-3" />
          <span>{activity.estimated_cost ? `${currency} ${activity.estimated_cost}` : "Free"}</span>
        </div>
      </div>

      {/* Title & Icon */}
      <div className="flex items-start gap-2.5 my-1.5">
        <span className="mt-0.5 shrink-0">{getCategoryIcon()}</span>
        <h4 className="text-sm font-semibold text-text-primary leading-snug font-display">
          {activity.title}
        </h4>
      </div>

      {/* Description */}
      {activity.description && (
        <p className="text-xs text-text-secondary leading-relaxed pl-6.5 my-1.5 line-clamp-2">
          {activity.description}
        </p>
      )}

      {/* Metadata Pills Footer */}
      <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-border-subtle/50 text-[11px] text-text-muted">
        {activity.duration_minutes && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{activity.duration_minutes} mins</span>
          </div>
        )}

        {activity.location_name && (
          <div className="flex items-center gap-1 truncate max-w-[160px]">
            <MapPin className="w-3 h-3 text-accent-cyan shrink-0" />
            <span className="truncate">{activity.location_name}</span>
          </div>
        )}

        {activity.weather_suitable && (
          <span className="ml-auto px-1.5 py-0.5 rounded bg-bg-elevated text-[10px] text-text-muted">
            {activity.weather_suitable}
          </span>
        )}
      </div>
    </div>
  );
};
