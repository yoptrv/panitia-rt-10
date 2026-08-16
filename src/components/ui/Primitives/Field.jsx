import { forwardRef, useId, useState } from "react";
import { IoEyeOutline, IoEyeOffOutline } from "react-icons/io5";

/**
 * Field — label + input + optional hint + optional show/hide untuk password.
 * Pakai ini untuk semua form input. Placeholder ≠ label.
 */
const fieldBase =
  "w-full rounded-lg border border-ink-200 bg-white px-3 text-ink-900 " +
  "placeholder:text-ink-400 " +
  "focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 " +
  "disabled:bg-ink-50 disabled:text-ink-500 disabled:cursor-not-allowed " +
  "transition-colors duration-150";

const sizes = {
  sm: "h-9 text-sm",
  md: "h-11 text-sm sm:text-base",
  lg: "h-12 text-base",
};

export const Field = forwardRef(function Field(
  {
    label,
    hint,
    error,
    type = "text",
    as = "input",
    size = "md",
    className = "",
    id: idProp,
    optional = false,
    rightSlot,
    children,
    ...rest
  },
  ref
) {
  const autoId = useId();
  const id = idProp || autoId;
  const [showPw, setShowPw] = useState(false);
  const isPassword = type === "password";
  const finalType = isPassword && showPw ? "text" : type;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const commonClassName = `${fieldBase} ${sizes[size]} ${
    isPassword || rightSlot ? "pr-10" : ""
  } ${error ? "border-accent-500 focus:border-accent-500 focus:ring-accent-500/20" : ""} ${className}`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="flex items-center justify-between text-xs font-medium text-ink-700"
        >
          <span>{label}</span>
          {optional && (
            <span className="text-[10px] uppercase tracking-wide text-ink-400">
              Opsional
            </span>
          )}
        </label>
      )}
      <div className="relative">
        {as === "select" ? (
          <select
            ref={ref}
            id={id}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={commonClassName}
            {...rest}
          >
            {children}
          </select>
        ) : (
          <input
            ref={ref}
            id={id}
            type={finalType}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={commonClassName}
            {...rest}
          />
        )}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="absolute right-2 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded text-ink-500 hover:bg-ink-100"
            aria-label={showPw ? "Sembunyikan" : "Tampilkan"}
            tabIndex={-1}
          >
            {showPw ? <IoEyeOffOutline size={16} /> : <IoEyeOutline size={16} />}
          </button>
        )}
        {!isPassword && rightSlot && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            {rightSlot}
          </div>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs text-accent-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

/** Textarea wrapper, sama style dengan Field */
export const Textarea = forwardRef(function Textarea(
  { label, hint, error, className = "", id: idProp, ...rest },
  ref
) {
  const autoId = useId();
  const id = idProp || autoId;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-ink-700">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        className={`${fieldBase} min-h-[80px] py-2.5 ${className} ${
          error ? "border-accent-500 focus:border-accent-500 focus:ring-accent-500/20" : ""
        }`}
        aria-invalid={Boolean(error) || undefined}
        {...rest}
      />
      {error ? (
        <p className="text-xs text-accent-700">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
});
