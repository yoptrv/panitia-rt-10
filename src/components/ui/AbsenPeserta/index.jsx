import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase/init";
import { collection, updateDoc, doc, onSnapshot } from "firebase/firestore";
import { FaCheckSquare, FaRegSquare } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import Head from "next/head";

export default function AbsenPeserta() {
  const [peserta, setPeserta] = useState([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snapshot) => {
      setPeserta(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  const toggleHadir = async (id, status) => {
    await updateDoc(doc(db, "peserta", id), { hadir: !status });
  };

  // --- filter helper: nama / kelas / range preset ---
  const norm = (s) => (s ?? "").toString().trim().toLowerCase();
  const matchesQuery = (row, query) => {
    if (!query) return true;
    const nq = norm(query);

    // match nama
    if (norm(row.nama).includes(nq)) return true;

    // match kelas angka langsung (e.g. "3")
    const k = Number(row.kelas);
    const numQ = Number(nq);
    if (!Number.isNaN(numQ) && k === numQ) return true;

    // preset: "k0", "k1-6", "k7-9"
    if (nq === "k0") return k === 0;
    if (nq === "k1-6") return k >= 1 && k <= 6;
    if (nq === "k7-9") return k >= 7 && k <= 9;

    // pola "x-y" (mis. "1-6")
    const m = nq.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        return k >= Math.min(a, b) && k <= Math.max(a, b);
      }
    }
    return false;
  };

  // Terapkan filter global dulu, baru kelompokin (biar struktur tetap sama)
  const filtered = useMemo(
    () => peserta.filter((p) => matchesQuery(p, q)),
    [peserta, q]
  );

  // Kelompok kelas (dari hasil filter)
  const kelas0 = useMemo(
    () => filtered.filter((p) => Number(p.kelas) === 0),
    [filtered]
  );
  const kelas1to6 = useMemo(
    () => filtered.filter((p) => Number(p.kelas) >= 1 && Number(p.kelas) <= 6),
    [filtered]
  );
  const kelas7to9 = useMemo(
    () => filtered.filter((p) => Number(p.kelas) >= 7 && Number(p.kelas) <= 9),
    [filtered]
  );

  return (
    <div className="bg-blue-100 p-3 sm:p-6 rounded-2xl shadow-lg max-w-screen-lg mx-auto w-full overflow-x-hidden pb-[calc(env(safe-area-inset-bottom)+8px)]">
      <Head>
        <title>Absensi | Panitia RT</title>
        <meta
          name="description"
          content="Kelola data peserta lomba 17 Agustusan"
        />
      </Head>

      <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight mb-3 sm:mb-4">
        Absen Peserta
      </h2>

      {/* Search bar: full width di mobile, rapih di desktop */}
      <div className="mb-4 sm:mb-6">
        <div className="relative">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama atau kelas peserta..."
            className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 pr-10 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-label="Cari peserta"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-blue-50"
              aria-label="Hapus pencarian"
              title="Hapus"
            >
              <IoClose className="text-blue-800/70" size={18} />
            </button>
          )}
        </div>
        <p className="mt-1 text-[11px] sm:text-xs text-blue-900/60">
          Tips: ketik angka kelas (mis. <b>3</b>) atau preset <b>k0</b>,{" "}
          <b>k1-6</b>, <b>k7-9</b>.
        </p>
      </div>

      <Section title="Kelas 0">
        <ResponsiveList
          data={kelas0}
          toggleHadir={toggleHadir}
          tableId="tbl-k0"
        />
      </Section>

      <Section title="Kelas 1 - 6">
        <ResponsiveList
          data={kelas1to6}
          toggleHadir={toggleHadir}
          tableId="tbl-k1-6"
        />
      </Section>

      <Section title="Kelas 7 - 9">
        <ResponsiveList
          data={kelas7to9}
          toggleHadir={toggleHadir}
          tableId="tbl-k7-9"
        />
      </Section>
    </div>
  );
}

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

function ResponsiveList({ data, toggleHadir, tableId }) {
  return (
    <>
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
                  Kelas {p.kelas ?? "-"}
                </div>
              </div>
              <button
                onClick={() => toggleHadir(p.id, p.hadir)}
                className="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 active:scale-[0.98]"
                title={p.hadir ? "Sudah hadir" : "Tandai hadir"}
                aria-label={p.hadir ? "Batalkan hadir" : "Tandai hadir"}
              >
                {p.hadir ? (
                  <FaCheckSquare className="text-green-600 text-2xl" />
                ) : (
                  <FaRegSquare className="text-gray-400 text-2xl" />
                )}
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
        <table className="min-w-[560px] w-full table-fixed">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gray-100 text-sm">
              <th id={tableId} className="w-1/2 px-4 py-2 text-left">
                Nama
              </th>
              <th className="w-1/4 px-4 py-2 text-left">Kelas</th>
              <th className="w-1/4 px-4 py-2 text-left">Hadir</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {data.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-4 text-center text-gray-500">
                  Tidak ada peserta
                </td>
              </tr>
            ) : (
              data.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="px-4 py-2 break-words">{p.nama}</td>
                  <td className="px-4 py-2">{p.kelas}</td>
                  <td className="px-2 sm:px-4 py-2">
                    <button
                      onClick={() => toggleHadir(p.id, p.hadir)}
                      className="text-[1.6rem] focus:outline-none"
                      title={p.hadir ? "Sudah hadir" : "Tandai hadir"}
                      aria-label={p.hadir ? "Batalkan hadir" : "Tandai hadir"}
                    >
                      {p.hadir ? (
                        <FaCheckSquare className="text-green-500" />
                      ) : (
                        <FaRegSquare className="text-gray-400 hover:text-green-400" />
                      )}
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
