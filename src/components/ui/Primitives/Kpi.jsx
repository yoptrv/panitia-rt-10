/**
 * NumberBlock — angka besar untuk KPI, bukan card berisi icon+label+number.
 * Sesuai product register: density > decoration.
 */
export function NumberBlock({ label, value, sub, progress, tone = "neutral" }) {
  const valueColor = {
    neutral: "text-ink-900",
    brand: "text-brand-700",
    success: "text-emerald-700",
    warning: "text-amber-700",
    danger: "text-accent-700",
  }[tone] || "text-ink-900";

  return (
    <div className="surface p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold tabular-nums leading-none ${valueColor}`}>
        {value}
      </p>
      {sub && (
        <p className="mt-1.5 text-xs text-ink-500 break-words">{sub}</p>
      )}
      {typeof progress === "number" && (
        <div className="mt-3 h-1.5 bg-ink-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-600 transition-all duration-300 ease-out"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
}
