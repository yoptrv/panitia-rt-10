import React, { useCallback, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { db } from "@/lib/firebase/init";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy } from "firebase/firestore";
import { HiOutlineCalendar, HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineClock } from "react-icons/hi";
import { FaCheck } from "react-icons/fa";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, PageHeader, EmptyState, StatusBadge } from "@/components/ui/Primitives";

const isValidHHMM = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export default function RundownAcara() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ time: "", title: "", desc: "" });
  const [editingId, setEditingId] = useState(null);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetRow, setTargetRow] = useState(null);
  const isEditing = Boolean(editingId);

  useEffect(() => {
    const q = query(collection(db, "rundown"), orderBy("time", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const resetForm = useCallback(() => {
    setForm({ time: "", title: "", desc: "" });
    setEditingId(null);
  }, []);

  const onChangeField = (key, val) => setForm((s) => ({ ...s, [key]: val }));

  const upsertItem = async (e) => {
    e.preventDefault();
    const payload = {
      time: (form.time || "").trim(),
      title: (form.title || "").trim() || "Coming Soon",
      desc: (form.desc || "").trim() || "Detail menyusul.",
    };
    if (!isValidHHMM(payload.time)) {
      showToast("Jam harus format HH:MM (00–23:59).", "warn");
      return;
    }
    try {
      if (isEditing) {
        await updateDoc(doc(db, "rundown", editingId), payload);
        showToast("Rundown diperbarui.", "success");
      } else {
        await addDoc(collection(db, "rundown"), payload);
        showToast("Rundown ditambahkan.", "success");
      }
      resetForm();
    } catch (err) {
      showToast("Gagal simpan rundown: " + err.message, "error");
    }
  };

  const editItem = (id) => {
    const row = items.find((x) => x.id === id);
    if (!row) return;
    setEditingId(id);
    setForm({ time: row.time || "", title: row.title || "", desc: row.desc || "" });
  };

  const askDelete = (row) => { setTargetRow(row); setOpenConfirm(true); };
  const doDelete = async () => {
    if (!targetRow?.id) return;
    await deleteDoc(doc(db, "rundown", targetRow.id));
    if (editingId === targetRow.id) resetForm();
    setOpenConfirm(false);
    setTargetRow(null);
  };

  const upcoming = useMemo(() => {
    const now = new Date();
    const list = items
      .map((r) => {
        const [h, m] = (r.time || "00:00").split(":").map(Number);
        const d = new Date(); d.setHours(h, m, 0, 0);
        return { ...r, date: d };
      })
      .sort((a, b) => a.date - b.date);
    return list.find((r) => r.date.getTime() >= now.getTime()) || list[0] || null;
  }, [items]);

  return (
    <>
      <Head><title>Rundown · Panitia RT</title></Head>

      <div className="max-w-4xl mx-auto">
        <PageHeader
          eyebrow="Acara"
          title="Rundown Acara"
          subtitle="Susun jadwal lomba & acara 17 Agustusan. Acara dengan waktu paling dekat tampil di atas."
          trailing={
            <StatusBadge tone="brand" size="lg">
              <HiOutlineCalendar size={14} /> {items.length} acara
            </StatusBadge>
          }
        />

        {/* Upcoming highlight */}
        {upcoming && !loading && (
          <div className="surface p-4 sm:p-5 mb-6 bg-brand-50 border-brand-200">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
              Berikutnya
            </p>
            <div className="mt-1 flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-bold text-brand-800 tabular-nums">
                {upcoming.time}
              </span>
              <span className="text-base font-semibold text-ink-900">
                {upcoming.title}
              </span>
            </div>
            {upcoming.desc && (
              <p className="mt-1 text-sm text-ink-600">{upcoming.desc}</p>
            )}
          </div>
        )}

        {/* Form */}
        <div className="surface p-4 sm:p-5 mb-6">
          <form onSubmit={upsertItem} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-2">
              <Field
                label="Jam"
                type="time"
                value={form.time}
                onChange={(e) => onChangeField("time", e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-4">
              <Field
                label="Judul"
                placeholder="Contoh: Lomba Tarik Tambang"
                value={form.title}
                onChange={(e) => onChangeField("title", e.target.value)}
              />
            </div>
            <div className="sm:col-span-4">
              <Field
                label="Deskripsi"
                placeholder="Detail singkat (opsional)"
                value={form.desc}
                onChange={(e) => onChangeField("desc", e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 flex items-end gap-2">
              <Button
                type="submit"
                variant={isEditing ? "success" : "primary"}
                size="md"
                className="w-full"
                leftIcon={isEditing ? <FaCheck size={12} /> : <HiOutlinePlus size={14} />}
              >
                {isEditing ? "Update" : "Tambah"}
              </Button>
              {isEditing && (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={resetForm}
                >
                  Batal
                </Button>
              )}
            </div>
          </form>
        </div>

        {/* Timeline */}
        {loading ? (
          <EmptyState icon={<HiOutlineClock size={20} />} title="Memuat rundown…" />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<HiOutlineCalendar size={20} />}
            title="Belum ada rundown"
            description="Tambah acara pertama di form atas. Urutan otomatis berdasarkan jam."
          />
        ) : (
          <ol className="relative">
            {items.map((item, idx) => {
              const isLast = idx === items.length - 1;
              return (
                <li key={item.id} className="relative pl-9 sm:pl-12 pb-4">
                  {/* connector line */}
                  {!isLast && (
                    <span
                      className="absolute left-3.5 sm:left-5 top-7 bottom-0 w-px bg-ink-200"
                      aria-hidden
                    />
                  )}
                  {/* dot */}
                  <span
                    className={`absolute left-0 top-1 h-7 w-7 sm:h-9 sm:w-9 rounded-full grid place-items-center text-xs font-bold ${
                      isEditing
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-brand-100 text-brand-700"
                    }`}
                    aria-hidden
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="surface p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-bold tabular-nums text-ink-900">
                            {item.time}
                          </span>
                          <span className="font-semibold text-ink-900">{item.title}</span>
                        </div>
                        {item.desc && (
                          <p className="mt-0.5 text-sm text-ink-600">{item.desc}</p>
                        )}
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => editItem(item.id)}
                          leftIcon={<HiOutlinePencil size={12} />}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger-soft"
                          size="sm"
                          onClick={() => askDelete(item)}
                          leftIcon={<HiOutlineTrash size={12} />}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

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
      </div>
    </>
  );
}
