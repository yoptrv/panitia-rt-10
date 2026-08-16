import { useState, useEffect } from "react";
import { useAuth } from "@/context/authContext";
import { useRouter } from "next/router";
import Image from "next/image";
import { Field, Button } from "@/components/ui/Primitives";

export default function Login() {
  const { login, user } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrMsg("");
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setErrMsg(err?.message || "Gagal masuk. Coba lagi ya.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100svh] grid place-items-center px-4 py-10 bg-ink-50">
      <div className="w-full max-w-sm animate-fadeIn">
        {/* Brand block — bukan gradient blob. Single mark, no decoration. */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-14 w-14 rounded-2xl bg-brand-700 grid place-items-center shadow-pop">
            <Image
              src="/katar.png"
              alt="Logo RT 10"
              width={32}
              height={32}
              className="brightness-0 invert"
              priority
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink-900">
            Panitia RT 10
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Portal panitia 17-an · Karang Taruna
          </p>
        </div>

        {/* Form card */}
        <div className="surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink-900 mb-1">Masuk</h2>
          <p className="text-xs text-ink-500 mb-5">
            Gunakan email <b className="text-ink-700">@katar10.com</b> yang sudah
            terdaftar.
          </p>

          {errMsg && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-accent-200 bg-accent-50 px-3 py-2 text-xs text-accent-800"
            >
              {errMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="w-full"
            >
              {loading ? "Masuk…" : "Masuk"}
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-[11px] text-ink-400">
          © {new Date().getFullYear()} · Dibuat oleh Dio Putra
        </p>
      </div>
    </div>
  );
}
