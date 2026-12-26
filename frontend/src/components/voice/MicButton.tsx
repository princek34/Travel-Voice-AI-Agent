import React from "react";
import { Mic, Square, Loader2, AlertCircle } from "lucide-react";
import { useVoiceStore } from "../../store/voiceStore";

interface MicButtonProps {
  onToggle: () => void;
  disabled?: boolean;
}

export const MicButton: React.FC<MicButtonProps> = ({ onToggle, disabled }) => {
  const { voiceState } = useVoiceStore();

  const isListening = voiceState === "LISTENING";
  const isSpeaking = voiceState === "SPEAKING";
  const isProcessing = voiceState === "PROCESSING";
  const isError = voiceState === "ERROR";

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-label={
        isSpeaking
          ? "Interrupt speech"
          : isListening
          ? "Stop recording and send"
          : isError
          ? "Retry voice input"
          : "Start voice input"
      }
      title={
        isSpeaking
          ? "Click to interrupt speech (Barge-in)"
          : isListening
          ? "Click to stop & send"
          : isError
          ? "Voice error — tap to retry"
          : "Tap to speak"
      }
      className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200 active:scale-95 disabled:opacity-50 shrink-0 border ${
        isListening
          ? "bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 border-cyan-300 shadow-[0_0_24px_rgba(6,182,212,0.5)]"
          : isSpeaking
          ? "bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 border-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.45)] animate-pulse"
          : isProcessing
          ? "bg-amber-500/15 text-amber-300 border-amber-400/50"
          : isError
          ? "bg-rose-500/15 text-rose-300 border-rose-500/50"
          : "bg-slate-800/90 text-slate-200 border-slate-700/80 hover:border-cyan-400/60 hover:text-cyan-300 hover:bg-slate-800"
      }`}
    >
      {isProcessing ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : isSpeaking || isListening ? (
        <Square className="w-4 h-4 fill-current" />
      ) : isError ? (
        <AlertCircle className="w-5 h-5" />
      ) : (
        <Mic className="w-5 h-5" />
      )}
    </button>
  );
};
