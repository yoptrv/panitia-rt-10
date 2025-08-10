import { useState, useEffect } from "react";
import { useAuth } from "@/context/authContext";
import { useRouter } from "next/router";
import Image from "next/image";
import { PiEyeBold, PiEyeClosed } from "react-icons/pi";


export default function Login() {
  const { login, user } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  // redirect yang bener: di effect, bukan di render
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrMsg("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      // redirect dihandle oleh useEffect saat user ter-set
    } catch (err) {
      setErrMsg(err?.message || "Gagal masuk. Coba lagi ya.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-[100svh] w-full bg-gradient-to-br from-blue-50 via-white to-red-50 overflow-x-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-red-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />

      <div className="grid min-h-[100svh] place-items-center px-4 sm:px-6 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <div className="w-full max-w-md">
          {/* brand */}
          <div className="flex flex-col items-center mb-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl overflow-hidden  bg-blue-900 grid place-items-center">
                <Image
                  src="/katar.png"
                  alt="Logo RT 10"
                  width={48}
                  height={48}
                  className="object-cover brightness-0a invert"
                />
              </div>
              <div className="text-center md:text-left">
                <div className="text-xl font-extrabold tracking-tight text-blue-900">
                  Panitia RT 10
                </div>
                <div className="text-[11px] text-blue-900/70">
                  Portal panitia 17-an
                </div>
              </div>
            </div>
          </div>

          {/* card */}
          <div className="rounded-2xl border border-blue-100/70 bg-white/80 backdrop-blur-sm shadow-sm p-4 sm:p-6">
            <h1 className="text-lg sm:text-xl font-bold mb-4 text-blue-900 text-start">
              Login
            </h1>

            {errMsg && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {errMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-blue-900/80">
                  Email
                </label>
                <input
                  type="email"
                  inputMode="email"
                  placeholder="nama@katar10.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-blue-900/80">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2.5 pr-16 text-sm outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg   text-blue-700"
                    aria-label={
                      showPw ? "Sembunyikan password" : "Tampilkan password"
                    }
                    title={
                      showPw ? "Sembunyikan password" : "Tampilkan password"
                    }
                  >
                    {showPw ? (
                      <PiEyeClosed className="text-lg" />
                    ) : (
                      <PiEyeBold className="text-lg" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full rounded-xl py-2.5 text-white font-semibold transition active:scale-[0.99] ${
                  loading
                    ? "bg-blue-300 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {loading ? "Masuk..." : "Login"}
              </button>
            </form>

            <div className="mt-3 text-[11px] text-blue-900/60 text-center">
              Tips: gunakan email panitia <b>@katar10.com</b>
            </div>
          </div>

          {/* footer kecil */}
          <div className="mt-4 text-[11px] text-blue-900/50 text-center">
            © {new Date().getFullYear()} Build by Dio Putra
          </div>
        </div>
      </div>
    </div>
  );
}
