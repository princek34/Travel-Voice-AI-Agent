import React, { useState } from "react";
import { Message } from "../../types/chat";
import { ToolExecutionBadge } from "./ToolExecutionBadge";
import { Volume2, User, Bot, Copy, Check } from "lucide-react";
import { useSpeechSynthesis } from "../../hooks/useSpeechSynthesis";

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === "user";
  const { speak } = useSpeechSynthesis();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content || "").then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  // Rich lightweight Markdown renderer supporting headings, lists, code blocks, inline code, links, and bold/italic
  const renderFormattedContent = (text: string) => {
    const blocks = text.split(/(```[\s\S]*?```)/g);
    return blocks.map((block, bIdx) => {
      if (block.startsWith("```") && block.endsWith("```")) {
        const inner = block.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
        return (
          <pre
            key={`code-${bIdx}`}
            className="my-2 p-3 rounded-lg bg-black/40 border border-border-subtle overflow-x-auto text-xs font-mono text-emerald-300"
          >
            <code>{inner}</code>
          </pre>
        );
      }

      return block.split("\n").map((line, idx) => {
        const key = `${bIdx}-${idx}`;
        if (line.startsWith("### ")) {
          return (
            <h4 key={key} className="text-base font-semibold text-text-primary mt-2 mb-1 font-display">
              {renderInlineMarkdown(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h3 key={key} className="text-lg font-bold text-text-primary mt-3 mb-1.5 font-display">
              {renderInlineMarkdown(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith("# ")) {
          return (
            <h2 key={key} className="text-lg font-extrabold text-text-primary mt-3 mb-1.5 font-display">
              {renderInlineMarkdown(line.slice(2))}
            </h2>
          );
        }
        if (/^\s*[-*]\s+/.test(line)) {
          return (
            <li key={key} className="ml-4 list-disc text-sm text-text-secondary my-0.5">
              {renderInlineMarkdown(line.replace(/^\s*[-*]\s+/, ""))}
            </li>
          );
        }
        if (/^\s*\d+\.\s+/.test(line)) {
          return (
            <li key={key} className="ml-4 list-decimal text-sm text-text-secondary my-0.5">
              {renderInlineMarkdown(line.replace(/^\s*\d+\.\s+/, ""))}
            </li>
          );
        }
        if (line.startsWith("> ")) {
          return (
            <blockquote key={key} className="border-l-2 border-accent-cyan/60 pl-3 my-1.5 text-xs text-text-muted italic">
              {renderInlineMarkdown(line.slice(2))}
            </blockquote>
          );
        }
        if (!line.trim()) {
          return <div key={key} className="h-1.5" />;
        }
        return (
          <p key={key} className="text-sm leading-relaxed my-1 whitespace-pre-wrap">
            {renderInlineMarkdown(line)}
          </p>
        );
      });
    });
  };

  const renderInlineMarkdown = (str: string) => {
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*[^*\n]+\*)/g;
    const parts = str.split(tokenRegex);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-text-primary">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={i} className="px-1 py-0.5 rounded bg-black/30 font-mono text-xs text-accent-cyan">
            {part.slice(1, -1)}
          </code>
        );
      }
      const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={i}
            href={linkMatch[2]}
            target="_blank"
            rel="noreferrer"
            className="text-accent-cyan underline hover:text-cyan-300"
          >
            {linkMatch[1]}
          </a>
        );
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return (
          <em key={i} className="italic text-text-secondary">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  return (
    <div className={`flex gap-2 sm:gap-3 my-2.5 sm:my-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* Avatar Icon */}
      <div
        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
          isUser
            ? "bg-accent-teal/20 text-accent-teal border border-accent-teal/30"
            : "bg-bg-elevated text-accent-cyan border border-border-subtle"
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      {/* Message Box */}
      <div className={`max-w-[90%] sm:max-w-[85%] min-w-0 flex flex-col ${isUser ? "items-end" : "items-start"}`}>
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
          className={`rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-sm shadow-sm max-w-full break-words [overflow-wrap:anywhere] ${
            isUser
              ? "bg-gradient-to-tr from-teal-600 to-cyan-600 text-white rounded-tr-sm shadow-[0_6px_18px_-6px_rgba(6,182,212,0.45)]"
              : "bg-slate-900/80 border border-slate-800 text-slate-200 rounded-tl-sm"
          }`}
        >
          {renderFormattedContent(message.content)}
          {message.isStreaming && (
            <span className="inline-block w-2 h-4 ml-1 bg-accent-cyan align-middle animate-pulse rounded-sm" />
          )}
        </div>

        {/* Footer: Listen, Copy & Metadata */}
        {!isUser && !message.isStreaming && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 px-1">
            {message.spoken_text && (
              <button
                onClick={() => speak(message.spoken_text!)}
                className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-accent-cyan transition-colors"
                title="Replay spoken response audio"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Listen</span>
              </button>
            )}
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-accent-cyan transition-colors"
              title="Copy response"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <span className="text-[10px] text-text-muted">•</span>
            <span className="text-[10px] text-text-muted font-mono">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            {message.provider_name && (
              <span
                className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                  message.is_live_llm
                    ? "border-emerald-700/40 text-emerald-400"
                    : "border-amber-700/40 text-amber-400"
                }`}
              >
                {message.is_live_llm ? message.model_name || message.provider_name.replace("Provider", "") : "Demo"}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
