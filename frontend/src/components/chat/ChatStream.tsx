import React, { useEffect, useRef, useState } from "react";
import { useChatStore } from "../../store/chatStore";
import { useTripStore } from "../../store/tripStore";
import { ApiService } from "../../services/api";
import { MessageBubble } from "./MessageBubble";
import { Loader2, Plus, History, Trash2, Sparkles, WifiOff, ChevronDown } from "lucide-react";

export const ChatStream: React.FC = () => {
  const {
    messages,
    isThinking,
    isStreaming,
    conversationId,
    conversations,
    chatStatus,
    setMessages,
    setConversationId,
    setConversations,
    setChatStatus,
    startNewChat,
  } = useChatStore();
  const { setActiveTripId } = useTripStore();
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Load active LLM provider status & conversation history on mount
  useEffect(() => {
    let mounted = true;
    ApiService.getChatStatus().then((status) => {
      if (mounted && status) setChatStatus(status);
    });
    ApiService.listConversations().then((list) => {
      if (mounted) setConversations(list);
    });

    // Auto-restore persisted long conversation after page reload
    if (conversationId && messages.length <= 1) {
      ApiService.getConversation(conversationId).then((conv) => {
        if (!mounted || !conv || !Array.isArray(conv.messages) || conv.messages.length === 0) return;
        setMessages(
          conv.messages.map((m: any) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            spoken_text: m.spoken_text,
            tool_calls: m.tool_calls_json || [],
            tool_results: m.tool_results_json || [],
            timestamp: new Date(m.created_at),
          }))
        );
        if (conv.active_trip_id) setActiveTripId(conv.active_trip_id);
      });
    }
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh history list whenever a stream finishes
  useEffect(() => {
    if (!isStreaming && !isThinking && conversationId) {
      ApiService.listConversations().then(setConversations);
    }
  }, [isStreaming, isThinking, conversationId, setConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: isStreaming ? "auto" : "smooth" });
  }, [messages, isThinking, isStreaming]);

  const handleOpenConversation = async (id: string) => {
    const conv = await ApiService.getConversation(id);
    if (conv && Array.isArray(conv.messages)) {
      setConversationId(conv.id);
      setMessages(
        conv.messages.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          spoken_text: m.spoken_text,
          tool_calls: m.tool_calls_json || [],
          tool_results: m.tool_results_json || [],
          timestamp: new Date(m.created_at),
        }))
      );
      if (conv.active_trip_id) setActiveTripId(conv.active_trip_id);
    }
    setShowHistory(false);
  };

  const handleDeleteConversation = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const ok = await ApiService.deleteConversation(id);
    if (ok) {
      setConversations(conversations.filter((c) => c.id !== id));
      if (conversationId === id) {
        startNewChat();
      }
    }
  };

  const isLive = Boolean(chatStatus?.is_live_llm);
  const providerLabel = chatStatus
    ? isLive
      ? `${chatStatus.provider_name.replace("Provider", "")} (${chatStatus.model_name})`
      : "Offline Demo Mode"
    : "Connecting...";

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      {/* ChatGPT / Gemini-style Top Control Bar */}
      <div className="px-2.5 sm:px-3 py-2 border-b border-border-subtle/60 bg-bg-surface/60 backdrop-blur-sm flex items-center justify-between gap-2 shrink-0 min-w-0">
        <div
          className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-1 rounded-full border min-w-0 ${
            isLive
              ? "bg-emerald-950/50 border-emerald-700/50 text-emerald-300"
              : "bg-amber-950/40 border-amber-700/50 text-amber-300"
          }`}
          title={
            isLive
              ? `Connected to live LLM (${providerLabel}) with long multi-turn memory`
              : "No live LLM API key set. Add GEMINI_API_KEY or OPENAI_API_KEY in .env and restart the backend for full ChatGPT/Gemini-level live chat."
          }
        >
          {isLive ? <Sparkles className="w-3 h-3 shrink-0" /> : <WifiOff className="w-3 h-3 shrink-0" />}
          <span className="truncate max-w-[125px] sm:max-w-[185px]">{providerLabel}</span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-1 rounded-lg bg-bg-elevated hover:bg-bg-surface border border-border-subtle text-text-secondary hover:text-text-primary transition-colors shrink-0"
            title="Past conversations"
          >
            <History className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>History</span>
            <ChevronDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => {
              startNewChat();
              setShowHistory(false);
            }}
            className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-1 rounded-lg bg-accent-cyan/15 hover:bg-accent-cyan/25 border border-accent-cyan/40 text-accent-cyan transition-colors shrink-0"
            title="Start a new chat"
          >
            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Saved Conversations Drawer */}
      {showHistory && (
        <div className="absolute top-11 right-2.5 left-2.5 sm:right-3 sm:left-3 z-30 max-h-[55dvh] sm:max-h-64 overflow-y-auto rounded-xl bg-bg-surface border border-border-subtle shadow-2xl p-2 space-y-1">
          <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-text-muted">
            Saved Conversations ({conversations.length})
          </div>
          {conversations.length === 0 ? (
            <p className="text-xs text-text-muted px-2 py-3 text-center">No saved conversations yet.</p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                onClick={() => handleOpenConversation(c.id)}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-colors ${
                  c.id === conversationId
                    ? "bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30"
                    : "hover:bg-bg-elevated text-text-secondary"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{c.title}</div>
                  <div className="text-[10px] text-text-muted font-mono">
                    {c.message_count} msgs • {new Date(c.updated_at).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleDeleteConversation(e, c.id)}
                  className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-text-muted hover:text-red-400 transition-all shrink-0"
                  title="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Offline Demo Hint Banner */}
      {chatStatus && !chatStatus.is_live_llm && (
        <div className="mx-3 mt-2 px-3 py-2 rounded-xl bg-amber-950/30 border border-amber-700/40 text-[11px] text-amber-200 leading-snug shrink-0">
          Running in <strong>offline demo mode</strong>. Add <code className="font-mono bg-black/30 px-1 rounded">GEMINI_API_KEY</code> or{" "}
          <code className="font-mono bg-black/30 px-1 rounded">OPENAI_API_KEY</code> in <code className="font-mono">.env</code> and restart the backend for full live ChatGPT/Gemini conversation.
        </div>
      )}

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto px-2.5 sm:px-4 py-3 space-y-2">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {isThinking && !isStreaming && (
          <div className="flex items-center gap-2.5 py-3 px-4 rounded-xl bg-bg-surface border border-border-subtle max-w-xs animate-pulse">
            <Loader2 className="w-4 h-4 text-accent-cyan animate-spin" />
            <span className="text-xs text-text-secondary font-mono">Thinking & checking live tools...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
