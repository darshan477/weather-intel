"use client";

import { useId } from "react";
import { Leaf, Wind } from "lucide-react";
import { SectionHeading } from "@/components/ui/GlassCard";
import { areaPath, scaleLinear, smoothPath } from "@/lib/chart";
import { hourLabel, round } from "@/lib/format";
import type { AirQuality } from "@/lib/types";

function polar(cx: number, cy: number, radius: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
}

function arc(cx: number, cy: number, radius: number, start: number, end: number) {
  const from = polar(cx, cy, radius, start);
  const to = polar(cx, cy, radius, end);
  const large = Math.abs(end - start) > 180 ? 1 : 0;
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${large} 1 ${to.x} ${to.y}`;
}

export function AirQualityCard({ air }: { air: AirQuality | null }) {
  const uid = useId().replace(/:/g, "");

  if (!air || air.european_aqi == null) {
    return (
      <section>
        <SectionHeading eyebrow="Atmosphere" title="Air quality" />
        <div className="glass rounded-3xl px-5 py-8 text-center">
          <Leaf className="mx-auto size-6 text-mist/30" />
          <p className="mt-2 text-sm text-mist/60">Air quality data is unavailable for this location right now.</p>
          <p className="mt-1 text-[10px] text-mist/35">Open-Meteo CAMS coverage is best over land; remote oceans may be missing.</p>
        </div>
      </section>
    );
  }

  const value = air.european_aqi;
  const fraction = Math.min(1, Math.max(0.015, value / 100));
  const color = air.category.color;
  const cx = 84;
  const cy = 82;
  const radius = 58;
  const startAngle = 180;
  const endAngle = 180 - 180 * fraction;

  const series = air.hourly.filter((hour) => hour.pm2_5 != null).slice(0, 24);
  const chartW = 320;
  const chartH = 62;
  const values = series.map((hour) => hour.pm2_5 ?? 0);
  const max = Math.max(...values, 10);
  const x = (index: number) => (index / Math.max(1, series.length - 1)) * chartW;
  const y = scaleLinear([0, max * 1.15], [chartH - 6, 6]);
  const points = series.map((hour, index) => ({ x: x(index), y: y(hour.pm2_5 ?? 0) }));
  const line = smoothPath(points, 0.18);
  const area = areaPath(points, chartH, 0.18);

  const pollutants = [
    { label: "PM2.5", value: air.pm2_5, unit: "µg/m³" },
    { label: "PM10", value: air.pm10, unit: "µg/m³" },
    { label: "Ozone", value: air.ozone, unit: "µg/m³" },
    { label: "NO₂", value: air.nitrogen_dioxide, unit: "µg/m³" },
  ];

  const advice =
    air.category.level <= 2
      ? "Air is clean — ideal for outdoor activity."
      : air.category.level === 3
        ? "Sensitive groups should limit prolonged outdoor exertion."
        : "Reduce prolonged outdoor exertion; consider a mask outdoors.";

  return (
    <section>
      <SectionHeading
        eyebrow="Atmosphere"
        title="Air quality"
        action={<span className="text-[10px] text-mist/40">CAMS · European AQI</span>}
      />
      <div className="glass overflow-hidden rounded-3xl">
        <div className="grid gap-4 p-5 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-5">
          <div className="flex flex-col items-center justify-center">
            <div className="relative">
              <svg viewBox="0 0 168 104" className="h-[104px] w-[168px]" role="img" aria-label={`European AQI ${Math.round(value)}, ${air.category.label}`}>
                <path d={arc(cx, cy, radius, 180, 0)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" strokeLinecap="round" />
                <path
                  d={arc(cx, cy, radius, startAngle, endAngle)}
                  fill="none"
                  stroke={color}
                  strokeWidth="9"
                  strokeLinecap="round"
                  style={{ filter: `drop-shadow(0 0 8px ${color}66)` }}
                />
                <circle cx={polar(cx, cy, radius, endAngle).x} cy={polar(cx, cy, radius, endAngle).y} r="4" fill="#fff" />
              </svg>
              <div className="absolute inset-x-0 bottom-2 text-center">
                <p className="tabular text-3xl font-semibold leading-none text-ice">{Math.round(value)}</p>
                <p className="mt-1 text-[10px] font-medium" style={{ color }}>
                  {air.category.label}
                </p>
              </div>
            </div>
            <div className="mt-1 flex w-[168px] justify-between px-2 text-[9px] text-mist/35">
              <span>0</span>
              <span>50</span>
              <span>100+</span>
            </div>
            <p className="mt-2 max-w-[190px] text-center text-[10px] leading-relaxed text-mist/50">{advice}</p>
          </div>

          <div className="min-w-0">
            <div className="grid grid-cols-2 gap-2">
              {pollutants.map((item) => (
                <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-mist/45">{item.label}</p>
                  <p className="tabular mt-0.5 text-sm font-medium text-ice/90">
                    {round(item.value, 1)} <span className="text-[9px] font-normal text-mist/40">{item.unit}</span>
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 pb-1 pt-2">
              <div className="flex items-center justify-between text-[9px] text-mist/45">
                <span className="flex items-center gap-1"><Wind className="size-2.5 text-cyan/70" /> PM2.5 · next 24h</span>
                <span>{round(max, 0)} µg/m³ peak</span>
              </div>
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="mt-1 h-[58px] w-full" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id={`${uid}-aq`} x1="0" y1="0" x2="0" y2={chartH} gradientUnits="userSpaceOnUse">
                    <stop stopColor={color} stopOpacity="0.35" />
                    <stop offset="1" stopColor={color} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={area} fill={`url(#${uid}-aq)`} />
                <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <div className="flex justify-between text-[8px] text-mist/30">
                <span>{series[0] ? hourLabel(series[0].time) : ""}</span>
                <span>{series[12] ? hourLabel(series[12].time) : ""}</span>
                <span>{series[series.length - 1] ? hourLabel(series[series.length - 1].time) : ""}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-2.5 text-[10px] text-mist/35">
          <span>
            US AQI {air.us_aqi != null ? Math.round(air.us_aqi) : "—"} · {air.us_category.label}
          </span>
          <span>Open-Meteo CAMS · forecast, not a ground sensor</span>
        </div>
      </div>
    </section>
  );
}
