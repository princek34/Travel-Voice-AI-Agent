import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Activity, Radio, Sparkles, VolumeX } from "lucide-react";

export const StatusBar: React.FC = () => {
  const { voiceState, isMuted, gatewayStatus } = useVoiceStore();

  const gatewayPill =
    gatewayStatus === "connected"
      ? { color: "text-emerald-400", dot: "bg-emerald-400 animate-pulse", short: "Live WS", full: "Realtime WebSocket Connected" }
      : gatewayStatus === "connecting"
      ? { color: "text-amber-300", dot: "bg-amber-400 animate-pulse", short: "Connecting", full: "Connecting WebSocket (REST ready)" }
      : { color: "text-cyan-300", dot: "bg-cyan-400", short: "REST Active", full: "HTTP Streaming Mode Active" };

  return (
    <footer className="min-h-7 py-1 px-3 sm:px-5 pb-[max(0.25rem,env(safe-area-inset-bottom))] bg-[#090f19]/95 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono text-slate-400 shrink-0 z-20">
      <div className={`flex items-center gap-1.5 min-w-0 ${gatewayPill.color}`}>
        <Radio className="w-3 h-3 shrink-0" />
        <span className="sm:hidden truncate">{gatewayPill.short}</span>
        <span className="hidden sm:inline truncate">{gatewayPill.full}</span>
      </div>

      <div className="hidden sm:flex items-center gap-2 text-slate-300">
        <Activity className="w-3 h-3 text-cyan-400" />
        <span className="capitalize">Voice: {voiceState.toLowerCase()}</span>
        {isMuted && (
          <span className="inline-flex items-center gap-1 text-rose-300 pl-2 border-l border-slate-700">
            <VolumeX className="w-3 h-3" /> Muted
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0 text-slate-400">
        <Sparkles className="w-3 h-3 text-amber-400" />
        <span className="hidden sm:inline">Voyager AI</span>
        <span className="sm:hidden capitalize">{voiceState.toLowerCase()}</span>
      </div>
    </footer>
  );
};
