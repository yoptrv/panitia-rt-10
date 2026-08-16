/**
 * Skeleton — placeholder loading yang lembut, bukan spinner di tengah konten.
 */
export function Skeleton({ className = "", ...rest }) {
  return (
    <div
      className={`rounded-md bg-ink-200/60 animate-pulseSoft ${className}`}
      {...rest}
    />
  );
}

export function SkeletonText({ width = "w-full", className = "" }) {
  return <Skeleton className={`h-3 ${width} ${className}`} />;
}

export function SkeletonBlock({ className = "" }) {
  return <Skeleton className={`h-24 ${className}`} />;
}
