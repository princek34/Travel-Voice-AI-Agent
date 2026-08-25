import React from "react";
import { Star, MapPin, ExternalLink, Check } from "lucide-react";
import { Badge } from "../common/Badge";

interface HotelCardProps {
  name: string;
  neighborhood: string;
  rating: number;
  pricePerNight: number;
  totalStayPrice: number;
  currency?: string;
  amenities: string[];
  imageUrl?: string;
  bookingUrl?: string;
  isLive?: boolean;
}

export const HotelCard: React.FC<HotelCardProps> = ({
  name,
  neighborhood,
  rating,
  pricePerNight,
  totalStayPrice,
  currency = "USD",
  amenities,
  imageUrl = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&auto=format&fit=crop&q=80",
  bookingUrl,
  isLive = false,
}) => {
  return (
    <div className="bg-bg-surface border border-border-subtle hover:border-border-active/50 rounded-xl overflow-hidden transition-all duration-200 flex flex-col sm:flex-row">
      {/* Image Thumbnail */}
      <div className="sm:w-36 h-28 sm:h-auto bg-bg-elevated relative shrink-0">
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-2 left-2">
          <Badge variant="gold">
            <Star className="w-3 h-3 fill-current inline mr-1 text-amber-300" />
            {rating.toFixed(1)}
          </Badge>
        </div>
      </div>

      {/* Content */}
      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-semibold text-text-primary font-display line-clamp-1">
              {name}
            </h4>
            <Badge variant={isLive ? "success" : "default"}>
              {isLive ? "Live" : "Est."}
            </Badge>
          </div>

          <div className="flex items-center gap-1 text-xs text-text-muted mt-1">
            <MapPin className="w-3 h-3 text-accent-cyan shrink-0" />
            <span className="truncate">{neighborhood}</span>
          </div>

          {/* Amenities tags */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {amenities.slice(0, 3).map((amenity, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-0.5 text-[10px] bg-bg-elevated text-text-secondary px-1.5 py-0.5 rounded"
              >
                <Check className="w-2.5 h-2.5 text-accent-teal" />
                {amenity}
              </span>
            ))}
          </div>
        </div>

        {/* Price & Booking link */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-border-subtle/50">
          <div>
            <span className="font-mono text-sm font-bold text-accent-coral">
              {currency} {pricePerNight.toLocaleString()}
            </span>
            <span className="text-[10px] text-text-muted ml-1">/ night</span>
          </div>

          {bookingUrl && (
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-accent-cyan transition-colors"
            >
              <span>View</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
