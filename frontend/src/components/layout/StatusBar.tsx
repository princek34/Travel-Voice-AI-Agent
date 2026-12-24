import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Activity, Radio, Sparkles } from "lucide-react";

export const StatusBar: React.FC = () => {
  const { voiceState, isMuted, gatewayStatus } = useVoiceStore();

  return (
    <footer className="min-h-7 py-1 px-3 sm:px-4 pb-[max(0.25rem,env(safe-area-inset-bottom))] bg-bg-surface border-t border-border-subtle flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono text-text-muted shrink-0 z-20">
      {/* Left Gateway State */}
      <div className="flex items-center gap-1.5 min-w-0">
        {gatewayStatus === "connected" ? (
          <span className="flex items-center gap-1.5 text-state-success truncate" title="WebSocket connected for sub-second voice and chat streaming">
            <Radio className="w-3 h-3 animate-pulse text-emerald-400 shrink-0" />
            <span className="sm:hidden">Live</span>
            <span className="hidden sm:inline">Voice Gateway: Live (WebSocket)</span>
          </span>
        ) : gatewayStatus === "connecting" ? (
          <span className="flex items-center gap-1.5 text-amber-400 truncate" title="Connecting to WebSocket voice gateway...">
            <Radio className="w-3 h-3 animate-spin text-amber-400 shrink-0" />
            <span className="sm:hidden">Connecting...</span>
            <span className="hidden sm:inline">Voice Gateway: Connecting (REST Ready)</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-cyan-400 truncate" title="HTTP REST mode active. Backend will respond via standard API.">
            <Radio className="w-3 h-3 text-cyan-400 shrink-0" />
            <span className="sm:hidden">REST Mode</span>
            <span className="hidden sm:inline">Backend Gateway: HTTP REST Mode</span>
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
      <div className="flex items-center gap-1.5 shrink-0">
        <Sparkles className="w-3 h-3 text-accent-gold" />
        <span className="hidden sm:inline">Voyager Concierge Engine</span>
        <span className="sm:hidden">Voyager AI</span>
      </div>
    </footer>
  );
};
