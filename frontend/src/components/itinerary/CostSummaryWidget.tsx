import React from "react";
import { BudgetBreakdown } from "../../types/itinerary";
import { Hotel, Plane, Utensils, Ticket } from "lucide-react";

interface CostSummaryWidgetProps {
  totalBudget: number;
  currency?: string;
  breakdown?: BudgetBreakdown;
}

export const CostSummaryWidget: React.FC<CostSummaryWidgetProps> = ({
  totalBudget,
  currency = "USD",
  breakdown,
}) => {
  if (!breakdown) return null;

  const categories = [
    {
      label: "Stay",
      amount: breakdown.accommodation,
      pct: Math.round((breakdown.accommodation / totalBudget) * 100) || 40,
      icon: <Hotel className="w-3.5 h-3.5 text-amber-400" />,
      color: "bg-amber-400",
    },
    {
      label: "Flights",
      amount: breakdown.flights_and_transit,
      pct: Math.round((breakdown.flights_and_transit / totalBudget) * 100) || 30,
      icon: <Plane className="w-3.5 h-3.5 text-blue-400" />,
      color: "bg-blue-400",
    },
    {
      label: "Dining",
      amount: breakdown.dining_and_food,
      pct: Math.round((breakdown.dining_and_food / totalBudget) * 100) || 18,
      icon: <Utensils className="w-3.5 h-3.5 text-coral-400 text-orange-400" />,
      color: "bg-orange-400",
    },
    {
      label: "Activities",
      amount: breakdown.activities_and_tickets,
      pct: Math.round((breakdown.activities_and_tickets / totalBudget) * 100) || 12,
      icon: <Ticket className="w-3.5 h-3.5 text-emerald-400" />,
      color: "bg-emerald-400",
    },
  ];

  return (
    <div className="bg-bg-surface border border-border-subtle rounded-xl p-4 my-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-text-primary uppercase tracking-wider font-mono">
          Estimated Budget Allocation
        </span>
        <span className="text-xs font-mono font-bold text-accent-cyan">
          {currency} {totalBudget.toLocaleString()}
        </span>
      </div>

      {/* Progress Bar Breakdown */}
      <div className="w-full h-2 rounded-full bg-bg-elevated flex overflow-hidden my-2">
        {categories.map((c, i) => (
          <div
            key={i}
            style={{ width: `${c.pct}%` }}
            className={`${c.color} h-full transition-all duration-300`}
            title={`${c.label}: ${currency} ${c.amount} (${c.pct}%)`}
          />
        ))}
      </div>

      {/* Category Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-2 border-t border-border-subtle/50 text-xs">
        {categories.map((c, i) => (
          <div key={i} className="flex items-center gap-1.5">
            {c.icon}
            <div className="flex flex-col">
              <span className="text-[11px] text-text-muted">{c.label}</span>
              <span className="font-mono text-[11px] font-medium text-text-primary">
                {currency} {c.amount.toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
