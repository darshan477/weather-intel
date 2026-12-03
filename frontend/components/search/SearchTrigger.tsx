"use client";

import { Search } from "lucide-react";
import { useSearch } from "./SearchProvider";

export function SearchTrigger({ variant = "sidebar" }: { variant?: "sidebar" | "icon" }) {
  const { openSearch } = useSearch();

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={openSearch}
        aria-label="Search locations"
        className="focus-ring glass glass-hover flex size-10 items-center justify-center rounded-xl text-mist transition hover:text-ice"
      >
        <Search className="size-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openSearch}
      aria-label="Search locations"
      className="focus-ring glass glass-hover group flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left"
    >
      <Search className="size-4 text-mist/60 transition group-hover:text-cyan" />
      <span className="flex-1 text-sm text-mist/55">Search cities or countries</span>
      <kbd className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans text-[10px] text-mist/45">
        ⌘K
      </kbd>
    </button>
  );
}
