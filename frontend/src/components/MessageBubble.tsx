
"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  Bot,
  User,
  Copy,
  Check,
  Pencil,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import { useState } from "react";
import type { Message } from "@/lib/api";

type Props = {
  message: Message;
  index: number;
  isLastAssistant: boolean;
  loading: boolean;
  onEdit: (index: number, content: string) => void;
  onRegenerate: () => void;
};

export default function MessageBubble({
  message,
  index,
  isLastAssistant,
  loading,
  onEdit,
  onRegenerate,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);

  const isUser = message.role === "user";

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function saveEdit() {
    if (!draft.trim() || loading) return;
    onEdit(index, draft.trim());
    setEditing(false);
  }

  return (
    <div className={`group flex gap-3 sm:gap-4 ${
      isUser ? "flex-row-reverse" : ""
    }`}>
      <div className={`grid size-9 shrink-0 place-items-center rounded-xl border ${
        isUser
          ? "border-cyan-400/20 bg-cyan-500/10"
          : "border-violet-400/20 bg-violet-500/10"
      }`}>
        {isUser
          ? <User size={17} className="text-cyan-300" />
          : <Bot size={18} className="text-violet-300" />}
      </div>

      <div className={`min-w-0 max-w-[85%] ${
        isUser ? "text-right" : "flex-1"
      }`}>
        <div className={`mb-2 text-[10px] font-semibold tracking-[.15em] ${
          isUser ? "text-cyan-300" : "text-violet-300"
        }`}>
          {isUser ? "YOU" : "MYAI"}
        </div>

        <div className={`inline-block max-w-full rounded-2xl px-4 py-3 text-left text-sm ${
          isUser
            ? "border border-cyan-400/10 bg-cyan-500/[.08] text-slate-100"
            : "border border-white/[.06] bg-white/[.025] text-slate-300"
        }`}>
          {editing ? (
            <div className="min-w-[220px] space-y-3">
              <textarea
                value={draft}
                onChange={e => setDraft(e.target.value)}
                rows={4}
                autoFocus
                className="w-full resize-y rounded-lg border border-cyan-400/20 bg-black/20 p-2 text-sm text-white outline-none focus:border-cyan-400/50"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    setDraft(message.content);
                    setEditing(false);
                  }}
                  className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:bg-white/10"
                >
                  <X size={13} /> Cancel
                </button>
                <button
                  onClick={saveEdit}
                  disabled={!draft.trim() || loading}
                  className="flex items-center gap-1 rounded-lg bg-cyan-500/20 px-3 py-1.5 text-xs text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-40"
                >
                  <Send size={13} /> Resend
                </button>
              </div>
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap leading-7">
              {message.content}
            </p>
          ) : (
            <div className="markdown-content">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {!editing && (
          <div className={`mt-2 flex flex-wrap gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 ${
            isUser ? "justify-end" : "justify-start"
          }`}>
            <button
              onClick={copyMessage}
              title="Copy message"
              className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] text-slate-500 hover:bg-white/5 hover:text-slate-300"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? "Copied" : "Copy"}
            </button>

            {isUser && (
              <button
                disabled={loading}
                onClick={() => {
                  setDraft(message.content);
                  setEditing(true);
                }}
                title="Edit message"
                className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] text-slate-500 hover:bg-white/5 hover:text-cyan-300 disabled:opacity-40"
              >
                <Pencil size={12} /> Edit
              </button>
            )}

            {!isUser && isLastAssistant && message.content && (
              <button
                disabled={loading}
                onClick={onRegenerate}
                title="Regenerate response"
                className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] text-slate-500 hover:bg-white/5 hover:text-violet-300 disabled:opacity-40"
              >
                <RefreshCw size={12} /> Regenerate
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
