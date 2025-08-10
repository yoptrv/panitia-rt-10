import React, { useState } from "react";
import Head from "next/head";

export default function RundownAcara() {
  // items sekarang pakai state biar bisa diedit via form
  const [items, setItems] = useState([
    {
      time: "07:00",
      title: "Segera Hadir!",
      desc: "Jadwal rahasia — stay tuned 🤫",
    },
    {
      time: "07:10",
      title: "Coming Soon",
      desc: "Persiapkan energi terbaikmu 💥",
    },
    {
      time: "07:20",
      title: "Akan Ada Sesuatu!",
      desc: "Yang jelas, bakal seru banget 🔥",
    },
    {
      time: "07:30",
      title: "Coming Soon",
      desc: "Nanti kita kasih tau detailnya 😉",
    },
    {
      time: "08:30",
      title: "Segera Hadir",
      desc: "Acara rahasia — jangan sampai kelewatan",
    },
    {
      time: "10:00",
      title: "Coming Soon",
      desc: "Waktunya kejutan... atau snack? 🤔",
    },
    {
      time: "10:30",
      title: "Segera Hadir",
      desc: "Kegiatan misterius untuk siang ini",
    },
    {
      time: "12:00",
      title: "Coming Soon",
      desc: "Break? Atau ada plot twist? 🌀",
    },
    {
      time: "13:30",
      title: "Segera Hadir",
      desc: "Tetap di sini, fun-nya belum selesai",
    },
    {
      time: "14:30",
      title: "Coming Soon",
      desc: "Kekuatan fisik bakal diuji 💪",
    },
    {
      time: "15:30",
      title: "Segera Hadir",
      desc: "Final battle — siapa pemenangnya?",
    },
    {
      time: "16:00",
      title: "Coming Soon",
      desc: "Waktunya kejutan dan hadiah 🎁",
    },
    {
      time: "16:30",
      title: "Segera Hadir",
      desc: "Penutup yang manis untuk hari ini 🍬",
    },
  ]);

  // form state sederhana
  const [form, setForm] = useState({ time: "", title: "", desc: "" });
  const [editIndex, setEditIndex] = useState(null);

  const resetForm = () => {
    setForm({ time: "", title: "", desc: "" });
    setEditIndex(null);
  };

  const upsertItem = (e) => {
    e.preventDefault();
    const payload = {
      time: form.time.trim(),
      title: form.title.trim() || "Coming Soon",
      desc: form.desc.trim() || "Detail menyusul.",
    };
    if (!payload.time) return;

    if (editIndex !== null) {
      // update
      const next = [...items];
      next[editIndex] = payload;
      setItems(sortByTime(next));
    } else {
      // insert
      setItems(sortByTime([...items, payload]));
    }
    resetForm();
  };

  const editItem = (idx) => {
    setEditIndex(idx);
    setForm(items[idx]);
  };

  const deleteItem = (idx) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    if (editIndex === idx) resetForm();
  };

  const sortByTime = (rows) =>
    [...rows].sort((a, b) => (a.time || "").localeCompare(b.time || ""));

  return (
    <>
      <Head>
        <title>Rundown | Panitia RT</title>
        <meta name="description" content="Rundown acara RT 10" />
      </Head>

      <div className="bg-blue-100 p-4 sm:p-6 md:p-8 rounded-2xl shadow-lg">
        {/* Header */}
        <header className="mb-4 sm:mb-6 flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight">
              Rundown Acara
            </h2>
            <p className="text-xs sm:text-sm text-blue-800/80">
              RT 10 Independence Day — fun, fair, full send.
            </p>
          </div>
          <span className="hidden sm:inline-block text-[11px] sm:text-xs bg-blue-600 text-white px-3 py-1 rounded-full whitespace-nowrap">
            Karang Taruna RT 10
          </span>
        </header>

        {/* ==== Form Panitia (mobile-first) ==== */}
        <form
          onSubmit={upsertItem}
          className="mb-4 sm:mb-6 grid grid-cols-1 md:grid-cols-6 gap-2 sm:gap-3"
        >
          <input
            type="time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
            required
            className="border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm md:col-span-1"
            aria-label="Jam (HH:MM)"
          />
          <input
            type="text"
            placeholder="Judul acara"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm md:col-span-2"
          />
          <input
            type="text"
            placeholder="Deskripsi singkat"
            value={form.desc}
            onChange={(e) => setForm({ ...form, desc: e.target.value })}
            className="border border-blue-200 bg-white px-3 py-2.5 rounded-xl text-sm md:col-span-2"
          />
          <div className="flex gap-2 md:justify-end md:col-span-1">
            <button
              type="submit"
              className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              {editIndex !== null ? "Update" : "Tambah"}
            </button>
            {editIndex !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="w-full md:w-auto bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2.5 rounded-xl text-sm"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        {/* Timeline (struktur & responsive TETEP) */}
        <ol className="relative border-s-2 border-blue-300/60 ps-3 sm:ps-5 md:ps-6">
          {items.map((item, idx) => (
            <li key={idx} className="mb-4 sm:mb-5 ms-1 relative">
              {/* Dot */}
              <span
                className="absolute -start-[9px] sm:-start-[10px] mt-1.5 h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full bg-white ring-4 ring-blue-200"
                aria-hidden
              />

              {/* Row */}
              <div className="flex flex-col md:flex-row md:items-center md:gap-4 min-w-0">
                {/* Time pill */}
                <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold bg-white text-blue-900 border border-blue-200 px-2.5 sm:px-3 py-1 rounded-full shadow-sm mb-2 md:mb-0 w-max">
                  {item.time}
                </span>

                {/* Card */}
                <div className="w-full bg-white border border-blue-200 rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="min-w-0">
                    <h3 className="font-bold text-blue-900 leading-tight text-sm sm:text-base truncate">
                      {item.title}
                    </h3>
                    <p className="text-[12px] sm:text-sm text-blue-800/80 break-words">
                      {item.desc}
                    </p>

                    {/* aksi kecil (edit/hapus) */}
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => editItem(idx)}
                        className="text-[11px] sm:text-xs px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100"
                        aria-label={`Edit ${item.title}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(idx)}
                        className="text-[11px] sm:text-xs px-2 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                        aria-label={`Hapus ${item.title}`}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        {/* Footer note */}
        <div className="mt-5 sm:mt-6 text-[11px] sm:text-xs text-blue-900/70">
          *Waktu fleksibel ±10 menit. Keep vibes positive, no drama, all fun. ✌️
        </div>
      </div>
    </>
  );
}
