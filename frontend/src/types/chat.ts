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
  isStreaming?: boolean;
  provider_name?: string;
  model_name?: string;
  is_live_llm?: boolean;
}

export interface ConversationSummary {
  id: string;
  title: string;
  active_trip_id?: string | null;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatStatus {
  provider_name: string;
  model_name: string;
  is_live_llm: boolean;
  configured_provider?: string;
  max_history_turns?: number;
  keys_configured?: Record<string, boolean>;
  prefer_live_free_apis?: boolean;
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
  provider_name?: string;
  model_name?: string;
  is_live_llm?: boolean;
}
