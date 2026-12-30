
"use client";

import { useRef } from "react";
import { ArrowUp, Square } from "lucide-react";

type ChatInputProps = {
  value: string;
  loading: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
};

export default function ChatInput({
  value,
  loading,
  disabled = false,
  onChange,
  onSend,
  onStop,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!loading && !disabled && value.trim()) {
        onSend();
      }
    }
  }

  return (
    <div className="relative rounded-2xl border border-violet-400/20 bg-[#111323]/90 p-3 shadow-[0_0_35px_rgba(139,92,246,0.08)] transition focus-within:border-violet-400/50">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={event => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask MyAI anything..."
        rows={2}
        disabled={disabled || loading}
        className="max-h-40 min-h-[55px] w-full resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-60"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] text-slate-500">
          Enter to send · Shift + Enter for new line
        </p>

        {loading ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generation"
            className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/25"
          >
            <Square size={13} fill="currentColor" />
            Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={disabled || !value.trim()}
            aria-label="Send message"
            className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-lg shadow-violet-500/20 transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp size={19} />
          </button>
        )}
      </div>
    </div>
  );
}
