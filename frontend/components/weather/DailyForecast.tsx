"use client";

import { Droplets, Wind } from "lucide-react";
import { SectionHeading } from "@/components/ui/GlassCard";
import { WeatherIcon } from "@/components/weather/WeatherIcon";
import { dayLabel, shortDate, temp } from "@/lib/format";
import type { DayPoint } from "@/lib/types";
import { colorAt, MAP_SCALES } from "@/lib/weather";

export function DailyForecast({ days }: { days: DayPoint[] }) {
  const week = days.slice(0, 7);
  if (!week.length) {
    return <div className="glass rounded-3xl p-6 text-sm text-mist/60">Daily forecast is unavailable.</div>;
  }

  const lows = week.map((day) => day.temp_min ?? 0);
  const highs = week.map((day) => day.temp_max ?? 0);
  const globalMin = Math.min(...lows);
  const globalMax = Math.max(...highs);
  const span = Math.max(1, globalMax - globalMin);

  return (
    <section>
      <SectionHeading
        eyebrow="Outlook"
        title="7-day forecast"
        action={<span className="text-[10px] text-mist/40">Forecast · not observed</span>}
      />
      <div className="glass overflow-hidden rounded-3xl">
        <div className="divide-y divide-white/[0.05]">
          {week.map((day, index) => {
            const low = day.temp_min ?? globalMin;
            const high = day.temp_max ?? globalMax;
            const left = ((low - globalMin) / span) * 100;
            const width = Math.max(6, ((high - low) / span) * 100);
            const mid = (low + high) / 2;
            return (
              <div
                key={day.date}
                className={`grid grid-cols-[58px_30px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition hover:bg-white/[0.03] sm:grid-cols-[84px_34px_130px_minmax(0,1fr)_auto] sm:gap-4 sm:px-5 ${
                  index === 0 ? "bg-white/[0.035]" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className={`truncate text-xs font-medium ${index === 0 ? "text-ice" : "text-ice/80"}`}>
                    {dayLabel(day.date, index)}
                  </p>
                  <p className="text-[10px] text-mist/40">{shortDate(day.date)}</p>
                </div>

                <WeatherIcon icon={day.condition.icon} size={28} animated={false} label={day.condition.label} />

                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-[11px] text-mist/60">{day.condition.label}</p>
                  <div className="mt-1 flex items-center gap-2.5 text-[10px] text-mist/40">
                    <span className="flex items-center gap-1">
                      <Droplets className="size-2.5 text-cyan/70" />
                      {Math.round(day.precipitation_probability_max ?? 0)}%
                    </span>
                    <span className="flex items-center gap-1">
                      <Wind className="size-2.5 text-mint/70" />
                      {Math.round(day.wind_speed_max ?? 0)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="tabular w-7 text-right text-xs text-mist/60">{temp(low)}</span>
                  <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="absolute inset-y-0 rounded-full"
                      style={{
                        left: `${left}%`,
                        width: `${width}%`,
                        background: `linear-gradient(90deg, ${colorAt(MAP_SCALES.temperature.stops, low)}, ${colorAt(
                          MAP_SCALES.temperature.stops,
                          mid,
                        )}, ${colorAt(MAP_SCALES.temperature.stops, high)})`,
                      }}
                    />
                  </div>
                  <span className="tabular w-8 text-right text-xs font-medium text-ice">{temp(high)}</span>
                </div>

                <div className="flex items-center justify-end gap-2 text-[10px] text-mist/40 sm:hidden">
                  <Droplets className="size-2.5 text-cyan/70" />
                  {Math.round(day.precipitation_probability_max ?? 0)}%
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-2.5 text-[10px] text-mist/35">
          <span>Temperature range across the next 7 days</span>
          <span>Local time · {week[0]?.date}</span>
        </div>
      </div>
    </section>
  );
}
