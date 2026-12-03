"use client";

import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the digest for server-side correlation; never hide a real failure.
    console.error("Application error", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="glass-strong w-full max-w-lg rounded-[28px] px-7 py-10 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-2xl border border-rose/25 bg-rose/10 text-rose">
          <TriangleAlert className="size-5" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ice">Something interrupted the forecast</h1>
        <p className="mt-2 text-sm leading-relaxed text-mist/60">
          The interface hit an unexpected error. Your data is safe; retry the view, or reload the page if it persists.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[10px] text-mist/35">reference {error.digest}</p>
        )}
        <button
          type="button"
          onClick={reset}
          className="focus-ring mx-auto mt-6 inline-flex items-center gap-2 rounded-xl border border-cyan/25 bg-cyan/10 px-4 py-2 text-xs font-medium text-cyan transition hover:bg-cyan/15"
        >
          <RotateCcw className="size-3.5" /> Try again
        </button>
      </div>
    </div>
  );
}
