/**
 * Button — single source of truth untuk semua tombol.
 * Variant: primary | secondary | ghost | danger | danger-soft | success
 * Size: sm | md | lg
 */
const base =
  "inline-flex items-center justify-center gap-1.5 font-semibold rounded-lg " +
  "transition-colors duration-150 ease-out " +
  "disabled:opacity-50 disabled:cursor-not-allowed " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-50 " +
  "active:scale-[0.98]";

const sizes = {
  sm: "h-8 px-2.5 text-xs",
  md: "h-10 px-3.5 text-sm",
  lg: "h-12 px-5 text-sm sm:text-base",
};

const variants = {
  primary: "bg-brand-700 text-white hover:bg-brand-800",
  secondary: "bg-ink-50 text-ink-900 border border-ink-200 hover:bg-ink-100",
  ghost: "text-ink-700 hover:bg-ink-100",
  danger: "bg-accent-600 text-white hover:bg-accent-700",
  "danger-soft":
    "bg-accent-50 text-accent-700 border border-accent-200 hover:bg-accent-100",
  success: "bg-emerald-600 text-white hover:bg-emerald-700",
  warning: "bg-amber-500 text-white hover:bg-amber-600",
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className = "",
  children,
  loading = false,
  disabled,
  leftIcon,
  ...rest
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading ? (
        <span
          className="h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent animate-spin"
          aria-hidden
        />
      ) : leftIcon ? (
        <span className="grid place-items-center" aria-hidden>{leftIcon}</span>
      ) : null}
      {children}
    </button>
  );
}

/** IconButton — tombol bulat kecil untuk aksi inline (edit, hapus, dll) */
export function IconButton({
  variant = "ghost",
  size = "md",
  className = "",
  children,
  ...rest
}) {
  const dim = { sm: "h-7 w-7", md: "h-9 w-9", lg: "h-10 w-10" }[size];
  return (
    <button
      type="button"
      className={`${base} ${dim} ${variants[variant]} !p-0 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
