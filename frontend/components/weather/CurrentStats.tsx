"use client";

import { Cloud, Compass, Droplets, Eye, Gauge, Navigation, Sun, ThermometerSun, Wind } from "lucide-react";
import { SectionHeading } from "@/components/ui/GlassCard";
import { percent, pressure as fmtPressure, round, wind as fmtWind } from "@/lib/format";
import type { WeatherResponse } from "@/lib/types";
import { beaufort, humidityLabel, pressureLabel, uvLabel, visibilityLabel as visLabel } from "@/lib/weather";

function StatRow({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  accent = "text-cyan",
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  accent?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5 transition hover:border-white/10 hover:bg-white/[0.04]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-mist/50">
          <Icon className={`size-3.5 ${accent}`} /> {label}
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="tabular text-2xl font-medium tracking-tight text-ice">{value}</span>
        {unit && <span className="text-xs text-mist/50">{unit}</span>}
      </div>
      {hint && <p className="mt-0.5 text-[10px] text-mist/45">{hint}</p>}
      {children}
    </div>
  );
}

export function CurrentStats({ data }: { data: WeatherResponse }) {
  const current = data.current;
  const hour = data.hourly[0];
  const humidity = current.humidity;
  const uv = current.uv_index;
  const bf = beaufort(current.wind_speed);

  return (
    <section>
      <SectionHeading eyebrow="Right now" title="Atmosphere" />
      <div className="grid grid-cols-2 gap-3">
        <StatRow icon={Droplets} label="Humidity" value={percent(humidity)} hint={humidityLabel(humidity)}>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan/70 to-azure"
              style={{ width: `${Math.min(100, Math.max(0, humidity ?? 0))}%` }}
            />
          </div>
        </StatRow>

        <StatRow
          icon={Wind}
          label="Wind"
          value={fmtWind(current.wind_speed)}
          unit="km/h"
          hint={`${current.wind_compass ?? "—"} · ${bf.label}`}
          accent="text-mint"
        >
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-mist/40">Gusts {fmtWind(current.wind_gusts)} km/h</span>
            <Navigation
              className="size-3.5 text-mint/70"
              style={{ transform: `rotate(${(current.wind_direction ?? 0) + 180}deg)` }}
            />
          </div>
        </StatRow>

        <StatRow
          icon={Gauge}
          label="Pressure"
          value={fmtPressure(current.pressure)}
          unit="hPa"
          hint={pressureLabel(current.pressure)}
          accent="text-violet"
        />

        <StatRow icon={Sun} label="UV index" value={uv == null ? "—" : round(uv, 1)} hint={uvLabel(uv)} accent="text-amber">
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, ((uv ?? 0) / 11) * 100)}%`,
                background: `linear-gradient(90deg, #22c55e, #eab308, #f97316, #ef4444, #a855f7)`,
              }}
            />
          </div>
        </StatRow>

        <StatRow
          icon={Eye}
          label="Visibility"
          value={hour?.visibility != null ? round(hour.visibility / 1000, 0) : "—"}
          unit="km"
          hint={visLabel(hour?.visibility ?? null)}
          accent="text-cyan"
        />

        <StatRow
          icon={Cloud}
          label="Cloud cover"
          value={percent(current.cloud_cover)}
          hint={current.cloud_cover != null && current.cloud_cover > 70 ? "Mostly covered" : "Broken skies"}
          accent="text-mist"
        />

        <StatRow
          icon={ThermometerSun}
          label="Dew point"
          value={round(current.dew_point, 0)}
          unit="°C"
          hint={current.dew_point != null && current.dew_point > 20 ? "Muggy air" : "Comfortable moisture"}
          accent="text-cyan"
        />

        <StatRow
          icon={Compass}
          label="Wind direction"
          value={current.wind_compass ?? "—"}
          unit={current.wind_direction != null ? `${Math.round(current.wind_direction)}°` : ""}
          hint="Meteorological bearing"
          accent="text-mint"
        />
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-mist/30">
        <span className="size-1 rounded-full bg-cyan/50" />
        Values from the provider&apos;s current-hour analysis, not a physical station.
      </p>
    </section>
  );
}
