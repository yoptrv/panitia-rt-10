import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase/init";
import { collection, addDoc, deleteDoc, doc, onSnapshot } from "firebase/firestore";
import { FaTrashAlt } from "react-icons/fa";
import { HiOutlineUsers, HiOutlinePlus } from "react-icons/hi";
import Head from "next/head";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, PageHeader, Section, EmptyState, StatusBadge } from "@/components/ui/Primitives";
import { getKelasGroup } from "@/components/ui/BracketLomba/utils/kelas";

function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const UMUR_OPTIONS = Array.from({ length: 100 }, (_, index) => index + 1);
const KELAS_OPTIONS = [
  ...Array.from({ length: 12 }, (_, index) => String(index + 1)),
  "kuliah/kerja",
  "ibu/bapak",
];

export default function ManajemenPeserta() {
  const { showToast } = useToast();
  const [peserta, setPeserta] = useState([]);
  const [form, setForm] = useState({ nama: "", umur: "", kelas: "" });
  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetId, setTargetId] = useState(null);
  const [bulkDeleteGroup, setBulkDeleteGroup] = useState(null);
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 250);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snapshot) => {
      setPeserta(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama || form.kelas === "") {
      showToast("Lengkapi nama dan kelas.", "warn");
      return;
    }
    try {
      await addDoc(collection(db, "peserta"), {
        nama: form.nama.trim(),
        umur: form.umur === "" ? null : Number(form.umur),
        kelas: form.kelas,
        hadir: false,
      });
      setForm({ nama: "", umur: "", kelas: "" });
      showToast("Peserta ditambahkan.", "success");
    } catch (err) {
      showToast("Gagal menambah peserta: " + err.message, "error");
    }
  };

  const askDelete = (id) => { setTargetId(id); setOpenConfirm(true); };
  const askBulkDelete = (groupKey) => {
    setBulkDeleteGroup(groupKey);
    setOpenConfirm(true);
  };
  const doDelete = async () => {
    try {
      if (targetId) {
        await deleteDoc(doc(db, "peserta", targetId));
        showToast("Peserta dihapus.", "success");
      } else if (bulkDeleteGroup) {
        const ids = peserta
          .filter((item) => getKelasGroup(item.kelas) === bulkDeleteGroup)
          .map((item) => item.id);
        await Promise.all(ids.map((id) => deleteDoc(doc(db, "peserta", id))));
        showToast("Semua peserta di grup ini dihapus.", "success");
      }
    } catch (err) {
      showToast("Gagal hapus: " + err.message, "error");
    } finally {
      setOpenConfirm(false);
      setTargetId(null);
      setBulkDeleteGroup(null);
    }
  };

  const filtered = useMemo(() => {
    const q = debouncedKeyword.trim().toLowerCase();
    if (!q) return peserta;
    return peserta.filter((p) => (p.nama || "").toLowerCase().includes(q));
  }, [peserta, debouncedKeyword]);

  const groups = useMemo(() => {
    const g = { k1to6: [], k7to9: [], k10to12: [], kuliah: [], ibubapak: [] };
    filtered.forEach((p) => {
      const group = getKelasGroup(p.kelas);
      if (group && g[group]) {
        g[group].push(p);
      }
    });
    return g;
  }, [filtered]);

  const groupMeta = [
    { key: "k1to6", label: "Kelas 1–6",   tone: "brand" },
    { key: "k7to9", label: "Kelas 7–9",   tone: "info" },
    { key: "k10to12", label: "Kelas 10–12", tone: "purple" },
    { key: "kuliah", label: "Kuliah/Kerja", tone: "success" },
    { key: "ibubapak", label: "Ibu/Bapak", tone: "neutral" },
  ];

  return (
    <>
      <Head>
        <title>Manajemen Peserta · Panitia RT</title>
        <meta name="description" content="Kelola data peserta lomba 17 Agustusan" />
      </Head>

      <div className="max-w-5xl mx-auto">
        <PageHeader
          eyebrow="Acara"
          title="Manajemen Peserta"
          subtitle="Tambah peserta lomba 17 Agustusan, kelompokkan per kelas."
          trailing={
            <StatusBadge tone="brand" size="lg">
              <HiOutlineUsers size={14} /> {peserta.length} terdaftar
            </StatusBadge>
          }
        />

        {/* Form input */}
        <div className="surface p-4 sm:p-5 mb-6">
          <form
            onSubmit={onSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <div className="sm:col-span-5">
              <Field
                label="Nama"
                placeholder="Nama peserta"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Field
                label="Umur"
                as="select"
                value={form.umur}
                optional
                onChange={(e) => setForm({ ...form, umur: e.target.value })}
              >
                <option value="">Default / opsional</option>
                {UMUR_OPTIONS.map((umur) => (
                  <option key={umur} value={umur}>{umur}</option>
                ))}
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field
                label="Kelas"
                as="select"
                value={form.kelas}
                onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                required
              >
                <option value="" disabled>Pilih kelas</option>
                {KELAS_OPTIONS.map((kelas) => (
                  <option key={kelas} value={kelas}>
                    {kelas === "kuliah/kerja" || kelas === "kuliah"
                      ? "Kuliah/Kerja"
                      : kelas === "ibu/bapak"
                        ? "Ibu/Bapak"
                        : `Kelas ${kelas}`}
                  </option>
                ))}
              </Field>
            </div>
            <div className="sm:col-span-3 flex items-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                leftIcon={<HiOutlinePlus size={16} />}
              >
                Tambah
              </Button>
            </div>
          </form>
        </div>

        {/* Search bar */}
        <div className="mb-4 flex items-center gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <Field
              placeholder="Cari nama peserta…"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <p className="text-xs text-ink-500">
            {debouncedKeyword
              ? `${filtered.length} hasil untuk “${debouncedKeyword}”`
              : `${peserta.length} total`}
          </p>
        </div>

        {/* Sections per group */}
        <div className="space-y-5">
          {groupMeta.map((g) => (
            <Section
              key={g.key}
              title={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    {g.label}
                    <StatusBadge tone={g.tone} size="sm">{groups[g.key].length}</StatusBadge>
                  </span>
                  <Button
                    variant="danger-soft"
                    size="sm"
                    onClick={() => askBulkDelete(g.key)}
                    disabled={groups[g.key].length === 0}
                    leftIcon={<FaTrashAlt size={11} />}
                  >
                    Hapus semua
                  </Button>
                </div>
              }
            >
              <ParticipantList
                data={groups[g.key]}
                onDelete={askDelete}
              />
            </Section>
          ))}
        </div>

        <ConfirmModal
          open={openConfirm}
          title={bulkDeleteGroup ? "Hapus Semua Peserta" : "Hapus Peserta"}
          description={
            bulkDeleteGroup
              ? "Semua data peserta di grup ini akan dihapus permanen. Lanjutkan?"
              : "Data peserta akan dihapus permanen. Lanjutkan?"
          }
          confirmText={bulkDeleteGroup ? "Ya, hapus semua" : "Ya, hapus"}
          cancelText="Batal"
          danger
          onConfirm={doDelete}
          onClose={() => {
            setOpenConfirm(false);
            setTargetId(null);
            setBulkDeleteGroup(null);
          }}
        />
      </div>
    </>
  );
}

function ParticipantList({ data, onDelete }) {
  if (data.length === 0) {
    return (
      <EmptyState
        compact
        title="Tidak ada peserta"
        description="Belum ada peserta di kelompok ini."
      />
    );
  }
  return (
    <div className="surface overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-600 text-xs">
            <tr>
              <th className="text-left font-semibold px-4 py-2.5 w-1/2">Nama</th>
              <th className="text-left font-semibold px-4 py-2.5 w-1/6">Umur</th>
              <th className="text-left font-semibold px-4 py-2.5 w-1/6">Kelas</th>
              <th className="text-right font-semibold px-4 py-2.5 w-1/6">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr
                key={p.id}
                className="border-t border-ink-100 hover:bg-ink-50/60 transition-colors"
              >
                <td className="px-4 py-2.5 text-ink-900 break-words font-medium">
                  {p.nama}
                  {p.hadir && (
                    <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                      Hadir
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-ink-700 tabular-nums">{p.umur}</td>
                <td className="px-4 py-2.5 text-ink-700 tabular-nums">{p.kelas}</td>
                <td className="px-4 py-2.5 text-right">
                  <Button
                    variant="danger-soft"
                    size="sm"
                    onClick={() => onDelete(p.id)}
                    aria-label={`Hapus ${p.nama}`}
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
  );
}
