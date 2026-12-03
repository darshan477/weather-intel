"use client";

import { motion } from "framer-motion";
import { RefreshCw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/GlassCard";
import { timeAgo } from "@/lib/format";
import type { WeatherSummary } from "@/lib/types";

export function SummaryCard({
  summary,
  refreshing,
  onRegenerate,
}: {
  summary: WeatherSummary | null;
  refreshing: boolean;
  onRegenerate: () => void;
}) {
  const isLlm = summary?.generator === "llm";
  const isFallback = summary?.generator === "data-narrative-fallback";

  return (
    <div className="rounded-3xl bg-gradient-to-br from-cyan/35 via-violet/20 to-transparent p-[1px]">
      <div className="glass-strong relative overflow-hidden rounded-[23px] px-5 py-5 sm:px-6">
        <div className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-violet/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 size-48 rounded-full bg-cyan/10 blur-3xl" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl border border-violet/25 bg-violet/10 text-violet">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-violet/70">AI briefing</p>
              <p className="text-sm font-medium text-ice">Grounded in live observations</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={isLlm ? "violet" : isFallback ? "amber" : "cyan"}>
              {isLlm ? "AI model" : isFallback ? "Fallback" : "Data narrative"}
            </Badge>
            <button
              type="button"
              onClick={onRegenerate}
              disabled={refreshing}
              aria-label="Regenerate briefing with fresh data"
              className="focus-ring flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-mist/60 transition hover:text-ice disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="relative mt-4">
          {summary ? (
            <motion.p
              key={summary.text}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="text-[14.5px] leading-relaxed text-ice/85"
            >
              {summary.text}
            </motion.p>
          ) : (
            <div className="space-y-2">
              <div className="skeleton h-3.5 w-full" />
              <div className="skeleton h-3.5 w-[92%]" />
              <div className="skeleton h-3.5 w-[64%]" />
            </div>
          )}
        </div>

        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-mist/40">
          <span>
            {summary?.model ? `Model: ${summary.model}` : "Deterministic composition from live API values"}
            {summary?.generated_at ? ` · ${timeAgo(summary.generated_at)}` : ""}
          </span>
          <span className="max-w-[54%] text-right leading-relaxed">{summary?.note}</span>
        </div>
      </div>
    </div>
  );
}
