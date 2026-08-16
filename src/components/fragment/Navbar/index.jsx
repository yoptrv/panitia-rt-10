import { useAuth } from "@/context/authContext";
import { useRouter } from "next/router";
import { useState, useRef, useEffect } from "react";
import { HiOutlineMenu, HiOutlineLogout, HiOutlineUser } from "react-icons/hi";

export default function Navbar({ onToggleMenu }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push("/auth/login");
  };

  const initials = (user?.name || "P").trim().charAt(0).toUpperCase();

  return (
    <header className="h-16 bg-white border-b border-ink-100 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onToggleMenu}
          className="md:hidden grid h-9 w-9 place-items-center rounded-lg text-ink-700 hover:bg-ink-50"
          aria-label="Buka menu"
        >
          <HiOutlineMenu size={20} />
        </button>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold leading-none">
            Panitia RT 10
          </p>
          <p className="text-sm font-semibold text-ink-900 truncate">
            HUT RI ke-81
          </p>
        </div>
      </div>

      <div className="relative" ref={ref}>
        <button
          onClick={() => setMenuOpen((s) => !s)}
          className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-ink-50 transition-colors"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-700 text-white text-sm font-semibold">
            {initials}
          </span>
          <span className="hidden sm:inline text-sm text-ink-800 font-medium max-w-[140px] truncate">
            {user?.name || "Panitia"}
          </span>
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-56 surface p-1.5 shadow-pop z-40 animate-scaleIn"
          >
            <div className="px-3 py-2 border-b border-ink-100">
              <p className="text-sm font-semibold text-ink-900 truncate">
                {user?.name || "Panitia"}
              </p>
              <p className="text-xs text-ink-500 truncate">{user?.email}</p>
            </div>
            <button
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                router.push("/profile");
              }}
              className="w-full text-left px-3 py-2 rounded-md text-sm text-ink-700 hover:bg-ink-50 flex items-center gap-2"
            >
              <HiOutlineUser size={16} /> Edit Password
            </button>
            <button
              role="menuitem"
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-md text-sm text-accent-700 hover:bg-accent-50 flex items-center gap-2"
            >
              <HiOutlineLogout size={16} /> Keluar
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
