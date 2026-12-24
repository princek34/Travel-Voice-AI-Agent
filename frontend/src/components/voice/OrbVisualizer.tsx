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

  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-24 h-24",
    lg: "w-32 h-32",
  };

  const getOrbStateStyles = () => {
    switch (voiceState) {
      case "LISTENING":
        return {
          glow: "orb-glow shadow-cyan-500/40",
          border: "border-accent-cyan animate-pulse",
          bg: "from-cyan-900/60 via-teal-900/40 to-bg-surface",
          icon: <Mic className="w-8 h-8 text-accent-cyan animate-bounce" />,
          statusText: "Listening to you...",
        };
      case "PROCESSING":
        return {
          glow: "shadow-[0_0_40px_rgba(234,179,8,0.3)]",
          border: "border-accent-gold animate-spin-slow",
          bg: "from-amber-900/50 via-yellow-900/30 to-bg-surface",
          icon: <Sparkles className="w-8 h-8 text-accent-gold animate-spin" />,
          statusText: "Reasoning & Executing Tools...",
        };
      case "SPEAKING":
        return {
          glow: "orb-glow-speaking shadow-teal-500/40",
          border: "border-accent-teal",
          bg: "from-teal-900/60 via-emerald-900/40 to-bg-surface",
          icon: <Volume2 className="w-8 h-8 text-teal-300 animate-pulse" />,
          statusText: "Speaking (Tap to interrupt)",
        };
      case "ERROR":
        return {
          glow: "shadow-[0_0_30px_rgba(239,68,68,0.35)]",
          border: "border-state-error",
          bg: "from-red-950/60 to-bg-surface",
          icon: <AlertCircle className="w-8 h-8 text-state-error" />,
          statusText: errorMessage || "Voice Error - Tap to retry",
        };
      case "IDLE":
      default:
        return {
          glow: "shadow-[0_0_25px_rgba(14,165,233,0.15)] hover:shadow-[0_0_35px_rgba(14,165,233,0.35)]",
          border: "border-border-subtle hover:border-accent-cyan/60",
          bg: "from-bg-elevated via-bg-surface to-bg-primary",
          icon: <Mic className="w-8 h-8 text-text-secondary group-hover:text-accent-cyan transition-colors" />,
          statusText: "Voice Ready",
        };
    }
  };

  const current = getOrbStateStyles();

  // Compute sound-reactive scale factor based on real-time audio volume
  const scale = voiceState === "LISTENING" || voiceState === "SPEAKING"
    ? 1.0 + Math.min(0.25, audioVolume * 0.4)
    : 1.0;

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      {/* Orb Visual Element */}
      <div
        onClick={onClick}
        style={{ transform: `scale(${scale})` }}
        className={`group relative ${sizeClasses[size]} rounded-full flex items-center justify-center cursor-pointer transition-transform duration-150 select-none ${current.glow}`}
      >
        {/* Outer Animated Glow Ring */}
        <div
          className={`absolute inset-0 rounded-full border-2 bg-gradient-to-br ${current.bg} ${current.border} backdrop-blur-md`}
        />

        {/* Dynamic Sound Wave Amplitude Bars */}
        {(voiceState === "LISTENING" || voiceState === "SPEAKING") && (
          <div className="absolute inset-0 flex items-center justify-center gap-1 opacity-75">
            {[0.4, 0.8, 1.0, 0.7, 0.5].map((h, i) => {
              const barHeight = Math.max(6, (audioVolume * 28 + 6) * h);
              return (
                <span
                  key={i}
                  style={{ height: `${barHeight}px` }}
                  className="w-1 bg-accent-cyan rounded-full transition-all duration-75"
                />
              );
            })}
          </div>
        )}

        {/* Center Icon */}
        <div className="relative z-10">{current.icon}</div>
      </div>

      {/* Voice Status Pill */}
      <div className="text-[11px] sm:text-xs font-mono text-text-muted flex items-center gap-1.5 max-w-[92vw] sm:max-w-xs text-center">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            voiceState === "LISTENING"
              ? "bg-accent-cyan animate-ping"
              : voiceState === "PROCESSING"
              ? "bg-accent-gold animate-pulse"
              : voiceState === "SPEAKING"
              ? "bg-accent-teal animate-pulse"
              : voiceState === "ERROR"
              ? "bg-state-error"
              : "bg-text-muted/50"
          }`}
        />
        <span className="truncate">{current.statusText}</span>
      </div>
    </div>
  );
};
