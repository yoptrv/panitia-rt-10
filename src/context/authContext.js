import { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase/init";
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
          if (docSnap.exists()) {
            setUser({ ...currentUser, ...docSnap.data() });
          } else {
            setUser(currentUser);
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
