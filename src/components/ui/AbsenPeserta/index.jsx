import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase/init";
import { collection, updateDoc, doc, onSnapshot } from "firebase/firestore";
import { FaCheckSquare, FaRegSquare } from "react-icons/fa";
import Head from "next/head";

export default function AbsenPeserta() {
  const [peserta, setPeserta] = useState([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snapshot) => {
      setPeserta(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  const toggleHadir = async (id, status) => {
    await updateDoc(doc(db, "peserta", id), { hadir: !status });
  };

  // Kelompok kelas
  const kelas0 = useMemo(
    () => peserta.filter((p) => Number(p.kelas) === 0),
    [peserta]
  );
  const kelas1to6 = useMemo(
    () => peserta.filter((p) => Number(p.kelas) >= 1 && Number(p.kelas) <= 6),
    [peserta]
  );
  const kelas7to9 = useMemo(
    () => peserta.filter((p) => Number(p.kelas) >= 7 && Number(p.kelas) <= 9),
    [peserta]
  );

  return (
    <div className="bg-blue-100 p-3 sm:p-6 rounded-2xl shadow-lg max-w-screen-lg mx-auto w-full overflow-x-hidden pb-[calc(env(safe-area-inset-bottom)+8px)]">
      <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight mb-3 sm:mb-6">
        Absen Peserta
      </h2>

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
 * >=sm: tabel dengan sticky header + horizontal scroll
 */
function ResponsiveList({ data, toggleHadir, tableId }) {
  return (
    <>
      <Head>
        <title>Absensi | Panitia RT</title>
        <meta name="description" content="Kelola data peserta lomba 17 Agustusan" />
      </Head>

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
