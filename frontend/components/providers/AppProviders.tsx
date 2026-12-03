"use client";

import { SavedLocationsProvider } from "./SavedLocationsProvider";
import { ToastProvider } from "./ToastProvider";
import { SearchProvider } from "@/components/search/SearchProvider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <SavedLocationsProvider>
        <SearchProvider>{children}</SearchProvider>
      </SavedLocationsProvider>
    </ToastProvider>
  );
}
