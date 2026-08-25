import React from "react";
import { Message } from "../../types/chat";
import { ToolExecutionBadge } from "./ToolExecutionBadge";
import { Volume2, User, Bot } from "lucide-react";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === "user";
  const { speak } = useSpeechSynthesis();

  // Simple Markdown parser for bold, headers, and lists
  const renderFormattedContent = (text: string) => {
    return text.split("\n").map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h4 key={idx} className="text-base font-semibold text-text-primary mt-2 mb-1 font-display">
            {line.replace("### ", "")}
          </h4>
        );
      }
      if (line.startsWith("## ")) {
        return (
          <h3 key={idx} className="text-lg font-bold text-text-primary mt-3 mb-1.5 font-display">
            {line.replace("## ", "")}
          </h3>
        );
      }
      if (line.startsWith("- ")) {
        return (
          <li key={idx} className="ml-4 list-disc text-sm text-text-secondary my-0.5">
            {renderInlineMarkdown(line.replace("- ", ""))}
          </li>
        );
      }
      if (line.startsWith("> ")) {
        return (
          <blockquote key={idx} className="border-l-2 border-accent-cyan/60 pl-3 my-1.5 text-xs text-text-muted italic">
            {line.replace("> ", "")}
          </blockquote>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }
      return (
        <p key={idx} className="text-sm leading-relaxed my-1">
          {renderInlineMarkdown(line)}
        </p>
      );
    });
  };

  const renderInlineMarkdown = (str: string) => {
    // Replace **bold**
    const parts = str.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-text-primary">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  return (
    <div className={`flex gap-3 my-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar Icon */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
          isUser
            ? "bg-accent-teal/20 text-accent-teal border border-accent-teal/30"
            : "bg-bg-elevated text-accent-cyan border border-border-subtle"
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      {/* Message Box */}
      <div className={`max-w-[85%] flex flex-col ${isUser ? "items-end" : "items-start"}`}>
        {/* Tool badges if executed */}
        {!isUser && message.tool_results && message.tool_results.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {message.tool_results.map((tr, i) => (
              <ToolExecutionBadge
                key={i}
                toolName={tr.tool_name}
                isLive={tr.is_live_data}
                success={tr.success}
              />
            ))}
          </div>
        )}

        <div
          className={`rounded-2xl px-4 py-3 text-sm shadow-sm ${
            isUser
              ? "bg-accent-teal text-text-primary rounded-tr-xs"
              : "bg-bg-surface border border-border-subtle text-text-secondary rounded-tl-xs"
          }`}
        >
          {renderFormattedContent(message.content)}
        </div>

        {/* Footer & Spoken Audio Replay */}
        {!isUser && message.spoken_text && (
          <div className="flex items-center gap-2 mt-1 px-1">
            <button
              onClick={() => speak(message.spoken_text!)}
              className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-accent-cyan transition-colors"
              title="Replay spoken response audio"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Listen</span>
            </button>
            <span className="text-[10px] text-text-muted">•</span>
            <span className="text-[10px] text-text-muted font-mono">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
