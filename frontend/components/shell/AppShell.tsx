"use client";

import { Database, Globe2, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ApiStatus } from "./ApiStatus";
import { Logo } from "./Logo";
import { SavedLocationsList } from "./SavedLocationsList";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, description: "Current, hourly & 7-day" },
  { href: "/map", label: "Weather map", icon: Globe2, description: "Global layers & wind" },
  { href: "/about", label: "Data & sources", icon: Database, description: "Methodology & provenance" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="relative min-h-dvh">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-abyss" />
        <div className="absolute -left-[10%] top-[-20%] size-[60vw] rounded-full bg-azure/10 blur-[140px]" />
        <div className="absolute bottom-[-30%] right-[-10%] size-[50vw] rounded-full bg-violet/10 blur-[150px]" />
        <div className="grid-lines absolute inset-0 opacity-60" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[292px] flex-col border-r border-white/[0.06] bg-abyss/55 backdrop-blur-2xl lg:flex">
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-cyan/[0.06] to-transparent" />
        <div className="relative px-5 pb-4 pt-6">
          <Link href="/" className="focus-ring inline-block rounded-xl" aria-label="Stratos home">
            <Logo />
          </Link>
          <div className="mt-6">
            <SearchTrigger />
          </div>
        </div>

        <nav className="relative space-y-1 px-3" aria-label="Primary">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "focus-ring group flex items-center gap-3 rounded-xl px-3 py-2.5 transition",
                  active
                    ? "border border-cyan/15 bg-gradient-to-r from-cyan/[0.12] to-transparent text-ice"
                    : "border border-transparent text-mist/60 hover:bg-white/[0.04] hover:text-ice",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg border transition",
                    active
                      ? "border-cyan/25 bg-cyan/10 text-cyan"
                      : "border-white/8 bg-white/[0.02] text-mist/50 group-hover:text-cyan/80",
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium">{item.label}</span>
                  <span className="block text-[10px] text-mist/35">{item.description}</span>
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mx-5 my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <div className="relative min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          <SavedLocationsList />
        </div>

        <div className="relative border-t border-white/[0.06] px-5 py-4">
          <div className="flex items-center justify-between">
            <ApiStatus />
            <span className="text-[10px] text-mist/30">v1.0</span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-mist/30">
            Live data from Open-Meteo, OpenWeather & OpenStreetMap.
          </p>
        </div>
      </aside>

      <div className="lg:pl-[292px]">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.06] bg-abyss/70 px-4 py-3 backdrop-blur-2xl lg:hidden">
          <Link href="/" className="focus-ring rounded-lg" aria-label="Stratos home">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <SearchTrigger variant="icon" />
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-[1500px] px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(14px,env(safe-area-inset-bottom))] lg:hidden"
        aria-label="Mobile primary"
      >
        <div className="glass-strong flex w-full max-w-sm items-center justify-between rounded-2xl px-2 py-1.5">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-medium transition",
                  active ? "bg-cyan/10 text-cyan" : "text-mist/50 hover:text-ice",
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
