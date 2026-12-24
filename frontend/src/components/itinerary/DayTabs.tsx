import React from "react";
import { DayPlan } from "../../types/itinerary";
import { Calendar } from "lucide-react";

interface DayTabsProps {
  days: DayPlan[];
  activeDay: number;
  onSelectDay: (dayNumber: number) => void;
}

export const DayTabs: React.FC<DayTabsProps> = ({
  days,
  activeDay,
  onSelectDay,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pb-2 border-b border-border-subtle">
      {days.map((d) => {
        const isActive = d.day_number === activeDay;
        return (
          <button
            key={d.day_number}
            onClick={() => onSelectDay(d.day_number)}
            className={`flex items-center gap-1 sm:gap-2 px-2 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-medium whitespace-nowrap transition-all duration-150 ${
              isActive
                ? "bg-accent-teal text-text-primary shadow-sm ring-1 ring-teal-400 font-semibold"
                : "bg-bg-surface text-text-secondary hover:bg-bg-elevated hover:text-text-primary border border-border-subtle"
            }`}
          >
            <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>Day {d.day_number}</span>
            {d.weather_summary && (
              <span className="hidden sm:inline text-[10px] opacity-80 pl-1 border-l border-current/20">
                {d.weather_summary.split(" ")[0]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
