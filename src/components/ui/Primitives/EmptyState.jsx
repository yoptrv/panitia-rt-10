/**
 * EmptyState — state kosong yang ngajarin, bukan cuma "nothing here".
 * Selalu ada hint konkret ke next action user.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center border border-dashed border-ink-200 rounded-xl bg-white ${
        compact ? "px-4 py-6" : "px-6 py-10"
      }`}
    >
      {icon && (
        <div
          className={`mb-3 grid place-items-center rounded-full bg-ink-50 text-ink-500 ${
            compact ? "h-9 w-9" : "h-12 w-12"
          }`}
          aria-hidden
        >
          {icon}
        </div>
      )}
      {title && (
        <p
          className={`font-semibold text-ink-800 ${compact ? "text-sm" : "text-base"}`}
        >
          {title}
        </p>
      )}
      {description && (
        <p className={`mt-1 text-ink-500 ${compact ? "text-xs" : "text-sm"} max-w-sm`}>
          {description}
        </p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
