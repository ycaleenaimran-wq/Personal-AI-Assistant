
"use client";

import { Sparkles, Bot, Zap } from "lucide-react";
import type { Message } from "@/lib/api";
import MessageBubble from "./MessageBubble";

type Props = {
  messages: Message[];
  loading: boolean;
  onEdit: (index: number, content: string) => void;
  onRegenerate: () => void;
};

export default function ChatWindow({
  messages,
  loading,
  onEdit,
  onRegenerate,
}: Props) {
  if (messages.length === 0) {
    return (
      <div className="flex min-h-[460px] flex-col items-center justify-center px-4 py-10 text-center">
        <div className="relative mb-9">
          <div className="absolute inset-0 scale-150 rounded-full bg-violet-500/15 blur-3xl" />
          <div className="ai-orb size-24">
            <div className="orb-core" />
          </div>
        </div>

        <div className="mb-4 flex items-center gap-2 text-[10px] font-semibold tracking-[.3em] text-cyan-300">
          <span className="size-1.5 rounded-full bg-cyan-300 orb-pulse" />
          NEURAL SYSTEM ONLINE
        </div>

        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Intelligence,
          <span className="block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
            reimagined.
          </span>
        </h1>

        <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
          A space to think, discover and create. Start a conversation
          with your personal AI intelligence.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-2">
          {[
            { icon: Sparkles, text: "Explore ideas" },
            { icon: Zap, text: "Solve problems" },
            { icon: Bot, text: "Create with AI" },
          ].map(item => (
            <div
              key={item.text}
              className="flex items-center gap-2 rounded-full border border-white/[.07] bg-white/[.025] px-4 py-2.5 text-xs text-slate-400"
            >
              <item.icon size={14} className="text-violet-300" />
              {item.text}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const lastAssistantIndex = messages.reduce(
    (last, message, index) =>
      message.role === "assistant" ? index : last,
    -1
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 pb-8">
      {messages.map((message, index) => (
        <MessageBubble
          key={`${index}-${message.role}`}
          message={message}
          index={index}
          isLastAssistant={index === lastAssistantIndex}
          loading={loading}
          onEdit={onEdit}
          onRegenerate={onRegenerate}
        />
      ))}

      {loading && (
        <div className="flex items-center gap-3 py-3">
          <div className="grid size-8 place-items-center rounded-xl border border-violet-400/20 bg-violet-500/10">
            <Sparkles size={16} className="text-violet-300" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 animate-bounce rounded-full bg-violet-400" />
            <span className="size-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:150ms]" />
            <span className="size-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:300ms]" />
            <span className="ml-2 text-xs text-slate-500">
              Thinking...
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
