import React from "react";
import { Activity } from "../../types/itinerary";
import { Clock, DollarSign, MapPin, Sun, Utensils, Landmark, Coffee, Compass, ShoppingBag, Sparkles } from "lucide-react";
import { DynamicPlaceImage } from "../common/DynamicPlaceImage";

interface ActivityTimelineCardProps {
  activity: Activity;
  currency?: string;
  destination?: string;
}

export const ActivityTimelineCard: React.FC<ActivityTimelineCardProps> = ({
  activity,
  currency = "USD",
  destination = "",
}) => {
  const getCategoryIcon = () => {
    switch (activity.category?.toLowerCase()) {
      case "dining":
      case "food":
        return <Utensils className="w-3.5 h-3.5 text-amber-400" />;
      case "cafe":
      case "coffee":
        return <Coffee className="w-3.5 h-3.5 text-orange-400" />;
      case "attraction":
      case "historic":
      case "culture":
        return <Landmark className="w-3.5 h-3.5 text-teal-400" />;
      case "shopping":
        return <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />;
      case "leisure":
      case "scenic":
        return <Sun className="w-3.5 h-3.5 text-cyan-400" />;
      default:
        return <Compass className="w-3.5 h-3.5 text-text-secondary" />;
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
      className={`relative bg-bg-surface/90 backdrop-blur-sm border border-border-subtle border-l-4 ${getTimeSlotColor()} rounded-xl p-3 sm:p-4 transition-all duration-300 hover:border-border-active/60 hover:bg-bg-elevated/70 shadow-sm ${
        activity.is_recently_modified ? "animate-delta-flash ring-1 ring-state-success" : ""
      }`}
    >
      <div className="flex flex-col sm:flex-row gap-3.5">
        {/* Dynamic API Photo Thumbnail */}
        <div className="w-full sm:w-28 h-28 rounded-xl overflow-hidden relative shrink-0 border border-border-subtle/80 group">
          <DynamicPlaceImage
            query={activity.title}
            destination={destination}
            fallbackCategory={activity.category}
            preferredSrc={activity.image_verified && activity.image_url ? activity.image_url : undefined}
            attribution={activity.image_attribution}
            alt={activity.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-1.5 left-1.5">
            <span className="text-[9px] font-mono font-bold bg-black/75 backdrop-blur-sm text-accent-gold px-1.5 py-0.5 rounded uppercase">
              {activity.time_slot}
            </span>
          </div>
        </div>

        {/* Content Details */}
        <div className="flex-1 flex flex-col justify-between">
          <div>
            {/* Top Bar: Time Slot & Cost */}
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-bg-elevated text-text-primary border border-border-subtle">
                  {activity.start_time || activity.time_slot}
                </span>
                <span className="text-[11px] text-text-muted capitalize flex items-center gap-1">
                  {getCategoryIcon()}
                  <span>{activity.category}</span>
                </span>
              </div>

              {/* Cost Badge */}
              <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40 shrink-0">
                <DollarSign className="w-3 h-3" />
                <span>{activity.estimated_cost ? `${currency} ${activity.estimated_cost}` : "Free"}</span>
              </div>
            </div>

            {/* Title */}
            <h4 className="text-sm font-bold text-text-primary leading-snug font-display mt-1">
              {activity.title}
            </h4>

            {/* Description */}
            {activity.description && (
              <p className="text-xs text-text-secondary leading-relaxed mt-1 line-clamp-2">
                {activity.description}
              </p>
            )}
          </div>

          {/* Metadata Footer */}
          <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-border-subtle/40 text-[10px] text-text-muted">
            {activity.duration_minutes && (
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-accent-cyan" />
                <span>{activity.duration_minutes} mins</span>
              </div>
            )}

            {activity.location_name && (
              <div className="flex items-center gap-1 truncate max-w-[180px]">
                <MapPin className="w-3 h-3 text-accent-cyan shrink-0" />
                <span className="truncate">{activity.location_name}</span>
              </div>
            )}

            {activity.weather_suitable && (
              <span className="ml-auto px-1.5 py-0.5 rounded bg-bg-elevated text-[10px] text-text-muted font-mono">
                {activity.weather_suitable}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
