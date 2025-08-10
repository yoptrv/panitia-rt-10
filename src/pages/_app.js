import "../styles/globals.css";
import { AuthProvider } from "@/context/authContext";
import IdleLogoutProvider from "@/components/security/IdleLogoutProvider";

function MyApp({ Component, pageProps }) {
  return (
    <AuthProvider>
      <IdleLogoutProvider idleMinutes={15} warnSeconds={10}>
        <Component {...pageProps} />
      </IdleLogoutProvider>
    </AuthProvider>
  );
}

export default MyApp;
