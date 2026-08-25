import React, { useEffect, useRef } from "react";
import { useChatStore } from "../../store/chatStore";
import { MessageBubble } from "./MessageBubble";
import { Loader2 } from "lucide-react";

export const ChatStream: React.FC = () => {
  const { messages, isThinking } = useChatStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {isThinking && (
        <div className="flex items-center gap-2.5 py-3 px-4 rounded-xl bg-bg-surface border border-border-subtle max-w-xs animate-pulse">
          <Loader2 className="w-4 h-4 text-accent-cyan animate-spin" />
          <span className="text-xs text-text-secondary font-mono">Agent reasoning & checking tools...</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
