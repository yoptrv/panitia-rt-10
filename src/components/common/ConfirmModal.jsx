import { useEffect } from "react";

export default function ConfirmModal({
  open,
  title = "Konfirmasi",
  description = "Yakin?",
  confirmText = "Ya",
  cancelText = "Batal",
  onConfirm,
  onClose,
  danger = false, // true = tombol confirm merah
}) {
  // Tutup pakai ESC
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center"
      aria-modal="true"
      role="dialog"
      onClick={onClose} // klik backdrop = close
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Dialog */}
      <div
        className="relative bg-white w-[92%] max-w-sm rounded-2xl shadow-xl p-5 animate-[fadeIn_.15s_ease]"
        onClick={(e) => e.stopPropagation()} // biar klik isi nggak nutup
      >
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-4">{description}</p>

        <div className="flex justify-end gap-2">
          <button
            className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800"
            onClick={onClose}
          >
            {cancelText}
          </button>
          <button
            className={`px-4 py-2 rounded-lg text-white ${
              danger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
