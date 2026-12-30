
"use client";

import { useState } from "react";
import {
  MessageSquare, Plus, Search, Trash2, Pencil,
  X, Check, Sparkles, Cpu, PanelLeft,
} from "lucide-react";
import type { Conversation } from "@/lib/api";

type Props = {
  conversations: Conversation[];
  activeId: string;
  loading: boolean;
  onNew: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
};

export default function Sidebar({
  conversations, activeId, loading, onNew,
  onSelect, onRename, onDelete,
}: Props) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState("");
  const [title, setTitle] = useState("");

  const filtered = conversations.filter(chat =>
    chat.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <aside className="glass-panel flex h-full w-[270px] shrink-0 flex-col border-y-0 border-l-0 p-4">
      <div className="mb-8 flex items-center gap-3 px-2 pt-1">
        <div className="grid size-10 place-items-center rounded-xl border border-violet-300/20 bg-gradient-to-br from-violet-500/25 to-cyan-500/10">
          <Sparkles size={22} className="text-violet-300" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            MyAI<span className="text-cyan-300">.</span>
          </h2>
          <p className="text-[9px] tracking-[.22em] text-slate-500">
            NEURAL INTELLIGENCE
          </p>
        </div>
      </div>

      <button
        onClick={onNew}
        disabled={loading}
        className="neural-button flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        <Plus size={17} />
        New conversation
      </button>

      <div className="mb-3 mt-9 flex items-center justify-between px-2">
        <span className="text-[10px] font-bold tracking-[.18em] text-slate-500">
          YOUR HISTORY
        </span>
        <span className="text-[10px] text-slate-600">
          {conversations.length}
        </span>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/[.07] bg-white/[.025] px-3">
        <Search size={14} className="text-slate-500" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Find a conversation"
          className="min-w-0 flex-1 bg-transparent py-3 text-xs text-white outline-none placeholder:text-slate-600"
        />
      </div>

      <div className="neural-scroll min-h-0 flex-1 space-y-1 overflow-y-auto">
        {filtered.map(chat => (
          <div
            key={chat.id}
            className={`group rounded-xl border p-2 transition ${
              activeId === chat.id
                ? "border-violet-400/15 bg-violet-500/[.11]"
                : "border-transparent hover:bg-white/[.035]"
            }`}
          >
            {editing === chat.id ? (
              <div className="space-y-2">
                <input
                  autoFocus
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && title.trim()) {
                      onRename(chat.id, title.trim());
                      setEditing("");
                    }
                    if (e.key === "Escape") setEditing("");
                  }}
                  className="w-full rounded-lg border border-violet-400/30 bg-black/30 p-2 text-xs text-white outline-none"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      if (title.trim()) onRename(chat.id, title.trim());
                      setEditing("");
                    }}
                    className="text-emerald-400"
                  ><Check size={15} /></button>
                  <button onClick={() => setEditing("")} className="text-slate-400">
                    <X size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSelect(chat.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <MessageSquare size={14} className={
                    activeId === chat.id ? "shrink-0 text-violet-300" : "shrink-0 text-slate-600"
                  } />
                  <span className={`truncate text-xs ${
                    activeId === chat.id ? "font-semibold text-white" : "text-slate-400"
                  }`}>
                    {chat.title}
                  </span>
                </button>
                <div className="flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                  <button
                    title="Rename"
                    onClick={() => {
                      setEditing(chat.id);
                      setTitle(chat.title);
                    }}
                    className="rounded p-1.5 text-slate-500 hover:text-white"
                  ><Pencil size={12} /></button>
                  <button
                    title="Delete"
                    onClick={() => onDelete(chat.id)}
                    className="rounded p-1.5 text-slate-500 hover:text-red-400"
                  ><Trash2 size={12} /></button>
                </div>
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="py-8 text-center text-xs text-slate-600">
            No conversations found
          </p>
        )}
      </div>

      <div className="mt-5 rounded-xl border border-violet-400/10 bg-gradient-to-br from-violet-500/[.09] to-cyan-500/[.035] p-3.5">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-violet-500/15">
            <Cpu size={16} className="text-violet-300" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">Local intelligence</p>
            <p className="text-[10px] text-slate-500">Powered by Ollama</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-white/[.06] pt-3">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          <span className="text-[10px] text-emerald-400">Local workspace</span>
        </div>
      </div>
    </aside>
  );
}
