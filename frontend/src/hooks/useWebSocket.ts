import { useEffect, useRef } from "react";
import { wsClient } from "../services/ws";
import { useVoiceStore } from "../store/voiceStore";
import { useChatStore } from "../store/chatStore";
import { useItineraryStore } from "../store/itineraryStore";
import { useTripStore } from "../store/tripStore";
import { useSpeechSynthesis } from "./useSpeechSynthesis";

export function useWebSocket() {
  const { setVoiceState, setGatewayStatus } = useVoiceStore();
  const { addMessage, setIsThinking, addActiveTool, removeActiveTool, setConversationId } = useChatStore();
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
        case "agent_state":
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
              addMessage({
                id: `msg-${Date.now()}`,
                role: "assistant",
                content: data.visual_content,
                spoken_text: data.spoken_text,
                tool_calls: data.tool_calls || [],
                tool_results: data.tool_results || [],
                timestamp: new Date(),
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
          addMessage({
            id: `err-${Date.now()}`,
            role: "assistant",
            content: `⚠️ **Error Processing Request**\n\n${data.message || "An unexpected error occurred. Please try again."}`,
            timestamp: new Date(),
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
  }, [addActiveTool, addMessage, removeActiveTool, saveItineraryToHistory, setConversationId, setItinerary, setIsThinking, setActiveTripId, setVoiceState, setGatewayStatus]);
}
