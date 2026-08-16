import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/init";
import {
  collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp,
} from "firebase/firestore";
import { FaTrashAlt, FaPlus, FaUsers, FaUser } from "react-icons/fa";
import { HiOutlineTrophy } from "react-icons/hi2";
import Head from "next/head";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, PageHeader, Section, EmptyState, StatusBadge } from "@/components/ui/Primitives";
import useLombaList from "./hooks/useLombaList";
import usePesertaHadir from "./hooks/usePesertaHadir";
import PesertaSelector from "./PesertaSelector";
import MatchBuilder from "./MatchBuilder";
import BracketView from "./BracketView";
import { newId, hasWinner } from "./utils/matchUtils";
import {
  autoBuildMatchesForIndividu, clearMatchWinner, clearPlacement,
  disqualifySide, isLombaFinished, isSideDisqualified, setMatchWinner,
  setPlacement, undisqualifySide,
} from "./utils/bracketOps";

const MAX_ACTIVE = 6;

export default function BracketLomba() {
  const { showToast } = useToast();
  const { lombaList, active, activeId, setActiveId, activeCount, loading } = useLombaList();
  const { allHadir, counts, loading: loadingPeserta } = usePesertaHadir();

  const [builderStep, setBuilderStep] = useState("none");
  const [draftMatches, setDraftMatches] = useState({});
  const [saving, setSaving] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const [namaLomba, setNamaLomba] = useState("");
  const [lombaType, setLombaType] = useState("tim");
  const [lombaFormat, setLombaFormat] = useState("multi_round");
  const [matchSize, setMatchSize] = useState(4);

  const [openConfirm, setOpenConfirm] = useState(false);
  const [targetDelete, setTargetDelete] = useState(null);

  useEffect(() => {
    setBuilderStep("none");
    setDraftMatches({});
  }, [activeId]);

  const activeType = active?.type || "tim";
  const activeFormat = active?.format || "multi_round";
  const activeMatchSize = active?.matchSize || 4;

  const pesertaMap = useMemo(() => {
    const m = new Map();
    (active?.pesertaIds || []).forEach((id) => {
      const p = allHadir.find((x) => x.id === id);
      if (p) m.set(id, p);
    });
    return m;
  }, [active, allHadir]);

  const isLegacyLomba = useMemo(() => {
    if (!active) return false;
    const r0 = active.rounds?.[0];
    if (!r0) return false;
    if (Array.isArray(r0.matchIds)) return false;
    if (Array.isArray(r0.matches)) return true;
    return false;
  }, [active]);

  const isLegacyFormat = useMemo(() => {
    if (!active || activeType !== "individu") return false;
    return activeFormat === "single_elim" || activeFormat === "group_knockout";
  }, [active, activeType, activeFormat]);

  async function handleCreateLomba() {
    if (!namaLomba.trim()) { showToast("Isi nama lomba dulu.", "warn"); return; }
    if (activeCount >= MAX_ACTIVE) {
      showToast(`Maksimal ${MAX_ACTIVE} lomba aktif. Selesaikan dulu yang lain.`, "warn");
      return;
    }
    try {
      setSaving(true);
      const payload = {
        nama: namaLomba.trim(),
        createdAt: serverTimestamp(),
        status: "draft",
        type: lombaType,
        pesertaIds: [],
        matches: {},
        rounds: [],
        currentRound: 0,
      };
      if (lombaType === "individu") {
        payload.format = lombaFormat;
        if (lombaFormat === "multi_round") {
          payload.matchSize = Math.max(2, Math.min(6, Number(matchSize) || 4));
        }
      }
      const ref = await addDoc(collection(db, "lomba"), payload);
      setActiveId(ref.id);
      setNamaLomba("");
      setLombaType("tim");
      setLombaFormat("multi_round");
      setMatchSize(4);
      setBuilderStep("pick-peserta");
      showToast(`Lomba "${namaLomba.trim()}" dibuat. Pilih pesertanya.`, "success");
    } catch (e) {
      showToast("Gagal membuat lomba: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmPeserta(selectedIds) {
    if (!active) return;
    try {
      setSaving(true);
      if (activeType === "individu" && selectedIds.length >= 2) {
        const { matches, rounds } = autoBuildMatchesForIndividu(selectedIds, activeFormat, activeMatchSize);
        await updateDoc(doc(db, "lomba", active.id), {
          pesertaIds: selectedIds, matches, rounds, currentRound: 0, status: "ongoing",
        });
        setBuilderStep("none");
        showToast(`Lomba dimulai! ${Object.keys(matches).length} match di round 1.`, "success");
      } else {
        await updateDoc(doc(db, "lomba", active.id), { pesertaIds: selectedIds });
        setBuilderStep("build");
      }
    } catch (e) {
      showToast("Gagal simpan peserta: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBracket(matches) {
    if (!active) return;
    const matchIds = Object.keys(matches);
    if (matchIds.length === 0) { showToast("Bracket kosong.", "warn"); return; }
    try {
      setSaving(true);
      const isSingleMatchFinal = matchIds.length === 1;
      await updateDoc(doc(db, "lomba", active.id), {
        matches,
        rounds: [{ matchIds, ...(isSingleMatchFinal ? { isFinalMatch: true } : {}) }],
        currentRound: 0,
        status: "ongoing",
      });
      setBuilderStep("none");
      showToast("Bracket disimpan. Lomba dimulai!", "success");
    } catch (e) {
      showToast("Gagal simpan bracket: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSetWinner(matchId, sideIdx) {
    if (!active) return;
    const next = setMatchWinner(active.matches || {}, matchId, sideIdx);
    try { await updateDoc(doc(db, "lomba", active.id), { matches: next }); }
    catch (e) { showToast("Gagal set pemenang: " + e.message, "error"); }
  }
  async function handleClearWinner(matchId) {
    if (!active) return;
    const next = clearMatchWinner(active.matches || {}, matchId);
    try { await updateDoc(doc(db, "lomba", active.id), { matches: next }); }
    catch (e) { showToast("Gagal batal pemenang: " + e.message, "error"); }
  }
  async function handleDisqualify(matchId, sideIdx) {
    if (!active) return;
    const next = disqualifySide(active.matches || {}, matchId, sideIdx);
    try { await updateDoc(doc(db, "lomba", active.id), { matches: next }); }
    catch (e) { showToast("Gagal diskualifikasi: " + e.message, "error"); }
  }
  async function handleUndisqualify(matchId, sideIdx) {
    if (!active) return;
    const next = undisqualifySide(active.matches || {}, matchId, sideIdx);
    try { await updateDoc(doc(db, "lomba", active.id), { matches: next }); }
    catch (e) { showToast("Gagal batalkan DQ: " + e.message, "error"); }
  }

  async function handleAdvanceRound() {
    if (!active) return;
    const r = active.currentRound || 0;
    const currentRoundData = active.rounds?.[r];
    if (!currentRoundData) return;

    const allDone = currentRoundData.matchIds.every((mid) => hasWinner(active.matches?.[mid]));
    if (!allDone) { showToast("Lengkapi pemenang di semua match dulu.", "warn"); return; }

    try {
      setAdvancing(true);
      const winners = currentRoundData.matchIds
        .map((mid) => {
          const m = active.matches[mid];
          if (!m) return null;
          if (m.placements && m.placements[1] != null) return m.sides?.[m.placements[1]] || null;
          if (m.winner == null) return null;
          return m.sides?.[m.winner];
        })
        .filter(Boolean);

      if (winners.length <= 1) {
        await updateDoc(doc(db, "lomba", active.id), { status: "finished" });
        showToast("Lomba selesai!", "success");
        return;
      }

      const shouldCreateFinalRound = winners.length > 1 && winners.length <= 3;

      if (shouldCreateFinalRound) {
        const finalId = newId("m");
        const finalMatch = {
          id: finalId,
          sides: winners.slice(0, Math.max(winners.length, 1)),
          winner: null,
          disqualified: [],
        };
        const nextMatches = { ...(active.matches || {}), [finalId]: finalMatch };
        const nextRounds = [...(active.rounds || []), { matchIds: [finalId], isFinalMatch: true }];
        await updateDoc(doc(db, "lomba", active.id), {
          matches: nextMatches, rounds: nextRounds, currentRound: r + 1,
        });
        showToast(`Masuk Final. ${winners.length} tim rebut podium.`, "success");
        return;
      }

      const shuffled = [...winners].sort(() => Math.random() - 0.5);
      const newMatches = { ...(active.matches || {}) };
      const newMatchIds = [];
      if (activeType === "individu" && activeFormat === "multi_round") {
        const size = activeMatchSize;
        const total = Math.max(1, Math.ceil(shuffled.length / size));
        for (let i = 0; i < total; i++) {
          const slice = shuffled.slice(i * size, (i + 1) * size);
          const isLast = i === total - 1;
          const isBye = isLast && slice.length === 1;
          const id = newId("m");
          const m = {
            id,
            sides: slice.map((s) => ({ members: Array.isArray(s?.members) ? s.members : [] })),
            winner: isBye ? 0 : null,
            disqualified: [],
          };
          if (isBye) m.isBye = true;
          while (m.sides.length < size) m.sides.push({ members: [] });
          newMatches[id] = m;
          newMatchIds.push(id);
        }
      } else {
        for (let i = 0; i < shuffled.length; i += 2) {
          const a = shuffled[i]; const b = shuffled[i + 1];
          if (a && b) {
            const id = newId("m");
            newMatches[id] = { id, sides: [a, b], winner: null, disqualified: [] };
            newMatchIds.push(id);
          } else if (a && !b) {
            const id = newId("m");
            newMatches[id] = { id, sides: [a], winner: 0, disqualified: [], isBye: true };
            newMatchIds.push(id);
          }
        }
      }
      const nextRounds = [...(active.rounds || []), { matchIds: newMatchIds }];
      await updateDoc(doc(db, "lomba", active.id), {
        matches: newMatches, rounds: nextRounds, currentRound: r + 1,
      });
      showToast(`Masuk Round ${r + 2}. Sisa ${winners.length} peserta.`, "info");
    } catch (e) {
      showToast("Gagal lanjut round: " + e.message, "error");
    } finally {
      setAdvancing(false);
    }
  }

  async function handleSetPlacement(matchId, place, sideIdx) {
    if (!active) return;
    const next = setPlacement(active.matches || {}, matchId, place, sideIdx);
    const updates = { matches: next };
    if (isLombaFinished(active.rounds || [], next)) updates.status = "finished";
    try { await updateDoc(doc(db, "lomba", active.id), updates); }
    catch (e) { showToast("Gagal set juara: " + e.message, "error"); }
  }
  async function handleClearPlacement(matchId, place) {
    if (!active) return;
    const next = clearPlacement(active.matches || {}, matchId, place);
    try { await updateDoc(doc(db, "lomba", active.id), { matches: next }); }
    catch (e) { showToast("Gagal batal juara: " + e.message, "error"); }
  }

  async function handleEditPesertaSet() { if (active) setBuilderStep("pick-peserta"); }
  async function handleEditBracket() {
    if (active) { setDraftMatches(active.matches || {}); setBuilderStep("build"); }
  }

  function askDelete(lomba) {
    setTargetDelete({ id: lomba.id, nama: lomba.nama || "Tanpa nama" });
    setOpenConfirm(true);
  }
  async function doDelete() {
    if (!targetDelete?.id) return;
    try {
      await deleteDoc(doc(db, "lomba", targetDelete.id));
      if (activeId === targetDelete.id) setActiveId(null);
      showToast(`Lomba "${targetDelete.nama}" dihapus.`, "success");
    } catch (e) {
      showToast("Gagal hapus: " + e.message, "error");
    } finally {
      setOpenConfirm(false);
      setTargetDelete(null);
    }
  }

  async function handleExportPdf() {
    if (!active) return;
    const finishedByData = isLombaFinished(active.rounds || [], active.matches || {});
    if (!finishedByData) { showToast("Lomba belum selesai.", "warn"); return; }
    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const marginX = 40;
      let y = 50;
      const formatName = (id) => pesertaMap.get(id)?.nama || `(terhapus: ${id})`;
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(16);
      pdf.text(`Rekap Lomba: ${active.nama || "-"}`, marginX, y); y += 18;
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
      pdf.text(`Tipe: ${activeType === "individu" ? "Individu" : "Tim"} • Tanggal: ${new Date().toLocaleString("id-ID")}`, marginX, y);
      y += 24;
      const rounds = active.rounds || [];
      for (let r = 0; r < rounds.length; r++) {
        const round = rounds[r];
        const label = round.isGroupStage ? `Round ${r + 1} (Group Stage)` : `Round ${r + 1}`;
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(12);
        pdf.text(label, marginX, y); y += 6;
        const rows = (round.matchIds || []).map((mid, i) => {
          const m = active.matches[mid];
          if (!m) return [i + 1, "(match tidak ditemukan)", "—"];
          const sidesText = (m.sides || []).map((s, idx) => {
            const names = (s.members || []).map(formatName).join(" & ");
            const dqTag = Array.isArray(m.disqualified) && m.disqualified.includes(idx) ? " [DQ]" : "";
            return `Team ${idx + 1}: ${names || "—"}${dqTag}`;
          }).join("  •  ");
          const winnerText = m.winner != null && m.sides?.[m.winner]
            ? (m.sides[m.winner].members || []).map(formatName).join(" & ") || `Side ${m.winner + 1}`
            : "—";
          return [i + 1, sidesText, winnerText];
        });
        autoTable(pdf, { startY: y + 8, head: [["#", "Peserta/Team", "Pemenang"]], body: rows,
          styles: { fontSize: 10, cellPadding: 6, overflow: "linebreak" },
          headStyles: { fillColor: [30, 64, 175] },
          margin: { left: marginX, right: marginX }, tableWidth: "auto" });
        y = pdf.lastAutoTable.finalY;
        if (r < rounds.length - 1 && y > 720) { pdf.addPage(); y = 50; }
      }
      const lastRound = rounds[rounds.length - 1];
      const lastMatch = lastRound ? active.matches[lastRound.matchIds[0]] : null;
      y += 20;
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(12);
      pdf.text("Hasil Akhir", marginX, y); y += 16;
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
      if (lastRound?.isSingleWin || lastRound?.isFinalMatch) {
        const placements = lastMatch?.placements || {};
        const placementRows = [1, 2, 3]
          .filter((place) => placements[String(place)] != null)
          .map((place) => {
            const sideIdx = placements[String(place)];
            const side = lastMatch?.sides?.[sideIdx];
            const names = (side?.members || []).map(formatName).join(" & ") || "—";
            return `Juara ${place}: ${names}`;
          });
        if (placementRows.length === 0) {
          pdf.text("Juara: —", marginX, y);
          y += 14;
        } else {
          placementRows.forEach((line) => {
            pdf.text(line, marginX, y);
            y += 14;
          });
        }
      } else {
        let champion = "—";
        if (lastMatch && lastMatch.winner != null && lastMatch.sides?.[lastMatch.winner]) {
          champion = (lastMatch.sides[lastMatch.winner].members || []).map(formatName).join(" & ");
        }
        pdf.text(`Juara: ${champion}`, marginX, y);
      }
      const safeName = (active.nama || "lomba").replace(/[^\w\-]+/g, "_");
      pdf.save(`Rekap_${safeName}.pdf`);
    } catch (e) {
      showToast("Gagal export PDF: " + e.message, "error");
    }
  }

  return (
    <>
      <Head><title>Bracket Lomba · Panitia RT</title></Head>

      <div className="max-w-6xl mx-auto">
        <PageHeader
          eyebrow="Acara"
          title="Bracket Lomba"
          subtitle="Buat maks 6 lomba aktif. Pilih peserta, bangun bracket, tentukan pemenang."
          trailing={
            <StatusBadge tone="brand" size="lg">
              <HiOutlineTrophy size={14} /> {activeCount} / {MAX_ACTIVE} aktif
            </StatusBadge>
          }
        />

        {/* Form buat lomba */}
        <div className="surface p-4 sm:p-5 mb-5">
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <Field
                  label="Nama Lomba"
                  placeholder="Contoh: Tarik Tambang"
                  value={namaLomba}
                  onChange={(e) => setNamaLomba(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateLomba()}
                />
              </div>
              <div className="flex items-end">
                <Button
                  variant="primary"
                  onClick={handleCreateLomba}
                  loading={saving}
                  leftIcon={<FaPlus size={12} />}
                >
                  Buat Lomba
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
              <span className="text-xs font-medium text-ink-700">Tipe:</span>
              <div className="inline-flex rounded-lg border border-ink-200 overflow-hidden">
                <button
                  onClick={() => setLombaType("tim")}
                  className={`px-3 py-1.5 text-xs sm:text-sm inline-flex items-center gap-1.5 font-medium ${
                    lombaType === "tim" ? "bg-brand-700 text-white" : "bg-white text-ink-700 hover:bg-ink-50"
                  }`}
                >
                  <FaUsers size={11} /> Tim
                </button>
                <button
                  onClick={() => setLombaType("individu")}
                  className={`px-3 py-1.5 text-xs sm:text-sm inline-flex items-center gap-1.5 border-l border-ink-200 font-medium ${
                    lombaType === "individu" ? "bg-brand-700 text-white" : "bg-white text-ink-700 hover:bg-ink-50"
                  }`}
                >
                  <FaUser size={11} /> Individu
                </button>
              </div>

              {lombaType === "individu" && (
                <>
                  <span className="text-xs font-medium text-ink-700 sm:ml-2">Format:</span>
                  <div className="inline-flex rounded-lg border border-ink-200 overflow-hidden">
                    <button
                      onClick={() => setLombaFormat("single_win")}
                      className={`px-3 py-1.5 text-xs sm:text-sm font-medium ${
                        lombaFormat === "single_win" ? "bg-brand-700 text-white" : "bg-white text-ink-700 hover:bg-ink-50"
                      }`}
                    >1 Round</button>
                    <button
                      onClick={() => setLombaFormat("multi_round")}
                      className={`px-3 py-1.5 text-xs sm:text-sm border-l border-ink-200 font-medium ${
                        lombaFormat === "multi_round" ? "bg-brand-700 text-white" : "bg-white text-ink-700 hover:bg-ink-50"
                      }`}
                    >Multi-Round</button>
                  </div>

                  {lombaFormat === "multi_round" && (
                    <div className="flex items-center gap-2 sm:ml-2 flex-wrap">
                      <label className="text-xs text-ink-700 font-medium">Peserta/match:</label>
                      <select
                        value={matchSize}
                        onChange={(e) => setMatchSize(Number(e.target.value) || 4)}
                        className="h-9 rounded-lg border border-ink-200 px-2 text-xs bg-white focus:outline-none focus:border-brand-500"
                      >
                        <option value={2}>2 (1v1)</option>
                        <option value={3}>3</option>
                        <option value={4}>4</option>
                        <option value={5}>5</option>
                        <option value={6}>6</option>
                      </select>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* List lomba */}
        {lombaList.length > 0 && (
          <div className="surface p-3 sm:p-4 mb-5">
            <div className="flex flex-wrap gap-2">
              {lombaList.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setActiveId(l.id)}
                  className={`px-3 py-2 rounded-lg border text-sm flex items-center gap-2 font-medium transition-colors ${
                    activeId === l.id
                      ? "bg-brand-700 text-white border-brand-700"
                      : "bg-white text-ink-700 border-ink-200 hover:bg-ink-50"
                  }`}
                >
                  <span className="truncate">{l.nama}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    activeId === l.id ? "bg-white/20 text-white" : "bg-ink-100 text-ink-600"
                  }`}>
                    {l.type === "individu" ? "1v1" : "Tim"}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    l.status === "finished" ? (activeId === l.id ? "bg-emerald-300/30 text-emerald-50" : "bg-emerald-100 text-emerald-800")
                    : l.status === "ongoing" ? (activeId === l.id ? "bg-amber-300/30 text-amber-50" : "bg-amber-100 text-amber-800")
                    : (activeId === l.id ? "bg-white/20 text-white" : "bg-ink-100 text-ink-600")
                  }`}>
                    {l.status === "finished" ? "Selesai" : l.status === "ongoing" ? "Berjalan" : "Draft"}
                  </span>
                </button>
              ))}
            </div>

            {active && (
              <div className="mt-3 pt-3 border-t border-ink-100 flex flex-col sm:flex-row sm:items-center gap-2">
                <p className="text-sm text-ink-700">
                  Aktif: <b className="text-ink-900">{active.nama}</b>
                  <span className="text-ink-500"> · {activeType === "individu" ? "Individu" : "Tim"} · </span>
                  <StatusBadge tone={active.status === "finished" ? "success" : active.status === "ongoing" ? "warning" : "neutral"} size="sm">
                    {active.status}
                  </StatusBadge>
                </p>
                <div className="sm:ml-auto flex gap-2 flex-wrap">
                  {active.status === "draft" && (
                    <Button variant="secondary" size="sm" onClick={handleEditPesertaSet}>
                      {active.pesertaIds?.length ? "Edit Peserta" : "Pilih Peserta"}
                    </Button>
                  )}
                  {active.status === "ongoing" && activeType === "tim" && (
                    <Button variant="secondary" size="sm" onClick={handleEditBracket}>
                      Edit Bracket
                    </Button>
                  )}
                  <Button
                    variant="danger-soft"
                    size="sm"
                    onClick={() => askDelete(active)}
                    leftIcon={<FaTrashAlt size={11} />}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active content */}
        {loading && <EmptyState icon={<HiOutlineTrophy size={20} />} title="Memuat data lomba…" />}

        {!loading && !active && lombaList.length === 0 && (
          <EmptyState
            icon={<HiOutlineTrophy size={20} />}
            title="Belum ada lomba"
            description="Buat lomba pertama di atas. Maks 6 lomba aktif sekaligus."
          />
        )}

        {active && isLegacyLomba && (
          <div className="surface-muted p-3 sm:p-4 text-sm text-amber-800">
            Format lomba lama (v1) terdeteksi. Data tidak bisa ditampilkan di versi baru. Silakan hapus dan buat ulang dengan format terbaru.
          </div>
        )}

        {active && isLegacyFormat && !isLegacyLomba && (
          <div className="surface-muted p-3 sm:p-4 text-sm text-amber-800">
            Format lomba v2 (<b>{activeFormat}</b>) sudah tidak didukung. Silakan hapus dan buat ulang dengan format terbaru (1 Round atau Multi-Round).
          </div>
        )}

        {active && active.status === "draft" && builderStep === "pick-peserta" && !isLegacyLomba && (
          <div className="surface p-3 sm:p-4">
            {loadingPeserta ? (
              <EmptyState icon={<HiOutlineTrophy size={20} />} title="Memuat peserta…" />
            ) : (
              <PesertaSelector
                pesertaList={allHadir}
                selectedIds={active.pesertaIds || []}
                onConfirm={handleConfirmPeserta}
                onCancel={() => setBuilderStep("none")}
              />
            )}
            <p className="mt-2 text-[11px] text-ink-500 text-center">
              K1–6 ({counts.k1to6}) · K7–9 ({counts.k7to9}) · K10–12 ({counts.k10to12}) · Kuliah/Kerja ({counts.kuliah}) · Ibu/Bapak ({counts.ibubapak})
            </p>
          </div>
        )}

        {active && active.status === "draft" && activeType === "tim" && builderStep === "build" && !isLegacyLomba && (
          <div className="surface p-3 sm:p-4">
            <MatchBuilder
              pesertaList={allHadir.filter((p) => (active.pesertaIds || []).includes(p.id))}
              initialMatches={draftMatches}
              onSave={handleSaveBracket}
              onCancel={() => setBuilderStep("none")}
              saving={saving}
              lombaType={activeType}
            />
          </div>
        )}

        {active && (active.status === "ongoing" || active.status === "finished") && !isLegacyLomba && !isLegacyFormat && (
          <BracketView
            active={active}
            pesertaMap={pesertaMap}
            onSetWinner={handleSetWinner}
            onClearWinner={handleClearWinner}
            onSetPlacement={handleSetPlacement}
            onClearPlacement={handleClearPlacement}
            onDisqualify={handleDisqualify}
            onUndisqualify={handleUndisqualify}
            onAdvanceRound={handleAdvanceRound}
            onExportPdf={handleExportPdf}
            advancing={advancing}
          />
        )}

        <ConfirmModal
          open={openConfirm}
          title="Hapus Lomba"
          description={`Yakin hapus lomba "${targetDelete?.nama || ""}"? Aksi ini tidak bisa dibatalkan.`}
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
