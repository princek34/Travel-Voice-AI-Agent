import { ToolCall, ToolResult } from "./tools";
import { Itinerary } from "./itinerary";

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string; // Visual Markdown content
  spoken_text?: string; // Audio summary for TTS
  tool_calls?: ToolCall[];
  tool_results?: ToolResult[];
  itinerary?: Itinerary;
  timestamp: Date;
  isVoice?: boolean;
}

export interface ChatTurnRequest {
  conversation_id?: string;
  user_id?: string;
  message: string;
  is_voice: boolean;
  trip_id?: string;
}

export interface ChatTurnResponse {
  conversation_id: string;
  message_id: string;
  role: "assistant";
  visual_content: string;
  spoken_text: string;
  tool_calls: ToolCall[];
  tool_results: ToolResult[];
  itinerary?: Itinerary;
  active_trip_id?: string;
}
