import React, { useState } from "react";
import { Send } from "lucide-react";
import { MicButton } from "../voice/MicButton";
import { LiveTranscriptBubble } from "../voice/LiveTranscriptBubble";
import { useVoiceRecorder } from "../../hooks/useVoiceRecorder";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import { useVoiceStore } from "../../store/voiceStore";
import { useChatStore } from "../../store/chatStore";
import { useTripStore } from "../../store/tripStore";
import { wsClient } from "../../services/ws";

export const ChatInput: React.FC = () => {
  const [inputText, setInputText] = useState("");
  const { voiceState, setVoiceState } = useVoiceStore();
  const { addMessage, conversationId, isThinking } = useChatStore();
  const { activeTripId } = useTripStore();
  const { cancel: cancelSpeech } = useSpeechSynthesis();

  // Setup Voice Recorder hook with instant barge-in
  const { startListening, stopListening } = useVoiceRecorder({
    onSpeechStart: () => {
      // Barge-in: interrupt agent playback immediately when user speaks
      cancelSpeech();
      wsClient.sendVoiceInterrupt();
      wsClient.sendVoiceStart();
    },
    onTranscriptComplete: (finalTranscript) => {
      if (!finalTranscript.trim()) return;
      handleSendMessage(finalTranscript, true);
    },
  });

  const handleSendMessage = (textToSend: string, isVoiceTurn: boolean = false) => {
    const text = textToSend.trim();
    if (!text || isThinking) return;

    // Interrupt any ongoing speech synthesis
    cancelSpeech();

    // 1. Add User Message to Chat Store
    addMessage({
      id: `usr-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
      isVoice: isVoiceTurn,
    });

    // 2. Transmit via WebSocket voice/chat stream
    if (isVoiceTurn) {
      wsClient.sendVoiceChunk(text, conversationId || undefined, activeTripId || undefined);
    } else {
      wsClient.sendTextMessage(text, conversationId || undefined, activeTripId || undefined);
    }

    setInputText("");
  };

  const handleMicToggle = () => {
    if (voiceState === "SPEAKING") {
      // Barge-in: stop assistant speech
      cancelSpeech();
      wsClient.sendVoiceInterrupt();
      setVoiceState("IDLE");
      return;
    }

    if (voiceState === "LISTENING") {
      stopListening();
    } else {
      cancelSpeech();
      startListening();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputText, false);
    }
  };

  return (
    <div className="relative p-3 border-t border-border-subtle bg-bg-surface/90 backdrop-blur-md">
      {/* Floating Real-time Speech Transcription Bubble */}
      <LiveTranscriptBubble />

      <div className="flex items-center gap-2 max-w-4xl mx-auto">
        {/* Interactive Mic / Barge-in Button */}
        <MicButton onToggle={handleMicToggle} disabled={isThinking} />

        {/* Text Input Field */}
        <div className="relative flex-1">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isThinking || voiceState === "LISTENING"}
            placeholder={
              voiceState === "LISTENING"
                ? "Listening... (or speak clearly into your mic)"
                : voiceState === "SPEAKING"
                ? "Agent speaking... (tap mic to interrupt)"
                : "Ask anything, plan a trip, or modify days..."
            }
            className="w-full bg-bg-elevated border border-border-subtle focus:border-border-active rounded-xl py-3 pl-4 pr-12 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-accent-cyan/40 transition-colors disabled:opacity-60"
          />

          {/* Send Button */}
          <button
            type="button"
            onClick={() => handleSendMessage(inputText, false)}
            disabled={!inputText.trim() || isThinking}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-text-muted hover:text-accent-cyan disabled:opacity-40 disabled:hover:text-text-muted transition-colors rounded-lg"
            title="Send Message (Enter)"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
