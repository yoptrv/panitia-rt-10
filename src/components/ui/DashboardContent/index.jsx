import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/init";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import Head from "next/head";

export default function DashboardContent() {
  const [peserta, setPeserta] = useState([]);
  const [hadiah, setHadiah] = useState([]);
  const [lomba, setLomba] = useState([]);
  const [rundownDocs, setRundownDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = [];
    unsub.push(
      onSnapshot(collection(db, "peserta"), (s) => {
        setPeserta(s.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
    );
    unsub.push(
      onSnapshot(
        query(
          collection(db, "hadiah"),
          orderBy("createdAt", "desc"),
          limit(10)
        ),
        (s) => setHadiah(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      )
    );
    unsub.push(
      onSnapshot(collection(db, "lomba"), (s) => {
        setLomba(s.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
    );
    // rundown: ambil langsung urut by time asc
    try {
      unsub.push(
        onSnapshot(
          query(collection(db, "rundown"), orderBy("time", "asc")),
          (s) => setRundownDocs(s.docs.map((d) => ({ id: d.id, ...d.data() })))
        )
      );
    } catch {}
    const t = setTimeout(() => setLoading(false), 300);
    return () => {
      unsub.forEach((u) => u && u());
      clearTimeout(t);
    };
  }, []);

  const rupiah = (n) =>
    (Number(n) || 0).toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    });

  // ——— Time helpers ———
  const nowJakarta = () => new Date(); // cukup lokal; event harian
  const parseHHMM = (hhmm) => {
    if (!hhmm || typeof hhmm !== "string") return null;
    const [h, m] = hhmm.split(":").map((x) => parseInt(x, 10));
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    const d = nowJakarta();
    d.setHours(h, m, 0, 0);
    return d;
  };
  const sortByTime = (rows) =>
    [...rows].sort((a, b) => (a.time || "").localeCompare(b.time || ""));

  // ——— Fallback rundown ———
  const fallbackRundown = [
    {
      time: "07:00",
      title: "Pembukaan — Indonesia Raya",
      desc: "Start strong 🇮🇩",
    },
    { time: "07:10", title: "Sambutan Panitia", desc: "Rules & vibe check" },
    { time: "07:30", title: "Lomba Anak", desc: "Kerupuk, kelereng, balon" },
    { time: "10:00", title: "Break", desc: "Snack & hydrate" },
    { time: "13:30", title: "Lomba Ibu-Ibu", desc: "Make up mata tertutup" },
    { time: "14:30", title: "Lomba Bapak-Bapak", desc: "Tarik tambang" },
    { time: "16:00", title: "Pembagian Hadiah", desc: "Doorprize & foto" },
  ];

  // Normalisasi rundown dari Firestore (format baru: time/title/desc)
  const rundown = useMemo(() => {
    const fromDb = rundownDocs.map((r) => ({
      time: r.time,
      title: r.title || r.nama || "Acara",
      desc: r.desc || "",
    }));
    const base = fromDb.length ? fromDb : fallbackRundown;
    return sortByTime(base);
  }, [rundownDocs]);

  // Upcoming: event berikutnya hari ini; kalau semua lewat → ambil event pertama utk besok
  const upcoming = useMemo(() => {
    const now = nowJakarta();
    const list = rundown
      .map((r) => ({ ...r, date: parseHHMM(r.time) }))
      .filter((r) => r.date)
      .sort((a, b) => a.date - b.date);

    const nextToday = list.find((r) => r.date.getTime() >= now.getTime());
    if (nextToday) return nextToday;

    if (list.length > 0) {
      // semua event hari ini lewat → tampilkan event pertama sebagai "besok" (jam sama)
      const first = list[0];
      const besok = new Date(now);
      besok.setDate(besok.getDate() + 1);
      const [h, m] = (first.time || "00:00").split(":").map(Number);
      besok.setHours(h, m, 0, 0);
      return { ...first, date: besok };
    }
    return null;
  }, [rundown]);

  // ——— KPI derived ———
  const totalPeserta = peserta.length;
  const hadirCount = useMemo(
    () => peserta.filter((p) => p.hadir).length,
    [peserta]
  );
  const hadirRate = totalPeserta
    ? Math.round((hadirCount / totalPeserta) * 100)
    : 0;

  const kelas0 = peserta.filter((p) => Number(p.kelas) === 0).length;
  const kelas1to5 = peserta.filter((p) => {
    const k = Number(p.kelas);
    return k >= 1 && k <= 5;
  }).length;
  const kelas7to9 = peserta.filter((p) => {
    const k = Number(p.kelas);
    return k >= 7 && k <= 9;
  }).length;

  const lombaDraft = lomba.filter((l) => l.status === "draft").length;
  const lombaOngoing = lomba.filter((l) => l.status === "ongoing").length;
  const lombaFinished = lomba.filter((l) => l.status === "finished").length;

  const totalStokHadiah = hadiah.reduce((s, h) => s + (Number(h.stok) || 0), 0);
  const totalNilaiHadiah = hadiah.reduce(
    (s, h) => s + (Number(h.harga) || 0) * (Number(h.stok) || 0),
    0
  );
  const lastHadiah = hadiah.slice(0, 3);
  const recentPeserta = useMemo(() => peserta.slice(0, 5), [peserta]);

  if (loading) {
    return (
      <div className="animate-pulse grid gap-3 md:gap-4 p-3 sm:p-4">
        <div className="h-8 sm:h-10 bg-white/60 rounded-xl" />
        <div className="flex gap-3 overflow-x-auto snap-x">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="min-w-[200px] h-24 bg-white/60 rounded-xl snap-start"
            />
          ))}
        </div>
        <div className="h-48 bg-white/60 rounded-xl" />
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Dashboard | Panitia RT</title>
        <meta
          name="description"
          content="Kelola data peserta lomba 17 Agustusan"
        />
      </Head>

      <div className="space-y-4 sm:space-y-6 p-3 sm:p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight truncate">
              Dashboard Panitia
            </h1>
            <p className="text-xs sm:text-sm text-blue-900/70">
              Ringkasan peserta, kehadiran, lomba, hadiah, dan jadwal.
            </p>
          </div>
          <span className="hidden md:inline-block text-xs bg-blue-600 text-white px-3 py-1 rounded-full shrink-0">
            #KaTar RT 10
          </span>
        </div>

        {/* KPI cards */}
        <section className="overflow-x-auto [-webkit-overflow-scrolling:touch] snap-x">
          <div className="flex gap-3 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-4 min-w-max md:min-w-0">
            <div className="min-w-[220px] md:min-w-0 snap-start">
              <KpiCard
                title="Total Peserta"
                value={totalPeserta}
                subtitle={`${kelas0} (Kelas 0) / ${kelas1to5} (Kelas 1–5) / ${kelas7to9} (Kelas 7–9)`}
              />
            </div>
            <div className="min-w-[220px] md:min-w-0 snap-start">
              <KpiCard
                title="Hadir"
                value={hadirCount}
                subtitle={`${hadirRate}% hadir`}
                progress={hadirRate}
              />
            </div>
            <div className="min-w-[220px] md:min-w-0 snap-start">
              <KpiCard
                title="Lomba Aktif"
                value={lombaOngoing}
                subtitle={`${lombaDraft} draft • ${lombaFinished} selesai`}
              />
            </div>
            <div className="min-w-[220px] md:min-w-0 snap-start">
              <KpiCard
                title="Nilai Hadiah"
                value={rupiah(totalNilaiHadiah)}
                subtitle={`${totalStokHadiah} item`}
              />
            </div>
          </div>
        </section>

        {/* Absen breakdown & Lomba */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4">
            <h3 className="font-bold mb-3 text-base sm:text-lg">
              Kehadiran per Kelompok
            </h3>
            <div className="space-y-3">
              <BarRow
                label="Kelas 0"
                val={countHadir(peserta, (p) => Number(p.kelas) === 0)}
                max={kelas0 || 1}
              />
              <BarRow
                label="Kelas 1-5"
                val={countHadir(peserta, (p) => {
                  const k = Number(p.kelas);
                  return k >= 1 && k <= 5;
                })}
                max={kelas1to5 || 1}
              />
              <BarRow
                label="Kelas 7-9"
                val={countHadir(peserta, (p) => {
                  const k = Number(p.kelas);
                  return k >= 7 && k <= 9;
                })}
                max={kelas7to9 || 1}
              />
            </div>
            <p className="text-[11px] sm:text-xs text-blue-900/60 mt-3">
              *Bar = hadir vs total tiap kelompok.
            </p>
          </div>

          <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4">
            <h3 className="font-bold mb-3 text-base sm:text-lg">Lomba Aktif</h3>
            {lomba.filter((l) => l.status !== "finished").length === 0 ? (
              <Empty text="Belum ada lomba aktif. Buat di tab Bracket." />
            ) : (
              <div className="space-y-2">
                {lomba
                  .filter((l) => l.status !== "finished")
                  .slice(0, 3)
                  .map((l) => (
                    <div
                      key={l.id}
                      className="rounded-xl border border-blue-200 p-3 flex items-center justify-between"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{l.nama}</div>
                        <div className="text-xs text-blue-900/60">
                          {l.status === "ongoing" ? "Sedang berjalan" : "Draft"}{" "}
                          • Round {Number(l.currentRound || 0) + 1}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] sm:text-xs px-2 py-1 rounded-full shrink-0 ${
                          l.status === "ongoing"
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>

        {/* Hadiah & Upcoming */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4">
            <h3 className="font-bold mb-3 text-base sm:text-lg">
              Ringkasan Hadiah
            </h3>
            {hadiah.length === 0 ? (
              <Empty text="Belum ada hadiah. Input di tab Daftar Hadiah." />
            ) : (
              <div className="space-y-2">
                {lastHadiah.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-xl border border-blue-200 p-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{h.nama}</div>
                      <div className="text-xs text-blue-900/60">
                        Stok {h.stok} • {rupiah(h.harga)}
                      </div>
                    </div>
                    {h.receiptUrl ? (
                      <a
                        href={h.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs underline text-blue-700 shrink-0"
                      >
                        Lihat struk
                      </a>
                    ) : (
                      <span className="text-[11px] text-gray-400 shrink-0">
                        tanpa struk
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="text-xs text-blue-900/60 mt-3">
              Total nilai:{" "}
              <b className="whitespace-nowrap">{rupiah(totalNilaiHadiah)}</b> (
              {totalStokHadiah} item)
            </div>
          </div>

          <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4">
            <h3 className="font-bold mb-3 text-base sm:text-lg">
              Upcoming Event
            </h3>
            {!upcoming ? (
              <Empty text="Belum ada rundown." />
            ) : (
              <div className="rounded-2xl border border-blue-200 p-4 bg-blue-50">
                <div className="text-xs sm:text-sm text-blue-900/70">
                  Berikutnya
                </div>
                <div className="text-xl sm:text-2xl font-extrabold">
                  {upcoming.time}
                </div>
                <div className="mt-1 font-semibold text-sm sm:text-base leading-snug">
                  {upcoming.title}
                </div>
                <div className="text-xs sm:text-sm text-blue-900/70">
                  {upcoming.desc}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Peserta Terbaru */}
        <section className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4">
          <h3 className="font-bold mb-3 text-base sm:text-lg">
            Peserta Terbaru
          </h3>
          {recentPeserta.length === 0 ? (
            <Empty text="Belum ada data peserta." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentPeserta.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-blue-200 p-3 bg-blue-50/50"
                >
                  <div className="font-semibold truncate">{p.nama}</div>
                  <div className="text-xs text-blue-900/60">
                    Umur {p.umur ?? "-"} • Kelas {p.kelas ?? "-"}{" "}
                    {p.hadir ? "• Hadir ✅" : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

/* ===== Small components ===== */
function KpiCard({ title, value, subtitle, progress }) {
  return (
    <div className="bg-white border border-blue-200 rounded-2xl p-3 sm:p-4">
      <div className="text-[11px] sm:text-xs text-blue-900/70">{title}</div>
      <div className="text-lg sm:text-2xl font-extrabold leading-tight">
        {value}
      </div>
      {subtitle && (
        <div className="text-[11px] sm:text-xs text-blue-900/60 mt-1 break-words">
          {subtitle}
        </div>
      )}
      {typeof progress === "number" && (
        <div className="mt-3">
          <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600"
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function BarRow({ label, val, max }) {
  const pct = Math.round(((val || 0) / (max || 1)) * 100);
  return (
    <div>
      <div className="flex items-center justify-between text-xs sm:text-sm">
        <span className="truncate">{label}</span>
        <span className="text-blue-900/70">
          {val} / {max}
        </span>
      </div>
      <div className="h-2 bg-blue-100 rounded-full overflow-hidden mt-1">
        <div className="h-full bg-blue-600" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Empty({ text }) {
  return (
    <div className="text-xs sm:text-sm text-blue-900/60 border border-dashed border-blue-200 rounded-xl p-4 text-center">
      {text}
    </div>
  );
}

/* ===== pure ===== */
function countHadir(list, predicate) {
  return list.filter((p) => predicate(p) && p.hadir).length;
}
