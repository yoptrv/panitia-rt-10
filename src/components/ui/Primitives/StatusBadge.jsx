/**
 * StatusBadge — pill kecil untuk state (ongoing / finished / draft / juara).
 * Tone via prop. Bukan gradient text, bukan colored border-left, bukan glow.
 */
const tones = {
  neutral:  "bg-ink-100 text-ink-700",
  brand:    "bg-brand-100 text-brand-800",
  success:  "bg-emerald-100 text-emerald-800",
  warning:  "bg-amber-100 text-amber-800",
  danger:   "bg-accent-100 text-accent-800",
  info:     "bg-sky-100 text-sky-800",
  purple:   "bg-violet-100 text-violet-800",
};

const sizes = {
  sm: "text-[10px] px-1.5 py-0.5",
  md: "text-[11px] px-2 py-0.5",
  lg: "text-xs px-2.5 py-1",
};

export function StatusBadge({ tone = "neutral", size = "md", className = "", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold ${tones[tone] || tones.neutral} ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
}
