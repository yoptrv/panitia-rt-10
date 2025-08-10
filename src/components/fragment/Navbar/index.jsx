import { useAuth } from "@/context/authContext";
import { useRouter } from "next/router";
import { IoIosLogOut } from "react-icons/io";
import { FaBars } from "react-icons/fa";

export default function Navbar({ onToggleMenu }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/auth/login");
  };

  return (
    <header className="h-[72px] bg-white border-b border-blue-200 flex items-center justify-between px-4 sticky top-0 z-30">
      {/* Kiri: hamburger + judul */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleMenu}
          className="md:hidden "
          aria-label="Toggle Menu"
        >
          <FaBars size={20} />
        </button>
        <div className="font-bold text-lg text-blue-900">Panitia RT 10</div>
      </div>

      {/* Kanan: profile */}
      <div className="flex items-center gap-2 text-sm sm:text-base">
        <span className="truncate max-w-[150px] sm:max-w-none">
          👤 {user?.name || "Panitia"}
        </span>
        <button
          onClick={handleLogout}
          className="flex items-center text-blue-700 p-1 rounded"
        >
          <IoIosLogOut size={20} className="text-red-500" />
        </button>
      </div>
    </header>
  );
}
