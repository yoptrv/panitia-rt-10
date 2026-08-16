// src/components/ui/BracketLomba/hooks/usePesertaHadir.js
// ============================================================
// Hook untuk subscribe peserta dengan hadir=true, plus filter kelas.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/init";
import { collection, onSnapshot } from "firebase/firestore";
import { getKelasGroup, matchesKelasFilter } from "@/components/ui/BracketLomba/utils/kelas";

export default function usePesertaHadir() {
  const [allHadir, setAllHadir] = useState([]);
  const [kelasFilter, setKelasFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "peserta"),
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.hadir === true);
        setAllHadir(rows);
        setLoading(false);
      },
      (err) => {
        console.error("usePesertaHadir error:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Count per kelas group (untuk badge di tab filter)
  const counts = useMemo(() => {
    const c = { k1to6: 0, k7to9: 0, k10to12: 0, kuliah: 0, ibubapak: 0 };
    allHadir.forEach((p) => {
      const group = getKelasGroup(p.kelas);
      if (group && Object.prototype.hasOwnProperty.call(c, group)) {
        c[group] += 1;
      }
    });
    return c;
  }, [allHadir]);

  // Filtered list
  const filteredHadir = useMemo(() => {
    return allHadir.filter((p) => matchesKelasFilter(p.kelas, kelasFilter));
  }, [allHadir, kelasFilter]);

  return {
    allHadir,
    filteredHadir,
    kelasFilter,
    setKelasFilter,
    counts,
    loading,
  };
}
