import React, { useState } from "react";
import { BudgetBreakdown } from "../../types/itinerary";
import { Hotel, Plane, Utensils, Ticket, Shield, Sparkles, Users, Info, Bike, Car, Compass } from "lucide-react";

interface CostSummaryWidgetProps {
  totalBudget: number;
  currency?: string;
  breakdown?: BudgetBreakdown;
  destination?: string;
  totalDays?: number;
}

export const CostSummaryWidget: React.FC<CostSummaryWidgetProps> = ({
  totalBudget,
  currency = "USD",
  breakdown,
  destination = "Destination",
  totalDays = 3,
}) => {
  const [styleMultiplier, setStyleMultiplier] = useState<"budget" | "balanced" | "luxury">("balanced");
  const [travelerCount, setTravelerCount] = useState<number>(1);
  const [showDetailedExplainer, setShowDetailedExplainer] = useState<boolean>(false);

  if (!breakdown) return null;

  // Multiplier scaling for interactive exploration
  const multiplier = styleMultiplier === "budget" ? 0.7 : styleMultiplier === "luxury" ? 1.8 : 1.0;
  const travelerMultiplier = travelerCount === 1 ? 1.0 : travelerCount === 2 ? 1.6 : travelerCount * 0.75;

  const effectiveBudget = Math.round(totalBudget * multiplier * (travelerMultiplier > 1 ? travelerMultiplier : 1.0));
  const effectiveStay = Math.round(breakdown.accommodation * multiplier * (travelerCount > 2 ? 1.5 : 1.0));
  const effectiveTransit = Math.round(breakdown.flights_and_transit * multiplier * travelerCount);
  const effectiveFood = Math.round(breakdown.dining_and_food * multiplier * travelerCount);
  const effectiveActivities = Math.round(breakdown.activities_and_tickets * multiplier * travelerCount);
  const effectiveEmergency = Math.round(breakdown.emergency_buffer * multiplier);

  const calculatedTotal = effectiveStay + effectiveTransit + effectiveFood + effectiveActivities + effectiveEmergency;
  const safeTotal = calculatedTotal > 0 ? calculatedTotal : effectiveBudget;

  const indianKeywords = [
    "india", "hajipur", "patna", "varanasi", "kashi", "ayodhya", "amritsar", "tirupati",
    "puri", "haridwar", "rishikesh", "shirdi", "mathura", "vrindavan", "kedarnath",
    "badrinath", "ujjain", "madurai", "rameswaram", "somnath", "dwarka", "goa",
    "mumbai", "delhi", "jaipur", "udaipur", "kerala", "manali", "vaishali", "bodh gaya",
    "nalanda", "rajgir", "bangalore", "bengaluru", "kolkata", "chennai", "hyderabad",
    "lucknow", "agra", "shimla", "darjeeling", "kashmir", "srinagar", "rishikesh",
  ];
  const isIndia =
    currency.toUpperCase() === "INR" ||
    indianKeywords.some((kw) => destination.toLowerCase().includes(kw));
  const avgDailyTransit = Math.max(1, Math.round(effectiveTransit / Math.max(1, totalDays)));
  const avgMealCost = Math.max(1, Math.round(effectiveFood / Math.max(1, totalDays * 3)));
  const avgTaxiCost = Math.max(1, Math.round(avgDailyTransit * 1.4));
  const avgStayNight = Math.max(1, Math.round(effectiveStay / Math.max(1, totalDays)));

  const categories = [
    {
      id: "stay",
      label: "Hotel Stay",
      subtitle: `${totalDays} nights stay`,
      amount: effectiveStay,
      pct: Math.max(5, Math.round((effectiveStay / safeTotal) * 100)),
      icon: <Hotel className="w-3.5 h-3.5 text-amber-400" />,
      color: "bg-amber-400",
      textColor: "text-amber-400",
      bgLight: "bg-amber-500/10 border-amber-500/20",
    },
    {
      id: "transit",
      label: isIndia ? "Traveling & Auto" : "Transit & Transfers",
      subtitle: isIndia ? "Local commute & auto" : "Metro, bus & transfers",
      amount: effectiveTransit,
      pct: Math.max(5, Math.round((effectiveTransit / safeTotal) * 100)),
      icon: <Plane className="w-3.5 h-3.5 text-blue-400" />,
      color: "bg-blue-400",
      textColor: "text-blue-400",
      bgLight: "bg-blue-500/10 border-blue-500/20",
    },
    {
      id: "food",
      label: "Food & Meals",
      subtitle: isIndia ? "Daily thali & breakfast" : "Daily dining & cafes",
      amount: effectiveFood,
      pct: Math.max(5, Math.round((effectiveFood / safeTotal) * 100)),
      icon: <Utensils className="w-3.5 h-3.5 text-orange-400" />,
      color: "bg-orange-400",
      textColor: "text-orange-400",
      bgLight: "bg-orange-500/10 border-orange-500/20",
    },
    {
      id: "activities",
      label: "Sightseeing Tickets",
      subtitle: "Landmarks & entries",
      amount: effectiveActivities,
      pct: Math.max(5, Math.round((effectiveActivities / safeTotal) * 100)),
      icon: <Ticket className="w-3.5 h-3.5 text-emerald-400" />,
      color: "bg-emerald-400",
      textColor: "text-emerald-400",
      bgLight: "bg-emerald-500/10 border-emerald-500/20",
    },
  ];

  return (
    <div className="bg-bg-surface/90 backdrop-blur-md border border-border-subtle hover:border-accent-cyan/30 transition-all rounded-2xl p-4 md:p-5 shadow-lg my-3 space-y-4">
      {/* Header & Mode Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle/70">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-text-primary uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-accent-cyan" />
              <span>Location-Accurate Cost & Transit Breakdown</span>
            </span>
            <span className="text-[10px] bg-emerald-950/60 text-emerald-300 font-mono px-2 py-0.5 rounded-full border border-emerald-700/40">
              Grounded Ground Reality
            </span>
          </div>
          <p className="text-[11px] text-text-muted mt-0.5">
            Estimated rates scaled specifically for {destination} ({totalDays} days, {travelerCount} traveler{travelerCount > 1 ? "s" : ""})
          </p>
        </div>

        {/* Interactive Travel Style & Person Switcher — fits in one compact row on mobile */}
        <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">
          {/* Style Selector */}
          <div className="grid grid-cols-3 sm:flex items-center bg-bg-elevated p-0.5 sm:p-1 rounded-xl border border-border-subtle text-[9px] sm:text-[11px] font-semibold flex-1 sm:flex-none">
            {(["budget", "balanced", "luxury"] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setStyleMultiplier(style)}
                className={`px-1 sm:px-2.5 py-1 rounded-lg transition-all capitalize whitespace-nowrap text-center ${
                  styleMultiplier === style
                    ? "bg-accent-cyan text-bg-primary font-bold shadow-sm"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {style === "budget" ? "🎒 Budget" : style === "balanced" ? "🌟 Balanced" : "👑 Luxury"}
              </button>
            ))}
          </div>

          {/* Person Selector */}
          <div className="flex items-center gap-1 bg-bg-elevated px-1.5 sm:px-2 py-1 rounded-xl border border-border-subtle text-[10px] sm:text-xs shrink-0">
            <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-text-muted shrink-0" />
            <select
              value={travelerCount}
              onChange={(e) => setTravelerCount(Number(e.target.value))}
              className="bg-transparent text-text-primary font-mono text-[10px] sm:text-[11px] focus:outline-none cursor-pointer"
            >
              <option value={1}>1P</option>
              <option value={2}>2P</option>
              <option value={3}>3P</option>
              <option value={4}>4P</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Budget Display */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <span className="text-[11px] font-mono text-text-muted block">Estimated Total Budget</span>
          <span className="text-xl md:text-2xl font-bold font-mono text-accent-cyan tracking-tight">
            {currency} {safeTotal.toLocaleString()}
          </span>
          <span className="text-[11px] text-text-muted ml-2 font-mono">
            (~{currency} {Math.round(safeTotal / totalDays).toLocaleString()} / day)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowDetailedExplainer(!showDetailedExplainer)}
          className="text-xs text-text-muted hover:text-accent-cyan flex items-center gap-1 transition-colors"
        >
          <Info className="w-3.5 h-3.5" />
          <span>{showDetailedExplainer ? "Hide transit details" : isIndia ? "🛵 Local Transit Rates" : "🚇 Daily Cost Rates"}</span>
        </button>
      </div>

      {/* Progress Bar Breakdown */}
      <div className="space-y-1.5">
        <div className="w-full h-2.5 rounded-full bg-bg-elevated flex overflow-hidden p-0.5 border border-border-subtle/50">
          {categories.map((c) => (
            <div
              key={c.id}
              style={{ width: `${c.pct}%` }}
              className={`${c.color} h-full first:rounded-l-full last:rounded-r-full transition-all duration-300`}
              title={`${c.label}: ${currency} ${c.amount.toLocaleString()} (${c.pct}%)`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-text-muted px-0.5">
          <span>🏨 Stay {categories[0].pct}%</span>
          <span>{isIndia ? "🛵 Transit" : "🚇 Transit"} {categories[1].pct}%</span>
          <span>🍲 Food {categories[2].pct}%</span>
          <span>🎟️ Sights {categories[3].pct}%</span>
        </div>
      </div>

      {/* Category Cost Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
        {categories.map((c) => (
          <div
            key={c.id}
            className={`p-3 rounded-xl border transition-all ${c.bgLight} flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                {c.icon}
                <span>{c.label}</span>
              </span>
            </div>
            <p className="text-[10px] text-text-muted mb-2 line-clamp-1">{c.subtitle}</p>
            <div className="flex items-baseline justify-between border-t border-border-subtle/30 pt-1.5">
              <span className={`font-mono text-xs font-bold ${c.textColor}`}>
                {currency} {c.amount.toLocaleString()}
              </span>
              <span className="text-[10px] font-mono text-text-muted">
                ~{currency} {Math.round(c.amount / totalDays).toLocaleString()}/d
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Destination-Specific Daily Cost & Transit Benchmark Box */}
      <div className="bg-bg-elevated/70 border border-border-subtle rounded-xl p-3.5 text-xs text-text-secondary space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-text-primary flex items-center gap-1.5 text-xs font-display">
            <Bike className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {isIndia
                ? `Local Transit & Meal Benchmark (${destination}):`
                : `Estimated Daily Unit Costs (${destination}):`}
            </span>
          </span>
          <span className="text-[10px] font-mono text-accent-cyan">Synced w/ Budget</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {isIndia ? (
            <>
              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🛵 Bike Taxi / E-Rickshaw</span>
                <span className="font-mono text-xs font-bold text-amber-400">
                  {currency} 20 – 45 <span className="text-[9px] font-normal text-text-muted">/ride</span>
                </span>
              </div>

              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🛺 Auto / Shared Ride</span>
                <span className="font-mono text-xs font-bold text-accent-cyan">
                  {currency} 35 – 80 <span className="text-[9px] font-normal text-text-muted">/ride</span>
                </span>
              </div>

              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🚕 App Cab / Taxi</span>
                <span className="font-mono text-xs font-bold text-blue-400">
                  {currency} 120 – 250 <span className="text-[9px] font-normal text-text-muted">/trip</span>
                </span>
              </div>

              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🍛 Avg Meal / Thali</span>
                <span className="font-mono text-xs font-bold text-emerald-400">
                  ~{currency} {avgMealCost.toLocaleString()} <span className="text-[9px] font-normal text-text-muted">/meal</span>
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🏨 Stay Rate</span>
                <span className="font-mono text-xs font-bold text-amber-400">
                  ~{currency} {avgStayNight.toLocaleString()} <span className="text-[9px] font-normal text-text-muted">/night</span>
                </span>
              </div>

              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🚇 Metro / Local Transit</span>
                <span className="font-mono text-xs font-bold text-accent-cyan">
                  ~{currency} {avgDailyTransit.toLocaleString()} <span className="text-[9px] font-normal text-text-muted">/day</span>
                </span>
              </div>

              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🚕 Taxi / Airport Est.</span>
                <span className="font-mono text-xs font-bold text-blue-400">
                  ~{currency} {avgTaxiCost.toLocaleString()} <span className="text-[9px] font-normal text-text-muted">/trip</span>
                </span>
              </div>

              <div className="bg-bg-surface p-2 rounded-lg border border-border-subtle/70">
                <span className="text-[10px] text-text-muted block">🍽️ Avg Meal</span>
                <span className="font-mono text-xs font-bold text-emerald-400">
                  ~{currency} {avgMealCost.toLocaleString()} <span className="text-[9px] font-normal text-text-muted">/meal</span>
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
