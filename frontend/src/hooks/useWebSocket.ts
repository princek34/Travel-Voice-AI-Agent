import { useEffect, useRef } from "react";
import { wsClient } from "../services/ws";
import { useVoiceStore } from "../store/voiceStore";
import { useChatStore } from "../store/chatStore";
import { useItineraryStore } from "../store/itineraryStore";
import { useTripStore } from "../store/tripStore";
import { useSpeechSynthesis } from "./useSpeechSynthesis";

export function useWebSocket() {
  const { setVoiceState } = useVoiceStore();
  const { addMessage, setIsThinking, addActiveTool, removeActiveTool, setConversationId } = useChatStore();
  const { setItinerary } = useItineraryStore();
  const { setActiveTripId } = useTripStore();
  const { speak } = useSpeechSynthesis();

  const speakRef = useRef(speak);
  useEffect(() => {
    speakRef.current = speak;
  }, [speak]);

  useEffect(() => {
    wsClient.connect();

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
          }
          if (data.active_trip_id) {
            setActiveTripId(data.active_trip_id);
          }
          break;

        case "error":
          setVoiceState("ERROR");
          setIsThinking(false);
          break;

        default:
          break;
      }
    });

    return () => {
      unsubscribe();
    };
  }, [addActiveTool, addMessage, removeActiveTool, setConversationId, setItinerary, setIsThinking, setActiveTripId, setVoiceState]);
}
