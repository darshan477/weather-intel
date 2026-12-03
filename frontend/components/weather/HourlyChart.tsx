"use client";

import { useId, useState } from "react";
import { CloudRain, Droplets, Wind } from "lucide-react";
import { SectionHeading } from "@/components/ui/GlassCard";
import { areaPath, scaleLinear, smoothPath, tickValues } from "@/lib/chart";
import { hourLabel, temp, weekdayShort } from "@/lib/format";
import type { HourPoint } from "@/lib/types";

const WIDTH = 960;
const HEIGHT = 252;
const TOP = 30;
const PLOT_BOTTOM = 172;
const BAR_TOP = 188;
const BAR_MAX = 28;
const LABEL_Y = 240;

export function HourlyChart({ hours }: { hours: HourPoint[] }) {
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const data = hours.slice(0, 24);

  if (!data.length) {
    return (
      <div className="glass rounded-3xl p-6 text-sm text-mist/60">Hourly forecast is unavailable for this location.</div>
    );
  }

  const temperatures = data.map((hour) => hour.temperature ?? 0);
  const min = Math.min(...temperatures);
  const max = Math.max(...temperatures);
  const padding = Math.max(2, (max - min) * 0.18);
  const y = scaleLinear([min - padding, max + padding], [PLOT_BOTTOM, TOP]);
  const step = (WIDTH - 16) / Math.max(1, data.length - 1);
  const x = (index: number) => 8 + index * step;
  const points = data.map((hour, index) => ({ x: x(index), y: y(hour.temperature ?? min) }));
  const line = smoothPath(points, 0.16);
  const area = areaPath(points, PLOT_BOTTOM, 0.16);
  const ticks = tickValues(min - padding, max + padding, 4);
  const active = hover != null ? data[hover] : null;

  const hourTone = (hour: HourPoint) => (hour.is_day ? "rgba(255,255,255,0.018)" : "rgba(120, 150, 255, 0.045)");

  return (
    <section>
      <SectionHeading
        eyebrow="Next 24 hours"
        title="Hourly forecast"
        action={
          <div className="flex items-center gap-3 text-[10px] text-mist/45">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-3 rounded-full bg-gradient-to-r from-cyan to-violet" /> Temperature
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-cyan/70" /> Rain chance
            </span>
          </div>
        }
      />
      <div className="glass relative overflow-hidden rounded-3xl p-3 sm:p-4">
        <div className="overflow-x-auto no-scrollbar">
          <div className="relative min-w-[760px]">
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              className="h-[252px] w-full"
              role="img"
              aria-label={`24 hour temperature and precipitation forecast. Low ${Math.round(min)} degrees, high ${Math.round(max)} degrees.`}
              onPointerMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                const ratio = (event.clientX - rect.left) / rect.width;
                const index = Math.round(ratio * (data.length - 1));
                setHover(Math.max(0, Math.min(data.length - 1, index)));
              }}
              onPointerLeave={() => setHover(null)}
            >
              <defs>
                <linearGradient id={`${uid}-line`} x1="0" y1="0" x2={WIDTH} y2="0" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4FD6FF" />
                  <stop offset="0.55" stopColor="#7CB8FF" />
                  <stop offset="1" stopColor="#8B7CFF" />
                </linearGradient>
                <linearGradient id={`${uid}-area`} x1="0" y1={TOP} x2="0" y2={PLOT_BOTTOM} gradientUnits="userSpaceOnUse">
                  <stop stopColor="#4FD6FF" stopOpacity="0.3" />
                  <stop offset="0.65" stopColor="#2F7BFF" stopOpacity="0.08" />
                  <stop offset="1" stopColor="#2F7BFF" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${uid}-bar`} x1="0" y1={BAR_TOP} x2="0" y2={BAR_TOP + BAR_MAX} gradientUnits="userSpaceOnUse">
                  <stop stopColor="#7CE0FF" stopOpacity="0.95" />
                  <stop offset="1" stopColor="#2F7BFF" stopOpacity="0.45" />
                </linearGradient>
              </defs>

              {data.map((hour, index) => (
                <rect
                  key={`band-${hour.time}`}
                  x={x(index) - step / 2}
                  y={TOP - 8}
                  width={step}
                  height={PLOT_BOTTOM - TOP + 16}
                  fill={hourTone(hour)}
                />
              ))}

              {ticks.map((tick) => (
                <g key={tick}>
                  <line
                    x1="8"
                    x2={WIDTH - 8}
                    y1={y(tick)}
                    y2={y(tick)}
                    stroke="rgba(255,255,255,0.055)"
                    strokeDasharray="3 6"
                  />
                  <text x="10" y={y(tick) - 4} fill="rgba(148,165,196,0.4)" fontSize="9">
                    {Math.round(tick)}°
                  </text>
                </g>
              ))}

              <path d={area} fill={`url(#${uid}-area)`} />
              <path d={line} fill="none" stroke={`url(#${uid}-line)`} strokeWidth="2.4" strokeLinecap="round" />

              {data.map((hour, index) => {
                const probability = hour.precipitation_probability ?? 0;
                const height = Math.max(0, (probability / 100) * BAR_MAX);
                return (
                  <g key={`bar-${hour.time}`}>
                    <rect x={x(index) - 3.5} y={BAR_TOP + (BAR_MAX - height)} width="7" height={height} rx="3" fill={`url(#${uid}-bar)`} />
                    {probability >= 40 && index % 2 === 0 && (
                      <text x={x(index)} y={BAR_TOP + BAR_MAX + 12} textAnchor="middle" fontSize="8.5" fill="rgba(124,224,255,0.75)">
                        {Math.round(probability)}%
                      </text>
                    )}
                  </g>
                );
              })}

              {data.map((hour, index) =>
                index % 3 === 0 ? (
                  <text
                    key={`label-${hour.time}`}
                    x={x(index)}
                    y={LABEL_Y}
                    textAnchor="middle"
                    fontSize="9.5"
                    fill={index === 0 ? "rgba(234,242,255,0.9)" : "rgba(148,165,196,0.55)"}
                  >
                    {index === 0 ? "Now" : hourLabel(hour.time)}
                  </text>
                ) : null,
              )}

              {data.map((hour, index) =>
                hour.time.slice(11, 13) === "00" && index > 0 ? (
                  <text
                    key={`day-${hour.time}`}
                    x={x(index)}
                    y={LABEL_Y - 13}
                    textAnchor="middle"
                    fontSize="8"
                    fill="rgba(139,124,255,0.75)"
                  >
                    {weekdayShort(hour.time.slice(0, 10))}
                  </text>
                ) : null,
              )}

              <circle cx={x(0)} cy={y(data[0].temperature ?? min)} r="4.2" fill="#4FD6FF" stroke="#04101c" strokeWidth="2" />
              <circle cx={x(0)} cy={y(data[0].temperature ?? min)} r="9" fill="none" stroke="rgba(79,214,255,0.35)" strokeWidth="1" />

              {hover != null && (
                <g>
                  <line
                    x1={x(hover)}
                    x2={x(hover)}
                    y1={TOP - 6}
                    y2={BAR_TOP + BAR_MAX + 4}
                    stroke="rgba(255,255,255,0.28)"
                    strokeDasharray="3 4"
                  />
                  <circle cx={x(hover)} cy={y(data[hover].temperature ?? min)} r="4.5" fill="#EAF2FF" stroke="#2F7BFF" strokeWidth="2" />
                </g>
              )}
            </svg>

            {active && hover != null && (
              <div
                className="pointer-events-none absolute top-1 z-10 w-[150px] -translate-x-1/2 rounded-xl border border-white/12 bg-panel/95 px-3 py-2 shadow-2xl backdrop-blur-xl"
                style={{ left: `${Math.min(88, Math.max(12, (x(hover) / WIDTH) * 100))}%` }}
              >
                <p className="text-[10px] font-medium text-mist/55">
                  {hover === 0 ? "Now" : `${weekdayShort(active.time.slice(0, 10))} ${hourLabel(active.time)}`}
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-lg font-semibold text-ice">{temp(active.temperature)}</span>
                  <span className="text-[10px] text-mist/60">{active.condition.label}</span>
                </div>
                <div className="mt-1.5 space-y-1 text-[10px] text-mist/55">
                  <p className="flex items-center justify-between">
                    <span className="flex items-center gap-1"><CloudRain className="size-3 text-cyan" /> Rain</span>
                    <span>{Math.round(active.precipitation_probability ?? 0)}%</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span className="flex items-center gap-1"><Droplets className="size-3 text-azure" /> Precip</span>
                    <span>{(active.precipitation ?? 0).toFixed(1)} mm</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span className="flex items-center gap-1"><Wind className="size-3 text-mint" /> Wind</span>
                    <span>{Math.round(active.wind_speed ?? 0)} km/h</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
