import React, { useEffect, useRef, useState } from "react";
import { Send, Square } from "lucide-react";
import { MicButton } from "../voice/MicButton";
import { LiveTranscriptBubble } from "../voice/LiveTranscriptBubble";
import { useVoiceRecorder } from "../../hooks/useVoiceRecorder";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";
import { useVoiceStore } from "../../store/voiceStore";
import { useChatStore } from "../../store/chatStore";
import { useTripStore } from "../../store/tripStore";
import { useItineraryStore } from "../../store/itineraryStore";
import { wsClient } from "../../services/ws";
import { ApiService } from "../../services/api";

export const ChatInput: React.FC = () => {
  const [inputText, setInputText] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { voiceState, speechLang, setVoiceState, cycleSpeechLang } = useVoiceStore();
  const {
    addMessage,
    conversationId,
    setConversationId,
    setChatStatus,
    isThinking,
    isStreaming,
    setIsThinking,
    startStreamingMessage,
    appendStreamingDelta,
    finalizeStreamingMessage,
    addActiveTool,
    removeActiveTool,
  } = useChatStore();
  const { activeTripId, setActiveTripId, saveItineraryToHistory } = useTripStore();
  const { setItinerary } = useItineraryStore();
  const { speak, cancel: cancelSpeech } = useSpeechSynthesis();

  const busy = isThinking || isStreaming;

  const handleSendMessageRef = useRef<(textToSend: string, isVoiceTurn?: boolean) => void>(() => {});
  const handleMicToggleRef = useRef<() => void>(() => {});

  // Setup Voice Recorder hook (never call cancelSpeech/voice_interrupt inside onstart to avoid racing LISTENING -> IDLE)
  const { startListening, stopListening } = useVoiceRecorder({
    onSpeechStart: () => {
      wsClient.sendVoiceStart();
    },
    onTranscriptComplete: (finalTranscript) => {
      if (!finalTranscript.trim()) return;
      handleSendMessageRef.current(finalTranscript, true);
    },
  });

  const handleStopGeneration = () => {
    cancelSpeech();
    abortRef.current?.abort();
    abortRef.current = null;
    wsClient.sendVoiceInterrupt();
    finalizeStreamingMessage(undefined, { content: "" });
    setVoiceState("IDLE");
  };

  const sendViaSseFallback = async (text: string, isVoiceTurn: boolean) => {
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await ApiService.streamChatMessage(
        {
          conversation_id: conversationId || undefined,
          message: text,
          is_voice: isVoiceTurn,
          trip_id: activeTripId || undefined,
        },
        (ev) => {
          if (ev.type === "tool_start") {
            addActiveTool({ id: `tc-${Date.now()}`, name: ev.tool, arguments: ev.arguments || {} });
          } else if (ev.type === "tool_end") {
            removeActiveTool(ev.tool);
          } else if (ev.type === "assistant_stream_start") {
            startStreamingMessage(ev.message_id, {
              provider_name: ev.provider_name,
              model_name: ev.model_name,
              is_live_llm: ev.is_live_llm,
            });
            if (ev.conversation_id) setConversationId(ev.conversation_id);
            if (ev.provider_name) {
              setChatStatus({
                provider_name: ev.provider_name,
                model_name: ev.model_name || "",
                is_live_llm: Boolean(ev.is_live_llm),
              });
            }
          } else if (ev.type === "assistant_stream_delta") {
            appendStreamingDelta(ev.message_id, ev.delta);
          } else if (ev.type === "final" && ev.response) {
            const res = ev.response;
            if (res.conversation_id) setConversationId(res.conversation_id);
            if (res.active_trip_id) setActiveTripId(res.active_trip_id);
            if (res.itinerary) {
              setItinerary(res.itinerary);
              saveItineraryToHistory(res.itinerary);
            }
            finalizeStreamingMessage(res.message_id, {
              content: res.visual_content,
              spoken_text: res.spoken_text,
              tool_calls: res.tool_calls || [],
              tool_results: res.tool_results || [],
              provider_name: res.provider_name,
              model_name: res.model_name,
              is_live_llm: res.is_live_llm,
            });
            if (res.spoken_text) speak(res.spoken_text);
            else setVoiceState("IDLE");
          } else if (ev.type === "error") {
            finalizeStreamingMessage(undefined, {
              content: `⚠️ **Request Error**: ${ev.message || "Unable to complete response."}`,
            });
            setVoiceState("ERROR");
          }
        },
        controller.signal
      );
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setVoiceState("IDLE");
        return;
      }
      console.error("SSE streaming failed, falling back to REST:", err);
      try {
        const res = await ApiService.sendChatMessage({
          conversation_id: conversationId || undefined,
          message: text,
          is_voice: isVoiceTurn,
          trip_id: activeTripId || undefined,
        });
        if (res.conversation_id) setConversationId(res.conversation_id);
        if (res.active_trip_id) setActiveTripId(res.active_trip_id);
        if (res.itinerary) {
          setItinerary(res.itinerary);
          saveItineraryToHistory(res.itinerary);
        }
        finalizeStreamingMessage(res.message_id, {
          content: res.visual_content,
          spoken_text: res.spoken_text,
          tool_calls: res.tool_calls || [],
          tool_results: res.tool_results || [],
          provider_name: res.provider_name,
          model_name: res.model_name,
          is_live_llm: res.is_live_llm,
        });
        if (res.spoken_text) speak(res.spoken_text);
        else setVoiceState("IDLE");
      } catch (restErr: any) {
        setIsThinking(false);
        setVoiceState("ERROR");
        addMessage({
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            `⚠️ **Connection Error**: Unable to reach backend server on port 8000.\n\n` +
            `Start it from the project root with:\n` +
            `\`python -m uvicorn backend.app.main:app --reload --port 8000\`\n\n` +
            `*(${restErr?.message || "Failed to fetch"})*`,
          timestamp: new Date(),
        });
      }
    } finally {
      abortRef.current = null;
    }
  };

  const handleSendMessage = (textToSend: string, isVoiceTurn: boolean = false) => {
    const text = textToSend.trim();
    if (!text || busy) return;

    cancelSpeech();

    addMessage({
      id: `usr-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
      isVoice: isVoiceTurn,
    });

    setIsThinking(true);
    setVoiceState("PROCESSING");

    if (wsClient.isOpen()) {
      const sent = isVoiceTurn
        ? wsClient.sendVoiceChunk(text, conversationId || undefined, activeTripId || undefined)
        : wsClient.sendTextMessage(text, conversationId || undefined, activeTripId || undefined);

      if (!sent) {
        sendViaSseFallback(text, isVoiceTurn);
      }
    } else {
      sendViaSseFallback(text, isVoiceTurn);
    }

    setInputText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleMicToggle = () => {
    if (busy) return;
    if (voiceState === "SPEAKING") {
      cancelSpeech();
      wsClient.sendVoiceInterrupt();
      setVoiceState("IDLE");
      return;
    }

    if (voiceState === "LISTENING") {
      stopListening();
    } else {
      startListening();
    }
  };

  handleSendMessageRef.current = handleSendMessage;
  handleMicToggleRef.current = handleMicToggle;

  // Allow tapping the OrbVisualizer in MainLayout to trigger voice input too
  useEffect(() => {
    const onToggleMic = () => handleMicToggleRef.current();
    window.addEventListener("voyager:toggle-mic", onToggleMic);
    return () => window.removeEventListener("voyager:toggle-mic", onToggleMic);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputText, false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  return (
    <div className="relative p-2.5 sm:p-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-border-subtle bg-bg-surface/90 backdrop-blur-md">
      {/* Floating Real-time Speech Transcription Bubble */}
      <LiveTranscriptBubble />

      <div className="flex items-end gap-2 max-w-4xl mx-auto">
        {/* Interactive Mic / Barge-in Button + compact 1-tap speech language switch */}
        <div className="flex flex-col items-center gap-0.5 shrink-0">
          <MicButton onToggle={handleMicToggle} disabled={busy} />
          <button
            type="button"
            onClick={cycleSpeechLang}
            className="text-[8px] font-mono font-semibold text-text-muted hover:text-accent-cyan px-1 py-0.5 rounded bg-bg-elevated/80 border border-border-subtle/70 leading-none transition-colors"
            title="Switch voice language (EN-IN / Hindi / EN-US)"
          >
            {speechLang === "hi-IN" ? "हिंदी" : speechLang}
          </button>
        </div>

        {/* Multi-line Auto-expanding Text Input (ChatGPT / Gemini feel) */}
        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputText}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={busy || voiceState === "LISTENING"}
            placeholder={
              voiceState === "LISTENING"
                ? "Listening... (speak clearly into your mic)"
                : voiceState === "SPEAKING"
                ? "Agent speaking... (tap mic to interrupt)"
                : "Ask anything, have a long chat, plan or refine a trip... (Shift+Enter for new line)"
            }
            className="w-full resize-none bg-bg-elevated border border-border-subtle focus:border-border-active rounded-xl py-2.5 sm:py-3 pl-3 sm:pl-4 pr-11 sm:pr-12 text-base sm:text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-accent-cyan/40 transition-colors disabled:opacity-60 max-h-36 overflow-y-auto"
          />

          {/* Send or Stop Button */}
          {busy ? (
            <button
              type="button"
              onClick={handleStopGeneration}
              className="absolute right-2 bottom-2 p-2 text-red-400 hover:text-red-300 bg-red-950/40 rounded-lg transition-colors"
              title="Stop response"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSendMessage(inputText, false)}
              disabled={!inputText.trim()}
              className="absolute right-2 bottom-2 p-2 text-text-muted hover:text-accent-cyan disabled:opacity-40 disabled:hover:text-text-muted transition-colors rounded-lg"
              title="Send Message (Enter)"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
