import { useState } from "react";
import { useAuth } from "@/context/authContext";
import { auth, db } from "@/lib/firebase/init";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  signOut,
} from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { useRouter } from "next/router";
import bcrypt from "bcryptjs";

export default function EditProfileView() {
  const { user } = useAuth();
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError("Password minimal 6 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Password baru dan konfirmasi tidak cocok");
      return;
    }
    if (!auth.currentUser) {
      setError("User belum login");
      return;
    }

    setLoading(true);
    try {
      // 1️⃣ Re-authenticate
      const credential = EmailAuthProvider.credential(
        auth.currentUser.email,
        oldPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);

      // 2️⃣ Update password di Firebase Auth
      await updatePassword(auth.currentUser, newPassword);

      // 3️⃣ Hash password baru sebelum simpan ke Firestore
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // 4️⃣ Update Firestore (koleksi "users", dokumen UID user)
      const userRef = doc(db, "users", auth.currentUser.uid);
      await updateDoc(userRef, {
        password: hashedPassword,
      });

      // 5️⃣ Alert sukses + logout
      setSuccess("✅ Password berhasil diperbarui! Logout...");
      setTimeout(async () => {
        await signOut(auth);
        router.push("/auth/login");
      }, 2000);

      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (err.code === "auth/wrong-password") {
        setError("Password lama salah!");
      } else {
        setError(err.message);
      }
    }
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto  p-6 bg-blue-100 rounded shadow relative">
      <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-4">
        Edit Password
      </h2>

      {success && (
        <div className="absolute top-0 left-0 w-full bg-green-500 text-white text-center py-2 animate-fade-in-out">
          {success}
        </div>
      )}
      {error && (
        <div className="absolute top-0 left-0 w-full bg-red-500 text-white text-center py-2 animate-fade-in-out">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Password Lama</label>
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            required
            className="w-full border px-3 py-2 rounded"
            placeholder="Masukkan password lama"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 font-semibold">Password Baru</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className="w-full border px-3 py-2 rounded"
            placeholder="Masukkan password baru"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 font-semibold">
            Konfirmasi Password Baru
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full border px-3 py-2 rounded"
            placeholder="Ulangi password baru"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2 rounded text-white transition ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {loading ? "Memperbarui..." : "Update Password"}
        </button>
      </form>

      <style jsx>{`
        @keyframes fadeInOut {
          0% {
            opacity: 0;
            transform: translateY(-10px);
          }
          10% {
            opacity: 1;
            transform: translateY(0);
          }
          90% {
            opacity: 1;
            transform: translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-10px);
          }
        }
        .animate-fade-in-out {
          animation: fadeInOut 1.5s ease-in-out;
        }
      `}</style>
    </div>
  );
}
