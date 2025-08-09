// src/components/ui/DaftarHadiah.jsx
import { useEffect, useMemo, useState } from "react";
import { db, storage } from "@/lib/firebase/init";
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

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "hadiah"), (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // optional: sort terbaru dulu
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
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview("");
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
      // Upload struk kalau ada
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
        receiptUrl: receiptUrl || "",
        receiptPath: receiptPath || "",
        createdAt: serverTimestamp(),
      });

      resetForm();
    } catch (err) {
      alert("Gagal simpan hadiah: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = confirm(`Hapus hadiah "${row.nama}"?`);
    if (!ok) return;

    try {
      // hapus doc
      await deleteDoc(doc(db, "hadiah", row.id));
      // hapus file kalau ada
      if (row.receiptPath) {
        try {
          await deleteObject(storageRef(storage, row.receiptPath));
        } catch {
          // cuek kalau gagal hapus file; mungkin udah kehapus manual
        }
      }
    } catch (err) {
      alert("Gagal hapus: " + err.message);
    }
  };

  return (
    <div className="bg-blue-100 p-6 rounded-2xl shadow-lg">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Daftar Hadiah
          </h2>
          <p className="text-sm text-blue-900/70">
            Input hadiah | stok | harga | struk (opsional)
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs bg-blue-600 text-white px-3 py-1 rounded-full">
          #PanitiaRT10
        </span>
      </header>

      {/* FORM */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-blue-200 rounded-xl p-4 shadow-sm mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Nama hadiah"
            value={form.nama}
            onChange={(e) => setForm((s) => ({ ...s, nama: e.target.value }))}
            className="border border-blue-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
          />
          <input
            type="number"
            min={0}
            placeholder="Stok"
            value={form.stok}
            onChange={(e) => setForm((s) => ({ ...s, stok: e.target.value }))}
            className="border border-blue-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
          />
          <input
            type="number"
            min={0}
            placeholder="Harga (Rp)"
            value={form.harga}
            onChange={(e) => setForm((s) => ({ ...s, harga: e.target.value }))}
            className="border border-blue-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
          />
          <label className="flex items-center gap-2 text-sm">
            <span className="whitespace-nowrap font-semibold text-blue-900">
              Struk (jpg/png)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="block text-xs"
            />
          </label>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={uploading}
              className={`w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition ${
                uploading ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              {uploading ? "Menyimpan..." : "Tambah"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="hidden md:inline-block bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg transition"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Preview struk */}
        {preview && (
          <div className="mt-3">
            <p className="text-xs text-blue-900/70 mb-1">Preview Struk:</p>
            <img
              src={preview}
              alt="preview"
              className="h-24 rounded border border-blue-200"
            />
          </div>
        )}
      </form>

      {/* TABEL */}
      <div className="bg-white border border-blue-200 rounded-xl overflow-hidden shadow-sm">
        <table className="w-full table-fixed">
          <thead>
            <tr className="bg-gray-100/70">
              <th className="w-2/6 px-4 py-2 text-left">Nama</th>
              <th className="w-1/6 px-4 py-2 text-left">Stok</th>
              <th className="w-2/6 px-4 py-2 text-left">Harga</th>
              <th className="w-1/6 px-4 py-2 text-left">Struk</th>
              <th className="w-1/6 px-4 py-2 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-4 py-2">{row.nama}</td>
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
                    onClick={() => handleDelete(row)}
                    className="bg-red-500 hover:bg-red-600 text-white p-2 rounded"
                    title="Hapus"
                  >
                    <FaTrashAlt />
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                  Belum ada hadiah. Tambah dulu di atas 👆
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Ringkasan */}
      <div className="mt-4 text-sm text-blue-900/80">
        Total item: <b>{items.length}</b> | Total nilai:{" "}
        <b>
          {rupiah(
            items.reduce(
              (sum, it) =>
                sum + (Number(it.harga) || 0) * (Number(it.stok) || 0),
              0
            )
          )}
        </b>
      </div>
    </div>
  );
}
