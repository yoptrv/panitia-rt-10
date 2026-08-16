import { useState } from "react";
import { useAuth } from "@/context/authContext";
import { useRouter } from "next/router";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button } from "@/components/ui/Primitives";

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await register(email, password, name);
      showToast("Akun berhasil dibuat. Silakan masuk.", "success");
      setTimeout(() => router.push("/auth/login"), 800);
    } catch (err) {
      const msg =
        err?.code === "auth/email-already-in-use"
          ? "Email sudah terdaftar."
          : err?.message || "Gagal registrasi.";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100svh] grid place-items-center px-4 py-10 bg-ink-50">
      <div className="w-full max-w-sm animate-fadeIn">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-14 w-14 rounded-2xl bg-brand-700 grid place-items-center shadow-pop">
            <span className="text-white text-xl font-bold">+1</span>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink-900">
            Tambah Panitia
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Buat akun baru untuk pengurus Karang Taruna.
          </p>
        </div>

        <div className="surface p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field
              label="Nama"
              type="text"
              autoComplete="name"
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Field
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="nama@katar10.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Field
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full"
            >
              {loading ? "Mendaftar…" : "Daftar"}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => router.push("/auth/login")}
            className="mt-4 w-full text-center text-sm text-ink-600 hover:text-ink-900"
          >
            Sudah punya akun? <b className="text-brand-700">Masuk</b>
          </button>
        </div>
      </div>
    </div>
  );
}
