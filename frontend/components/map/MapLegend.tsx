"use client";

import { Badge } from "@/components/ui/GlassCard";
import { timeAgo } from "@/lib/format";
import type { MapField } from "@/lib/types";
import { gradientCss, MAP_SCALES, scaleBounds } from "@/lib/weather";
import { round } from "@/lib/format";

export function MapLegend({ field, loading }: { field: MapField | null; loading: boolean }) {
  const layer = field?.layer ?? "temperature";
  const scale = MAP_SCALES[layer];
  const [min, max] = scaleBounds(layer, field?.min ?? null, field?.max ?? null);

  return (
    <div className="glass-strong w-[248px] rounded-2xl px-3.5 py-3">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan/70">{scale.label}</p>
        <Badge tone={field?.stale ? "amber" : "neutral"}>{field?.stale ? "Cached" : "Model"}</Badge>
      </div>

      {loading && !field ? (
        <div className="mt-3 space-y-2">
          <div className="skeleton h-2.5 w-full" />
          <div className="skeleton h-2 w-2/3" />
        </div>
      ) : (
        <>
          <div className="mt-3 h-2.5 w-full rounded-full border border-white/10" style={{ background: gradientCss(scale.stops) }} />
          <div className="mt-1.5 flex justify-between text-[9px] text-mist/45">
            <span className="tabular">{round(min, scale.decimals)}</span>
            <span className="tabular">{round((min + max) / 2, scale.decimals)}</span>
            <span className="tabular">{round(max, scale.decimals)}</span>
          </div>
          <p className="mt-0.5 text-[9px] text-mist/35">{scale.unit} · 15° global sample</p>
          <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[9px] text-mist/35">
            <span>Open-Meteo · {field?.source.model ?? "best_match"}</span>
            <span>{field ? timeAgo(field.generated_at) : "—"}</span>
          </div>
        </>
      )}
    </div>
  );
}
