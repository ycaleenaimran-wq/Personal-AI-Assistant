
"use client";

import { X, Settings2, Moon, Sun, Sparkles } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  theme: "dark" | "light";
  onThemeChange: (theme: "dark" | "light") => void;
};

export default function Settings({
  open, onClose, theme, onThemeChange,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-md rounded-2xl p-5 shadow-2xl sm:p-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-violet-500/15">
              <Settings2 size={19} className="text-violet-300" />
            </div>
            <div>
              <h2 className="font-semibold text-white">Settings</h2>
              <p className="text-[11px] text-slate-500">Personalize your workspace</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close settings"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mb-3 text-[10px] font-bold tracking-[.18em] text-slate-500">
          APPEARANCE
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onThemeChange("dark")}
            className={`rounded-xl border p-4 text-left transition ${
              theme === "dark"
                ? "border-violet-400/40 bg-violet-500/10"
                : "border-white/[.07] bg-white/[.02]"
            }`}
          >
            <Moon size={20} className="mb-3 text-violet-300" />
            <p className="text-sm font-semibold text-white">Dark</p>
            <p className="mt-1 text-[10px] text-slate-500">Neural midnight</p>
          </button>

          <button
            onClick={() => onThemeChange("light")}
            className={`rounded-xl border p-4 text-left transition ${
              theme === "light"
                ? "border-violet-400/40 bg-violet-500/10"
                : "border-white/[.07] bg-white/[.02]"
            }`}
          >
            <Sun size={20} className="mb-3 text-amber-300" />
            <p className="text-sm font-semibold text-white">Light</p>
            <p className="mt-1 text-[10px] text-slate-500">Bright workspace</p>
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-violet-400/10 bg-violet-500/[.05] p-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-violet-300" />
            <span className="text-xs font-semibold text-white">MyAI Neural Intelligence</span>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-400">
            Your personal AI workspace, powered by your local Ollama model.
          </p>
        </div>

        <button
          onClick={onClose}
          className="neural-button mt-6 w-full rounded-xl py-3 text-sm font-semibold text-white"
        >
          Done
        </button>
      </div>
    </div>
  );
}
