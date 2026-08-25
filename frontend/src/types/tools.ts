export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface ToolResult {
  tool_name: string;
  success: boolean;
  data?: Record<string, any>;
  error?: string;
  is_live_data?: boolean;
  execution_time_ms?: number;
}
