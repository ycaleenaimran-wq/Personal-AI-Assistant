import { Sparkles } from "lucide-react";

export default function Loading() {
  return (
    <main role="status" aria-live="polite" className="neural-bg grid min-h-dvh place-items-center px-4 text-white">
      <div className="flex flex-col items-center gap-4">
        <div className="grid size-16 place-items-center rounded-2xl border border-violet-400/25 bg-violet-500/10 text-violet-300 shadow-lg shadow-violet-950/30">
          <Sparkles size={28} className="animate-pulse" />
        </div>
        <p className="text-xs font-medium tracking-[.22em] text-violet-300">LOADING MYAI</p>
        <p className="text-xs text-slate-500">Preparing your neural workspace…</p>
      </div>
    </main>
  );
}
