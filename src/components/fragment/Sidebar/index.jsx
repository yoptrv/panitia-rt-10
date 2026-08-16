import React from "react";
import Image from "next/image";
import Link from "next/link";
import { MdDashboard, MdPeopleAlt } from "react-icons/md";
import { IoCalendarOutline, IoLockClosedOutline } from "react-icons/io5";
import { CiGift } from "react-icons/ci";
import { PiBracketsCurly } from "react-icons/pi";

const MENU = [
  { type: "item", name: "Dashboard",         key: "dashboard",        icon: MdDashboard },
  { type: "group", label: "Acara" },
  { type: "item", name: "Manajemen Peserta", key: "manajemenPeserta", icon: MdPeopleAlt },
  { type: "item", name: "Absen Peserta",     key: "absenPeserta",     icon: MdPeopleAlt },
  { type: "item", name: "Rundown Acara",     key: "rundownAcara",     icon: IoCalendarOutline },
  { type: "item", name: "Bracket Lomba",     key: "bracketLomba",     icon: PiBracketsCurly },
  { type: "group", label: "Hadiah" },
  { type: "item", name: "Daftar Hadiah",     key: "daftarHadiah",     icon: CiGift },
  { type: "group", label: "Pengaturan" },
  { type: "item", name: "Edit Password",     key: "editProfile",      icon: IoLockClosedOutline },
];

export default function Sidebar({ onMenuClick, activeKey, isOpen, onClose }) {
  const Item = ({ item }) => {
    const isActive = activeKey === item.key;
    const Icon = item.icon;
    return (
      <button
        onClick={() => {
          onMenuClick(item.key);
          onClose?.();
        }}
        className={`group w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors duration-150 ${
          isActive
            ? "bg-white text-brand-800 font-semibold shadow-card"
            : "text-brand-100 hover:bg-white/10 hover:text-white"
        }`}
        aria-current={isActive ? "page" : undefined}
      >
        <Icon
          size={18}
          className={`shrink-0 ${isActive ? "text-brand-700" : "text-brand-200 group-hover:text-white"}`}
        />
        <span className="truncate text-sm">{item.name}</span>
      </button>
    );
  };

  const Group = ({ label }) => (
    <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-brand-300/70 select-none">
      {label}
    </p>
  );

  const SidebarContent = (
    <div className="h-full w-64 bg-brand-900 flex flex-col">
      <Link
        href="#"
        onClick={(e) => e.preventDefault()}
        className="h-16 w-full flex items-center gap-3 border-b border-brand-800/60 text-white px-4"
      >
        <div className="h-9 w-9 rounded-lg bg-white/10 grid place-items-center">
          <Image
            src="/katar.png"
            alt="Logo RT 10"
            width={22}
            height={22}
            className="brightness-0 invert"
          />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-sm leading-tight">HUT RI ke-81</p>
          <p className="text-[11px] text-brand-200 leading-tight">Panitia RT 10</p>
        </div>
      </Link>

      <nav className="p-3 space-y-0.5 flex-1 overflow-y-auto">
        {MENU.map((m, idx) =>
          m.type === "group" ? (
            <Group key={`g-${idx}`} label={m.label} />
          ) : (
            <Item key={m.key} item={m} />
          )
        )}
      </nav>

      <div className="p-3 text-[11px] text-brand-300/70 border-t border-brand-800/60">
        v2.0 · Build {new Date().getFullYear()}. by DP
      </div>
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
          className={`absolute inset-0 bg-ink-900/50 transition-opacity duration-200 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onClose}
          aria-hidden
        />
        <div
          className={`absolute inset-y-0 left-0 transition-transform duration-200 ease-out ${
            isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {SidebarContent}
        </div>
      </div>

      {/* DESKTOP STATIC */}
      <aside className="hidden md:block sticky top-0 h-screen shrink-0">
        {SidebarContent}
      </aside>
    </>
  );
}
