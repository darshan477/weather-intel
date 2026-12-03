"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { LiveDot } from "@/components/ui/GlassCard";

export function ApiStatus() {
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        await api.health();
        if (!cancelled) setStatus("online");
      } catch {
        if (!cancelled) setStatus("offline");
      }
    };
    void check();
    const timer = window.setInterval(check, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <span className="flex items-center gap-1.5 text-[10px] text-mist/40">
      {status === "checking" ? (
        <span className="size-2 rounded-full bg-mist/40" />
      ) : (
        <LiveDot tone={status === "online" ? "mint" : "rose"} />
      )}
      {status === "online" ? "API online" : status === "offline" ? "API offline" : "Connecting"}
    </span>
  );
}
