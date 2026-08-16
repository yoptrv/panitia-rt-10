import { useState } from "react";
import { useAuth } from "@/context/authContext";
import { auth } from "@/lib/firebase/init";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  signOut,
} from "firebase/auth";
import { useRouter } from "next/router";
import Head from "next/head";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, PageHeader } from "@/components/ui/Primitives";
import { HiOutlineLockClosed } from "react-icons/hi2";

export default function EditProfileView() {
  const { user } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      showToast("Password baru minimal 6 karakter.", "warn");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Password baru dan konfirmasi tidak cocok.", "warn");
      return;
    }
    if (!auth.currentUser) {
      showToast("Sesi berakhir, silakan masuk lagi.", "error");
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

      showToast("Password diperbarui. Silakan masuk ulang.", "success");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setTimeout(async () => {
        try {
          await signOut(auth);
        } catch {}
        router.push("/auth/login");
      }, 1500);
    } catch (err) {
      const msg =
        err?.code === "auth/wrong-password" || err?.code === "auth/invalid-credential"
          ? "Password lama salah."
          : err?.message || "Gagal memperbarui password.";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Edit Password · Panitia RT</title>
        <meta
          name="description"
          content="Ubah password akun panitia lomba 17 Agustusan"
        />
      </Head>

      <div className="max-w-xl mx-auto">
        <PageHeader
          eyebrow="Pengaturan"
          title="Edit Password"
          subtitle="Pastikan ingat password baru. Setelah disimpan, kamu akan otomatis keluar dan diminta masuk ulang."
        />

        <div className="surface p-5 sm:p-6">
          <p className="mb-4 text-sm text-ink-600">
            Halo <b className="text-ink-900">{user?.name || "panitia"}</b>, masukkan
            password lama dan password baru.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field
              label="Password Lama"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan password lama"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              required
            />
            <Field
              label="Password Baru"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
            />
            <Field
              label="Konfirmasi Password Baru"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi password baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                className="w-full"
                leftIcon={<HiOutlineLockClosed size={16} />}
              >
                {loading ? "Memperbarui…" : "Update Password"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
