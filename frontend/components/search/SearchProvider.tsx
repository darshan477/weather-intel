"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { SearchDialog } from "@/components/search/SearchDialog";

const SearchContext = createContext<{ openSearch: () => void; closeSearch: () => void; isOpen: boolean }>({
  openSearch: () => {},
  closeSearch: () => {},
  isOpen: false,
});

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
        return;
      }
      if (event.key === "/" && !typing) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <SearchContext.Provider value={{ openSearch: () => setOpen(true), closeSearch: () => setOpen(false), isOpen: open }}>
      {children}
      <SearchDialog open={open} onClose={() => setOpen(false)} />
    </SearchContext.Provider>
  );
}

export function useSearch() {
  return useContext(SearchContext);
}
