import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Mic, AlertCircle, X } from "lucide-react";

export const LiveTranscriptBubble: React.FC = () => {
  const { voiceState, interimTranscript, errorMessage, setErrorMessage } = useVoiceStore();

  if (voiceState === "ERROR" && errorMessage) {
    return (
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-[92%] sm:w-auto max-w-md flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-950/95 border border-red-500/60 shadow-lg backdrop-blur-md z-30 animate-in fade-in slide-in-from-bottom-2 duration-150">
        <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
        <p className="text-[11px] text-red-100 leading-tight truncate flex-1">{errorMessage}</p>
        <button
          type="button"
          onClick={() => setErrorMessage(null)}
          className="text-red-300 hover:text-white shrink-0"
          aria-label="Dismiss voice error"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (voiceState !== "LISTENING" && !interimTranscript) return null;

  return (
    <div className="absolute -top-12 left-1/2 -translate-x-1/2 max-w-[92%] sm:max-w-md flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-bg-elevated/95 border border-accent-cyan/40 shadow-lg shadow-cyan-950/50 backdrop-blur-md z-30 animate-in fade-in slide-in-from-bottom-2 duration-150">
      <Mic className="w-3.5 h-3.5 text-accent-cyan animate-pulse shrink-0" />
      <p className="text-xs text-text-primary italic truncate">
        {interimTranscript || "Listening... speak now"}
      </p>
    </div>
  );
};
