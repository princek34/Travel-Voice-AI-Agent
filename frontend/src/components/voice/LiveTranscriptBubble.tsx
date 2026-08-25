import React from "react";
import { useVoiceStore } from "../../store/voiceStore";
import { Mic } from "lucide-react";

export const LiveTranscriptBubble: React.FC = () => {
  const { voiceState, interimTranscript } = useVoiceStore();

  if (voiceState !== "LISTENING" && !interimTranscript) return null;

  return (
    <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-full bg-bg-elevated/95 border border-accent-cyan/40 shadow-lg shadow-cyan-950/50 backdrop-blur-md z-30 animate-in fade-in slide-in-from-bottom-2 duration-150">
      <Mic className="w-3.5 h-3.5 text-accent-cyan animate-pulse shrink-0" />
      <p className="text-xs text-text-primary italic truncate max-w-xs md:max-w-md">
        {interimTranscript || "Listening..."}
      </p>
    </div>
  );
};
