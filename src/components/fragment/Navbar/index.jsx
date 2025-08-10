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
    <header
      className="
        h-[72px]               /* <- match dengan header sidebar */
        bg-white
        border-b border-blue-200
        flex items-center justify-between
        px-4                   /* horizontal padding aja biar tinggi fix */
        sticky top-0 z-30      /* optional: biar nempel di atas saat scroll */
      "
    >
      {/* Tombol Hamburger untuk HP */}
      <button
        onClick={onToggleMenu}
        className="md:hidden text-blue-700 mr-2"
        aria-label="Toggle Menu"
      >
        <FaBars size={20} />
      </button>

      <div className="font-bold text-lg">Panitia RT 10</div>

      <div className="flex items-center gap-2 text-sm sm:text-base">
        <span className="truncate max-w-[150px] sm:max-w-none">
          👤 {user?.name || "Panitia"} {user?.email && `(${user.email})`}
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
