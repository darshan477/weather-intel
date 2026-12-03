"use client";

import Link from "next/link";
import { ArrowUpRight, CircleDot, CloudSun, Database, Radio, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/GlassCard";
import { clockLabel, timeAgo } from "@/lib/format";
import type { WeatherResponse } from "@/lib/types";

export function ProvenanceCard({ data }: { data: WeatherResponse }) {
  const alertsStatus = data.alerts.status;
  const alertLabel =
    alertsStatus === "ok"
      ? `${data.alerts.alerts.length} active`
      : alertsStatus === "none"
        ? "No active alerts"
        : alertsStatus === "subscription_required"
          ? "Provider subscription required"
          : alertsStatus === "not_configured"
            ? "Not configured"
            : "Temporarily unavailable";

  const rows = [
    {
      icon: Radio,
      label: "Current conditions",
      value: `${clockLabel(data.current.time)} local · Open-Meteo`,
      badge: <Badge tone="cyan">Observation</Badge>,
      tone: "text-cyan",
    },
    {
      icon: CloudSun,
      label: "Hourly & 7-day",
      value: `${timeAgo(data.retrieved_at)} · Open-Meteo`,
      badge: <Badge tone="violet">Forecast</Badge>,
      tone: "text-violet",
    },
    {
      icon: CircleDot,
      label: "Air quality",
      value: data.air_quality ? `${clockLabel(data.air_quality.time)} · CAMS` : "Unavailable",
      badge: <Badge tone="mint">Modelled</Badge>,
      tone: "text-mint",
    },
    {
      icon: ShieldCheck,
      label: "Official alerts",
      value: `${alertLabel} · OpenWeather`,
      badge: (
        <Badge tone={alertsStatus === "ok" ? "rose" : alertsStatus === "none" ? "mint" : "amber"}>
          {alertsStatus === "ok" ? "Active" : "Feed"}
        </Badge>
      ),
      tone: "text-amber",
    },
  ];

  return (
    <section>
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan/60">Provenance</p>
          <h2 className="text-lg font-semibold tracking-tight text-ice">Data sources</h2>
        </div>
        <Link href="/about" className="flex items-center gap-1 text-[10px] text-mist/45 transition hover:text-cyan">
          Methodology <ArrowUpRight className="size-3" />
        </Link>
      </div>

      <div className="glass rounded-3xl p-4">
        <div className="space-y-3">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.label} className="flex items-start gap-2.5">
                <span className={`mt-0.5 flex size-6 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03] ${row.tone}`}>
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-[11px] font-medium text-ice/85">{row.label}</p>
                    {row.badge}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-mist/40">{row.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-cyan/12 bg-cyan/[0.04] px-3 py-2.5">
          <Database className="mt-0.5 size-3.5 shrink-0 text-cyan/60" />
          <p className="text-[10px] leading-relaxed text-mist/50">
            Current values are a model analysis for this hour. Forecast values are predictions. Alerts appear only when
            the provider returns an official bulletin.
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between text-[9px] text-mist/30">
          <span>Cache {data.cache.weather_stale ? "stale" : "fresh"} · {data.sources.length} sources</span>
          <span>API {data.retrieved_at ? timeAgo(data.retrieved_at) : "—"}</span>
        </div>
      </div>
    </section>
  );
}
