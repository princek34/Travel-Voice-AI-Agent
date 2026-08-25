import { create } from "zustand";
import { Message } from "../types/chat";
import { ToolCall } from "../types/tools";

interface ChatStoreState {
  messages: Message[];
  conversationId: string | null;
  isThinking: boolean;
  activeTools: ToolCall[];

  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  setConversationId: (id: string) => void;
  setIsThinking: (isThinking: boolean) => void;
  setActiveTools: (tools: ToolCall[]) => void;
  addActiveTool: (tool: ToolCall) => void;
  removeActiveTool: (toolName: string) => void;
  clearChat: () => void;
}

export const useChatStore = create<ChatStoreState>((set) => ({
  messages: [
    {
      id: "welcome-msg",
      role: "assistant",
      content: "👋 **Welcome to Voyager AI!**\n\nI'm your voice-first travel concierge. Ask me to plan a custom trip, explore local highlights, compare flights, find boutique hotels, or check real-time weather.",
      spoken_text: "Welcome to Voyager AI. Tap the microphone or tell me where you'd like to travel next.",
      timestamp: new Date(),
    }
  ],
  conversationId: null,
  isThinking: false,
  activeTools: [],

  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setMessages: (messages) => set({ messages }),
  setConversationId: (conversationId) => set({ conversationId }),
  setIsThinking: (isThinking) => set({ isThinking }),
  setActiveTools: (activeTools) => set({ activeTools }),
  addActiveTool: (tool) => set((state) => ({
    activeTools: state.activeTools.some((t) => t.name === tool.name)
      ? state.activeTools
      : [...state.activeTools, tool],
  })),
  removeActiveTool: (toolName) => set((state) => ({
    activeTools: state.activeTools.filter((t) => t.name !== toolName),
  })),
  clearChat: () => set({ messages: [], activeTools: [], isThinking: false }),
}));
