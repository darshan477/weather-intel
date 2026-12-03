"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { useWeather } from "@/lib/hooks";
import { defaultPlace, placeFromParams, recallPlace, rememberPlace } from "@/lib/location";
import type { Place } from "@/lib/types";
import { AirQualityCard } from "@/components/weather/AirQualityCard";
import { AlertsBanner } from "@/components/weather/AlertsBanner";
import { CurrentStats } from "@/components/weather/CurrentStats";
import { DailyForecast } from "@/components/weather/DailyForecast";
import { Hero } from "@/components/weather/Hero";
import { HourlyChart } from "@/components/weather/HourlyChart";
import { ProvenanceCard } from "@/components/weather/ProvenanceCard";
import { SummaryCard } from "@/components/weather/SummaryCard";
import { SunCard } from "@/components/weather/SunCard";
import { ErrorState, SkeletonBlock } from "@/components/ui/States";

export function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <SkeletonBlock className="h-[390px] rounded-[28px] sm:h-[430px]" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div className="space-y-5">
          <SkeletonBlock className="h-[170px] rounded-3xl" />
          <SkeletonBlock className="h-[330px] rounded-3xl" />
          <SkeletonBlock className="h-[420px] rounded-3xl" />
          <SkeletonBlock className="h-[260px] rounded-3xl" />
        </div>
        <div className="space-y-5">
          <SkeletonBlock className="h-[420px] rounded-3xl" />
          <SkeletonBlock className="h-[250px] rounded-3xl" />
          <SkeletonBlock className="h-[300px] rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const searchParams = useSearchParams();
  const paramString = searchParams.toString();
  const [place, setPlace] = useState<Place | null>(null);

  const fromParams = useMemo(() => placeFromParams(new URLSearchParams(paramString)), [paramString]);

  useEffect(() => {
    const next = fromParams ?? recallPlace() ?? defaultPlace();
    setPlace(next);
    rememberPlace(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [fromParams, paramString]);

  const { data, error, loading, refreshing, refresh, reload } = useWeather(place);

  if (!place) return <DashboardSkeleton />;

  if (error && !data) {
    return (
      <ErrorState
        title="Could not reach the weather service"
        message={error}
        onRetry={reload}
      />
    );
  }

  if (loading || !data) return <DashboardSkeleton />;

  return (
    <div className="space-y-5">
      <Hero place={place} data={data} refreshing={refreshing} onRefresh={refresh} />

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber/20 bg-amber/[0.07] px-4 py-2.5 text-xs text-amber/85">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span className="flex-1">Auto-refresh failed: {error}</span>
          <button type="button" onClick={refresh} className="underline underline-offset-2 hover:text-amber">
            Retry
          </button>
        </div>
      )}

      {data.alerts.alerts.length > 0 && <AlertsBanner payload={data.alerts} timezone={data.location.timezone} />}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div className="min-w-0 space-y-5">
          {data.summary && (
            <SummaryCard summary={data.summary} refreshing={refreshing} onRegenerate={refresh} />
          )}
          <HourlyChart hours={data.hourly} />
          <DailyForecast days={data.daily} />
          <AirQualityCard air={data.air_quality} />
        </div>

        <div className="min-w-0 space-y-5">
          <CurrentStats data={data} />
          <SunCard today={data.daily[0]} nowIso={data.current.time} />
          <ProvenanceCard data={data} />
        </div>
      </div>

      <footer className="flex flex-col items-start justify-between gap-2 border-t border-white/[0.06] pt-4 text-[10px] text-mist/30 sm:flex-row sm:items-center">
        <span>
          Stratos · Worldwide weather intelligence · Data © Open-Meteo (CC BY 4.0), OpenWeather, OpenStreetMap
        </span>
        <span>
          Forecasts are predictions; current conditions are model analysis. Updated {new Date(data.retrieved_at).toLocaleTimeString()}.
        </span>
      </footer>
    </div>
  );
}
