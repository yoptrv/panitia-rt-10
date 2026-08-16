// src/components/ui/BracketLomba/utils/matchUtils.js
// ============================================================
// Helper kecil untuk generate id, clone data, format display.
// ============================================================

/** ID pendek - pakai crypto.randomUUID() jika ada, fallback ke timestamp. */
export function newId(prefix = "m") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

/** Deep clone aman untuk Firestore objects. */
export function deepClone(value) {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      /* fallback */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

/** Acak array (Fisher-Yates) - tidak mutate input. */
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Cek apakah sebuah match sudah punya pemenang. */
export function hasWinner(match) {
  if (!match) return false;
  return (
    match.winner !== null &&
    match.winner !== undefined &&
    match.winner !== "" &&
    !(typeof match.winner === "number" && Number.isNaN(match.winner))
  );
}

/** Hitung total peserta unik di semua match. */
export function countPesertaInMatches(matches = {}) {
  const set = new Set();
  Object.values(matches).forEach((m) => {
    (m.sides || []).forEach((s) => {
      (s.members || []).forEach((id) => set.add(id));
    });
  });
  return set.size;
}

/** Cari match berdasarkan id dengan null safety. */
export function findMatch(matches, matchId) {
  return matches?.[matchId] || null;
}

/* ============================================================
 * Display helpers
 * ============================================================ */

/** Label tipe lomba: "Tim" atau "Individu". Default ke "Tim" untuk legacy. */
export function formatLombaType(t) {
  return t === "individu" ? "Individu" : "Tim";
}

/** Label format lomba. */
export function formatLombaFormat(f) {
  switch (f) {
    case "single_win":
      return "1 Round";
    case "multi_round":
    default:
      return "Multi-Round";
  }
}

/** Label match size: "4/match" atau "" jika tidak ada. */
export function formatMatchSize(s) {
  if (!s) return "";
  return `${s}/match`;
}

/** Label singkat untuk lomba: mis. "Individu • Multi-Round • 4/match" atau "Tim". */
export function formatLombaLabel(lomba = {}) {
  const type = formatLombaType(lomba.type);
  if (lomba.type === "individu") {
    const fmt = formatLombaFormat(lomba.format);
    const size = formatMatchSize(lomba.matchSize);
    return size ? `${type} • ${fmt} • ${size}` : `${type} • ${fmt}`;
  }
  return type;
}
