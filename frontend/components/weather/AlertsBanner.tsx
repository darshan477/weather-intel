"use client";

import { motion } from "framer-motion";
import { ChevronDown, ShieldAlert, TriangleAlert } from "lucide-react";
import { alertTime } from "@/lib/format";
import type { AlertsPayload } from "@/lib/types";

const TONE: Record<string, { ring: string; text: string; bg: string }> = {
  extreme: { ring: "border-rose/40", text: "text-rose", bg: "bg-rose/10" },
  severe: { ring: "border-amber/40", text: "text-amber", bg: "bg-amber/10" },
  moderate: { ring: "border-amber/30", text: "text-amber", bg: "bg-amber/[0.07]" },
  minor: { ring: "border-cyan/30", text: "text-cyan", bg: "bg-cyan/[0.07]" },
  unknown: { ring: "border-white/15", text: "text-mist", bg: "bg-white/[0.04]" },
};

export function AlertsBanner({ payload, timezone }: { payload: AlertsPayload; timezone?: string | null }) {
  if (!payload.alerts.length) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-gradient-to-r from-rose/30 via-amber/20 to-transparent p-[1px]"
      aria-label="Severe weather alerts"
    >
      <div className="glass-strong overflow-hidden rounded-[23px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl border border-rose/30 bg-rose/10 text-rose">
              <ShieldAlert className="size-4" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rose/80">Official alerts</p>
              <p className="text-sm font-medium text-ice">
                {payload.alerts.length} active {payload.alerts.length === 1 ? "alert" : "alerts"}
              </p>
            </div>
          </div>
          <span className="text-[10px] text-mist/40">{payload.provider}</span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {payload.alerts.map((alert) => {
            const tone = TONE[alert.severity] ?? TONE.unknown;
            return (
              <details key={alert.id} className="group px-5 py-3.5">
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${tone.ring} ${tone.bg} ${tone.text}`}>
                    <TriangleAlert className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-ice">{alert.event}</span>
                      <span className={`rounded-full border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${tone.ring} ${tone.text}`}>
                        {alert.severity}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[10px] text-mist/45">
                      {alertTime(alert.start, timezone)} → {alertTime(alert.end, timezone)}
                      {alert.sender ? ` · ${alert.sender}` : ""}
                    </span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-mist/40 transition group-open:rotate-180" />
                </summary>
                {alert.description && (
                  <p className="mt-3 max-h-64 overflow-y-auto whitespace-pre-line border-t border-white/[0.06] pt-3 text-[12px] leading-relaxed text-mist/70">
                    {alert.description}
                  </p>
                )}
              </details>
            );
          })}
        </div>
        <p className="border-t border-white/[0.06] px-5 py-2.5 text-[10px] text-mist/35">
          Alerts are supplied verbatim by {payload.provider}. Always follow local authority guidance.
        </p>
      </div>
    </motion.section>
  );
}
