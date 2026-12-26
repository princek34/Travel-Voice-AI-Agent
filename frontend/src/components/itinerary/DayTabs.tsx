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
            type="button"
            onClick={() => onSelectDay(d.day_number)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
              isActive
                ? "bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-sm"
                : "bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800"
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
