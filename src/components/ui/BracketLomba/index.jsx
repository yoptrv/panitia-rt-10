// src/components/ui/BracketLomba.jsx
import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/init";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import ConfirmModal from "@/components/common/ConfirmModal";
import { FaTrashAlt } from "react-icons/fa";
import Head from "next/head";

const MAX_ACTIVE = 6;

// --- helpers ---
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Hindari BYE beruntun kalau bisa (BYE cuma ngelolosin 1 ronde)
function pairIntoMatchesAvoidConsecutive(ids, avoidIds = []) {
  const arr = [...ids];
  let bye = null;

  if (arr.length % 2 === 1) {
    let byeIndex = arr.findIndex((id) => !avoidIds.includes(id));
    if (byeIndex === -1) byeIndex = arr.length - 1; // kepepet
    bye = arr.splice(byeIndex, 1)[0];
  }

  const matches = [];
  for (let i = 0; i < arr.length; i += 2) {
    matches.push({ aId: arr[i], bId: arr[i + 1], winnerId: null });
  }
  return { matches, byes: bye ? [bye] : [] };
}

export default function BracketLomba() {
  const [hadirList, setHadirList] = useState([]);
  const [lombaList, setLombaList] = useState([]);
  const [activeId, setActiveId] = useState(null);

  const [namaLomba, setNamaLomba] = useState("");
  const [selectedPeserta, setSelectedPeserta] = useState({});
  const [saving, setSaving] = useState(false);

  // modal hapus
  const [openConfirm, setOpenConfirm] = useState(false);
  const [target, setTarget] = useState(null); // { id, nama }

  // Peserta hadir
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.hadir === true);
      setHadirList(rows);
    });
    return () => unsub();
  }, []);

  // Lomba (terbaru dulu)
  useEffect(() => {
    const qRef = query(collection(db, "lomba"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(qRef, (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLombaList(rows);
      if (!activeId && rows.length) setActiveId(rows[0].id);
    });
    return () => unsub();
  }, [activeId]);

  const active = useMemo(
    () => lombaList.find((x) => x.id === activeId) || null,
    [lombaList, activeId]
  );
  const [kelasFilter, setKelasFilter] = useState("k0"); // "k0" | "k1-6" | "k7-9"

  const filteredHadirList = useMemo(() => {
    return hadirList.filter((p) => {
      const k = Number(p.kelas);
      if (kelasFilter === "k0") return k === 0;
      if (kelasFilter === "k1-6") return k >= 1 && k <= 6;
      if (kelasFilter === "k7-9") return k >= 7 && k <= 9;
      return true;
    });
  }, [hadirList, kelasFilter]);

  // (opsional) count per kategori buat badge
  const countK0 = useMemo(
    () => hadirList.filter((p) => Number(p.kelas) === 0).length,
    [hadirList]
  );

  const countK16 = useMemo(
    () =>
      hadirList.filter((p) => {
        const k = Number(p.kelas);
        return k >= 1 && k <= 6;
      }).length,
    [hadirList]
  );
  const countK79 = useMemo(
    () =>
      hadirList.filter((p) => {
        const k = Number(p.kelas);
        return k >= 7 && k <= 9;
      }).length,
    [hadirList]
  );

  const pesertaMap = useMemo(() => {
    const map = new Map();
    hadirList.forEach((p) => map.set(p.id, p));
    (active?.pesertaIds || []).forEach((id) => {
      if (!map.has(id)) map.set(id, { id, nama: `Peserta ${id}` });
    });
    return map;
  }, [hadirList, active]);

  const activeCount = useMemo(
    () => lombaList.filter((l) => l.status !== "finished").length,
    [lombaList]
  );

  // ===== modal hapus (pakai state target) =====
  const askDelete = (rowData) => {
    setTarget({ id: rowData.id, nama: rowData.nama || "Tanpa nama" });
    setOpenConfirm(true);
  };
  const doDelete = async () => {
    if (!target?.id) return;
    await deleteDoc(doc(db, "lomba", target.id));
    if (activeId === target.id) setActiveId(null);
    setOpenConfirm(false);
    setTarget(null);
  };

  // ===== pilih peserta =====
  const toggleSelect = (id) =>
    setSelectedPeserta((s) => ({ ...s, [id]: !s[id] }));
  const selectedIds = useMemo(
    () => Object.keys(selectedPeserta).filter((k) => selectedPeserta[k]),
    [selectedPeserta]
  );

  // ===== actions =====
  async function createLomba() {
    if (!namaLomba.trim()) return alert("Isi nama lomba dulu.");
    if (activeCount >= MAX_ACTIVE)
      return alert(
        `Maksimal ${MAX_ACTIVE} lomba aktif. Selesaikan dulu yang lain.`
      );

    try {
      setSaving(true);
      const ref = await addDoc(collection(db, "lomba"), {
        nama: namaLomba.trim(),
        createdAt: serverTimestamp(),
        status: "draft",
        pesertaIds: [],
        rounds: [], // [{ matches: [] }]
        currentRound: 0,
        byes: [], // penerima BYE ronde berjalan
      });
      setNamaLomba("");
      setActiveId(ref.id);
    } catch (e) {
      alert("Gagal membuat lomba: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  async function attachPesertaAndGenerate() {
    if (!active) return;
    if (selectedIds.length < 2)
      return alert("Minimal 2 peserta untuk bracket.");

    try {
      setSaving(true);
      const shuffled = shuffle(selectedIds); // Round 1 diacak
      const { matches, byes } = pairIntoMatchesAvoidConsecutive(shuffled, []);
      await updateDoc(doc(db, "lomba", active.id), {
        pesertaIds: selectedIds,
        rounds: [{ matches }], // anti nested array
        byes, // BYE ronde 1 (dipakai sekali saat advance)
        status: "ongoing",
        currentRound: 0,
      });
      setSelectedPeserta({});
    } catch (e) {
      alert("Gagal generate bracket: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  async function setWinner(matchIndex, winnerId) {
    if (!active) return;
    const r = active.currentRound || 0;
    const rounds = active.rounds
      ? JSON.parse(JSON.stringify(active.rounds))
      : [];
    if (!rounds[r]?.matches) return;

    rounds[r].matches[matchIndex].winnerId = winnerId;
    try {
      await updateDoc(doc(db, "lomba", active.id), { rounds });
    } catch (e) {
      alert("Gagal set pemenang: " + e.message);
    }
  }

  async function advanceRound() {
    if (!active) return;
    const r = active.currentRound || 0;
    const curr = active.rounds?.[r]?.matches || [];

    if (!curr.every((m) => m.winnerId)) {
      return alert("Masih ada match tanpa pemenang.");
    }

    // pemenang ronde ini + BYE ronde ini (BYE efek 1 ronde doang)
    const winners = curr.map((m) => m.winnerId);
    const pool = [...winners, ...(active.byes || [])];

    if (pool.length === 1) {
      await updateDoc(doc(db, "lomba", active.id), {
        status: "finished",
        byes: [],
      });
      return;
    }

    // ronde berikutnya: hindari BYE beruntun kalau bisa
    const { matches, byes } = pairIntoMatchesAvoidConsecutive(
      pool,
      active.byes || []
    );
    const rounds = JSON.parse(JSON.stringify(active.rounds || []));
    rounds.push({ matches });

    await updateDoc(doc(db, "lomba", active.id), {
      rounds,
      currentRound: r + 1,
      byes, // simpan BYE ronde berikutnya (dipakai sekali lagi)
    });
  }

  async function exportActiveLombaPdf() {
    if (!active) return;

    if (active.status !== "finished") {
      alert("Lomba belum selesai, belum ada juara untuk diexport.");
      return;
    }
    // lazy import biar aman di Next (no SSR)
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const marginX = 40;
    let y = 50;

    const formatName = (id) => pesertaMap.get(id)?.nama || String(id);

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(`Rekap Lomba: ${active.nama || "-"}`, marginX, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Status: ${active.status}`, marginX, y);
    y += 16;

    // BYE info (kalau ada)
    if (Array.isArray(active.byes) && active.byes.length > 0) {
      doc.setFontSize(10);
      doc.text(
        `Peserta BYE (auto lolos di ronde berjalan): ${active.byes
          .map(formatName)
          .join(", ")}`,
        marginX,
        y
      );
      y += 14;
    }

    // Tabel per ronde
    const rounds = Array.isArray(active.rounds) ? active.rounds : [];
    if (!rounds.length) {
      doc.text("Belum ada bracket / match.", marginX, y);
    } else {
      for (let r = 0; r < rounds.length; r++) {
        const round = rounds[r];
        y += 12;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(`Round ${r + 1}`, marginX, y);
        y += 6;

        const rows = (round.matches || []).map((m, i) => [
          i + 1,
          formatName(m.aId),
          formatName(m.bId),
          m.winnerId ? formatName(m.winnerId) : "—",
        ]);

        autoTable(doc, {
          startY: y + 8,
          head: [["#", "Peserta A", "Peserta B", "Pemenang"]],
          body: rows,
          styles: { fontSize: 10, cellPadding: 6, overflow: "linebreak" },
          headStyles: { fillColor: [30, 64, 175] }, // boleh dihapus kalau mau hitam putih
          margin: { left: marginX, right: marginX },
          tableWidth: "auto",
          didDrawPage: (data) => {},
        });

        // update y setelah tabel
        // @ts-ignore
        y = doc.lastAutoTable.finalY;

        // page break kalau butuh
        if (r < rounds.length - 1 && y > 720) {
          doc.addPage();
          y = 50;
        }
      }
    }

    // Juara (kalau sudah ada)
    const lastRound = rounds[rounds.length - 1];
    const lastMatch = lastRound?.matches?.[0];
    const champion = lastMatch?.winnerId
      ? formatName(lastMatch.winnerId)
      : null;

    y += 20;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Hasil Akhir", marginX, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(
      `Juara: ${
        champion || (active.status === "finished" ? "—" : "Belum selesai")
      }`,
      marginX,
      y
    );

    // Simpan file
    const safeName = (active.nama || "lomba").replace(/[^\w\-]+/g, "_");
    doc.save(`Rekap_${safeName}.pdf`);
  }

  // ===== UI =====
  return (
    <>
      <Head>
        <title>Bracket | Panitia RT</title>
        <meta
          name="description"
          content="Kelola data peserta lomba 17 Agustusan"
        />
      </Head>

      <div className="bg-blue-100 p-4 sm:p-6 rounded-2xl shadow-lg">
        {/* Header */}
        <header className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Bracket Lomba
            </h2>
            <p className="text-xs sm:text-sm text-blue-900/70">
              Buat maks {MAX_ACTIVE} lomba, pilih peserta hadir, generate
              bracket, tentukan pemenang tiap round.
            </p>
          </div>
          <span className="self-start sm:self-auto text-[10px] sm:text-xs bg-blue-600 text-white px-2 py-1 sm:px-3 sm:py-1 rounded-full">
            #Lomba 17 Agustus
          </span>
        </header>

        {/* Buat Lomba */}
        <div className="bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Nama Lomba (ex: Tarik Tambang)"
              value={namaLomba}
              onChange={(e) => setNamaLomba(e.target.value)}
              className="flex-1 border border-blue-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              onClick={createLomba}
              disabled={saving}
              className={`bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg ${
                saving ? "opacity-60" : ""
              }`}
            >
              {saving ? "Membuat..." : "Buat Lomba"}
            </button>
          </div>
          <div className="text-xs text-blue-900/70 mt-2">
            Lomba aktif: <b>{activeCount}</b> / {MAX_ACTIVE}
          </div>
        </div>

        {/* List Lomba */}
        <div className="bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm mb-4 sm:mb-6">
          <div className="flex flex-wrap gap-2">
            {lombaList.map((l) => (
              <button
                key={l.id}
                onClick={() => setActiveId(l.id)}
                className={`px-3 py-2 rounded-lg border text-sm ${
                  activeId === l.id
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                }`}
                title={l.status}
              >
                {l.nama}{" "}
                {l.status === "finished"
                  ? "🏆"
                  : l.status === "ongoing"
                  ? "🔥"
                  : "🧩"}
              </button>
            ))}
            {lombaList.length === 0 && (
              <span className="text-sm text-blue-900/70">
                Belum ada lomba. Buat dulu di atas.
              </span>
            )}
          </div>

          {active && (
            <div className="mt-3 flex flex-col sm:flex-row gap-2 sm:items-center">
              <span className="text-sm text-blue-900/80">
                Aktif: <b>{active.nama}</b> — Status: <b>{active.status}</b>
              </span>

              {/* Tombol hapus lomba aktif -> pakai active (BUKAN row) */}
              <button
                onClick={() => askDelete(active)}
                className="sm:ml-auto bg-red-500 hover:bg-red-600 text-white p-2 rounded inline-flex items-center gap-2"
                title="Hapus lomba"
              >
                <FaTrashAlt /> <span className="text-sm">Hapus Lomba</span>
              </button>

              {/* Modal konfirmasi */}
              <ConfirmModal
                open={openConfirm}
                title="Hapus Lomba"
                description={`Data bracket dan peserta di lomba "${
                  target?.nama || ""
                }" akan dihapus permanen. Lanjutkan?`}
                confirmText="Ya, hapus"
                cancelText="Batal"
                danger
                onConfirm={doDelete}
                onClose={() => setOpenConfirm(false)}
              />
            </div>
          )}
        </div>

        {/* Pilih Peserta (hanya saat draft) */}
        {active && active.status === "draft" && (
          <div className="bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm mb-4 sm:mb-6">
            <h3 className="font-bold mb-3 text-base sm:text-lg">
              Pilih Peserta (yang hadir)
            </h3>

            {/* Segmented filter */}
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                onClick={() => setKelasFilter("k0")}
                className={`px-3 py-1.5 rounded-full text-sm border ${
                  kelasFilter === "k0"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                }`}
              >
                Kelas 0 <span className="opacity-80">({countK0})</span>
              </button>
              <button
                onClick={() => setKelasFilter("k1-6")}
                className={`px-3 py-1.5 rounded-full text-sm border ${
                  kelasFilter === "k1-6"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                }`}
              >
                Kelas 1–6 <span className="opacity-80">({countK16})</span>
              </button>
              <button
                onClick={() => setKelasFilter("k7-9")}
                className={`px-3 py-1.5 rounded-full text-sm border ${
                  kelasFilter === "k7-9"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                }`}
              >
                Kelas 7–9 <span className="opacity-80">({countK79})</span>
              </button>
            </div>

            {/* List peserta (hasil filter) */}
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-auto pr-1">
              {filteredHadirList.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={!!selectedPeserta[p.id]}
                    onChange={() => toggleSelect(p.id)}
                  />
                  <span className="truncate">
                    {p.nama}{" "}
                    <span className="text-blue-900/60">({p.kelas})</span>
                  </span>
                </label>
              ))}

              {filteredHadirList.length === 0 && (
                <div className="text-sm text-blue-900/70">
                  Belum ada peserta di kategori ini. Coba kategori lain atau
                  tandai hadir di menu Absen.
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-3">
              <span className="text-sm text-blue-900/80">
                Dipilih: <b>{selectedIds.length}</b> peserta
              </span>
              <button
                onClick={attachPesertaAndGenerate}
                disabled={saving || selectedIds.length < 2}
                className={`bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg ${
                  saving ? "opacity-60" : ""
                }`}
              >
                {saving ? "Proses..." : "Generate Bracket"}
              </button>
            </div>
          </div>
        )}

        {/* Bracket Viewer */}
        {active && active.status !== "draft" && (
          <div className="bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm">
            <h3 className="font-bold mb-3 text-base sm:text-lg">
              {active.nama} — Bracket
            </h3>

            {Array.isArray(active.byes) && active.byes.length > 0 && (
              <div className="text-xs text-blue-900/70 mb-2">
                Auto-lolos (BYE):{" "}
                {active.byes
                  .map((id) => pesertaMap.get(id)?.nama || id)
                  .join(", ")}
              </div>
            )}

            {active.rounds?.length ? (
              <div className="overflow-x-auto">
                <div className="flex gap-3 sm:gap-6 min-w-max">
                  {active.rounds.map((round, rIdx) => (
                    <div key={rIdx} className="min-w-[220px] sm:min-w-[260px]">
                      <div className="text-sm font-semibold mb-2">
                        Round {rIdx + 1}
                        {active.currentRound === rIdx &&
                        active.status !== "finished"
                          ? " (Current)"
                          : ""}
                      </div>
                      <div className="flex flex-col gap-2">
                        {(round.matches || []).map((m, i) => {
                          const a = pesertaMap.get(m.aId);
                          const b = pesertaMap.get(m.bId);
                          const aName = a?.nama || m.aId;
                          const bName = b?.nama || m.bId;
                          const isCurrent =
                            active.currentRound === rIdx &&
                            active.status !== "finished";

                          return (
                            <div
                              key={i}
                              className="bg-blue-50 border border-blue-200 rounded-lg p-3"
                            >
                              <div
                                className={`px-2 py-1 rounded text-sm ${
                                  m.winnerId === m.aId
                                    ? "bg-green-500 font-semibold"
                                    : ""
                                }`}
                              >
                                {aName}
                              </div>
                              <div
                                className={`px-2 py-1 rounded mt-1 text-sm ${
                                  m.winnerId === m.bId
                                    ? "bg-green-500 font-semibold"
                                    : ""
                                }`}
                              >
                                {bName}
                              </div>

                              {isCurrent && (
                                <div className="flex gap-2 mt-2">
                                  <button
                                    onClick={() => setWinner(i, m.aId)}
                                    className="flex-1 bg-yellow-200 hover:bg-yellow-400 text-xs sm:text-sm px-2 py-1 rounded"
                                  >
                                    Winner: {aName}
                                  </button>
                                  <button
                                    onClick={() => setWinner(i, m.bId)}
                                    className="flex-1 bg-yellow-200 hover:bg-yellow-400 text-xs sm:text-sm px-2 py-1 rounded"
                                  >
                                    Winner: {bName}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row gap-2">
                  {active.status === "finished" ? (
                    <>
                      <div className="text-green-700 font-bold">
                        🏆 Juara:{" "}
                        {(() => {
                          const lastRound =
                            active.rounds[active.rounds.length - 1];
                          const lastMatch = lastRound?.matches?.[0];
                          const champ = pesertaMap.get(lastMatch?.winnerId);
                          return champ?.nama || lastMatch?.winnerId || "—";
                        })()}
                      </div>

                      {/* 👉 Export PDF cuma muncul kalau status finished */}
                      <button
                        onClick={exportActiveLombaPdf}
                        className="bg-gray-800 hover:bg-black text-white px-4 py-2 rounded-lg"
                      >
                        Export PDF
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={advanceRound}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                    >
                      Lanjut ke Round Berikutnya
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-sm text-blue-900/70">
                Belum ada bracket. Pilih peserta lalu klik “Generate Bracket”.
              </div>
            )}
          </div>
        )}

        {/* Modal hapus (reusable) */}
        <ConfirmModal
          open={openConfirm}
          title="Hapus Lomba"
          description={`Yakin hapus lomba "${
            target?.nama || ""
          }"? Aksi ini tidak bisa dibatalkan.`}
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
