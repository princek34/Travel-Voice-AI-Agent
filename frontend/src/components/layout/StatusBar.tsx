import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Activity, Radio, Sparkles } from "lucide-react";

export const StatusBar: React.FC = () => {
  const { voiceState, isMuted, gatewayStatus } = useVoiceStore();

  return (
    <footer className="h-7 px-4 bg-bg-surface border-t border-border-subtle flex items-center justify-between text-[11px] font-mono text-text-muted shrink-0 z-20">
      {/* Left Gateway State */}
      <div className="flex items-center gap-2">
        {gatewayStatus === "connected" ? (
          <span className="flex items-center gap-1.5 text-state-success" title="WebSocket connected for sub-second voice and chat streaming">
            <Radio className="w-3 h-3 animate-pulse text-emerald-400" />
            <span>Voice Gateway: Live (WebSocket)</span>
          </span>
        ) : gatewayStatus === "connecting" ? (
          <span className="flex items-center gap-1.5 text-amber-400" title="Connecting to WebSocket voice gateway...">
            <Radio className="w-3 h-3 animate-spin text-amber-400" />
            <span>Voice Gateway: Connecting (REST Ready)</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-cyan-400" title="HTTP REST mode active. Backend will respond via standard API.">
            <Radio className="w-3 h-3 text-cyan-400" />
            <span>Backend Gateway: HTTP REST Mode</span>
          </span>
        )}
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
