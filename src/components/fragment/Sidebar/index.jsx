// src/components/ui/Sidebar.jsx
export default function Sidebar({ onMenuClick, activeKey }) {
  const menuItems = [
    { name: "Dashboard", key: "dashboard" },
    { name: "Manajemen Peserta", key: "manajemenPeserta" },
    { name: "Rundown Acara", key: "rundownAcara" },
    { name: "Absen Peserta", key: "absenPeserta" },
    { name: "Bracket Lomba", key: "bracketLomba" },
    { name: "Daftar Hadiah", key: "daftarHadiah" },
    { name: "Edit Password", key: "editProfile" },
  ];

  return (
    <aside className="w-64 bg-blue-900 shadow-md border-r border-gray-200">
      <div className="p-4 font-bold text-xl border-b border-gray-400 text-white">
        Panitia RT 10
      </div>
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => {
          const isActive = activeKey === item.key;
          return (
            <div
              key={item.key}
              onClick={() => onMenuClick(item.key)}
              className={`p-2 rounded cursor-pointer transition-all duration-150 
                ${
                  isActive
                    ? "bg-gray-100 text-black font-semibold"
                    : "text-white hover:bg-gray-100 hover:text-black"
                }`}
            >
              {item.name}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
