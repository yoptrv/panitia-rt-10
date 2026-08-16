import { useEffect, useMemo, useState } from "react";
import { db, storage } from "@/lib/firebase/init";
import ConfirmModal from "@/components/common/ConfirmModal";
import {
  collection, addDoc, deleteDoc, doc, onSnapshot, serverTimestamp,
} from "firebase/firestore";
import {
  ref as storageRef, uploadBytes, getDownloadURL, deleteObject,
} from "firebase/storage";
import { FaTrashAlt } from "react-icons/fa";
import { HiOutlineGift, HiOutlinePlus, HiOutlineDocumentText } from "react-icons/hi";
import Head from "next/head";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, PageHeader, Section, EmptyState, StatusBadge } from "@/components/ui/Primitives";

export default function DaftarHadiah() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ nama: "", stok: "", harga: "", file: null });
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState("");
  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetRow, setTargetRow] = useState(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "hadiah"), (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setItems(rows);
    });
    return () => unsub();
  }, []);

  const rupiah = useMemo(
    () => (n) => (Number(n) || 0).toLocaleString("id-ID", {
      style: "currency", currency: "IDR", maximumFractionDigits: 0,
    }),
    []
  );

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    setForm((s) => ({ ...s, file: f || null }));
    setPreview(f ? URL.createObjectURL(f) : "");
  };

  const resetForm = () => {
    setForm({ nama: "", stok: "", harga: "", file: null });
    setPreview("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama || !form.stok || !form.harga) {
      showToast("Lengkapi nama, stok, dan harga.", "warn");
      return;
    }
    setUploading(true);
    let receiptUrl = "", receiptPath = "";
    try {
      if (form.file) {
        const path = `hadiah_receipts/${Date.now()}_${form.file.name}`;
        const ref = storageRef(storage, path);
        await uploadBytes(ref, form.file);
        receiptUrl = await getDownloadURL(ref);
        receiptPath = path;
      }
      await addDoc(collection(db, "hadiah"), {
        nama: form.nama.trim(),
        stok: Number(form.stok),
        harga: Number(form.harga),
        receiptUrl, receiptPath,
        createdAt: serverTimestamp(),
      });
      resetForm();
      showToast("Hadiah ditambahkan.", "success");
    } catch (err) {
      showToast("Gagal simpan hadiah: " + err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const askDelete = (row) => { setTargetRow(row); setOpenConfirm(true); };
  const doDelete = async () => {
    if (!targetRow) return;
    try {
      await deleteDoc(doc(db, "hadiah", targetRow.id));
      if (targetRow.receiptPath) {
        try { await deleteObject(storageRef(storage, targetRow.receiptPath)); } catch {}
      }
      showToast("Hadiah dihapus.", "success");
    } catch (err) {
      showToast("Gagal hapus: " + err.message, "error");
    } finally {
      setOpenConfirm(false);
      setTargetRow(null);
    }
  };

  const totalNilai = items.reduce(
    (sum, it) => sum + (Number(it.harga) || 0) * (Number(it.stok) || 0), 0
  );
  const totalStok = items.reduce((s, h) => s + (Number(h.stok) || 0), 0);

  return (
    <>
      <Head><title>Hadiah · Panitia RT</title></Head>

      <div className="max-w-5xl mx-auto">
        <PageHeader
          eyebrow="Hadiah"
          title="Daftar Hadiah"
          subtitle="Catat hadiah, stok, harga, dan struk pembelian (opsional)."
          trailing={
            <StatusBadge tone="brand" size="lg">
              <HiOutlineGift size={14} /> {items.length} item
            </StatusBadge>
          }
        />

        {/* Summary row */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Item</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-ink-900">{totalStok}</p>
          </div>
          <div className="surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Nilai</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-brand-700">{rupiah(totalNilai)}</p>
          </div>
        </div>

        {/* Form */}
        <div className="surface p-4 sm:p-5 mb-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <Field
                  label="Nama Hadiah"
                  placeholder="Contoh: Setrika"
                  value={form.nama}
                  onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Stok"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="0"
                  value={form.stok}
                  onChange={(e) => setForm((s) => ({ ...s, stok: e.target.value }))}
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <Field
                  label="Harga (Rp)"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="0"
                  value={form.harga}
                  onChange={(e) => setForm((s) => ({ ...s, harga: e.target.value }))}
                  required
                />
              </div>
              <div className="sm:col-span-3 flex items-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={uploading}
                  className="w-full"
                  leftIcon={<HiOutlinePlus size={16} />}
                >
                  Tambah
                </Button>
              </div>
            </div>

            {/* Struk upload */}
            <div className="flex items-center gap-3 flex-wrap">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-ink-700 hover:text-ink-900">
                <HiOutlineDocumentText size={16} />
                <span className="font-medium">Struk (opsional)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
              {form.file && (
                <StatusBadge tone="info" size="sm">{form.file.name}</StatusBadge>
              )}
            </div>

            {preview && (
              <div>
                <p className="text-[11px] text-ink-500 mb-1.5">Preview struk:</p>
                <img
                  src={preview}
                  alt="preview struk"
                  className="h-28 rounded-lg border border-ink-200 object-contain bg-white p-1"
                />
              </div>
            )}
          </form>
        </div>

        {/* List */}
        <Section title="Daftar Hadiah">
          {items.length === 0 ? (
            <EmptyState
              icon={<HiOutlineGift size={20} />}
              title="Belum ada hadiah"
              description="Tambah hadiah pertama di form atas. Struk boleh di-skip dulu."
            />
          ) : (
            <div className="surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-ink-50 text-ink-600 text-xs">
                    <tr>
                      <th className="text-left font-semibold px-4 py-2.5 w-2/6">Hadiah</th>
                      <th className="text-right font-semibold px-4 py-2.5 w-1/6">Stok</th>
                      <th className="text-right font-semibold px-4 py-2.5 w-2/6">Harga</th>
                      <th className="text-center font-semibold px-4 py-2.5 w-1/6">Struk</th>
                      <th className="text-right font-semibold px-4 py-2.5 w-1/6">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((row) => (
                      <tr key={row.id} className="border-t border-ink-100 hover:bg-ink-50/60">
                        <td className="px-4 py-2.5 font-medium text-ink-900 break-words">{row.nama}</td>
                        <td className="px-4 py-2.5 text-right text-ink-700 tabular-nums">{row.stok}</td>
                        <td className="px-4 py-2.5 text-right text-ink-900 font-semibold tabular-nums">{rupiah(row.harga)}</td>
                        <td className="px-4 py-2.5 text-center">
                          {row.receiptUrl ? (
                            <a
                              href={row.receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brand-700 hover:underline text-xs"
                            >
                              Lihat
                            </a>
                          ) : (
                            <span className="text-ink-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Button
                            variant="danger-soft"
                            size="sm"
                            onClick={() => askDelete(row)}
                            aria-label={`Hapus ${row.nama}`}
                            leftIcon={<FaTrashAlt size={11} />}
                          >
                            Hapus
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Section>

        <ConfirmModal
          open={openConfirm}
          title="Hapus Hadiah"
          description={`Hapus "${targetRow?.nama || ""}" dari daftar?`}
          confirmText="Ya, hapus"
          cancelText="Batal"
          danger
          onConfirm={doDelete}
          onClose={() => setOpenConfirm(false)}
        />
      </div>
    </>
  );
}
