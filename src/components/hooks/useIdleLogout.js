import { useEffect, useRef, useState } from "react";
import { getAuth, signOut as fbSignOut } from "firebase/auth";

export default function useIdleLogout({
  idleMs = 10 * 60 * 1000,
  warnMs = 60 * 1000,
  onWarn,
  onCancelWarn,
  signOutFn,
  includeTouchMove = true,
  includePointerMove = true,
  resetOnVisibilityReturn = false,
} = {}) {
  const timerRef = useRef();
  const warnRef = useRef();
  const countdownRef = useRef();
  const onWarnRef = useRef(onWarn);
  const onCancelWarnRef = useRef(onCancelWarn);
  const [remaining, setRemaining] = useState(null);

  // keep latest callbacks without retriggering effect
  useEffect(() => {
    onWarnRef.current = onWarn;
  }, [onWarn]);
  useEffect(() => {
    onCancelWarnRef.current = onCancelWarn;
  }, [onCancelWarn]);

  useEffect(() => {
    const doSignOut = async () => {
      try {
        if (typeof signOutFn === "function") {
          await signOutFn();
        } else {
          const auth = getAuth();
          await fbSignOut(auth);
          window.location.href = "/auth/login";
        }
      } catch (e) {
        console.error("Sign out failed:", e);
      }
    };

    const clearAll = () => {
      clearTimeout(timerRef.current);
      clearTimeout(warnRef.current);
      clearInterval(countdownRef.current);
      setRemaining(null);
    };

    const schedule = () => {
      if (idleMs > warnMs) {
        warnRef.current = setTimeout(() => {
          onWarnRef.current?.();
          const start = Date.now();
          countdownRef.current = setInterval(() => {
            const left = warnMs - (Date.now() - start);
            setRemaining(Math.max(0, Math.ceil(left / 1000)));
            if (left <= 0) clearInterval(countdownRef.current);
          }, 250);
        }, idleMs - warnMs);
      }
      timerRef.current = setTimeout(doSignOut, idleMs);
    };

    const reset = () => {
      onCancelWarnRef.current?.();
      clearAll();
      schedule();
    };

    const opts = { passive: true };
    const resetOnActivity = () => reset();

    window.addEventListener("mousemove", resetOnActivity, opts);
    window.addEventListener("keydown", resetOnActivity, opts);
    window.addEventListener("click", resetOnActivity, opts);
    window.addEventListener("wheel", resetOnActivity, opts);
    window.addEventListener("touchstart", resetOnActivity, opts);
    window.addEventListener("scroll", resetOnActivity, opts);
    if (includeTouchMove)
      window.addEventListener("touchmove", resetOnActivity, opts);
    if (includePointerMove) {
      window.addEventListener("pointerdown", resetOnActivity, opts);
      window.addEventListener("pointermove", resetOnActivity, opts);
    }

    const onVis = () => {
      if (document.visibilityState === "visible" && resetOnVisibilityReturn) {
        reset();
      }
    };
    window.addEventListener("visibilitychange", onVis, opts);

    schedule();

    return () => {
      window.removeEventListener("mousemove", resetOnActivity);
      window.removeEventListener("keydown", resetOnActivity);
      window.removeEventListener("click", resetOnActivity);
      window.removeEventListener("wheel", resetOnActivity);
      window.removeEventListener("touchstart", resetOnActivity);
      window.removeEventListener("scroll", resetOnActivity);
      if (includeTouchMove)
        window.removeEventListener("touchmove", resetOnActivity);
      if (includePointerMove) {
        window.removeEventListener("pointerdown", resetOnActivity);
        window.removeEventListener("pointermove", resetOnActivity);
      }
      window.removeEventListener("visibilitychange", onVis);
      clearAll();
    };
  }, [
    idleMs,
    warnMs,
    signOutFn,
    includeTouchMove,
    includePointerMove,
    resetOnVisibilityReturn,
  ]);

  return { remaining };
}
