import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Mic, AlertCircle, X } from "lucide-react";

export const LiveTranscriptBubble: React.FC = () => {
  const { voiceState, interimTranscript, errorMessage, setErrorMessage } = useVoiceStore();

  if (voiceState === "ERROR" && errorMessage) {
    return (
      <div className="absolute -top-12 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 max-w-md flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-950/95 border border-rose-500/50 shadow-xl backdrop-blur-md z-30">
        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        <p className="text-xs text-rose-100 leading-tight truncate flex-1">{errorMessage}</p>
        <button
          type="button"
          onClick={() => setErrorMessage(null)}
          className="text-rose-300 hover:text-white shrink-0 p-0.5 rounded"
          aria-label="Dismiss voice error"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (voiceState !== "LISTENING" && !interimTranscript) return null;

  return (
    <div className="absolute -top-12 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 max-w-md flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/95 border border-cyan-400/45 shadow-[0_8px_30px_rgba(6,182,212,0.28)] backdrop-blur-md z-30">
      <Mic className="w-3.5 h-3.5 text-cyan-300 animate-pulse shrink-0" />
      <p className="text-xs text-slate-100 truncate">
        {interimTranscript || "Listening… speak clearly"}
      </p>
    </div>
  );
};
