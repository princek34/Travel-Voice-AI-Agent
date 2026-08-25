import React from "react";
import { Plane, ArrowRight, ExternalLink } from "lucide-react";
import { Badge } from "../common/Badge";

interface FlightCardProps {
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stopsDescription: string;
  pricePerPerson: number;
  currency?: string;
  cabinClass?: string;
  bookingUrl?: string;
  isLive?: boolean;
}

export const FlightCard: React.FC<FlightCardProps> = ({
  airline,
  flightNumber,
  origin,
  destination,
  departureTime,
  arrivalTime,
  duration,
  stopsDescription,
  pricePerPerson,
  currency = "USD",
  cabinClass = "Economy",
  bookingUrl,
  isLive = false,
}) => {
  return (
    <div className="bg-bg-surface border border-border-subtle hover:border-border-active/50 rounded-xl p-4 transition-all duration-200">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-border-subtle/50">
        <div className="flex items-center gap-2">
          <Plane className="w-4 h-4 text-blue-400" />
          <span className="font-semibold text-xs text-text-primary">{airline}</span>
          <span className="text-[11px] font-mono text-text-muted">{flightNumber}</span>
        </div>

        <Badge variant={isLive ? "success" : "default"}>
          {isLive ? "Verified Live" : "Estimated"}
        </Badge>
      </div>

      {/* Flight Route Details */}
      <div className="flex items-center justify-between my-2">
        <div className="text-left">
          <div className="text-sm font-bold font-mono text-text-primary">{departureTime}</div>
          <div className="text-xs text-text-muted font-mono">{origin}</div>
        </div>

        <div className="flex flex-col items-center px-4 flex-1">
          <span className="text-[10px] font-mono text-text-muted">{duration}</span>
          <div className="w-full flex items-center gap-1 my-1">
            <span className="h-0.5 bg-border-subtle flex-1" />
            <ArrowRight className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="h-0.5 bg-border-subtle flex-1" />
          </div>
          <span className="text-[10px] text-text-muted">{stopsDescription}</span>
        </div>

        <div className="text-right">
          <div className="text-sm font-bold font-mono text-text-primary">{arrivalTime}</div>
          <div className="text-xs text-text-muted font-mono">{destination}</div>
        </div>
      </div>

      {/* Price & Action */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-border-subtle/50">
        <span className="text-xs text-text-secondary">{cabinClass}</span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-accent-cyan">
            {currency} {pricePerPerson.toLocaleString()}
          </span>
          {bookingUrl && (
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1 rounded bg-bg-elevated text-text-muted hover:text-text-primary transition-colors"
              title="View booking portal"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
