import { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase/init";
import { collection, updateDoc, doc, onSnapshot } from "firebase/firestore";
import { FaCheckSquare, FaRegSquare, FaUserCheck } from "react-icons/fa";
import { HiOutlineSearch } from "react-icons/hi";
import Head from "next/head";
import { Field, Button, PageHeader, Section, EmptyState, StatusBadge } from "@/components/ui/Primitives";
import { getKelasGroup, matchesKelasFilter } from "@/components/ui/BracketLomba/utils/kelas";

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

  const norm = (s) => (s ?? "").toString().trim().toLowerCase();
  const matchesQuery = (row, query) => {
    if (!query) return true;
    const nq = norm(query);
    if (norm(row.nama).includes(nq)) return true;
    const numQ = Number(nq);
    if (!Number.isNaN(numQ) && String(row.kelas).trim() === String(numQ)) return true;
    if (nq === "k1-6" || nq === "1-6") return matchesKelasFilter(row.kelas, "k1to6");
    if (nq === "k7-9" || nq === "7-9") return matchesKelasFilter(row.kelas, "k7to9");
    if (nq === "k10-12" || nq === "10-12") return matchesKelasFilter(row.kelas, "k10to12");
    if (nq === "kuliah" || nq === "kuliah/kerja" || nq === "kuliah-kerja" || nq === "kuliah kerja") return matchesKelasFilter(row.kelas, "kuliah");
    if (nq === "ibu/bapak" || nq === "ibu-bapak" || nq === "ibu bapak") return matchesKelasFilter(row.kelas, "ibubapak");
    return false;
  };

  const filtered = useMemo(
    () => peserta.filter((p) => matchesQuery(p, q)), [peserta, q]
  );
  const kelas1to6 = useMemo(() => filtered.filter((p) => getKelasGroup(p.kelas) === "k1to6"), [filtered]);
  const kelas7to9 = useMemo(() => filtered.filter((p) => getKelasGroup(p.kelas) === "k7to9"), [filtered]);
  const kelas10to12 = useMemo(() => filtered.filter((p) => getKelasGroup(p.kelas) === "k10to12"), [filtered]);
  const kuliah = useMemo(() => filtered.filter((p) => getKelasGroup(p.kelas) === "kuliah"), [filtered]);
  const ibubapak = useMemo(() => filtered.filter((p) => getKelasGroup(p.kelas) === "ibubapak"), [filtered]);

  const groups = [
    { key: "k1to6", label: "Kelas 1–6", data: kelas1to6, tone: "brand" },
    { key: "k7to9", label: "Kelas 7–9", data: kelas7to9, tone: "info" },
    { key: "k10to12", label: "Kelas 10–12", data: kelas10to12, tone: "purple" },
    { key: "kuliah", label: "Kuliah/Kerja", data: kuliah, tone: "success" },
    { key: "ibubapak", label: "Ibu/Bapak", data: ibubapak, tone: "neutral" },
  ];

  const totalHadir = peserta.filter((p) => p.hadir).length;

  return (
    <>
      <Head>
        <title>Absensi · Panitia RT</title>
        <meta name="description" content="Absen peserta lomba 17 Agustusan" />
      </Head>

      <div className="max-w-4xl mx-auto">
        <PageHeader
          eyebrow="Acara"
          title="Absen Peserta"
          subtitle="Tap untuk toggle hadir. Pencarian bisa pakai nama, angka kelas, atau preset k1-6 / k7-9 / k10-12 / kuliah/kerja / ibu/bapak."
          trailing={
            <StatusBadge tone="success" size="lg">
              <FaUserCheck size={14} /> {totalHadir}/{peserta.length} hadir
            </StatusBadge>
          }
        />

        {/* Search */}
        <div className="mb-6">
          <Field
            placeholder="Cari nama atau ketik preset: 3, k1-6, k7-9, k10-12, kuliah/kerja, ibu/bapak"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <p className="mt-1.5 text-xs text-ink-500">
            Tip: angka = filter kelas, "k1-6/k7-9/k10-12/kuliah/kerja/ibu-bapak" = preset.
          </p>
        </div>

        <div className="space-y-5">
          {groups.map((g) => (
            <Section
              key={g.key}
              title={
                <span className="flex items-center gap-2">
                  {g.label}
                  <StatusBadge tone={g.tone} size="sm">{g.data.length}</StatusBadge>
                </span>
              }
            >
              <AttendanceList data={g.data} toggleHadir={toggleHadir} />
            </Section>
          ))}
        </div>
      </div>
    </>
  );
}

function AttendanceList({ data, toggleHadir }) {
  if (data.length === 0) {
    return <EmptyState compact title="Tidak ada peserta" />;
  }
  return (
    <div className="surface overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-600 text-xs">
            <tr>
              <th className="text-left font-semibold px-4 py-2.5 w-1/2">Nama</th>
              <th className="text-left font-semibold px-4 py-2.5 w-1/4">Kelas</th>
              <th className="text-center font-semibold px-4 py-2.5 w-1/4">Hadir</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id} className="border-t border-ink-100 hover:bg-ink-50/60">
                <td className="px-4 py-2.5 font-medium text-ink-900 break-words">
                  {p.nama}
                </td>
                <td className="px-4 py-2.5 text-ink-700 tabular-nums">{p.kelas}</td>
                <td className="px-4 py-2.5 text-center">
                  <button
                    onClick={() => toggleHadir(p.id, p.hadir)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      p.hadir
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                        : "bg-ink-100 text-ink-400 hover:bg-ink-200 hover:text-ink-700"
                    }`}
                    aria-pressed={p.hadir}
                    aria-label={p.hadir ? `Batalkan hadir ${p.nama}` : `Tandai hadir ${p.nama}`}
                    title={p.hadir ? "Sudah hadir" : "Tandai hadir"}
                  >
                    {p.hadir ? <FaCheckSquare size={18} /> : <FaRegSquare size={18} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
