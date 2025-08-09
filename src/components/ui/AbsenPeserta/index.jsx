import { useState, useEffect } from "react";
import { db } from "@/lib/firebase/init";
import { collection, updateDoc, doc, onSnapshot } from "firebase/firestore";
import { FaCheckSquare, FaRegSquare } from "react-icons/fa";

export default function AbsenPeserta() {
  const [peserta, setPeserta] = useState([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "peserta"), (snapshot) => {
      setPeserta(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, []);

  const toggleHadir = async (id, status) => {
    await updateDoc(doc(db, "peserta", id), { hadir: !status });
  };

  // 🔹 Pisahkan peserta berdasarkan kelas
  const kelas0 = peserta.filter((p) => String(p.kelas) === "0");
  const kelas1to6 = peserta.filter(
    (p) => Number(p.kelas) >= 1 && Number(p.kelas) <= 6
  );
  const kelas7to9 = peserta.filter(
    (p) => Number(p.kelas) >= 7 && Number(p.kelas) <= 9
  );

  const renderTable = (data, title) => (
    <div className="mb-8">
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <table className="w-full border table-fixed bg-white rounded-lg overflow-hidden">
        <thead>
          <tr className="bg-gray-200">
            <th className="w-1/3 px-4 py-2 text-left">Nama</th>
            <th className="w-1/3 px-4 py-2 text-left">Kelas</th>
            <th className="w-1/3 px-4 py-2 text-left">Hadir</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="px-4 py-2">{p.nama}</td>
              <td className="px-4 py-2">{p.kelas}</td>
              <td className="px-4 py-2">
                <button
                  onClick={() => toggleHadir(p.id, p.hadir)}
                  className="text-2xl focus:outline-none"
                  title={p.hadir ? "Sudah hadir" : "Tandai hadir"}
                >
                  {p.hadir ? (
                    <FaCheckSquare className="text-green-500" />
                  ) : (
                    <FaRegSquare className="text-gray-400 hover:text-green-400" />
                  )}
                </button>
              </td>
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan="3" className="px-4 py-2 text-center text-gray-500">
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
      <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-6">
        Absen Peserta
      </h2>
      {renderTable(kelas0, "Kelas 0")}
      {renderTable(kelas1to6, "Kelas 1 - 6")}
      {renderTable(kelas7to9, "Kelas 7 - 9")}
    </div>
  );
}
