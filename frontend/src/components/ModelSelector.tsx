
"use client";

import { useEffect, useState } from "react";
import { Cpu, ChevronDown, Check } from "lucide-react";
import { api } from "@/lib/api";

type Props = {
  selected: string;
  onChange: (model: string) => void;
};

export default function ModelSelector({ selected, onChange }: Props) {
  const [models, setModels] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.getModels()
      .then(result => setModels(result.models || []))
      .catch(() => setModels([]));
  }, []);

  const options = models.length
    ? models
    : selected ? [selected] : [];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex max-w-[170px] items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-3 py-2.5 text-xs text-slate-300 transition hover:border-violet-400/30"
      >
        <Cpu size={15} className="shrink-0 text-violet-300" />
        <span className="truncate">{selected || "AI Model"}</span>
        <ChevronDown size={13} className="shrink-0 text-slate-500" />
      </button>

      {open && (
        <>
          <button
            aria-label="Close model menu"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="glass-panel absolute right-0 top-full z-30 mt-2 w-56 rounded-xl p-2 shadow-2xl">
            <p className="px-2 py-2 text-[9px] font-bold tracking-[.18em] text-slate-500">
              AVAILABLE LOCAL MODELS
            </p>
            {options.map(model => (
              <button
                key={model}
                onClick={() => {
                  onChange(model);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs text-slate-300 hover:bg-white/[.05]"
              >
                <span className="truncate">{model}</span>
                {selected === model && (
                  <Check size={14} className="text-violet-300" />
                )}
              </button>
            ))}
            {options.length === 0 && (
              <p className="px-3 py-3 text-xs text-slate-500">
                No models found.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
