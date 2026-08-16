import "../styles/globals.css";
import { AuthProvider } from "@/context/authContext";
import IdleLogoutProvider from "@/components/security/IdleLogoutProvider";
import { ToastProvider } from "@/components/ui/Toast/ToastProvider";

export default function MyApp({ Component, pageProps }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <IdleLogoutProvider idleMinutes={15} warnSeconds={10}>
          <Component {...pageProps} />
        </IdleLogoutProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
