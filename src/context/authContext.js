import { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase/init";
import { isAdminEmail } from "@/lib/auth/admin";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // REGISTER
  async function register(email, password, name) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    await updateProfile(cred.user, { displayName: name });

    await setDoc(doc(db, "users", cred.user.uid), {
      uid: cred.user.uid,
      email: email,
      name: name,
      active: true,
      role: isAdminEmail(email) ? "admin" : "panitia",
      createdAt: new Date(),
    });
  }

  // LOGIN
  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // LOGOUT
  function logout() {
    return signOut(auth);
  }

  // Listen perubahan auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const docSnap = await getDoc(doc(db, "users", currentUser.uid));
          const adminUser = isAdminEmail(currentUser.email);
          if (docSnap.exists()) {
            const userData = docSnap.data();
            if (userData?.active === false && !adminUser) {
              await signOut(auth);
              setUser(null);
            } else {
              setUser({
                ...currentUser,
                ...userData,
                isAdmin: adminUser || userData?.role === "admin",
              });
            }
          } else if (adminUser) {
            setUser({ ...currentUser, isAdmin: true });
          } else {
            await signOut(auth);
            setUser(null);
          }
        } catch (err) {
          console.error("Error fetching user data:", err);
          setUser(currentUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false); // ✅ Baru selesai setelah semua data kebaca
    });

    return unsubscribe;
  }, []);

  const value = {
    user,
    isAdmin: Boolean(user?.isAdmin),
    register,
    login,
    logout,
    loading, // ✅ penting buat ProtectedRoute
  };

  return (
    <AuthContext.Provider value={value}>
      {children} {/* ✅ jangan filter di sini */}
    </AuthContext.Provider>
  );
}
