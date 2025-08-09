import ProtectedRoute from "@/components/ProtectedRoute";
import EditProfileView from "@/components/ui/EditProfileView";

export default function EditProfilePage() {
  return (
    <ProtectedRoute>
      <EditProfileView />
    </ProtectedRoute>
  );
}
