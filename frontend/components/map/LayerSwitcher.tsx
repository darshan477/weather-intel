"use client";

import { Cloud, CloudRain, Thermometer, Wind } from "lucide-react";
import { cn } from "@/lib/cn";

export const MAP_LAYERS = [
  { id: "temperature", label: "Temperature", icon: Thermometer, accent: "text-amber" },
  { id: "precipitation", label: "Rainfall", icon: CloudRain, accent: "text-cyan" },
  { id: "clouds", label: "Clouds", icon: Cloud, accent: "text-mist" },
  { id: "wind", label: "Wind", icon: Wind, accent: "text-mint" },
] as const;

export type MapLayerId = (typeof MAP_LAYERS)[number]["id"];

export function LayerSwitcher({
  layer,
  onChange,
  loading,
}: {
  layer: MapLayerId;
  onChange: (layer: MapLayerId) => void;
  loading: boolean;
}) {
  return (
    <div className="glass-strong rounded-2xl p-1.5">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar lg:flex-col">
        {MAP_LAYERS.map((item) => {
          const Icon = item.icon;
          const active = layer === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-pressed={active}
              className={cn(
                "group flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left transition",
                active
                  ? "border border-cyan/20 bg-gradient-to-r from-cyan/[0.14] to-violet/[0.08] text-ice"
                  : "border border-transparent text-mist/55 hover:bg-white/[0.05] hover:text-ice",
              )}
            >
              <Icon className={cn("size-4", active ? item.accent : "text-mist/45 group-hover:text-cyan/80")} />
              <span className="text-[11px] font-medium">{item.label}</span>
              {active && loading && <span className="size-1.5 animate-pulse rounded-full bg-cyan" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
