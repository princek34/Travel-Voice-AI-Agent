import React from "react";
import { Mic, Square, Loader2, Volume2, AlertCircle } from "lucide-react";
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
      title={
        isSpeaking
          ? "Click to interrupt speech (Barge-in)"
          : isListening
          ? "Click to stop & send"
          : isError
          ? "Voice error — tap to retry"
          : "Tap to speak"
      }
      className={`relative p-3 sm:p-3.5 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 active:scale-95 disabled:opacity-50 shrink-0 ${
        isListening
          ? "bg-accent-cyan text-bg-primary shadow-lg shadow-cyan-500/50 ring-2 ring-cyan-400"
          : isSpeaking
          ? "bg-accent-coral text-text-primary shadow-lg shadow-coral-500/40 ring-2 ring-accent-coral animate-pulse"
          : isProcessing
          ? "bg-accent-gold/20 text-accent-gold border border-accent-gold/50"
          : isError
          ? "bg-red-950/60 text-red-400 border border-red-500/60 ring-1 ring-red-500/40"
          : "bg-bg-elevated text-text-primary hover:bg-accent-teal/20 hover:text-accent-teal border border-border-subtle hover:border-accent-teal/50"
      }`}
    >
      {isProcessing ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : isSpeaking ? (
        <Square className="w-5 h-5 fill-current" />
      ) : isListening ? (
        <Volume2 className="w-5 h-5 animate-pulse" />
      ) : isError ? (
        <AlertCircle className="w-5 h-5" />
      ) : (
        <Mic className="w-5 h-5" />
      )}
    </button>
  );
};
