import { useEffect, useRef } from "react";
import { wsClient } from "../services/ws";
import { useVoiceStore } from "../store/voiceStore";
import { useChatStore } from "../store/chatStore";
import { useItineraryStore } from "../store/itineraryStore";
import { useTripStore } from "../store/tripStore";
import { useSpeechSynthesis } from "./useSpeechSynthesis";

export function useWebSocket() {
  const { setVoiceState, setGatewayStatus } = useVoiceStore();
  const {
    addMessage,
    setIsThinking,
    addActiveTool,
    removeActiveTool,
    setConversationId,
    setChatStatus,
    startStreamingMessage,
    appendStreamingDelta,
    finalizeStreamingMessage,
  } = useChatStore();
  const { setItinerary } = useItineraryStore();
  const { setActiveTripId, saveItineraryToHistory } = useTripStore();
  const { speak } = useSpeechSynthesis();

  const speakRef = useRef(speak);
  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  useEffect(() => {
    wsClient.connect();

    const unsubStatus = wsClient.onStatusChange((status) => {
      setGatewayStatus(status);
    });

    const unsubscribe = wsClient.subscribe((data) => {
      if (!data || !data.type) return;

      switch (data.type) {
        case "assistant_stream_start":
          startStreamingMessage(data.message_id, {
            provider_name: data.provider_name,
            model_name: data.model_name,
            is_live_llm: data.is_live_llm,
          });
          if (data.conversation_id) setConversationId(data.conversation_id);
          if (data.provider_name) {
            setChatStatus({
              provider_name: data.provider_name,
              model_name: data.model_name || "",
              is_live_llm: Boolean(data.is_live_llm),
            });
          }
          break;

        case "assistant_stream_delta":
          if (data.message_id && data.delta) {
            appendStreamingDelta(data.message_id, data.delta);
          }
          break;

        case "agent_state":
          if (data.provider_name) {
            setChatStatus({
              provider_name: data.provider_name,
              model_name: data.model_name || "",
              is_live_llm: Boolean(data.is_live_llm),
            });
          }
          if (data.state === "listening") setVoiceState("LISTENING");
          else if (data.state === "thinking" || data.state === "executing_tools") {
            setVoiceState("PROCESSING");
            setIsThinking(true);
          } else if (data.state === "speaking") {
            setVoiceState("SPEAKING");
            setIsThinking(false);
            if (data.itinerary) {
              setItinerary(data.itinerary);
              saveItineraryToHistory(data.itinerary);
            }
            if (data.spoken_text) {
              speakRef.current(data.spoken_text);
            }
            if (data.visual_content) {
              finalizeStreamingMessage(data.message_id, {
                content: data.visual_content,
                spoken_text: data.spoken_text,
                tool_calls: data.tool_calls || [],
                tool_results: data.tool_results || [],
                provider_name: data.provider_name,
                model_name: data.model_name,
                is_live_llm: data.is_live_llm,
              });
            }
          } else if (data.state === "idle") {
            setVoiceState("IDLE");
            setIsThinking(false);
          }
          if (data.conversation_id) setConversationId(data.conversation_id);
          if (data.active_trip_id) setActiveTripId(data.active_trip_id);
          break;

        case "tool_start":
          addActiveTool({ id: `tc-${Date.now()}`, name: data.tool, arguments: data.arguments || {} });
          break;

        case "tool_end":
          removeActiveTool(data.tool);
          break;

        case "itinerary_update":
          if (data.itinerary) {
            setItinerary(data.itinerary);
            saveItineraryToHistory(data.itinerary);
          }
          if (data.active_trip_id) {
            setActiveTripId(data.active_trip_id);
          }
          break;

        case "error":
          setVoiceState("ERROR");
          setIsThinking(false);
          finalizeStreamingMessage(undefined, {
            content: `⚠️ **Error Processing Request**\n\n${data.message || "An unexpected error occurred. Please try again."}`,
          });
          break;

        default:
          break;
      }
    });

    return () => {
      unsubStatus();
      unsubscribe();
    };
  }, [
    addActiveTool,
    addMessage,
    appendStreamingDelta,
    finalizeStreamingMessage,
    removeActiveTool,
    saveItineraryToHistory,
    setActiveTripId,
    setChatStatus,
    setConversationId,
    setGatewayStatus,
    setIsThinking,
    setItinerary,
    setVoiceState,
    startStreamingMessage,
  ]);
}
