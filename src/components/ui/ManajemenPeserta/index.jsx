import { useState, useEffect } from "react";
import { db } from "@/lib/firebase/init";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";
import { FaTrashAlt } from "react-icons/fa";

export default function ManajemenPeserta() {
  const [peserta, setPeserta] = useState([]);
  const [form, setForm] = useState({ nama: "", umur: "", kelas: "" });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snapshot) => {
      setPeserta(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama || !form.umur || !form.kelas) return;
    await addDoc(collection(db, "peserta"), {
      nama: form.nama,
      umur: Number(form.umur),
      kelas: form.kelas,
      hadir: false,
    });
    setForm({ nama: "", umur: "", kelas: "" });
  };

  const handleDelete = async (id) => {
    await deleteDoc(doc(db, "peserta", id));
  };

  // 🔹 Pisahkan berdasarkan kelas
  const kelas0 = peserta.filter((p) => String(p.kelas) === "0");
  const kelas1to5 = peserta.filter(
    (p) => Number(p.kelas) >= 1 && Number(p.kelas) <= 5
  );
  const kelas7to9 = peserta.filter(
    (p) => Number(p.kelas) >= 7 && Number(p.kelas) <= 9
  );

  // 🔹 Template render tabel
  const renderTable = (data, title) => (
    <div className="mb-8">
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <table className="w-full border table-fixed bg-white rounded-lg overflow-hidden">
        <thead>
          <tr className="bg-gray-200">
            <th className="w-1/4 px-4 py-2 text-left">Nama</th>
            <th className="w-1/6 px-4 py-2 text-left">Umur</th>
            <th className="w-1/4 px-4 py-2 text-left">Kelas</th>
            <th className="w-1/4 px-4 py-2 text-left">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="px-4 py-2">{p.nama}</td>
              <td className="px-4 py-2">{p.umur}</td>
              <td className="px-4 py-2">{p.kelas}</td>
              <td className="px-4 py-2">
                <button
                  onClick={() => handleDelete(p.id)}
                  className="bg-red-500 hover:bg-red-600 text-white p-2 rounded"
                  title="Hapus"
                >
                  <FaTrashAlt />
                </button>
              </td>
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan="4" className="px-4 py-2 text-center text-gray-500">
                Tidak ada peserta
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="bg-blue-100 p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-4">
        Manajemen Peserta
      </h2>

      {/* Form Tambah Peserta */}
      <form onSubmit={handleSubmit} className="mb-6 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Nama"
          value={form.nama}
          onChange={(e) => setForm({ ...form, nama: e.target.value })}
          className="border p-2 rounded flex-1 min-w-[150px]"
        />
        <input
          type="number"
          placeholder="Umur"
          value={form.umur}
          onChange={(e) => setForm({ ...form, umur: e.target.value })}
          className="border p-2 rounded w-20"
        />
        <input
          type="text"
          placeholder="Kelas"
          value={form.kelas}
          onChange={(e) => setForm({ ...form, kelas: e.target.value })}
          className="border p-2 rounded w-24"
        />
        <button
          type="submit"
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Tambah
        </button>
      </form>

      {/* List Peserta berdasarkan kelompok kelas */}
      {renderTable(kelas0, "Kelas 0")}
      {renderTable(kelas1to5, "Kelas 1 - 5")}
      {renderTable(kelas7to9, "Kelas 7 - 9")}
    </div>
  );
}
