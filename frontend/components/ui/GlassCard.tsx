import { cn } from "@/lib/cn";

export function GlassCard({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "aside";
}) {
  return <Tag className={cn("glass relative overflow-hidden rounded-3xl", className)}>{children}</Tag>;
}

export function SectionHeading({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan/60">{eyebrow}</p>
        )}
        <h2 className="text-lg font-semibold tracking-tight text-ice sm:text-xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "cyan" | "violet" | "mint" | "amber" | "rose";
  className?: string;
}) {
  const tones = {
    neutral: "border-white/10 bg-white/[0.04] text-mist/70",
    cyan: "border-cyan/25 bg-cyan/10 text-cyan",
    violet: "border-violet/25 bg-violet/10 text-violet",
    mint: "border-mint/25 bg-mint/10 text-mint",
    amber: "border-amber/25 bg-amber/10 text-amber",
    rose: "border-rose/25 bg-rose/10 text-rose",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function LiveDot({ tone = "mint" }: { tone?: "mint" | "amber" | "rose" }) {
  const colors = { mint: "bg-mint", amber: "bg-amber", rose: "bg-rose" };
  return (
    <span className="relative flex size-2">
      <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60", colors[tone])} />
      <span className={cn("relative inline-flex size-2 rounded-full", colors[tone])} />
    </span>
  );
}
