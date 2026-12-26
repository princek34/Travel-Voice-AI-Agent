import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Mic, Volume2, Sparkles, AlertCircle } from "lucide-react";

interface OrbVisualizerProps {
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
}

export const OrbVisualizer: React.FC<OrbVisualizerProps> = ({
  size = "md",
  onClick,
}) => {
  const { voiceState, audioVolume, errorMessage } = useVoiceStore();

  const sizeMap = {
    sm: { orb: "w-12 h-12 md:w-14 md:h-14", icon: "w-5 h-5 md:w-6 md:h-6" },
    md: { orb: "w-20 h-20", icon: "w-7 h-7" },
    lg: { orb: "w-28 h-28", icon: "w-9 h-9" },
  }[size];

  const getOrbState = () => {
    switch (voiceState) {
      case "LISTENING":
        return {
          glow: "orb-glow",
          border: "border-cyan-400/90",
          bg: "from-cyan-500/30 via-teal-600/20 to-slate-900",
          ringColor: "border-cyan-400/50",
          dot: "bg-cyan-400 animate-ping",
          pill: "bg-cyan-500/10 border-cyan-400/35 text-cyan-200",
          icon: <Mic className={`${sizeMap.icon} text-cyan-300`} />,
          label: "Listening live",
          sub: "Tap when done speaking",
        };
      case "PROCESSING":
        return {
          glow: "orb-glow-processing",
          border: "border-amber-400/80 border-dashed animate-spin-slow",
          bg: "from-amber-500/25 via-orange-600/15 to-slate-900",
          ringColor: "border-amber-400/40",
          dot: "bg-amber-400 animate-pulse",
          pill: "bg-amber-500/10 border-amber-400/35 text-amber-200",
          icon: <Sparkles className={`${sizeMap.icon} text-amber-300 animate-pulse`} />,
          label: "Thinking & checking tools",
          sub: "Preparing live plan & summary",
        };
      case "SPEAKING":
        return {
          glow: "orb-glow-speaking",
          border: "border-emerald-400/85",
          bg: "from-emerald-500/30 via-teal-600/20 to-slate-900",
          ringColor: "border-emerald-400/45",
          dot: "bg-emerald-400 animate-pulse",
          pill: "bg-emerald-500/10 border-emerald-400/35 text-emerald-200",
          icon: <Volume2 className={`${sizeMap.icon} text-emerald-300`} />,
          label: "Speaking response",
          sub: "Tap orb to interrupt",
        };
      case "ERROR":
        return {
          glow: "orb-glow-error",
          border: "border-rose-500/80",
          bg: "from-rose-600/25 via-red-900/20 to-slate-900",
          ringColor: "border-rose-400/40",
          dot: "bg-rose-400",
          pill: "bg-rose-500/15 border-rose-500/40 text-rose-200",
          icon: <AlertCircle className={`${sizeMap.icon} text-rose-300`} />,
          label: "Voice needs attention",
          sub: errorMessage || "Tap to retry microphone",
        };
      case "IDLE":
      default:
        return {
          glow: "shadow-[0_0_28px_-6px_rgba(6,182,212,0.22)] hover:shadow-[0_0_38px_-2px_rgba(6,182,212,0.4)]",
          border: "border-slate-600/60 group-hover:border-cyan-400/70",
          bg: "from-slate-800/90 via-slate-900 to-[#0B1220]",
          ringColor: "",
          dot: "bg-emerald-400",
          pill: "bg-slate-800/70 border-slate-700/70 text-slate-300",
          icon: <Mic className={`${sizeMap.icon} text-slate-300 group-hover:text-cyan-300 transition-colors`} />,
          label: "Voice Concierge Ready",
          sub: "Tap orb or mic to speak",
        };
    }
  };

  const s = getOrbState();
  const isActive = voiceState === "LISTENING" || voiceState === "SPEAKING";
  const scale = isActive ? 1.0 + Math.min(0.18, audioVolume * 0.35) : 1.0;

  return (
    <div className="flex items-center justify-between gap-3 w-full max-w-md mx-auto">
      <div className="flex items-center gap-3.5 min-w-0">
        {/* Interactive Orb Button */}
        <button
          type="button"
          onClick={onClick}
          aria-label={s.label}
          style={{ transform: `scale(${scale})` }}
          className={`group relative ${sizeMap.orb} rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all duration-150 select-none ${s.glow}`}
        >
          {/* Ambient Ripples when active */}
          {isActive && (
            <>
              <span className={`absolute inset-0 rounded-full border ${s.ringColor} animate-orb-ripple pointer-events-none`} />
              <span className={`absolute inset-0 rounded-full border ${s.ringColor} animate-orb-ripple-delay pointer-events-none`} />
            </>
          )}

          {/* Core Orb Surface */}
          <span
            className={`absolute inset-0 rounded-full border-2 bg-gradient-to-br ${s.bg} ${s.border} transition-colors`}
          />

          {/* Audio Amplitude Equalizer */}
          {isActive && (
            <span className="absolute inset-0 flex items-center justify-center gap-0.5 opacity-60 pointer-events-none">
              {[0.45, 0.9, 1.0, 0.7, 0.45].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${Math.max(6, (audioVolume * 22 + 8) * h)}px` }}
                  className={`w-0.5 rounded-full transition-all duration-75 ${
                    voiceState === "SPEAKING" ? "bg-emerald-300" : "bg-cyan-300"
                  }`}
                />
              ))}
            </span>
          )}

          <span className="relative z-10">{s.icon}</span>
        </button>

        {/* Condition-Aware Copy */}
        <div className="min-w-0 text-left">
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${s.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}`} />
            <span className="truncate">{s.label}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">{s.sub}</p>
        </div>
      </div>

      {/* Quick state indicator hint on larger screens */}
      <button
        type="button"
        onClick={onClick}
        className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-700/70 bg-slate-800/60 hover:bg-slate-700/70 hover:border-cyan-400/50 text-slate-200 transition-colors shrink-0"
      >
        {voiceState === "LISTENING"
          ? "Stop"
          : voiceState === "SPEAKING"
          ? "Interrupt"
          : voiceState === "ERROR"
          ? "Retry"
          : "Speak"}
      </button>
    </div>
  );
};
