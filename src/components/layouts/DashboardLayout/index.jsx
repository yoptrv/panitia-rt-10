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

const PAGES = {
  dashboard: DashboardContent,
  manajemenPeserta: ManajemenPeserta,
  rundownAcara: RundownAcara,
  absenPeserta: AbsenPeserta,
  bracketLomba: BracketLomba,
  daftarHadiah: DaftarHadiah,
  editProfile: EditProfileView,
};

export default function DashboardLayout() {
  const [activePage, setActivePage] = useState("dashboard");
  const [openSidebar, setOpenSidebar] = useState(false);

  const Page = PAGES[activePage] || DashboardContent;

  return (
    <div className="flex min-h-screen bg-ink-50 text-ink-900">
      <Sidebar
        onMenuClick={setActivePage}
        activeKey={activePage}
        isOpen={openSidebar}
        onClose={() => setOpenSidebar(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onToggleMenu={() => setOpenSidebar((s) => !s)} />
        <main className="px-4 sm:px-6 py-5 sm:py-6 flex-1 overflow-x-hidden">
          <Page />
        </main>
      </div>
    </div>
  );
}
