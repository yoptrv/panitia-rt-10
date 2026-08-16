import ProtectedRoute from "@/components/ProtectedRoute";
import UserManager from "@/components/views/admin/UserManager";

export default function AdminPage() {
  return (
    <ProtectedRoute adminOnly>
      <UserManager />
    </ProtectedRoute>
  );
}
