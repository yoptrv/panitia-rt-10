// components/security/IdleLogoutProvider.jsx
import { useCallback, useState, useEffect } from "react";
import { useRouter } from "next/router";
import useIdleLogout from "../hooks/useIdleLogout";
import { useAuth } from "@/context/authContext";

export default function IdleLogoutProvider({
  children,
  idleMinutes = 10,
  warnSeconds = 60,
}) {
  const [warn, setWarn] = useState(false);
  const [remaining, setRemaining] = useState(null);

  const handleWarn = useCallback(() => setWarn(true), []);
  const handleCancelWarn = useCallback(() => setWarn(false), []);

  const { user, loading } = useAuth(); 
  const router = useRouter();
  const isAuthPage = ["/login", "/register", "/forgot"].includes(
    router.pathname
  );

  const enabled = !loading && !!user && !isAuthPage;

  return (
    <>
      {children}
      {enabled && (
        <IdleController
          idleMs={idleMinutes * 60 * 1000}
          warnMs={warnSeconds * 1000}
          onWarn={handleWarn}
          onCancelWarn={handleCancelWarn}
          onTick={setRemaining}
        />
      )}

      {/* Modal warning */}
      {enabled && warn && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl w-[90%] max-w-sm p-4">
            <h4 className="text-lg font-bold mb-1">Akan keluar otomatis</h4>
            <p className="text-sm text-gray-700">
              Kamu idle. Logout dalam <b>{remaining ?? warnSeconds}</b> detik.
            </p>
            <button
              onClick={() => {
                window.dispatchEvent(new Event("mousemove"));
                setWarn(false);
              }}
              className="mt-3 w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white py-2"
            >
              Tetap login
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function IdleController({ idleMs, warnMs, onWarn, onCancelWarn, onTick }) {
  const { remaining } = useIdleLogout({
    idleMs,
    warnMs,
    includeTouchMove: true,
    includePointerMove: true,
    resetOnVisibilityReturn: false,
    onWarn,
    onCancelWarn,
  });

  useEffect(() => {
    onTick?.(remaining);
  }, [remaining, onTick]);

  return null;
}
