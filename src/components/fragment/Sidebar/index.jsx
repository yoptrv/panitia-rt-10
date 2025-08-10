import React from "react";
import Image from "next/image";
import { MdDashboard, MdPeopleAlt } from "react-icons/md";
import { IoCalendarOutline, IoLockClosedOutline } from "react-icons/io5";
import { CiGift } from "react-icons/ci";
import { PiBracketsCurly } from "react-icons/pi";


export default function Sidebar({ onMenuClick, activeKey, isOpen, onClose }) {
  const menu = [
    { type: "item", name: "Dashboard", key: "dashboard", icon: MdDashboard },

    { type: "divider", label: "Acara" },
    {
      type: "item",
      name: "Manajemen Peserta",
      key: "manajemenPeserta",
      icon: MdPeopleAlt,
    },
    {
      type: "item",
      name: "Rundown Acara",
      key: "rundownAcara",
      icon: IoCalendarOutline,
    },
    {
      type: "item",
      name: "Absen Peserta",
      key: "absenPeserta",
      icon: MdPeopleAlt,
    },
    {
      type: "item",
      name: "Bracket Lomba",
      key: "bracketLomba",
      icon: PiBracketsCurly,
    },

    { type: "divider", label: "Hadiah" },
    { type: "item", name: "Daftar Hadiah", key: "daftarHadiah", icon: CiGift },

    { type: "divider", label: "Pengaturan" },
    {
      type: "item",
      name: "Edit Password",
      key: "editProfile",
      icon: IoLockClosedOutline,
    },
  ];

  const Item = ({ item }) => {
    const isActive = activeKey === item.key;
    const Icon = item.icon;
    return (
      <button
        onClick={() => {
          onMenuClick(item.key);
          onClose?.();
        }}
        className={`group w-full text-left px-3 py-2 rounded-xl transition flex items-center gap-3
          ${
            isActive
              ? "bg-white text-blue-900 font-semibold shadow-sm"
              : "text-white/90 hover:bg-white/10 hover:text-white"
          }
        `}
        aria-current={isActive ? "page" : undefined}
      >
        <span
          className={`shrink-0 text-xl ${
            isActive ? "text-blue-700" : "text-white/80 group-hover:text-white"
          }`}
        >
          <Icon />
        </span>
        <span className="truncate">{item.name}</span>
      </button>
    );
  };

  const Divider = ({ label }) => (
    <div className="px-3 pt-4 pb-2 text-[10px] uppercase tracking-wider text-white/60 select-none">
      {label}
    </div>
  );

const SidebarContent = () => (
  <div className="h-full w-64 bg-blue-900 shadow-md border-r border-blue-800/40 flex flex-col">
    <div className="h-[72px] w-full flex items-center gap-3 border-b border-blue-700 text-white px-4">
      <Image
        src="/katar.png"
        alt="Logo RT 10"
        width={40}
        height={40}
        className="brightness-0 invert scale-150"
        style={{ maxWidth: "none", maxHeight: "none" }}
      />
      <span className="font-bold text-lg">HUT RI ke-80</span>
    </div>

    <nav className="p-3 space-y-1.5 flex-1 overflow-y-auto">
      {menu.map((m, idx) =>
        m.type === "divider" ? (
          <Divider key={`div-${idx}`} label={m.label} />
        ) : (
          <Item key={m.key} item={m} />
        )
      )}
    </nav>
  </div>
);


  return (
    <>
      {/* MOBILE DRAWER */}
      <div
        className={`md:hidden fixed inset-0 z-40 ${
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div
          className={`absolute inset-0 bg-black/40 transition-opacity ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onClose}
        />
        <div
          className={`absolute inset-y-0 left-0 z-50 transition-transform duration-200 ${
            isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarContent />
        </div>
      </div>

      {/* DESKTOP STATIC */}
      <aside className="hidden md:block sticky top-0 h-screen">
        <SidebarContent />
      </aside>
    </>
  );
}
