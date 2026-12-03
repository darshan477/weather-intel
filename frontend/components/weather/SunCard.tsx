"use client";

import { Moon, Sunrise, Sunset, Timer } from "lucide-react";
import { SectionHeading } from "@/components/ui/GlassCard";
import { clockLabel, duration, parseLocalIso, uv } from "@/lib/format";
import type { DayPoint } from "@/lib/types";

function minutes(iso: string | null | undefined): number | null {
  const parts = parseLocalIso(iso);
  if (!parts) return null;
  return parts.hour * 60 + parts.minute;
}

export function SunCard({ today, nowIso }: { today: DayPoint | undefined; nowIso: string | null | undefined }) {
  const sunrise = minutes(today?.sunrise);
  const sunset = minutes(today?.sunset);
  const now = minutes(nowIso);
  const valid = sunrise != null && sunset != null && sunset > sunrise;
  const progress = valid && now != null ? Math.min(1, Math.max(0, (now - sunrise!) / (sunset! - sunrise!))) : 0;
  const isNight = valid && now != null && (now < sunrise! || now > sunset!);

  const p0 = { x: 18, y: 92 };
  const p1 = { x: 110, y: -22 };
  const p2 = { x: 202, y: 92 };
  const t = isNight ? (progress < 0.5 ? 0 : 1) : progress;
  const point = {
    x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x,
    y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y,
  };

  return (
    <section>
      <SectionHeading eyebrow="Sun & daylight" title="Solar cycle" />
      <div className="glass relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-amber/10 blur-3xl" />
        {valid ? (
          <>
            <svg viewBox="0 0 220 104" className="h-[104px] w-full" role="img" aria-label="Sun path between sunrise and sunset">
              <defs>
                <linearGradient id="sun-arc" x1="18" y1="92" x2="202" y2="92" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#FF9D4D" stopOpacity="0.25" />
                  <stop offset="0.5" stopColor="#FFD166" stopOpacity="0.85" />
                  <stop offset="1" stopColor="#FF9D4D" stopOpacity="0.25" />
                </linearGradient>
                <radialGradient id="sun-dot" cx="0.35" cy="0.3" r="0.8">
                  <stop stopColor="#FFF3C4" />
                  <stop offset="1" stopColor="#FFB454" />
                </radialGradient>
              </defs>
              <line x1="10" y1="92" x2="210" y2="92" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
              <path d={`M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`} fill="none" stroke="url(#sun-arc)" strokeWidth="2" strokeDasharray="3 5" />
              <line
                x1={point.x}
                y1={point.y}
                x2={point.x}
                y2="92"
                stroke="rgba(255,209,102,0.35)"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <circle cx={point.x} cy={point.y} r="7" fill="url(#sun-dot)" style={{ filter: "drop-shadow(0 0 8px rgba(255,209,102,0.7))" }} />
            </svg>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.12em] text-amber/70">
                  <Sunrise className="size-3" /> Sunrise
                </p>
                <p className="tabular mt-0.5 text-sm text-ice/90">{clockLabel(today?.sunrise)}</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.12em] text-violet/70">
                  <Sunset className="size-3" /> Sunset
                </p>
                <p className="tabular mt-0.5 text-sm text-ice/90">{clockLabel(today?.sunset)}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-mist/45">
              <span className="flex items-center gap-1.5">
                <Timer className="size-3 text-cyan/60" /> {duration(today?.daylight_seconds)}
              </span>
              <span className="flex items-center gap-1.5">
                <Moon className="size-3 text-violet/60" /> UV max {uv(today?.uv_index_max)}
              </span>
            </div>
          </>
        ) : (
          <div className="flex h-[140px] flex-col items-center justify-center text-center">
            <Moon className="size-6 text-violet/50" />
            <p className="mt-2 text-xs text-mist/60">Polar daylight pattern</p>
            <p className="mt-1 text-[10px] text-mist/35">Sunrise or sunset does not occur today at this latitude.</p>
          </div>
        )}
      </div>
    </section>
  );
}
