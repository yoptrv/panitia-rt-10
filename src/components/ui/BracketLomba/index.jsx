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

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pairIntoMatches(ids) {
  const copy = [...ids];
  const byes = [];
  if (copy.length % 2 === 1) byes.push(copy.pop());
  const matches = [];
  for (let i = 0; i < copy.length; i += 2) {
    matches.push({ aId: copy[i], bId: copy[i + 1], winnerId: null });
  }
  return { matches, byes };
}

export default function BracketLomba() {
  const [hadirList, setHadirList] = useState([]);
  const [lombaList, setLombaList] = useState([]);
  const [activeId, setActiveId] = useState(null);

  const [namaLomba, setNamaLomba] = useState("");
  const [selectedPeserta, setSelectedPeserta] = useState({});
  const [saving, setSaving] = useState(false);

  // Peserta hadir (ambil dari koleksi "peserta" yang hadir == true)
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.hadir === true);
      setHadirList(rows);
    });
    return () => unsub();
  }, []);

  // Lomba terbaru dulu
  useEffect(() => {
    const q = query(collection(db, "lomba"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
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

  const toggleSelect = (id) =>
    setSelectedPeserta((s) => ({ ...s, [id]: !s[id] }));
  const selectedIds = useMemo(
    () => Object.keys(selectedPeserta).filter((k) => selectedPeserta[k]),
    [selectedPeserta]
  );

  async function createLomba() {
    if (!namaLomba.trim()) return alert("Isi nama lomba dulu.");
    if (activeCount >= 5)
      return alert("Maks 6 lomba aktif. Selesaikan dulu yang lain.");
    try {
      setSaving(true);
      const ref = await addDoc(collection(db, "lomba"), {
        nama: namaLomba.trim(),
        createdAt: serverTimestamp(),
        status: "draft",
        pesertaIds: [],
        rounds: [], // <- array of objects {matches: []}
        currentRound: 0,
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
      const shuffled = shuffle(selectedIds);
      const { matches, byes } = pairIntoMatches(shuffled);
      await updateDoc(doc(db, "lomba", active.id), {
        pesertaIds: selectedIds,
        rounds: [{ matches }], // ✅ anti nested arrays
        byes, // simpan bye (peserta auto lolos)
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
    if (!curr.every((m) => m.winnerId))
      return alert("Masih ada match tanpa pemenang.");

    let pool = curr.map((m) => m.winnerId);
    if (r === 0 && Array.isArray(active.byes) && active.byes.length) {
      pool = [...pool, ...active.byes];
    }
    if (pool.length === 1) {
      await updateDoc(doc(db, "lomba", active.id), { status: "finished" });
      return;
    }
    const { matches, byes } = pairIntoMatches(pool);
    const rounds = JSON.parse(JSON.stringify(active.rounds || []));
    rounds.push({ matches });
    await updateDoc(doc(db, "lomba", active.id), {
      rounds,
      currentRound: r + 1,
      byes,
    });
  }

  async function removeLomba(id) {
    if (!confirm("Hapus lomba ini?")) return;
    try {
      await deleteDoc(doc(db, "lomba", id));
      if (activeId === id) setActiveId(null);
    } catch (e) {
      alert("Gagal hapus: " + e.message);
    }
  }

  // ============= UI =============
  return (
    <div className="bg-blue-100 p-4 sm:p-6 rounded-2xl shadow-lg">
      {/* Header */}
      <header className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold">Bracket Lomba</h2>
          <p className="text-xs sm:text-sm text-blue-900/70">
            Buat maks 5 lomba, pilih peserta hadir, generate bracket, tentukan
            pemenang per ronde.
          </p>
        </div>
        <span className="self-start sm:self-auto text-[10px] sm:text-xs bg-blue-600 text-white px-2 py-1 sm:px-3 sm:py-1 rounded-full">
          #CupStyle
        </span>
      </header>

      {/* Buat Lomba (responsive form) */}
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
          Lomba aktif: <b>{activeCount}</b> / 6
        </div>
      </div>

      {/* List Lomba (chip, horizontal wrap on mobile) */}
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
            <button
              onClick={() => removeLomba(active.id)}
              className="sm:ml-auto text-red-600 hover:underline text-sm self-start"
            >
              Hapus lomba
            </button>
          </div>
        )}
      </div>

      {/* Pilih Peserta (hanya saat draft) */}
      {active && active.status === "draft" && (
        <div className="bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm mb-4 sm:mb-6">
          <h3 className="font-bold mb-3 text-base sm:text-lg">
            Pilih Peserta (yang hadir)
          </h3>
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-auto pr-1">
            {hadirList.map((p) => (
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
                  {p.nama} <span className="text-blue-900/60">({p.kelas})</span>
                </span>
              </label>
            ))}
            {hadirList.length === 0 && (
              <div className="text-sm text-blue-900/70">
                Belum ada peserta hadir. Tandai hadir di menu Absen dulu.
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

      {/* Bracket Viewer (horizontal scroll on mobile) */}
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
                                  ? "bg-green-100 font-semibold"
                                  : ""
                              }`}
                            >
                              {aName}
                            </div>
                            <div
                              className={`px-2 py-1 rounded mt-1 text-sm ${
                                m.winnerId === m.bId
                                  ? "bg-green-100 font-semibold"
                                  : ""
                              }`}
                            >
                              {bName}
                            </div>

                            {isCurrent && (
                              <div className="flex gap-2 mt-2">
                                <button
                                  onClick={() => setWinner(i, m.aId)}
                                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm px-2 py-1 rounded"
                                >
                                  Menang: {aName}
                                </button>
                                <button
                                  onClick={() => setWinner(i, m.bId)}
                                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm px-2 py-1 rounded"
                                >
                                  Menang: {bName}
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

              <div className="mt-3 sm:mt-4">
                {active.status === "finished" ? (
                  <div className="text-green-700 font-bold">
                    🏆 Juara:{" "}
                    {(() => {
                      const lastRound = active.rounds[active.rounds.length - 1];
                      const lastMatch = lastRound?.matches?.[0];
                      const champ = pesertaMap.get(lastMatch?.winnerId);
                      return champ?.nama || lastMatch?.winnerId || "—";
                    })()}
                  </div>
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
    </div>
  );
}
