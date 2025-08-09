import ProtectedRoute from "@/components/ProtectedRoute";
import EditProfileView from "@/components/views/profile/Edit";

export default function EditProfilePage() {
  return (
    <ProtectedRoute>
      <EditProfileView />
    </ProtectedRoute>
  );
}
