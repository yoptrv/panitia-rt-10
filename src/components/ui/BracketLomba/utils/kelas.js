const KELAS_GROUPS = [
  { key: "k1to6", label: "Kelas 1–6" },
  { key: "k7to9", label: "Kelas 7–9" },
  { key: "k10to12", label: "Kelas 10–12" },
  { key: "kuliah", label: "Kuliah/Kerja" },
  { key: "ibubapak", label: "Ibu/Bapak" },
];

function normalizeKelas(kelas) {
  return (kelas ?? "").toString().trim().toLowerCase().replace(/\s+/g, " ");
}

function getKelasGroup(kelas) {
  const normalized = normalizeKelas(kelas);
  const numeric = Number(normalized);

  if (!Number.isNaN(numeric)) {
    if (numeric >= 1 && numeric <= 6) return "k1to6";
    if (numeric >= 7 && numeric <= 9) return "k7to9";
    if (numeric >= 10 && numeric <= 12) return "k10to12";
  }

  if (normalized === "kuliah" || normalized === "kuliah/kerja" || normalized === "kuliah-kerja" || normalized === "kuliah kerja") {
    return "kuliah";
  }
  if (normalized === "ibu/bapak" || normalized === "ibu-bapak" || normalized === "ibu bapak") {
    return "ibubapak";
  }

  return null;
}

function matchesKelasFilter(kelas, filterKey) {
  if (!filterKey || filterKey === "all") return true;
  return getKelasGroup(kelas) === filterKey;
}

function getKelasCounts(rows = []) {
  const counts = {
    all: rows.length,
    k1to6: 0,
    k7to9: 0,
    k10to12: 0,
    kuliah: 0,
    ibubapak: 0,
  };

  rows.forEach((row) => {
    const group = getKelasGroup(row.kelas);
    if (group && Object.prototype.hasOwnProperty.call(counts, group)) {
      counts[group] += 1;
    }
  });

  return counts;
}

function getKelasTabs() {
  return [
    { key: "all", label: "Semua" },
    ...KELAS_GROUPS,
  ];
}

export { KELAS_GROUPS, getKelasGroup, matchesKelasFilter, getKelasCounts, getKelasTabs, normalizeKelas };