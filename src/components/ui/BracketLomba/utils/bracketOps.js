// src/components/ui/BracketLomba/utils/bracketOps.js
// ============================================================
// Operasi bracket: bikin match, tambah side, hapus side, dll.
// Semua operasi IMMUTABLE - return object/array baru.
// ============================================================

import { newId, deepClone, hasWinner, shuffle } from "./matchUtils";

/* ============================================================
 * Builder operations (saat lomba masih "draft")
 * ============================================================ */

/**
 * Buat match kosong dengan N side kosong. Default 2 (1v1 style).
 */
export function createEmptyMatch(sideCount = 2) {
  return {
    id: newId("m"),
    sides: Array.from({ length: sideCount }, () => ({ members: [] })),
    winner: null,
  };
}

/**
 * Tambah peserta ke side tertentu di match.
 * Cegah duplikasi (satu peserta hanya boleh di satu side di match yang sama).
 */
export function addPesertaToSide(matches, matchId, sideIdx, pesertaId) {
  const match = matches?.[matchId];
  if (!match) return { matches, changed: false };

  const alreadyInMatch = (match.sides || []).some((s) =>
    (s.members || []).includes(pesertaId)
  );
  if (alreadyInMatch) return { matches, changed: false };

  const next = deepClone(matches);
  const target = next[matchId].sides[sideIdx];
  if (!target) return { matches, changed: false };
  if ((target.members || []).includes(pesertaId)) {
    return { matches, changed: false };
  }
  target.members = [...(target.members || []), pesertaId];
  return { matches: next, changed: true };
}

/**
 * Hapus peserta dari side tertentu.
 */
export function removePesertaFromSide(matches, matchId, sideIdx, pesertaId) {
  const match = matches?.[matchId];
  if (!match) return matches;
  const next = deepClone(matches);
  const target = next[matchId].sides[sideIdx];
  if (!target) return matches;
  target.members = (target.members || []).filter((id) => id !== pesertaId);
  return next;
}

/**
 * Tambah side baru (kosong) ke match.
 */
export function addSideToMatch(matches, matchId) {
  const match = matches?.[matchId];
  if (!match) return matches;
  const next = deepClone(matches);
  next[matchId].sides.push({ members: [] });
  return next;
}

/**
 * Hapus side dari match. Minimal 1 side tersisa.
 */
export function removeSideFromMatch(matches, matchId, sideIdx) {
  const match = matches?.[matchId];
  if (!match) return matches;
  if ((match.sides || []).length <= 1) return matches;
  const next = deepClone(matches);
  next[matchId].sides.splice(sideIdx, 1);
  if (next[matchId].winner >= next[matchId].sides.length) {
    next[matchId].winner = null;
  }
  return next;
}

/**
 * Hapus match seluruhnya.
 */
export function deleteMatch(matches, matchId) {
  if (!matches?.[matchId]) return matches;
  const next = { ...matches };
  delete next[matchId];
  return next;
}

/**
 * Set pemenang match (berdasarkan sideIdx).
 */
export function setMatchWinner(matches, matchId, sideIdx) {
  const match = matches?.[matchId];
  if (!match) return matches;
  const next = deepClone(matches);
  next[matchId].winner = sideIdx;
  return next;
}

/**
 * Hapus pemenang match (toggle off).
 */
export function clearMatchWinner(matches, matchId) {
  const match = matches?.[matchId];
  if (!match) return matches;
  const next = deepClone(matches);
  next[matchId].winner = null;
  return next;
}

/**
 * Kumpulkan peserta yang sudah dipakai di semua match.
 */
export function getAssignedPeserta(matches = {}) {
  const set = new Set();
  Object.values(matches).forEach((m) => {
    (m.sides || []).forEach((s) => {
      (s.members || []).forEach((id) => set.add(id));
    });
  });
  return set;
}

/**
 * Cari slot berikutnya yang masih bisa diisi.
 * Strategi: pilih side dengan jumlah member paling sedikit (balance).
 */
export function findNextSlot(matches) {
  const list = Object.values(matches || {});
  if (list.length === 0) return null;

  let best = null;
  for (const m of list) {
    const sides = m.sides || [];
    for (let i = 0; i < sides.length; i++) {
      const memberCount = (sides[i].members || []).length;
      if (best === null || memberCount < best.memberCount) {
        best = { matchId: m.id, sideIdx: i, memberCount };
      }
    }
  }
  return best;
}

/* ============================================================
 * Tournament operations (setelah "ongoing")
 * ============================================================ */

/**
 * Apakah satu ronde sudah selesai (semua match punya pemenang)?
 */
export function isRoundComplete(round, matches) {
  if (!round?.matchIds?.length) return false;
  return round.matchIds.every((mid) => hasWinner(matches[mid]));
}

/**
 * Apakah lomba sudah selesai?
 * Definisi:
 *  - single_win (1 round, isSingleWin): 1 match, Juara 1/2/3 sudah terisi.
 *  - multi_round final (isFinalMatch): 1 match, Juara 1/2/3 sudah terisi.
 *  - multi_round non-final dengan 1 match: match punya winner (1 orang tersisa).
 */
export function isLombaFinished(rounds, matches) {
  if (!rounds?.length) return false;
  const lastRound = rounds[rounds.length - 1];
  if (!lastRound?.matchIds?.length) return false;
  // Single win: placements 1/2/3 harus lengkap
  if (lastRound.isSingleWin) {
    const m = matches[lastRound.matchIds[0]];
    return isPlacementsComplete(m);
  }
  // Multi-round final: placements 1/2/3 harus lengkap
  if (lastRound.isFinalMatch) {
    const m = matches[lastRound.matchIds[0]];
    return isPlacementsComplete(m);
  }
  // Multi-round non-final: kalau cuma 1 match dan punya winner, lomba selesai
  if (lastRound.matchIds.length === 1) {
    return hasWinner(matches[lastRound.matchIds[0]]);
  }
  return false;
}

/**
 * Ambil juara. Return:
 *  - Untuk single_win / multi_round final: { isPlacements, placements: {1,2,3} }
 *  - Untuk multi_round non-final: { sideIndex, members }
 */
export function getChampion(rounds, matches) {
  if (!isLombaFinished(rounds, matches)) return null;
  const lastRound = rounds[rounds.length - 1];
  if (lastRound.isSingleWin || lastRound.isFinalMatch) {
    const m = matches[lastRound.matchIds[0]];
    const placements = getPlacements(m);
    const resolve = (place) => {
      if (placements[place] == null) return [];
      return m.sides?.[placements[place]]?.members || [];
    };
    return {
      isPlacements: true,
      placements: {
        1: resolve(1),
        2: resolve(2),
        3: resolve(3),
      },
    };
  }
  const lastMatchId = lastRound.matchIds[0];
  const lastMatch = matches[lastMatchId];
  if (!lastMatch || !hasWinner(lastMatch)) return null;
  const side = lastMatch.sides[lastMatch.winner];
  return { sideIndex: lastMatch.winner, members: side?.members || [] };
}

/**
 * Validasi bracket siap dijalankan:
 *  - Minimal 1 match
 *  - Tiap match minimal 2 side berisi peserta (kecuali BYE dengan 1 side)
 *  - Jika lombaType === "individu", tiap side berisi 0 atau 1 peserta
 *  - Jika lombaType === "tim", tiap side berisi minimal 1 anggota
 */
export function validateBracket(matches, lombaType = "tim") {
  const list = Object.values(matches || {});
  if (list.length === 0) {
    return { valid: false, error: "Buat minimal 1 match." };
  }
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    const sides = m.sides || [];
    const filledSides = sides.filter((s) => (s.members || []).length > 0);
    // BYE: 1 filled side, auto-win. Skip strict validation.
    if (m.isBye && filledSides.length >= 1) continue;
    if (filledSides.length < 2) {
      return {
        valid: false,
        error: `Match ${i + 1}: butuh minimal 2 side berisi peserta.`,
      };
    }
    if (lombaType === "individu") {
      const bad = filledSides.find((s) => (s.members || []).length > 1);
      if (bad) {
        return {
          valid: false,
          error: `Match ${i + 1}: lomba individu, tiap side max 1 peserta.`,
        };
      }
    }
  }
  return { valid: true, error: null };
}

/* ============================================================
 * Disqualification
 * ============================================================ */

/** Apakah side tertentu di-match ter-diskualifikasi. */
export function isSideDisqualified(match, sideIdx) {
  if (!match) return false;
  return Array.isArray(match.disqualified) && match.disqualified.includes(sideIdx);
}

/**
 * Tandai side sebagai ter-diskualifikasi. Idempotent (aman dipanggil 2x).
 * Side yang di-DQ otomatis bukan pemenang (jika winner == sideIdx, di-reset).
 */
export function disqualifySide(matches, matchId, sideIdx) {
  const match = matches?.[matchId];
  if (!match) return matches;
  const next = deepClone(matches);
  const m = next[matchId];
  const cur = Array.isArray(m.disqualified) ? m.disqualified : [];
  if (!cur.includes(sideIdx)) {
    m.disqualified = [...cur, sideIdx];
  } else {
    m.disqualified = cur;
  }
  if (m.winner === sideIdx) m.winner = null;
  // Auto-set winner kalau cuma 1 side yang tidak DQ
  const sides = m.sides || [];
  const alive = sides
    .map((_, i) => i)
    .filter((i) => !(m.disqualified || []).includes(i) && (sides[i].members || []).length > 0);
  if (alive.length === 1 && m.winner == null) {
    m.winner = alive[0];
  }
  return next;
}

/** Batalkan disqualification pada side. */
export function undisqualifySide(matches, matchId, sideIdx) {
  const match = matches?.[matchId];
  if (!match) return matches;
  if (!Array.isArray(match.disqualified) || !match.disqualified.includes(sideIdx)) {
    return matches;
  }
  const next = deepClone(matches);
  next[matchId].disqualified = next[matchId].disqualified.filter((i) => i !== sideIdx);
  return next;
}

/* ============================================================
 * Group stage (untuk format=group_knockout)
 * ============================================================ */

/** Hitung klasemen per group. Returns: [{ groupId, entries: [{sideIndex, members, wins, isDQ}] }] */
export function getGroupStandings(round, matches, groupId = null) {
  if (!round?.matchIds?.length) return [];
  const buckets = new Map(); // groupId -> { groupId, entries: [] }
  for (const mid of round.matchIds) {
    const m = matches[mid];
    if (!m) continue;
    const gid = m.groupId || "_"; // fallback kalau groupId tidak di-set
    if (groupId && gid !== groupId) continue;
    if (!buckets.has(gid)) buckets.set(gid, { groupId: gid, entries: [] });
    (m.sides || []).forEach((s, sideIdx) => {
      const members = s.members || [];
      if (members.length === 0) return; // skip empty sides
      const isDQ = Array.isArray(m.disqualified) && m.disqualified.includes(sideIdx);
      let wins = 0;
      if (m.winner === sideIdx) wins = 1;
      buckets.get(gid).entries.push({ matchId: mid, sideIndex: sideIdx, members, wins, isDQ });
    });
  }
  // sort: wins desc, isDQ false first, members count desc
  for (const b of buckets.values()) {
    b.entries.sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (a.isDQ !== b.isDQ) return a.isDQ ? 1 : -1;
      return (b.members?.length || 0) - (a.members?.length || 0);
    });
  }
  return Array.from(buckets.values());
}

/** Ambil top N qualifier per group dari standings. Returns array of side objects. */
export function pickGroupQualifiers(round, matches, advancePerGroup = 1) {
  const standings = getGroupStandings(round, matches);
  const out = [];
  for (const bucket of standings) {
    const alive = bucket.entries.filter((e) => !e.isDQ);
    const top = alive.slice(0, Math.max(1, advancePerGroup));
    top.forEach((e) => out.push({ groupId: bucket.groupId, sideIndex: e.sideIndex, members: e.members }));
  }
  return out;
}

/* ============================================================
 * Auto-build untuk lomba individu
 * ============================================================ */

/**
 * Buat matches + rounds untuk lomba individu sesuai format.
 * Input: pesertaIds (array), format, matchSize.
 * Output: { matches, rounds }
 *
 * - single_win: 1 match berisi semua peserta (tiap peserta = 1 side).
 *   Juri pilih Juara 1/2/3 dari daftar. Cocok untuk lomba "main bareng"
 *   (Makan Kerupuk, Menggambar, dll).
 * - multi_round: distribusi peserta ke match, masing-masing match berisi
 *   matchSize peserta (configurable 2-6). Tiap match = 1 winner.
 *   Round 2+ di-generate on-the-fly saat user klik "Lanjut".
 *   Orphan: match sendiri dengan slot kosong, isBye+winner auto-set.
 */
export function autoBuildMatchesForIndividu(pesertaIds = [], format = "single_win", matchSize = 4) {
  const shuffled = shuffle(pesertaIds);
  if (format === "multi_round") {
    return buildMultiRoundMatches(shuffled, matchSize);
  }
  return buildSingleWinMatches(shuffled);
}

function buildMultiRoundMatches(pesertaIds, matchSize = 4) {
  const size = Math.max(2, Math.min(6, Number(matchSize) || 4));
  const shuffled = [...pesertaIds];
  const totalMatches = Math.max(1, Math.ceil(shuffled.length / size));
  const matches = {};
  const matchIds = [];

  for (let i = 0; i < totalMatches; i++) {
    const slice = shuffled.slice(i * size, (i + 1) * size);
    const id = newId("m");
    const isLast = i === totalMatches - 1;
    const isBye = isLast && slice.length === 1;
    const m = {
      id,
      sides: slice.map((pid) => ({ members: [pid] })),
      winner: isBye ? 0 : null,
      disqualified: [],
    };
    if (isBye) m.isBye = true;
    // Pad with empty sides sampai matchSize (konsistensi UI)
    while (m.sides.length < size) {
      m.sides.push({ members: [] });
    }
    matches[id] = m;
    matchIds.push(id);
  }

  return {
    matches,
    rounds: [{ matchIds }],
  };
}

function buildSingleWinMatches(pesertaIds) {
  // 1 match dengan semua peserta sebagai side terpisah
  const id = newId("m");
  const match = {
    id,
    sides: pesertaIds.map((pid) => ({ members: [pid] })),
    winner: null,
    disqualified: [],
    isSingleWin: true, // penanda untuk UI & helpers
  };
  return {
    matches: { [id]: match },
    rounds: [{ matchIds: [id], isSingleWin: true }],
  };
}

/* ============================================================
 * Placements Juara 1/2/3 (single_win + multi_round final)
 * ============================================================ */

/** Set Juara 1/2/3 untuk side tertentu. sideIdx = -1 untuk clear. */
export function setPlacement(matches, matchId, place, sideIdx) {
  const match = matches?.[matchId];
  if (!match) return matches;
  const next = deepClone(matches);
  const m = next[matchId];
  const cur = { ...(m.placements || {}) };
  // Kalau sideIdx yang sama sudah di tempat lain, hapus dari tempat lama
  for (const p of Object.keys(cur)) {
    if (cur[p] === sideIdx) delete cur[p];
  }
  if (sideIdx == null || sideIdx < 0) {
    delete cur[String(place)];
  } else {
    cur[String(place)] = sideIdx;
  }
  m.placements = cur;
  // Lomba dianggap "finished" kalau Juara 1, 2, 3 semua sudah terisi
  m.winner = cur["1"] != null ? cur["1"] : null;
  return next;
}

export function clearPlacement(matches, matchId, place) {
  return setPlacement(matches, matchId, place, -1);
}

/** Ambil placements: { 1: sideIdx, 2: sideIdx, 3: sideIdx } */
export function getPlacements(match) {
  if (!match) return {};
  const out = {};
  Object.entries(match.placements || {}).forEach(([k, v]) => {
    out[Number(k)] = v;
  });
  return out;
}

/**
 * Apakah placements Juara 1/2/3 sudah lengkap.
 * Reusable untuk single_win (semua peserta) dan multi_round final (finalists).
 * Untuk final dengan 1/2 finalists, cukup placements 1 (atau 1+2) yg dibutuhkan.
 */
export function isPlacementsComplete(match) {
  if (!match) return false;
  const filledSides = (match.sides || []).filter(
    (s) => (s.members || []).length > 0
  ).length;
  const need = Math.min(3, Math.max(1, filledSides));
  const p = match.placements || {};
  if (need === 1) return p["1"] != null;
  if (need === 2) return p["1"] != null && p["2"] != null;
  return p["1"] != null && p["2"] != null && p["3"] != null;
}
