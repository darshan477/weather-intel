import { CloudOff, RefreshCw } from "lucide-react";

export function ErrorState({
  title = "Weather data unavailable",
  message,
  onRetry,
  compact = false,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`glass flex flex-col items-center justify-center gap-3 rounded-3xl text-center ${
        compact ? "px-5 py-8" : "min-h-[320px] px-6 py-12"
      }`}
    >
      <span className="flex size-12 items-center justify-center rounded-2xl border border-rose/20 bg-rose/10 text-rose">
        <CloudOff className="size-5" />
      </span>
      <div>
        <p className="text-sm font-semibold text-ice">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-mist/65">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring mt-1 inline-flex items-center gap-2 rounded-xl border border-cyan/25 bg-cyan/10 px-3.5 py-2 text-xs font-medium text-cyan transition hover:bg-cyan/15"
        >
          <RefreshCw className="size-3.5" /> Try again
        </button>
      )}
    </div>
  );
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}
