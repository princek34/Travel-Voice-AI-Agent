import { create } from "zustand";
import { ChatStatus, ConversationSummary, Message } from "../types/chat";
import { ToolCall, ToolResult } from "../types/tools";

const CONV_STORAGE_KEY = "voyager_active_conversation_id";

const getStoredConvId = (): string | null => {
  try {
    return localStorage.getItem(CONV_STORAGE_KEY);
  } catch {
    return null;
  }
};

const saveStoredConvId = (id: string | null) => {
  try {
    if (id) localStorage.setItem(CONV_STORAGE_KEY, id);
    else localStorage.removeItem(CONV_STORAGE_KEY);
  } catch {}
};

const WELCOME_MESSAGE = (): Message => ({
  id: "welcome-msg",
  role: "assistant",
  content:
    "👋 **Welcome to Voyager AI!**\n\nI'm your conversational AI assistant and voice-first travel concierge. Ask me anything — full trip itineraries, visa/packing tips, live weather & currency, comparisons, or follow-ups across a long conversation.",
  spoken_text: "Welcome to Voyager AI. Ask me anything or tap the microphone to start talking.",
  timestamp: new Date(),
});

interface ChatStoreState {
  messages: Message[];
  conversationId: string | null;
  conversations: ConversationSummary[];
  isThinking: boolean;
  isStreaming: boolean;
  streamingMessageId: string | null;
  activeTools: ToolCall[];
  chatStatus: ChatStatus | null;

  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  setConversationId: (id: string | null) => void;
  setConversations: (conversations: ConversationSummary[]) => void;
  setChatStatus: (status: ChatStatus) => void;
  setIsThinking: (isThinking: boolean) => void;
  setActiveTools: (tools: ToolCall[]) => void;
  addActiveTool: (tool: ToolCall) => void;
  removeActiveTool: (toolName: string) => void;
  startStreamingMessage: (messageId: string, meta?: { provider_name?: string; model_name?: string; is_live_llm?: boolean }) => void;
  appendStreamingDelta: (messageId: string, delta: string) => void;
  finalizeStreamingMessage: (
    messageId: string | undefined,
    payload: {
      content: string;
      spoken_text?: string;
      tool_calls?: ToolCall[];
      tool_results?: ToolResult[];
      provider_name?: string;
      model_name?: string;
      is_live_llm?: boolean;
    }
  ) => void;
  startNewChat: () => void;
  clearChat: () => void;
}

export const useChatStore = create<ChatStoreState>((set) => ({
  messages: [WELCOME_MESSAGE()],
  conversationId: getStoredConvId(),
  conversations: [],
  isThinking: false,
  isStreaming: false,
  streamingMessageId: null,
  activeTools: [],
  chatStatus: null,

  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setMessages: (messages) => set({ messages }),
  setConversationId: (conversationId) => {
    saveStoredConvId(conversationId);
    set({ conversationId });
  },
  setConversations: (conversations) => set({ conversations }),
  setChatStatus: (chatStatus) => set({ chatStatus }),
  setIsThinking: (isThinking) => set({ isThinking }),
  setActiveTools: (activeTools) => set({ activeTools }),
  addActiveTool: (tool) =>
    set((state) => ({
      activeTools: state.activeTools.some((t) => t.name === tool.name)
        ? state.activeTools
        : [...state.activeTools, tool],
    })),
  removeActiveTool: (toolName) =>
    set((state) => ({
      activeTools: state.activeTools.filter((t) => t.name !== toolName),
    })),
  startStreamingMessage: (messageId, meta) =>
    set((state) => {
      if (state.messages.some((m) => m.id === messageId)) {
        return { isStreaming: true, streamingMessageId: messageId, isThinking: false };
      }
      return {
        isThinking: false,
        isStreaming: true,
        streamingMessageId: messageId,
        messages: [
          ...state.messages,
          {
            id: messageId,
            role: "assistant",
            content: "",
            timestamp: new Date(),
            isStreaming: true,
            provider_name: meta?.provider_name,
            model_name: meta?.model_name,
            is_live_llm: meta?.is_live_llm,
          },
        ],
      };
    }),
  appendStreamingDelta: (messageId, delta) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, content: m.content + delta, isStreaming: true } : m
      ),
    })),
  finalizeStreamingMessage: (messageId, payload) =>
    set((state) => {
      const targetId = messageId || state.streamingMessageId;
      const exists = targetId ? state.messages.some((m) => m.id === targetId) : false;
      if (exists && targetId) {
        return {
          isThinking: false,
          isStreaming: false,
          streamingMessageId: null,
          activeTools: [],
          messages: state.messages.map((m) =>
            m.id === targetId
              ? {
                  ...m,
                  content: payload.content || m.content,
                  spoken_text: payload.spoken_text,
                  tool_calls: payload.tool_calls || [],
                  tool_results: payload.tool_results || [],
                  provider_name: payload.provider_name ?? m.provider_name,
                  model_name: payload.model_name ?? m.model_name,
                  is_live_llm: payload.is_live_llm ?? m.is_live_llm,
                  isStreaming: false,
                }
              : m
          ),
        };
      }
      return {
        isThinking: false,
        isStreaming: false,
        streamingMessageId: null,
        activeTools: [],
        messages: [
          ...state.messages,
          {
            id: targetId || `msg-${Date.now()}`,
            role: "assistant",
            content: payload.content,
            spoken_text: payload.spoken_text,
            tool_calls: payload.tool_calls || [],
            tool_results: payload.tool_results || [],
            provider_name: payload.provider_name,
            model_name: payload.model_name,
            is_live_llm: payload.is_live_llm,
            isStreaming: false,
            timestamp: new Date(),
          },
        ],
      };
    }),
  startNewChat: () => {
    saveStoredConvId(null);
    set({
      conversationId: null,
      messages: [WELCOME_MESSAGE()],
      activeTools: [],
      isThinking: false,
      isStreaming: false,
      streamingMessageId: null,
    });
  },
  clearChat: () => set({ messages: [], activeTools: [], isThinking: false, isStreaming: false, streamingMessageId: null }),
}));
