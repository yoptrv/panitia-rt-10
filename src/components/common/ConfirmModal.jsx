import { useEffect } from "react";
import { Button } from "@/components/ui/Primitives";

export default function ConfirmModal({
  open,
  title = "Konfirmasi",
  description = "Yakin?",
  confirmText = "Ya",
  cancelText = "Batal",
  onConfirm,
  onClose,
  danger = false,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 animate-fadeIn"
      aria-modal="true"
      role="dialog"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-ink-900/50" />
      <div
        className="relative bg-white w-full max-w-sm rounded-xl shadow-pop p-5 animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-semibold text-ink-900 mb-1.5">{title}</h3>
        <p className="text-sm text-ink-600 mb-5">{description}</p>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {cancelText}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
