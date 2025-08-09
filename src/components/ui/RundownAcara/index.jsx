// src/components/ui/RundownAcara.jsx
import React from "react";

export default function RundownAcara() {
  const items = [
    {
      time: "07:00",
      title: "Pembukaan Upacara",
      desc: "Menyanyikan Indonesia Raya & hening cipta",
      icon: "🇮🇩",
    },
    {
      time: "07:10",
      title: "Sambutan",
      desc: "Ketua RT & panitia; rules of the day",
      icon: "🎤",
    },
    {
      time: "07:20",
      title: "Pemanasan Bareng",
      desc: "Stretching + joget tipis-tipis biar gak kram",
      icon: "💃",
    },
    {
      time: "07:30",
      title: "Lomba Anak (TK–Kelas 3)",
      desc: "Makan kerupuk, lari kelereng, bawa balon",
      icon: "🧒",
    },
    {
      time: "08:30",
      title: "Lomba Anak (Kelas 4–6)",
      desc: "Bakiak, tarik tambang junior, estafet air",
      icon: "🏃",
    },
    {
      time: "10:00",
      title: "Break Snack",
      desc: "Hydrate or diedrate 💧",
      icon: "🥤",
    },
    {
      time: "10:30",
      title: "Lomba Remaja",
      desc: "Futsal mini 3v3 + e-sport ML showmatch",
      icon: "🎮",
    },
    {
      time: "12:00",
      title: "Istirahat",
      desc: "Sholat • Makan siang • Reset energi",
      icon: "🕌",
    },
    {
      time: "13:30",
      title: "Lomba Ibu-Ibu",
      desc: "Make up mata tertutup + balap sarung",
      icon: "👩‍🦰",
    },
    {
      time: "14:30",
      title: "Lomba Bapak-Bapak",
      desc: "Tarik tambang, balap karung pro tier",
      icon: "💪",
    },
    {
      time: "15:30",
      title: "Final Showdown",
      desc: "Tarik tambang grand final + cheer war",
      icon: "🔥",
    },
    {
      time: "16:00",
      title: "Pembagian Hadiah",
      desc: "Medali, voucher, dan doorprize kejutan",
      icon: "🎁",
    },
    {
      time: "16:30",
      title: "Penutupan & Foto Bareng",
      desc: "Dokumentasi dulu biar ada kenangan 📸",
      icon: "📸",
    },
  ];

  return (
    <div className="bg-blue-100 p-6 md:p-8 rounded-2xl shadow-lg">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Rundown Acara
          </h2>
          <p className="text-sm text-blue-800/80">
            RT 10 Independence Day — fun, fair, full send.
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs bg-blue-600 text-white px-3 py-1 rounded-full">
          Karang Taruna Rt 10
        </span>
      </header>

      {/* Timeline */}
      <ol className="relative border-s-2 border-blue-300/60 pl-4 md:pl-6">
        {items.map((item, idx) => (
          <li key={idx} className="mb-5 ms-2">
            {/* Dot */}
            <span className="absolute -start-[9px] mt-1.5 h-4 w-4 rounded-full bg-white ring-4 ring-blue-200 flex items-center justify-center">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
            </span>

            <div className="flex flex-col md:flex-row md:items-center md:gap-4">
              {/* Time pill */}
              <span className="inline-flex items-center gap-2 text-xs font-semibold bg-white text-blue-900 border border-blue-200 px-3 py-1 rounded-full shadow-sm mb-2 md:mb-0">
                 {item.time}
              </span>

              {/* Card */}
              <div className="w-full bg-white border border-blue-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                  <div className="text-xl md:text-2xl">{item.icon}</div>
                  <div>
                    <h3 className="font-bold text-blue-900 leading-tight">
                      {item.title}
                    </h3>
                    <p className="text-sm text-blue-800/80">{item.desc}</p>
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {/* Footer note */}
      <div className="mt-6 text-xs text-blue-900/70">
        *Waktu fleksibel ±10 menit. Keep vibes positive, no drama, all fun. ✌️
      </div>
    </div>
  );
}
