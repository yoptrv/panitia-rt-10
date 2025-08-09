// src/components/ui/DashboardLayout.jsx
import { useState } from "react";
import Sidebar from "@/components/fragment/Sidebar";
import AbsenPeserta from "@/components/ui/AbsenPeserta";
import BracketLomba from "@/components/ui/BracketLomba";
import DashboardContent from "@/components/ui/DashboardContent";
import EditProfileView from "@/components/ui/EditProfileView";
import DaftarHadiah from "@/components/ui/DaftarHadiah";
import RundownAcara from "@/components/ui/RundownAcara";
import ManajemenPeserta from "@/components/ui/ManajemenPeserta";
import Navbar from "@/components/fragment/Navbar"; 


export default function DashboardLayout() {
  const [activePage, setActivePage] = useState("dashboard");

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
      <Sidebar onMenuClick={setActivePage} activeKey={activePage} />
      <div className="flex-1 flex flex-col">
        <Navbar />
        <main className="p-6 flex-1 overflow-auto">{renderContent()}</main>
      </div>
    </div>
  );
}
