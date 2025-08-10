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
import Head from "next/head";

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
      const credential = EmailAuthProvider.credential(
        auth.currentUser.email,
        oldPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, newPassword);

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const userRef = doc(db, "users", auth.currentUser.uid);
      await updateDoc(userRef, { password: hashedPassword });

      setSuccess("✅ Password berhasil diperbarui! Logout...");
      setTimeout(async () => {
        await signOut(auth);
        router.push("/auth/login");
      }, 1800);

      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      if (err.code === "auth/wrong-password") {
        setError("Password lama salah!");
      } else {
        setError(err.message || "Gagal memperbarui password");
      }
    } finally {
      setLoading(false);
    }
  };

  const showBanner = Boolean(success || error);

  return (
     <>
      <Head>
        <title>Edit Password | Panitia RT</title>
        <meta name="description" content="Kelola data peserta lomba 17 Agustusan" />
      </Head>

    <div className="w-full">
      <div
        className={`mx-auto bg-blue-100 rounded-2xl shadow p-4 sm:p-6 ${
          showBanner ? "pt-12 sm:pt-14" : ""
        } max-w-md`}
      >
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mb-2 sm:mb-3">
          Edit Password
        </h2>
        <p className="text-xs sm:text-sm text-blue-900/70 mb-2">
          Pastikan ingat password baru. Setelah update, kamu bakal otomatis
          logout.
        </p>

        {/* BANNER */}
        {success && (
          <div className="fixed left-0 right-0 top-0 z-50 mx-auto max-w-md px-4 py-2 sm:py-2.5 bg-green-600 text-white text-center rounded-b-xl shadow animate-[fadeInOut_1.5s_ease]">
            {success}
          </div>
        )}
        {error && (
          <div className="fixed left-0 right-0 top-0 z-50 mx-auto max-w-md px-4 py-2 sm:py-2.5 bg-red-600 text-white text-center rounded-b-xl shadow animate-[fadeInOut_1.5s_ease]">
            {error}
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleSubmit} className="mt-3 sm:mt-4 space-y-3">
          <Field
            label="Password Lama"
            type="password"
            value={oldPassword}
            onChange={setOldPassword}
            placeholder="Masukkan password lama"
          />
          <Field
            label="Password Baru"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="Masukkan password baru"
          />
          <Field
            label="Konfirmasi Password Baru"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Ulangi password baru"
          />

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl text-white text-sm sm:text-base font-semibold transition h-11 sm:h-12 ${
              loading
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 active:scale-[0.99]"
            }`}
          >
            {loading ? "Memperbarui..." : "Update Password"}
          </button>
        </form>
      </div>

      <style jsx>{`
        @keyframes fadeInOut {
          0% {
            opacity: 0;
            transform: translateY(-8px);
          }
          10% {
            opacity: 1;
            transform: translateY(0);
          }
          85% {
            opacity: 1;
            transform: translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-8px);
          }
        }
      `}</style>
    </div>
    </>
  );
}

/** Input field kecil yang mobile-first */
function Field({ label, type, value, onChange, placeholder }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (show ? "text" : "password") : type;

  return (
    <div className="space-y-1">
      <label className="block text-xs sm:text-sm font-semibold">{label}</label>
      <div className="relative">
        <input
          type={inputType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          placeholder={placeholder}
          className="w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm sm:text-base h-11 sm:h-12
                     focus:outline-none focus:ring-2 focus:ring-blue-400 placeholder:text-gray-400"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs sm:text-sm text-blue-700/80 hover:text-blue-800"
          >
            {show ? "Sembunyi" : "Lihat"}
          </button>
        )}
      </div>
    </div>
  );
}
