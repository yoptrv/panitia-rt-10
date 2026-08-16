// src/components/ui/BracketLomba/hooks/useLombaList.js
// ============================================================
// Hook untuk subscribe koleksi "lomba" + track active lomba.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase/init";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

export default function useLombaList() {
  const [lombaList, setLombaList] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qRef = query(collection(db, "lomba"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      qRef,
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLombaList(rows);
        setLoading(false);
        // Set active lomba pertama kali (kalau belum ada)
        setActiveId((prev) => prev || (rows[0]?.id ?? null));
      },
      (err) => {
        console.error("useLombaList error:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const active = useMemo(
    () => lombaList.find((x) => x.id === activeId) || null,
    [lombaList, activeId]
  );

  const activeCount = useMemo(
    () => lombaList.filter((l) => l.status !== "finished").length,
    [lombaList]
  );

  return {
    lombaList,
    active,
    activeId,
    setActiveId,
    activeCount,
    loading,
  };
}
