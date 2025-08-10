import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { db } from "@/lib/firebase/init";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
} from "firebase/firestore";
import ConfirmModal from "@/components/common/ConfirmModal";

const isValidHHMM = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export default function RundownAcara() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({ time: "", title: "", desc: "" });
  const [editingId, setEditingId] = useState(null);
  const isEditing = Boolean(editingId);

  // modal hapus
  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetRow, setTargetRow] = useState(null);

  useEffect(() => {
    const q = query(collection(db, "rundown"), orderBy("time", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const resetForm = () => {
    setForm({ time: "", title: "", desc: "" });
    setEditingId(null);
  };

  const onChangeField = (key, val) => {
    setForm((s) => ({ ...s, [key]: val }));
  };

  const upsertItem = async (e) => {
    e.preventDefault();
    const payload = {
      time: (form.time || "").trim(),
      title: (form.title || "").trim() || "Coming Soon",
      desc: (form.desc || "").trim() || "Detail menyusul.",
    };
    if (!isValidHHMM(payload.time)) {
      alert("Jam harus format HH:MM (00–23:59)");
      return;
    }

    if (isEditing) {
      await updateDoc(doc(db, "rundown", editingId), payload);
    } else {
      await addDoc(collection(db, "rundown"), payload);
    }
    resetForm();
  };

  const editItem = (id) => {
    const row = items.find((x) => x.id === id);
    if (!row) return;
    setEditingId(id);
    setForm({
      time: row.time || "",
      title: row.title || "",
      desc: row.desc || "",
    });
  };

  const askDelete = (row) => {
    setTargetRow(row);
    setOpenConfirm(true);
  };

  const doDelete = async () => {
    if (!targetRow?.id) return;
    await deleteDoc(doc(db, "rundown", targetRow.id));
    if (editingId === targetRow.id) resetForm();
    setOpenConfirm(false);
    setTargetRow(null);
  };

  const timeline = useMemo(() => items, [items]);

  return (
    <>
      <Head>
        <title>Rundown | Panitia RT</title>
        <meta name="description" content="Rundown acara RT 10" />
      </Head>

      <div className="bg-blue-100 p-4 sm:p-6 md:p-8 rounded-2xl shadow-lg">
        {/* Header */}
        <header className="mb-4 sm:mb-6 flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight">
              Rundown Acara
            </h2>
            <p className="text-xs sm:text-sm text-blue-800/80">
              RT 10 Independence Day — fun, fair, full send.
            </p>
          </div>
          <span className="hidden sm:inline-block text-[11px] sm:text-xs bg-blue-600 text-white px-3 py-1 rounded-full whitespace-nowrap">
            Karang Taruna RT 10
          </span>
        </header>

        {/* Form */}
        <form
          onSubmit={upsertItem}
          className="mb-4 sm:mb-6 grid grid-cols-1 md:grid-cols-6 gap-2 sm:gap-3"
        >
          <input
            type="time"
            value={form.time}
            onChange={(e) => onChangeField("time", e.target.value)}
            required
            className="border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm md:col-span-1"
          />
          <input
            type="text"
            placeholder="Judul acara"
            value={form.title}
            onChange={(e) => onChangeField("title", e.target.value)}
            className="border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm md:col-span-2"
          />
          <input
            type="text"
            placeholder="Deskripsi singkat"
            value={form.desc}
            onChange={(e) => onChangeField("desc", e.target.value)}
            className="border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm md:col-span-2"
          />
          <div className="flex gap-2 md:justify-end md:col-span-1">
            <button
              type="submit"
              className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              {isEditing ? "Update" : "Tambah"}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={resetForm}
                className="w-full md:w-auto bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2.5 rounded-xl text-sm"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        {/* Timeline */}
        <ol className="relative border-s-2 border-blue-300/60 ps-3 sm:ps-5 md:ps-6">
          {loading ? (
            <li className="text-sm text-blue-900/70">Memuat rundown…</li>
          ) : timeline.length === 0 ? (
            <li className="text-sm text-blue-900/70">
              Belum ada rundown. Tambah di form di atas.
            </li>
          ) : (
            timeline.map((item) => (
              <li key={item.id} className="mb-4 sm:mb-5 ms-1 relative">
                <span
                  className="absolute -start-[9px] sm:-start-[10px] mt-1.5 h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full bg-white ring-4 ring-blue-200"
                  aria-hidden
                />
                <div className="flex flex-col md:flex-row md:items-center md:gap-4 min-w-0">
                  <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold bg-white text-blue-900 border border-blue-200 px-2.5 sm:px-3 py-1 rounded-full shadow-sm mb-2 md:mb-0 w-max">
                    {item.time}
                  </span>
                  <div className="w-full bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow">
                    <div className="min-w-0">
                      <h3 className="font-bold text-blue-900 leading-tight text-sm sm:text-base truncate">
                        {item.title}
                      </h3>
                      <p className="text-[12px] sm:text-sm text-blue-800/80 break-words">
                        {item.desc}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => editItem(item.id)}
                          className="text-[11px] sm:text-xs px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => askDelete(item)}
                          className="text-[11px] sm:text-xs px-2 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))
          )}
        </ol>

        {/* Footer note */}
        <div className="mt-5 sm:mt-6 text-[11px] sm:text-xs text-blue-900/70">
          *Waktu fleksibel ±10 menit. Keep vibes positive, no drama, all fun. ✌️
        </div>
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        open={openConfirm}
        title="Hapus Rundown"
        description={`Hapus "${targetRow?.title || ""}" dari daftar?`}
        confirmText="Ya, hapus"
        cancelText="Batal"
        danger
        onConfirm={doDelete}
        onClose={() => setOpenConfirm(false)}
      />
    </>
  );
}
