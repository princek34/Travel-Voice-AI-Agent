import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Activity, Radio, Sparkles } from "lucide-react";

export const StatusBar: React.FC = () => {
  const { voiceState, isMuted } = useVoiceStore();

  return (
    <footer className="h-7 px-4 bg-bg-surface border-t border-border-subtle flex items-center justify-between text-[11px] font-mono text-text-muted shrink-0 z-20">
      {/* Left Gateway State */}
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1 text-state-success">
          <Radio className="w-3 h-3 animate-pulse" />
          <span>Realtime Voice Gateway: Online</span>
        </span>
      </div>

      {/* Center Voice State */}
      <div className="hidden sm:flex items-center gap-1.5">
        <Activity className="w-3 h-3 text-accent-cyan" />
        <span className="capitalize text-text-secondary">
          Voice State: {voiceState.toLowerCase()} {isMuted ? "(Audio Muted)" : ""}
        </span>
      </div>

      {/* Right Provider Info */}
      <div className="flex items-center gap-1.5">
        <Sparkles className="w-3 h-3 text-accent-gold" />
        <span>Voyager Concierge Engine</span>
      </div>
    </footer>
  );
};
