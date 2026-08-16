import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/init";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import Head from "next/head";
import { NumberBlock, PageHeader, Section, EmptyState, StatusBadge, Skeleton } from "@/components/ui/Primitives";
import { HiOutlineUsers, HiOutlineGift, HiOutlineClock, HiOutlineCalendar } from "react-icons/hi";
import { FaTrophy } from "react-icons/fa";

const rupiah = (n) =>
  (Number(n) || 0).toLocaleString("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
  });

const parseHHMM = (hhmm) => {
  if (!hhmm || typeof hhmm !== "string") return null;
  const [h, m] = hhmm.split(":").map((x) => parseInt(x, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const d = new Date(); d.setHours(h, m, 0, 0);
  return d;
};

const sortByTime = (rows) => [...rows].sort((a, b) => (a.time || "").localeCompare(b.time || ""));

export default function DashboardContent() {
  const [peserta, setPeserta] = useState([]);
  const [hadiah, setHadiah] = useState([]);
  const [lomba, setLomba] = useState([]);
  const [rundownDocs, setRundownDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = [];
    unsub.push(onSnapshot(collection(db, "peserta"), (s) => {
      setPeserta(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    }));
    unsub.push(onSnapshot(
      query(collection(db, "hadiah"), orderBy("createdAt", "desc"), limit(10)),
      (s) => setHadiah(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    ));
    unsub.push(onSnapshot(collection(db, "lomba"), (s) => {
      setLomba(s.docs.map((d) => ({ id: d.id, ...d.data() })));
    }));
    try {
      unsub.push(onSnapshot(
        query(collection(db, "rundown"), orderBy("time", "asc")),
        (s) => setRundownDocs(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ));
    } catch {}
    const t = setTimeout(() => setLoading(false), 250);
    return () => { unsub.forEach((u) => u && u()); clearTimeout(t); };
  }, []);

  const totalPeserta = peserta.length;
  const hadirCount = useMemo(() => peserta.filter((p) => p.hadir).length, [peserta]);
  const hadirRate = totalPeserta ? Math.round((hadirCount / totalPeserta) * 100) : 0;

  const kelas0 = peserta.filter((p) => Number(p.kelas) === 0).length;
  const kelas1to5 = peserta.filter((p) => { const k = Number(p.kelas); return k >= 1 && k <= 5; }).length;
  const kelas7to9 = peserta.filter((p) => { const k = Number(p.kelas); return k >= 7 && k <= 9; }).length;

  const lombaDraft    = lomba.filter((l) => l.status === "draft").length;
  const lombaOngoing  = lomba.filter((l) => l.status === "ongoing").length;
  const lombaFinished = lomba.filter((l) => l.status === "finished").length;

  const totalStokHadiah = hadiah.reduce((s, h) => s + (Number(h.stok) || 0), 0);
  const totalNilaiHadiah = hadiah.reduce(
    (s, h) => s + (Number(h.harga) || 0) * (Number(h.stok) || 0), 0
  );
  const lastHadiah = hadiah.slice(0, 3);
  const recentPeserta = peserta.slice(0, 5);

  const rundown = useMemo(() => {
    const fromDb = rundownDocs.map((r) => ({
      time: r.time, title: r.title || r.nama || "Acara", desc: r.desc || "",
    }));
    const base = fromDb.length ? fromDb : [{ time: "00:00", title: "Segera Hadir", desc: "Jadwal menyusul." }];
    return sortByTime(base);
  }, [rundownDocs]);

  const upcoming = useMemo(() => {
    const now = new Date();
    const list = rundown.map((r) => ({ ...r, date: parseHHMM(r.time) }))
      .filter((r) => r.date).sort((a, b) => a.date - b.date);
    return list.find((r) => r.date.getTime() >= now.getTime()) || list[0] || null;
  }, [rundown]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Dashboard · Panitia RT</title>
        <meta name="description" content="Ringkasan peserta, kehadiran, lomba, hadiah, jadwal" />
      </Head>

      <div className="max-w-6xl mx-auto">
        <PageHeader
          eyebrow="HUT RI ke-81"
          title="Dashboard Panitia"
          subtitle="Ringkasan peserta, kehadiran, lomba, hadiah, dan jadwal acara hari ini."
          trailing={
            <StatusBadge tone="brand" size="lg">RT 10 · Karang Taruna</StatusBadge>
          }
        />

        {/* KPI: 4 angka. Bukan 4 card identik dengan icon+label+number — biar
            the NUMBER doing the work. Tanpa gradient accent. */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <NumberBlock
            label="Total Peserta"
            value={totalPeserta}
          />
          <NumberBlock
            label="Hadir"
            value={`${hadirCount}/${totalPeserta}`}
            sub={`${hadirRate}% tingkat kehadiran`}
            progress={hadirRate}
            tone={hadirRate >= 70 ? "success" : hadirRate >= 40 ? "brand" : "warning"}
          />
          <NumberBlock
            label="Lomba"
            value={lombaOngoing}
            sub={`${lombaDraft} draft · ${lombaFinished} selesai`}
            tone="brand"
          />
          <NumberBlock
            label="Nilai Hadiah"
            value={rupiah(totalNilaiHadiah)}
            sub={`${totalStokHadiah} item`}
            tone="success"
          />
        </div>

        {/* Hadiah + Rundown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-6">
          <Section
            title={
              <span className="flex items-center gap-2">
                <HiOutlineGift size={18} className="text-ink-500" /> Hadiah Terbaru
              </span>
            }
          >
            {lastHadiah.length === 0 ? (
              <EmptyState
                compact
                icon={<HiOutlineGift size={18} />}
                title="Belum ada hadiah"
                description="Tambah di tab Daftar Hadiah."
              />
            ) : (
              <div className="surface divide-y divide-ink-100">
                {lastHadiah.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-3.5">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900 truncate">{h.nama}</p>
                      <p className="text-xs text-ink-500">
                        Stok {h.stok} · {rupiah(h.harga)}
                      </p>
                    </div>
                    {h.receiptUrl ? (
                      <a
                        href={h.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-brand-700 hover:underline shrink-0"
                      >
                        Struk
                      </a>
                    ) : (
                      <span className="text-[11px] text-ink-400 shrink-0">tanpa struk</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section
            title={
              <span className="flex items-center gap-2">
                <HiOutlineClock size={18} className="text-ink-500" /> Acara Berikutnya
              </span>
            }
          >
            {upcoming ? (
              <div className="surface p-5 bg-brand-50 border-brand-200">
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
            ) : (
              <EmptyState
                compact
                icon={<HiOutlineCalendar size={18} />}
                title="Belum ada rundown"
                description="Susun jadwal di tab Rundown Acara."
              />
            )}
          </Section>
        </div>

        {/* Lomba aktif + Peserta terbaru */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Section
            title={
              <span className="flex items-center gap-2">
                <FaTrophy size={18} className="text-ink-500" /> Lomba Aktif
              </span>
            }
          >
            {lomba.filter((l) => l.status !== "finished").length === 0 ? (
              <EmptyState
                compact
                icon={<FaTrophy size={18} />}
                title="Belum ada lomba aktif"
                description="Buat di tab Bracket Lomba."
              />
            ) : (
              <div className="space-y-2">
                {lomba.filter((l) => l.status !== "finished").slice(0, 3).map((l) => (
                  <div key={l.id} className="surface p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900 truncate">{l.nama}</p>
                      <p className="text-xs text-ink-500">
                        {l.type === "individu" ? "Individu" : "Tim"} · Round {Number(l.currentRound || 0) + 1}
                      </p>
                    </div>
                    <StatusBadge tone={l.status === "ongoing" ? "success" : "warning"} size="md">
                      {l.status === "ongoing" ? "Berjalan" : "Draft"}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section
            title={
              <span className="flex items-center gap-2">
                <HiOutlineUsers size={18} className="text-ink-500" /> Peserta Terbaru
              </span>
            }
          >
            {recentPeserta.length === 0 ? (
              <EmptyState
                compact
                icon={<HiOutlineUsers size={18} />}
                title="Belum ada peserta"
                description="Tambah di tab Manajemen Peserta."
              />
            ) : (
              <div className="surface divide-y divide-ink-100">
                {recentPeserta.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3.5">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900 truncate">{p.nama}</p>
                      <p className="text-xs text-ink-500">
                        Kelas {p.kelas ?? "—"} · Umur {p.umur ?? "—"}
                      </p>
                    </div>
                    {p.hadir && <StatusBadge tone="success" size="sm">Hadir</StatusBadge>}
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
