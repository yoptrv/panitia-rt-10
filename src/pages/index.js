import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/context/authContext";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace("/dashboard");
      } else {
        router.replace("/auth/login");
      }
    }
  }, [user, loading, router]);

  return null;
}
