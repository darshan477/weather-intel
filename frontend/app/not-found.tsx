import Link from "next/link";
import { Compass, MoveLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="glass-strong w-full max-w-lg rounded-[28px] px-7 py-10 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan/60">404</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ice sm:text-3xl">
          This forecast drifted off the map
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-mist/60">
          The page you asked for does not exist. The weather is still out there.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/"
            className="focus-ring inline-flex items-center gap-2 rounded-xl border border-cyan/25 bg-cyan/10 px-4 py-2 text-xs font-medium text-cyan transition hover:bg-cyan/15"
          >
            <MoveLeft className="size-3.5" /> Back to the dashboard
          </Link>
          <Link
            href="/map"
            className="focus-ring inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-mist transition hover:text-ice"
          >
            <Compass className="size-3.5" /> Open the weather map
          </Link>
        </div>
      </div>
    </div>
  );
}
