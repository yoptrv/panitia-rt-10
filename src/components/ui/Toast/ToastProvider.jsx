"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { IoCheckmarkCircle, IoCloseCircle, IoInformationCircle, IoWarning } from "react-icons/io5";

const ToastContext = createContext(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  return ctx;
}

const ICON_FOR = {
  success: IoCheckmarkCircle,
  error: IoCloseCircle,
  warn: IoWarning,
  info: IoInformationCircle,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info", duration = 3200) => {
      const id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((list) => [...list, { id, message, type, duration }]);
      return id;
    },
    []
  );

  const value = { showToast, dismiss };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

function ToastViewport({ toasts, dismiss }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed z-[10000] top-3 left-1/2 -translate-x-1/2 w-[92%] max-w-sm flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  );
}

const TONE = {
  success: "bg-emerald-700",
  error:   "bg-accent-700",
  info:    "bg-ink-900",
  warn:    "bg-amber-500",
};

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast.duration) return;
    const tm = setTimeout(onDismiss, toast.duration);
    return () => clearTimeout(tm);
  }, [toast.duration, onDismiss]);

  const Icon = ICON_FOR[toast.type] || IoInformationCircle;
  const tone = TONE[toast.type] || TONE.info;

  return (
    <div
      role="status"
      className={`pointer-events-auto rounded-xl shadow-pop text-white pl-3 pr-2 py-2.5 text-sm flex items-center gap-2.5 animate-slideDown ${tone}`}
    >
      <Icon size={18} className="shrink-0" aria-hidden />
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button
        onClick={onDismiss}
        className="grid h-7 w-7 place-items-center rounded text-white/80 hover:text-white hover:bg-white/10"
        aria-label="Tutup notifikasi"
      >
        ×
      </button>
    </div>
  );
}
