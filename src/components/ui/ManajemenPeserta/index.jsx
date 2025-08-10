import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase/init";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";
import { FaTrashAlt } from "react-icons/fa";
import ConfirmModal from "@/components/common/ConfirmModal";
import Head from "next/head";

/* ===== Hook debounce value (lebih enak buat search) ===== */
function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function ManajemenPeserta() {
  const [peserta, setPeserta] = useState([]);
  const [form, setForm] = useState({ nama: "", umur: "", kelas: "" });
  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetId, setTargetId] = useState(null);

  // 🔎 state search + debounce
  const [keyword, setKeyword] = useState("");
  const debouncedKeyword = useDebouncedValue(keyword, 400);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snapshot) => {
      setPeserta(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama || !form.umur || form.kelas === "") return;

    await addDoc(collection(db, "peserta"), {
      nama: form.nama.trim(),
      umur: Number(form.umur),
      kelas: Number(form.kelas),
      hadir: false,
    });

    setForm({ nama: "", umur: "", kelas: "" });
  };

   

  const askDelete = (id) => {
    setTargetId(id);
    setOpenConfirm(true);
  };

  const doDelete = async () => {
    if (!targetId) return;
    await deleteDoc(doc(db, "peserta", targetId));
    setOpenConfirm(false);
    setTargetId(null);
  };

  // ====== FILTER by nama (debounced) ======
  const filteredPeserta = useMemo(() => {
    const q = debouncedKeyword.trim().toLowerCase();
    if (!q) return peserta;
    return peserta.filter((p) => (p.nama || "").toLowerCase().includes(q));
  }, [peserta, debouncedKeyword]);

  // ====== GROUPING (pakai data yg sudah difilter) ======
  const kelas0 = useMemo(
    () => filteredPeserta.filter((p) => Number(p.kelas) === 0),
    [filteredPeserta]
  );
  const kelas1to6 = useMemo(
   () =>
     filteredPeserta.filter((p) => {
           const k = Number(p.kelas);
           return k >= 1 && k <= 6;
         }),
       [filteredPeserta]
     );
  const kelas7to9 = useMemo(
    () =>
      filteredPeserta.filter((p) => {
        const k = Number(p.kelas);
        return k >= 7 && k <= 9;
      }),
    [filteredPeserta]
  );

 const known = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
 const kelasLain = useMemo(
   () => filteredPeserta.filter((p) => !known.has(Number(p.kelas))),
   [filteredPeserta]
 );

  return (
     <>
      <Head>
        <title>Manajemen Peserta | Panitia RT</title>
        <meta name="description" content="Kelola data peserta lomba 17 Agustusan" />
      </Head>
    <div className="bg-blue-100 p-3 sm:p-6 rounded-2xl shadow-lg max-w-screen-lg mx-auto w-full overflow-x-hidden pb-[calc(env(safe-area-inset-bottom)+8px)]">
      <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight mb-3">
        Manajemen Peserta
      </h2>

      {/* 🔎 Search bar */}
      <div className="mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Cari nama peserta…"
            className="w-full border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-label="Cari nama peserta"
          />
        </div>
        <div className="mt-1 text-[11px] sm:text-xs text-blue-900/70">
          {debouncedKeyword
            ? `Hasil untuk “${debouncedKeyword}” — ${filteredPeserta.length} peserta`
            : `Total peserta: ${peserta.length}`}
        </div>
      </div>

      {/* FORM: stack di HP, inline di sm+ */}
      <form
        onSubmit={onSubmit}
        className="mb-5 sm:mb-6 grid grid-cols-1 sm:grid-cols-5 gap-2 sm:gap-3"
      >
        <input
          className="border border-blue-200 bg-white p-2.5 rounded-xl text-sm sm:col-span-2"
          placeholder="Nama"
          value={form.nama}
          onChange={(e) => setForm({ ...form, nama: e.target.value })}
          aria-label="Nama"
        />
        <input
          className="border border-blue-200 bg-white p-2.5 rounded-xl text-sm"
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="Umur"
          value={form.umur}
          onChange={(e) => setForm({ ...form, umur: e.target.value })}
          aria-label="Umur"
        />
        <input
          className="border border-blue-200 bg-white p-2.5 rounded-xl text-sm"
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="Kelas"
          value={form.kelas}
          onChange={(e) => setForm({ ...form, kelas: e.target.value })}
          aria-label="Kelas"
        />
        <button
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold w-full active:scale-[0.99]"
          type="submit"
        >
          Tambah
        </button>
      </form>

      <Section title="Kelas 0">
        <ResponsiveList data={kelas0} askDelete={askDelete} tableId="tbl-k0" />
      </Section>

      <Section title="Kelas 1 - 6">
        <ResponsiveList
          data={kelas1to6}
          askDelete={askDelete}
          tableId="tbl-k1-6"
        />
      </Section>

      <Section title="Kelas 7 - 9">
        <ResponsiveList
          data={kelas7to9}
          askDelete={askDelete}
          tableId="tbl-k7-9"
        />
      </Section>

      {kelasLain.length > 0 && (
        <Section title="Kelas Lain">
          <ResponsiveList
            data={kelasLain}
            askDelete={askDelete}
            tableId="tbl-lain"
          />
        </Section>
      )}

      {/* Modal reusable */}
      <ConfirmModal
        open={openConfirm}
        title="Hapus Peserta"
        description="Data peserta akan dihapus permanen. Lanjutkan?"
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

/* ===== Subcomponents ===== */
function Section({ title, children }) {
  return (
    <div className="mb-5 sm:mb-6">
      <h3 className="text-base sm:text-xl font-semibold mb-2 sm:mb-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

/**
 * Mobile: kartu list
 * >=sm: tabel sticky header + horizontal scroll
 */
function ResponsiveList({ data, askDelete, tableId }) {
  return (
    <>
      {/* MOBILE CARDS */}
      <div className="sm:hidden space-y-2">
        {data.length === 0 ? (
          <Empty />
        ) : (
          data.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-blue-200 bg-white p-3 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate">{p.nama}</div>
                <div className="text-xs text-blue-900/70">
                  Umur {p.umur ?? "-"} • Kelas {p.kelas ?? "-"}
                </div>
              </div>
              <button
                onClick={() => askDelete(p.id)}
                className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-xs active:scale-[0.98]"
                title="Hapus"
                aria-label={`Hapus ${p.nama ?? "peserta"}`}
              >
                <FaTrashAlt />
                <span className="hidden xs:inline">Hapus</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* TABLE >= SM */}
      <div
        className="hidden sm:block overflow-x-auto rounded-xl border border-blue-200 bg-white [-webkit-overflow-scrolling:touch]"
        role="region"
        aria-labelledby={tableId}
      >
        <table className="min-w-[580px] w-full table-fixed">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gray-100 text-sm">
              <th id={tableId} className="w-1/3 px-4 py-2 text-left">
                Nama
              </th>
              <th className="w-1/6 px-4 py-2 text-left">Umur</th>
              <th className="w-1/6 px-4 py-2 text-left">Kelas</th>
              <th className="w-1/6 px-4 py-2 text-left">Aksi</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {data.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-4 text-center text-gray-500">
                  Tidak ada peserta
                </td>
              </tr>
            ) : (
              data.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="px-4 py-2 break-words">{p.nama}</td>
                  <td className="px-4 py-2">{p.umur}</td>
                  <td className="px-4 py-2">{p.kelas}</td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => askDelete(p.id)}
                      className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-xs"
                      title="Hapus"
                      aria-label={`Hapus ${p.nama ?? "peserta"}`}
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
    </>
  );
}

function Empty() {
  return (
    <div className="text-xs text-blue-900/60 border border-dashed border-blue-200 rounded-xl p-4 text-center bg-white">
      Tidak ada peserta
    </div>
  );
}
