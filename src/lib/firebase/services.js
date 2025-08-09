// src/lib/services.js
import { db } from "./firebase/init";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";

const pesertaCol = collection(db, "peserta");

// Ambil semua peserta (sekali fetch)
export const getPeserta = async () => {
  const snapshot = await getDocs(pesertaCol);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

// Listener realtime peserta
export const listenPeserta = (callback) => {
  return onSnapshot(pesertaCol, (snapshot) => {
    const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(data);
  });
};

// Update status hadir
export const updateStatusPeserta = async (id, status) => {
  const docRef = doc(db, "peserta", id);
  await updateDoc(docRef, { status });
};
