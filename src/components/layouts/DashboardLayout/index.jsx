import { useState } from "react";
import Sidebar from "@/components/fragment/Sidebar";
import Navbar from "@/components/fragment/Navbar";
import DashboardContent from "@/components/ui/DashboardContent";
import ManajemenPeserta from "@/components/ui/ManajemenPeserta";
import RundownAcara from "@/components/ui/RundownAcara";
import AbsenPeserta from "@/components/ui/AbsenPeserta";
import BracketLomba from "@/components/ui/BracketLomba";
import DaftarHadiah from "@/components/ui/DaftarHadiah";
import EditProfileView from "@/components/ui/EditProfileView";

export default function DashboardLayout() {
  const [activePage, setActivePage] = useState("dashboard");
  const [openSidebar, setOpenSidebar] = useState(false);

  const renderContent = () => {
    switch (activePage) {
      case "dashboard":
        return <DashboardContent />;
      case "manajemenPeserta":
        return <ManajemenPeserta />;
      case "rundownAcara":
        return <RundownAcara />;
      case "absenPeserta":
        return <AbsenPeserta />;
      case "bracketLomba":
        return <BracketLomba />;
      case "daftarHadiah":
        return <DaftarHadiah />;
      case "editProfile":
        return <EditProfileView />;
      default:
        return <DashboardContent />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar
        onMenuClick={(key) => {
          setActivePage(key);
          setOpenSidebar(false); // auto-tutup kalau di HP
        }}
        activeKey={activePage}
        isOpen={openSidebar}
        onClose={() => setOpenSidebar(false)}
      />

      <div className="flex-1 flex flex-col">
        <Navbar onToggleMenu={() => setOpenSidebar((s) => !s)} />
        <main className="p-4 sm:p-6 flex-1 overflow-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
