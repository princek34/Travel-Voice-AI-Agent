import React from "react";
import { Wrench, CloudSun, Plane, Hotel, MapPin, Compass, DollarSign, Calendar } from "lucide-react";

interface ToolExecutionBadgeProps {
  toolName: string;
  isLive?: boolean;
  success?: boolean;
}

export const ToolExecutionBadge: React.FC<ToolExecutionBadgeProps> = ({
  toolName,
  isLive = false,
  success = true,
}) => {
  const getToolMeta = () => {
    switch (toolName) {
      case "weather":
        return { label: "Weather Check", icon: <CloudSun className="w-3.5 h-3.5 text-accent-cyan" /> };
      case "flight_search":
        return { label: "Flight Search", icon: <Plane className="w-3.5 h-3.5 text-blue-400" /> };
      case "hotel_search":
        return { label: "Hotel Finder", icon: <Hotel className="w-3.5 h-3.5 text-amber-400" /> };
      case "destination_search":
        return { label: "Destination Intel", icon: <Compass className="w-3.5 h-3.5 text-teal-400" /> };
      case "maps_route":
        return { label: "Transit & Routing", icon: <MapPin className="w-3.5 h-3.5 text-emerald-400" /> };
      case "currency_convert":
        return { label: "Currency Rates", icon: <DollarSign className="w-3.5 h-3.5 text-green-400" /> };
      case "itinerary_planner":
        return { label: "Itinerary Engine", icon: <Calendar className="w-3.5 h-3.5 text-purple-400" /> };
      default:
        return { label: toolName, icon: <Wrench className="w-3.5 h-3.5 text-text-muted" /> };
    }
  };

  const meta = getToolMeta();

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-bg-surface border border-border-subtle text-[11px] font-mono text-text-secondary">
      {meta.icon}
      <span>{meta.label}</span>
      {isLive && (
        <span className="w-1.5 h-1.5 rounded-full bg-accent-teal" title="Verified Live API Data" />
      )}
    </span>
  );
};
