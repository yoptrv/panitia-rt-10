/**
 * PageHeader — judul + subjudul + opsional trailing action.
 * Konsisten di semua halaman dalam app.
 */
export function PageHeader({ title, subtitle, trailing, eyebrow }) {
  return (
    <header className="flex items-start justify-between gap-3 flex-wrap mb-5 sm:mb-6">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500 mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-900">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-ink-500 max-w-2xl">{subtitle}</p>
        )}
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </header>
  );
}

/** Section — heading + body untuk sub-bagian di dalam halaman */
export function Section({ title, action, children, className = "" }) {
  return (
    <section className={`${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-3">
          {title && (
            <h2 className="text-base sm:text-lg font-semibold text-ink-800">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
