import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, EmptyState, StatusBadge } from "@/components/ui/Primitives";
import { HiOutlineCheck, HiOutlineX } from "react-icons/hi";
import { getKelasCounts, getKelasTabs, matchesKelasFilter } from "./utils/kelas";

const KELAS_TABS = getKelasTabs();

export default function PesertaSelector({
  pesertaList, selectedIds = [], onConfirm, onCancel,
}) {
  const { showToast } = useToast();
  const [kelasFilter, setKelasFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState(() => new Set(selectedIds || []));

  const counts = useMemo(() => {
    return getKelasCounts(pesertaList);
  }, [pesertaList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pesertaList.filter((p) => {
      const matchKelas = matchesKelasFilter(p.kelas, kelasFilter);
      const matchSearch = !q || (p.nama || "").toLowerCase().includes(q);
      return matchKelas && matchSearch;
    });
  }, [pesertaList, kelasFilter, search]);

  const toggle = (id) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setPicked((prev) => {
      const next = new Set(prev);
      filtered.forEach((p) => next.add(p.id));
      return next;
    });
  };
  const clearVisible = () => {
    setPicked((prev) => {
      const next = new Set(prev);
      filtered.forEach((p) => next.delete(p.id));
      return next;
    });
  };

  const handleConfirm = () => {
    if (picked.size < 2) {
      showToast("Pilih minimal 2 peserta untuk lomba.", "warn");
      return;
    }
    onConfirm(Array.from(picked));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="font-semibold text-ink-900">Pilih Peserta (yang hadir)</h3>
        <StatusBadge tone="brand" size="lg">Dipilih: {picked.size}</StatusBadge>
      </div>

      {/* Tabs kelas */}
      <div className="flex flex-wrap gap-1.5">
        {KELAS_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setKelasFilter(t.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              kelasFilter === t.key
                ? "bg-brand-700 text-white border-brand-700"
                : "bg-white text-ink-700 border-ink-200 hover:bg-ink-50"
            }`}
          >
            {t.label}{" "}
            <span className="opacity-70">({counts[t.key] || 0})</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <Field
        placeholder="Cari nama peserta…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Quick actions */}
      {/* Quick actions */}
      <div className="flex items-center gap-2 text-xs">
        <button
          onClick={selectAllVisible}
          className="inline-flex items-center gap-1.5 rounded-md border border-brand-200  px-2.5 py-1.5 font-medium text-brand-700 transition-colors hover:bg-brand-100 hover:border-brand-300"
        >
          <HiOutlineCheck size={13} />
          Pilih semua (yang tampil)
        </button>

        <button
          onClick={clearVisible}
          className="inline-flex items-center gap-1.5 rounded-md border border-accent-200 px-2.5 py-1.5 font-medium text-accent-600 transition-colors hover:bg-accent-100 hover:border-accent-300"
        >
          <HiOutlineX size={13} />
          Bersihkan (yang tampil)
        </button>
      </div>

      {/* List peserta */}
      <div className="max-h-72 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <EmptyState
            compact
            title={pesertaList.length === 0 ? "Belum ada peserta hadir" : "Tidak ada peserta di filter ini"}
            description={pesertaList.length === 0 ? "Tandai peserta hadir dulu di menu Absen." : undefined}
          />
        ) : (
          <ul className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-1.5">
            {filtered.map((p) => {
              const isPicked = picked.has(p.id);
              return (
                <li key={p.id}>
                  <label
                    className={`flex items-center gap-2 border rounded-lg px-2.5 py-2 text-xs sm:text-sm cursor-pointer transition-colors ${
                      isPicked
                        ? "bg-brand-50 border-brand-300"
                        : "bg-white border-ink-200 hover:bg-ink-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isPicked}
                      onChange={() => toggle(p.id)}
                      className="accent-brand-700"
                    />
                    <span className="truncate flex-1">
                      {p.nama}{" "}
                      <span className="text-ink-500 text-[10px]">({p.kelas})</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Action footer */}
      <div className="flex justify-end gap-2 pt-3 border-t border-ink-100">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Batal
          </Button>
        )}
        <Button
          variant="primary"
          onClick={handleConfirm}
          disabled={picked.size < 2}
        >
          Lanjut ke Pembuatan ({picked.size})
        </Button>
      </div>
    </div>
  );
}
