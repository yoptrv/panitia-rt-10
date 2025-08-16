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

/* ================= helpers ================= */

// acak array
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}


function makeMatchesFFA(ids, size = 2) {
  const out = [];
  for (let i = 0; i < ids.length; i += size) {
    const slice = ids.slice(i, i + size);

    if (slice.length === 1) {
      // BYE: match 1 orang, auto pemenang
      out.push({ ids: slice, winnerId: slice[0], isBye: true });
    } else if (slice.length > 1) {
      // normal match
      out.push({ ids: slice, winnerId: null });
    }
    // slice.length === 0 tidak terjadi
  }
  return out;
}


// TIM: pecah peserta menjadi tim (size 2 atau 3)
function chunkTeams(ids, teamSize) {
  const teams = [];
  for (let i = 0; i < ids.length; i += teamSize) {
    const slice = ids.slice(i, i + teamSize);
    teams.push(slice);
  }
  return teams;
}

// TIM: Firestore anti nested array → bungkus tim jadi object { members: [...] }
function makeMatchesTeams(teams) {
  const matches = [];
  let carry = null;
  const pool = [...teams];
  if (pool.length % 2 === 1) carry = pool.pop();

  for (let i = 0; i < pool.length; i += 2) {
    matches.push({
      teams: [{ members: pool[i] }, { members: pool[i + 1] }],
      winnerTeam: null,
    });
  }
  if (carry) {
    // BYE: satu tim auto lolos
    matches.push({ teams: [{ members: carry }], winnerTeam: 0 });
  }
  return matches;
}

// ambil anggota tim, kompatibel untuk bentuk lama (array) & baru ({members:[]})
function getTeamMembers(team) {
  if (Array.isArray(team)) return team; // legacy
  if (team && Array.isArray(team.members)) return team.members; // baru
  return [];
}

/* ================= component ================= */

export default function BracketLomba() {
  const [hadirList, setHadirList] = useState([]);
  const [lombaList, setLombaList] = useState([]);
  const [activeId, setActiveId] = useState(null);

  const [namaLomba, setNamaLomba] = useState("");
  const [selectedPeserta, setSelectedPeserta] = useState({});
  const [saving, setSaving] = useState(false);

  // Mode & ukuran (dipakai saat draft)
  const [mode, setMode] = useState("individual"); // "individual" | "team"
  const [groupSize, setGroupSize] = useState(2); // individu: 2..5
  const [teamSize, setTeamSize] = useState(2); // tim: 2 | 3

  // Format turnamen
  const [format, setFormat] = useState("elimination"); // "elimination" | "single"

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

  // sinkronkan kontrol draft saat user pilih lomba (sekali, biar gak “berubah sendiri”)
  useEffect(() => {
    if (active?.status === "draft") {
      setMode(active?.mode || "individual");
      setGroupSize(Number(active?.groupSize) || 2);
      setTeamSize(Number(active?.teamSize) || 2);
      setFormat(active?.format || "elimination");
    }
  }, [
    active?.id,
    active?.status,
    active?.mode,
    active?.groupSize,
    active?.teamSize,
    active?.format,
  ]);

  // Filter hadir by kelompok kelas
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

  // ===== modal hapus =====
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
        byes: [], // tetap ada utk kompat
        mode, // "individual" | "team"
        groupSize, // individu: 2..5
        teamSize, // tim: 2 | 3
        format, // "elimination" | "single"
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

      // ===== FORMAT: SEKALI MAIN (no rounds) =====
      if (format === "single") {
        if (mode === "team") {
          const size = Math.min(Math.max(teamSize, 2), 3);
          const shuffled = shuffle(selectedIds);
          const teams = chunkTeams(shuffled, size);

          // tiap tim minimal 2 anggota
          if (teams.some((t) => t.length < 2))
            return alert(
              "Jumlah peserta tidak cocok untuk ukuran tim. Tiap tim harus 2–3 orang."
            );
          if (teams.length < 2)
            return alert("Minimal perlu 2 tim untuk memulai.");

          // 1 match, banyak tim
          const match = {
            teams: teams.map((t) => ({ members: t })),
            winnerTeam: null,
          };

          await updateDoc(doc(db, "lomba", active.id), {
            pesertaIds: selectedIds,
            rounds: [{ matches: [match] }],
            byes: [],
            status: "ongoing",
            currentRound: 0,
            mode: "team",
            teamSize: size,
            format: "single",
          });
        } else {
          // individu: satu match berisi semua peserta
          const shuffled = shuffle(selectedIds);
          const match = {
            ids: shuffled,
            winnerId: null,
          };

          await updateDoc(doc(db, "lomba", active.id), {
            pesertaIds: selectedIds,
            rounds: [{ matches: [match] }],
            byes: [],
            status: "ongoing",
            currentRound: 0,
            mode: "individual",
            groupSize, // simpan untuk referensi aja
            format: "single",
          });
        }

        setSelectedPeserta({});
        return;
      }

      // ===== FORMAT: ELIMINASI (rounds biasa) =====
      if (mode === "team") {
        const size = Math.min(Math.max(teamSize, 2), 3);
        const shuffled = shuffle(selectedIds);
        const teams = chunkTeams(shuffled, size);

        if (teams.some((t) => t.length < 2))
          return alert(
            "Jumlah peserta tidak cocok untuk ukuran tim. Tiap tim harus 2–3 orang."
          );
        if (teams.length < 2)
          return alert("Minimal perlu 2 tim untuk memulai.");

        const matches = makeMatchesTeams(teams);

        await updateDoc(doc(db, "lomba", active.id), {
          pesertaIds: selectedIds,
          rounds: [{ matches }],
          byes: [],
          status: "ongoing",
          currentRound: 0,
          mode: "team",
          teamSize: size,
          format: "elimination",
        });
      } else {
        const size = Math.min(Math.max(groupSize, 2), 5);
        const shuffled = shuffle(selectedIds);
        const matches = makeMatchesFFA(shuffle(shuffled), size);

        await updateDoc(doc(db, "lomba", active.id), {
          pesertaIds: selectedIds,
          rounds: [{ matches }],
          byes: [],
          status: "ongoing",
          currentRound: 0,
          mode: "individual",
          groupSize: size,
          format: "elimination",
        });
      }

      setSelectedPeserta({});
    } catch (e) {
      alert("Gagal generate bracket: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  async function setWinner(matchIndex, payload) {
    if (!active) return;
    const r = active.currentRound || 0;
    const rounds = active.rounds
      ? JSON.parse(JSON.stringify(active.rounds))
      : [];
    if (!rounds[r]?.matches) return;

    const m = rounds[r].matches[matchIndex];

    if (Array.isArray(m?.teams)) {
      // payload = teamIndex (0..N-1)
      rounds[r].matches[matchIndex].winnerTeam = payload;
    } else {
      // payload = winnerId
      rounds[r].matches[matchIndex].winnerId = payload;
    }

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

    // FORMAT: SEKALI MAIN → cukup validasi pemenang, lalu selesai
    if ((active.format || format) === "single") {
      const m = curr[0];
      const hasWinner = Array.isArray(m?.teams)
        ? m.winnerTeam !== null && m.winnerTeam !== undefined
        : !!m.winnerId;

      if (!hasWinner) return alert("Pilih pemenang dulu.");
      await updateDoc(doc(db, "lomba", active.id), {
        status: "finished",
        byes: [],
      });
      return;
    }

    // FORMAT: ELIMINASI (round berikutnya)
    // validasi semua match punya pemenang
    const allDone = curr.every((m) =>
      Array.isArray(m?.teams)
        ? m.winnerTeam !== null && m.winnerTeam !== undefined
        : !!m.winnerId
    );
    if (!allDone) return alert("Masih ada match tanpa pemenang.");

    if ((active.mode || mode) === "team") {
      // kumpulkan tim pemenang
      const winnersTeams = curr.map((m) => {
        const idx = m.winnerTeam; // 0/1 (atau 0 untuk BYE)
        const teamObj = m.teams?.[idx];
        return getTeamMembers(teamObj);
      });

      if (winnersTeams.length <= 1) {
        await updateDoc(doc(db, "lomba", active.id), {
          status: "finished",
          byes: [],
        });
        return;
      }

      const pool = shuffle(winnersTeams);
      const nextMatches = makeMatchesTeams(pool);
      const rounds = JSON.parse(JSON.stringify(active.rounds || []));
      rounds.push({ matches: nextMatches });

      await updateDoc(doc(db, "lomba", active.id), {
        rounds,
        currentRound: r + 1,
        byes: [],
      });
    } else {
      // individu/FFA
      const winners = curr.map((m) => m.winnerId);
      if (winners.length <= 1) {
        await updateDoc(doc(db, "lomba", active.id), {
          status: "finished",
          byes: [],
        });
        return;
      }

      const size = Math.min(Math.max(active.groupSize || groupSize, 2), 5);
      const nextMatches = makeMatchesFFA(shuffle(winners), size);
      const rounds = JSON.parse(JSON.stringify(active.rounds || []));
      rounds.push({ matches: nextMatches });

      await updateDoc(doc(db, "lomba", active.id), {
        rounds,
        currentRound: r + 1,
        byes: [],
      });
    }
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

        const rows = (round.matches || []).map((m, i) => {
          if (Array.isArray(m?.teams)) {
            // mode tim — bisa >2 tim
            const teamsText = m.teams
              .map((t, idx) => {
                const names = getTeamMembers(t).map(formatName).join(", ");
                return `Tim ${idx + 1}: ${names}`;
              })
              .join("  •  ");
            let winnerText = "—";
            if (typeof m.winnerTeam === "number") {
              const winNames = getTeamMembers(m.teams[m.winnerTeam])
                .map(formatName)
                .join(", ");
              winnerText = winNames || `Tim ${m.winnerTeam + 1}`;
            }
            return [i + 1, teamsText, winnerText];
          } else {
            // mode individu/FFA
            const parts =
              Array.isArray(m.ids) && m.ids.length
                ? m.ids
                : [m.aId, m.bId].filter(Boolean);
            const pesertaText = parts.map((id) => formatName(id)).join(" • ");
            const winnerText = m.winnerId ? formatName(m.winnerId) : "—";
            return [i + 1, pesertaText, winnerText];
          }
        });

        autoTable(doc, {
          startY: y + 8,
          head: [["#", "Peserta/Tim", "Pemenang"]],
          body: rows,
          styles: { fontSize: 10, cellPadding: 6, overflow: "linebreak" },
          headStyles: { fillColor: [30, 64, 175] },
          margin: { left: marginX, right: marginX },
          tableWidth: "auto",
        });

        // @ts-ignore
        y = doc.lastAutoTable.finalY;

        if (r < rounds.length - 1 && y > 720) {
          doc.addPage();
          y = 50;
        }
      }
    }

    // Juara
    const lastRound = rounds[rounds.length - 1];
    const lastMatch = lastRound?.matches?.[0];
    let champion = "—";
    if (Array.isArray(lastMatch?.teams)) {
      if (typeof lastMatch.winnerTeam === "number") {
        const names = getTeamMembers(lastMatch.teams[lastMatch.winnerTeam])
          .map(formatName)
          .join(", ");
        champion = names || `Tim ${lastMatch.winnerTeam + 1}`;
      }
    } else if (lastMatch?.winnerId) {
      champion = formatName(lastMatch.winnerId);
    }

    y += 20;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Hasil Akhir", marginX, y);
    y += 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(`Juara: ${champion}`, marginX, y);

    const safeName = (active.nama || "lomba").replace(/[^\w\-]+/g, "_");
    doc.save(`Rekap_${safeName}.pdf`);
  }

  /* ================= UI ================= */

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

              {/* Tombol hapus lomba aktif */}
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

            {/* Mode: Individu / Tim */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-sm text-blue-900/80">Mode:</span>
              {["individual", "team"].map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 rounded-full text-sm border ${
                    mode === m
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                  }`}
                >
                  {m === "individual" ? "Individu" : "Tim"}
                </button>
              ))}
            </div>

            {/* Format: Eliminasi / Sekali Main */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-sm text-blue-900/80">Format:</span>
              {["elimination", "single"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`px-3 py-1.5 rounded-full text-sm border ${
                    format === f
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                  }`}
                >
                  {f === "elimination" ? "Eliminasi" : "Sekali Main"}
                </button>
              ))}
            </div>

            {/* Ukuran (tergantung mode) */}
            {mode === "individual" ? (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-sm text-blue-900/80">Jumlah:</span>
                {[2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setGroupSize(n)}
                    className={`px-3 py-1.5 rounded-full text-sm border ${
                      groupSize === n
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                    }`}
                  >
                    {n} orang
                  </button>
                ))}
                <span className="text-xs text-blue-900/60">
                  {format === "single"
                    ? "(abaikan, semua peserta jadi 1 match)"
                    : "(dipakai saat Generate)"}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-sm text-blue-900/80">Ukuran tim:</span>
                {[2, 3].map((n) => (
                  <button
                    key={n}
                    onClick={() => setTeamSize(n)}
                    className={`px-3 py-1.5 rounded-full text-sm border ${
                      teamSize === n
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                    }`}
                  >
                    {n} orang
                  </button>
                ))}
                <span className="text-xs text-blue-900/60">
                  {format === "single"
                    ? "(tetap dipakai untuk bikin tim, tapi semua tim masuk 1 match)"
                    : "(dipakai saat Generate)"}
                </span>
              </div>
            )}

            {/* Segmented filter kelas */}
            <span className="text-sm text-blue-900/80">Pilih Peserta:</span>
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

            {active.rounds?.length ? (
              <div className="overflow-x-auto">
                <div className="flex gap-3 sm:gap-6 min-w-max">
                  {active.rounds.map((round, rIdx) => (
                    <div key={rIdx} className="min-w-[220px] sm:min-w-[260px]">
                      <div className="text-sm font-semibold mb-2">
                        {active.format === "single"
                          ? "Sekali Main"
                          : `Round ${rIdx + 1}`}
                        {active.currentRound === rIdx &&
                        active.status !== "finished"
                          ? " (Current)"
                          : ""}
                      </div>

                      <div className="flex flex-col gap-2">
                        {(round.matches || []).map((m, i) => {
                          const isCurrent =
                            active.currentRound === rIdx &&
                            active.status !== "finished";

                          // MODE TIM (bisa banyak tim sekaligus)
                          if (Array.isArray(m?.teams)) {
                            const win = m.winnerTeam;

                            return (
                              <div
                                key={i}
                                className="bg-blue-50 border border-blue-200 rounded-lg p-3"
                              >
                                <div className="flex flex-col gap-1">
                                  {m.teams.map((t, idx) => {
                                    const names = getTeamMembers(t).map(
                                      (id) => pesertaMap.get(id)?.nama || id
                                    );
                                    const isWin = win === idx;
                                    return (
                                      <div
                                        key={idx}
                                        className={`px-2 py-1 rounded text-sm ${
                                          isWin
                                            ? "bg-green-500 font-semibold"
                                            : ""
                                        }`}
                                      >
                                        {`Tim ${idx + 1}: ${names.join(", ")}`}
                                      </div>
                                    );
                                  })}
                                </div>

                                {isCurrent && m.teams.length > 1 && (
                                  <div className="flex flex-wrap gap-2 mt-2">
                                    {m.teams.map((_, idx) => (
                                      <button
                                        key={idx}
                                        onClick={() => setWinner(i, idx)}
                                        className="flex-1 min-w-[120px] bg-yellow-200 hover:bg-yellow-400 text-xs sm:text-sm px-2 py-1 rounded"
                                      >
                                        Menang: Tim {idx + 1}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          }

                          // MODE INDIVIDU / FFA (m.ids bisa >2)
                          const participants =
                            Array.isArray(m.ids) && m.ids.length
                              ? m.ids
                              : [m.aId, m.bId].filter(Boolean);

                          return (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="flex flex-col gap-1">
                                {participants.map((pid, idx) => {
                                  const name = pesertaMap.get(pid)?.nama || pid;
                                  const isWinner = m.winnerId === pid;
                                  return (
                                    <div
                                      key={pid || idx}
                                      className={`px-2 py-1 rounded text-sm ${
                                        isWinner
                                          ? "bg-green-500 font-semibold"
                                          : ""
                                      }`}
                                    >
                                      {name}
                                      {participants.length === 1 && (
                                        <span className="ml-2 text-xs text-blue-900/70">
                                          (BYE)
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Kalau BYE (1 peserta), gak perlu tombol pilih pemenang */}
                              {isCurrent && participants.length > 1 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {participants.map((pid, idx) => {
                                    const name =
                                      pesertaMap.get(pid)?.nama || pid;
                                    return (
                                      <button
                                        key={pid || idx}
                                        onClick={() => setWinner(i, pid)}
                                        className="flex-1 min-w-[120px] bg-yellow-200 hover:bg-yellow-400 text-xs sm:text-sm px-2 py-1 rounded"
                                      >
                                        Winner: {name}
                                      </button>
                                    );
                                  })}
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

                          if (Array.isArray(lastMatch?.teams)) {
                            if (typeof lastMatch.winnerTeam === "number") {
                              const names = getTeamMembers(
                                lastMatch.teams[lastMatch.winnerTeam]
                              )
                                .map((id) => pesertaMap.get(id)?.nama || id)
                                .join(", ");
                              return names || `Tim ${lastMatch.winnerTeam + 1}`;
                            }
                            return "—";
                          } else {
                            const champ = pesertaMap.get(lastMatch?.winnerId);
                            return champ?.nama || lastMatch?.winnerId || "—";
                          }
                        })()}
                      </div>

                      {/* Export PDF hanya saat finished */}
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
                      {(active.format || format) === "single"
                        ? "Selesaikan Lomba"
                        : "Lanjut ke Round Berikutnya"}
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
