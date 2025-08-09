import { useAuth } from "@/context/authContext";
import { useRouter } from "next/router";
import { IoIosLogOut } from "react-icons/io";

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/auth/login");
  };

  return (
    <header className="flex justify-between items-center bg-white text-blue-700 p-4 shadow-md">
      <div className="font-bold text-lg">Dashboard</div>
      <div className="flex items-center ">
        <span>
          👤 {user?.name || "Panitia"} {user?.email && `(${user.email})`}
        </span>
        <button
          onClick={handleLogout}
          className="flex items-center text-blue-700 p-1 rounded "
        >
          <IoIosLogOut size={20} className="text-red-500 " />
        </button>
      </div>
    </header>
  );
}
