import { cn } from "@/lib/cn";

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="relative flex size-10 shrink-0 items-center justify-center">
        <svg viewBox="0 0 48 48" className="size-10" aria-hidden="true">
          <defs>
            <linearGradient id="logo-orb" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8FE7FF" />
              <stop offset="0.5" stopColor="#2F7BFF" />
              <stop offset="1" stopColor="#8B7CFF" />
            </linearGradient>
            <radialGradient id="logo-shine" cx="0" cy="0" r="1" gradientTransform="translate(17 14) rotate(48) scale(24)">
              <stop stopColor="rgba(255,255,255,0.85)" />
              <stop offset="1" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="13" fill="url(#logo-orb)" />
          <circle cx="24" cy="24" r="13" fill="url(#logo-shine)" opacity="0.55" />
          <ellipse cx="24" cy="24" rx="21" ry="8.5" transform="rotate(-24 24 24)" fill="none" stroke="rgba(143,231,255,0.55)" strokeWidth="1.1" />
          <circle cx="40.5" cy="16" r="2.4" fill="#BFF3FF" />
          <circle cx="24" cy="24" r="13" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.7" />
        </svg>
        <span className="absolute inset-0 -z-10 rounded-full bg-cyan/25 blur-xl" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block text-[17px] font-semibold tracking-[0.32em] text-ice">STRATOS</span>
          <span className="mt-1 block text-[9px] font-medium uppercase tracking-[0.26em] text-mist/45">
            Weather intelligence
          </span>
        </span>
      )}
    </div>
  );
}
