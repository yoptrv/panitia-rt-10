import { useEffect, useMemo, useState } from "react";
import { db, storage } from "@/lib/firebase/init";
import ConfirmModal from "@/components/common/ConfirmModal";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { FaTrashAlt } from "react-icons/fa";
import Head from "next/head";

export default function DaftarHadiah() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    nama: "",
    stok: "",
    harga: "",
    file: null,
  });
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState("");

  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetRow, setTargetRow] = useState(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "hadiah"), (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort(
        (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
      setItems(rows);
    });
    return () => unsub();
  }, []);

  const rupiah = useMemo(
    () => (n) =>
      (Number(n) || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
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
    if (!form.nama || !form.stok || !form.harga) return;

    setUploading(true);
    let receiptUrl = "";
    let receiptPath = "";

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
        receiptUrl,
        receiptPath,
        createdAt: serverTimestamp(),
      });

      resetForm();
    } catch (err) {
      alert("Gagal simpan hadiah: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const askDelete = (row) => {
    setTargetRow(row);
    setOpenConfirm(true);
  };

  const doDelete = async () => {
    if (!targetRow) return;
    try {
      await deleteDoc(doc(db, "hadiah", targetRow.id));
      if (targetRow.receiptPath) {
        try {
          await deleteObject(storageRef(storage, targetRow.receiptPath));
        } catch {}
      }
    } catch (err) {
      alert("Gagal hapus: " + err.message);
    } finally {
      setOpenConfirm(false);
      setTargetRow(null);
    }
  };

  const totalNilai = items.reduce(
    (sum, it) => sum + (Number(it.harga) || 0) * (Number(it.stok) || 0),
    0
  );

  return (
     <>
      <Head>
        <title>Hadiah | Panitia RT</title>
        <meta name="description" content="Kelola data peserta lomba 17 Agustusan" />
      </Head>

    <div className="bg-blue-100 p-3 sm:p-6 rounded-2xl shadow-lg max-w-screen-lg mx-auto w-full overflow-x-hidden pb-[calc(env(safe-area-inset-bottom)+8px)]">
      {/* Header */}
      <header className="mb-4 sm:mb-6 flex items-start sm:items-center justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight">
            Daftar Hadiah
          </h2>
          <p className="text-xs sm:text-sm text-blue-900/70">
            Input hadiah • stok • harga • struk (opsional)
          </p>
        </div>
        <span className="hidden sm:inline-block text-[11px] sm:text-xs bg-blue-600 text-white px-3 py-1 rounded-full">
          #PanitiaRT10
        </span>
      </header>

      {/* FORM — mobile-first */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm mb-4 sm:mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 sm:gap-3">
          <input
            type="text"
            placeholder="Nama hadiah"
            value={form.nama}
            onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))}
            className="border border-blue-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
            aria-label="Nama hadiah"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Stok"
            value={form.stok}
            onChange={(e) => setForm((s) => ({ ...s, stok: e.target.value }))}
            className="border border-blue-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
            aria-label="Stok"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Harga (Rp)"
            value={form.harga}
            onChange={(e) => setForm((s) => ({ ...s, harga: e.target.value }))}
            className="border border-blue-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
            aria-label="Harga"
          />

          {/* File input — stack di mobile */}
          <label className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="whitespace-nowrap font-semibold text-blue-900">
              Struk (jpg/png)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="block text-xs"
              aria-label="Upload struk"
            />
          </label>

          <div className="flex gap-2 md:justify-end">
            <button
              type="submit"
              disabled={uploading}
              className={`w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold active:scale-[0.99] ${
                uploading ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              {uploading ? "Menyimpan..." : "Tambah"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="hidden md:inline-block bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg text-sm"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Preview struk */}
        {preview && (
          <div className="mt-3">
            <p className="text-[11px] sm:text-xs text-blue-900/70 mb-1">
              Preview Struk:
            </p>
            <img
              src={preview}
              alt="preview"
              className="h-24 sm:h-28 rounded border border-blue-200 object-contain"
            />
          </div>
        )}
      </form>

      {/* LIST MOBILE (cards) */}
      <div className="sm:hidden space-y-2 mb-4">
        {items.length === 0 ? (
          <div className="text-xs text-blue-900/60 border border-dashed border-blue-200 rounded-xl p-4 text-center bg-white">
            Belum ada hadiah. Tambah dulu di atas 👆
          </div>
        ) : (
          items.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-blue-200 bg-white p-3 flex items-start justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {row.receiptUrl ? (
                  <a
                    href={row.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0"
                  >
                    <img
                      src={row.receiptUrl}
                      alt={row.nama}
                      className="w-14 h-14 rounded object-cover border border-blue-200"
                    />
                  </a>
                ) : (
                  <div className="w-14 h-14 rounded border border-dashed border-blue-200 grid place-content-center text-[10px] text-blue-900/50 shrink-0">
                    No Struk
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">
                    {row.nama}
                  </div>
                  <div className="text-xs text-blue-900/70">
                    Stok {row.stok} • {rupiah(row.harga)}
                  </div>
                </div>
              </div>

              <button
                onClick={() => askDelete(row)}
                className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-xs active:scale-[0.98] shrink-0"
                title="Hapus"
                aria-label={`Hapus ${row.nama ?? "hadiah"}`}
              >
                <FaTrashAlt />
                Hapus
              </button>
            </div>
          ))
        )}
      </div>

      {/* TABEL DESKTOP/TABLET */}
      <div className="hidden sm:block overflow-x-auto rounded-xl border border-blue-200 bg-white shadow-sm [-webkit-overflow-scrolling:touch]">
        <table className="min-w-[720px] w-full table-fixed">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gray-100/70 text-sm">
              <th className="w-2/6 px-4 py-2 text-left">Nama</th>
              <th className="w-1/6 px-4 py-2 text-left">Stok</th>
              <th className="w-2/6 px-4 py-2 text-left">Harga</th>
              <th className="w-1/6 px-4 py-2 text-left">Struk</th>
              <th className="w-1/6 px-4 py-2 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                  Belum ada hadiah. Tambah dulu di atas 👆
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-4 py-2 break-words">{row.nama}</td>
                  <td className="px-4 py-2">{row.stok}</td>
                  <td className="px-4 py-2">{rupiah(row.harga)}</td>
                  <td className="px-4 py-2">
                    {row.receiptUrl ? (
                      <a
                        href={row.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline"
                      >
                        Lihat
                      </a>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => askDelete(row)}
                      className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-xs"
                      title="Hapus"
                      aria-label={`Hapus ${row.nama ?? "hadiah"}`}
                    >
                      <FaTrashAlt />
                      Hapus
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Ringkasan */}
      <div className="mt-4 text-xs sm:text-sm text-blue-900/80">
        Total item: <b>{items.length}</b> • Total nilai:{" "}
        <b>{rupiah(totalNilai)}</b>
      </div>

      {/* Modal konfirmasi */}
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
