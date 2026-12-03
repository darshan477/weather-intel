"use client";

import { Clock3 } from "lucide-react";
import { dateInZone, timeInZone } from "@/lib/format";
import { useNow } from "@/lib/hooks";

export function LocalClock({ timezone, label }: { timezone?: string | null; label?: string }) {
  const now = useNow(20_000);
  return (
    <div className="flex items-center gap-2 text-[11px] text-mist/60">
      <Clock3 className="size-3.5 text-cyan/60" />
      <span className="tabular">{timeInZone(timezone, now)}</span>
      <span className="text-mist/30">·</span>
      <span>{dateInZone(timezone, now)}</span>
      {label && <span className="hidden text-mist/35 sm:inline">{label}</span>}
    </div>
  );
}
