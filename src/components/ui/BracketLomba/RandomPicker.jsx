import { useEffect, useMemo, useState } from "react";
import { FaDice, FaTimes } from "react-icons/fa";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { shuffle } from "./utils/matchUtils";
import { Field, Button, EmptyState } from "@/components/ui/Primitives";
import { getKelasCounts, getKelasTabs, matchesKelasFilter } from "./utils/kelas";

const KELAS_TABS = getKelasTabs();

export default function RandomPicker({ open, pool = [], excludeIds = [], onConfirm, onClose }) {
  const { showToast } = useToast();
  const [kelasFilter, setKelasFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [count, setCount] = useState("all");

  useEffect(() => {
    if (open) {
      setKelasFilter("all");
      setSearch("");
      setCount("all");
    }
  }, [open, pool.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const excludeSet = useMemo(() => new Set(excludeIds), [excludeIds]);

  const counts = useMemo(() => {
    return getKelasCounts(pool.filter((p) => !excludeSet.has(p.id)));
  }, [pool, excludeSet]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pool.filter((p) => {
      if (excludeSet.has(p.id)) return false;
      const matchKelas = matchesKelasFilter(p.kelas, kelasFilter);
      const matchSearch = !q || (p.nama || "").toLowerCase().includes(q);
      return matchKelas && matchSearch;
    });
  }, [pool, kelasFilter, search, excludeSet]);

  const maxCount = filtered.length;
  const resolvedCount = count === "all" ? maxCount : Number(count) || 0;

  const handleGenerate = () => {
    if (maxCount === 0) { showToast("Tidak ada peserta di filter ini.", "warn"); return; }
    if (resolvedCount < 2) { showToast("Minimal 2 peserta untuk lomba.", "warn"); return; }
    if (resolvedCount > maxCount) { showToast(`Maksimal ${maxCount} peserta untuk filter ini.`, "warn"); return; }
    onConfirm?.(shuffle(filtered).slice(0, resolvedCount).map((p) => p.id));
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[998] flex items-center justify-center p-3 animate-fadeIn"
      aria-modal="true"
      role="dialog"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-ink-900/50" />
      <div
        className="relative bg-white w-full max-w-md rounded-xl shadow-pop p-4 sm:p-5 max-h-[90vh] overflow-y-auto animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base sm:text-lg font-semibold text-ink-900 flex items-center gap-2">
            <FaDice className="text-brand-700" /> Generate Peserta Acak
          </h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700" aria-label="Tutup">
            <FaTimes />
          </button>
        </div>

        <p className="text-xs text-ink-500 mb-3">
          Pilih peserta acak dari pool. Peserta yang sudah dipakai di lomba lain akan dilewati.
        </p>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {KELAS_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setKelasFilter(t.key)}
              className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium border transition-colors ${
                kelasFilter === t.key
                  ? "bg-brand-700 text-white border-brand-700"
                  : "bg-white text-ink-700 border-ink-200 hover:bg-ink-50"
              }`}
            >
              {t.label} <span className="opacity-70">({counts[t.key] || 0})</span>
            </button>
          ))}
        </div>

        <div className="mb-3">
          <Field
            placeholder="Cari nama peserta…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 mb-3">
          <label className="text-xs sm:text-sm text-ink-700 font-medium">Jumlah:</label>
          <select
            value={count}
            onChange={(e) => setCount(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="h-9 rounded-lg border border-ink-200 bg-white px-2 text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="all">Semua ({maxCount})</option>
            {Array.from({ length: Math.max(0, maxCount - 1) }, (_, idx) => idx + 2).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-ink-500">tersedia: {maxCount}</span>
        </div>

        <p className="text-[11px] text-ink-500 mb-1">Preview {Math.min(resolvedCount, maxCount)} peserta:</p>
        <div className="surface-muted p-2 max-h-32 overflow-y-auto">
          {maxCount === 0 ? (
            <EmptyState compact title="Tidak ada peserta di filter ini" />
          ) : (
            <ul className="flex flex-wrap gap-1">
              {shuffle(filtered).slice(0, Math.min(resolvedCount, maxCount)).map((p) => (
                <li key={p.id} className="text-[10px] sm:text-[11px] bg-white text-brand-800 px-2 py-0.5 rounded-full border border-brand-200">
                  {p.nama} <span className="text-ink-500">({p.kelas})</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2 pt-3 border-t border-ink-100">
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button
            variant="primary"
            onClick={handleGenerate}
            disabled={maxCount < 2 || resolvedCount < 2 || resolvedCount > maxCount}
            leftIcon={<FaDice size={12} />}
          >
            Generate
          </Button>
        </div>
      </div>
    </div>
  );
}
