export default function Loading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading weather intelligence…</span>
      <div className="skeleton h-[390px] rounded-[28px] sm:h-[430px]" aria-hidden="true" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div className="space-y-5">
          <div className="skeleton h-[170px] rounded-3xl" aria-hidden="true" />
          <div className="skeleton h-[330px] rounded-3xl" aria-hidden="true" />
          <div className="skeleton h-[420px] rounded-3xl" aria-hidden="true" />
        </div>
        <div className="space-y-5">
          <div className="skeleton h-[420px] rounded-3xl" aria-hidden="true" />
          <div className="skeleton h-[250px] rounded-3xl" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
