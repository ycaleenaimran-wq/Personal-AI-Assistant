"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the error boundary quiet in production; Next.js may report digest IDs.
  }, [error]);

  return (
    <main className="neural-bg grid min-h-dvh place-items-center px-4 py-10 text-white">
      <section role="alert" className="w-full max-w-md rounded-3xl border border-red-400/20 bg-[#111321]/95 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-red-400/20 bg-red-500/10 text-red-300">
          <AlertTriangle size={24} />
        </div>
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 break-words text-sm leading-6 text-slate-400">
          MyAI hit an unexpected problem. Your saved chats are not intentionally changed by this screen.
        </p>
        {error.digest && <p className="mt-3 text-[10px] text-slate-500">Reference: {error.digest}</p>}
        <button onClick={reset} className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-300/60">
          <RefreshCw size={16} /> Try again
        </button>
      </section>
    </main>
  );
}
