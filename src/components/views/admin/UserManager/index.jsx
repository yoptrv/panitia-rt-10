import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/ui/Toast/ToastProvider";
import { Field, Button, PageHeader, EmptyState, StatusBadge } from "@/components/ui/Primitives";
import { useAuth } from "@/context/authContext";
import { db } from "@/lib/firebase/init";
import { adminAuth } from "@/lib/firebase/adminClient";
import { createUserWithEmailAndPassword, deleteUser, signOut, updateProfile } from "firebase/auth";
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, setDoc, updateDoc } from "firebase/firestore";
import { HiOutlineUserAdd, HiOutlineTrash, HiOutlineLockClosed, HiOutlineRefresh } from "react-icons/hi";

export default function UserManager() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  useEffect(() => {
    let cancelled = false;
    const usersQuery = query(collection(db, "users"), orderBy("createdAt", "desc"));
    if (!user?.email) {
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      usersQuery,
      (snapshot) => {
        if (cancelled) return;
        setUsers(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setLoading(false);
      },
      (err) => {
        if (cancelled) return;
        console.error(err);
        showToast(err?.message || "Gagal memuat daftar user.", "error");
        setUsers([]);
        setLoading(false);
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [showToast, user?.email]);

  const sortedUsers = useMemo(() => users.slice(), [users]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      showToast("Lengkapi nama, email, dan password.", "warn");
      return;
    }
    try {
      setSaving(true);
      const name = form.name.trim();
      const email = form.email.trim().toLowerCase();
      const createdUser = await createUserWithEmailAndPassword(adminAuth, email, form.password);

      try {
        await updateProfile(createdUser.user, { displayName: name });
        await setDoc(doc(db, "users", createdUser.user.uid), {
          uid: createdUser.user.uid,
          name,
          email,
          active: true,
          role: "panitia",
          createdAt: new Date(),
        });
      } catch (writeError) {
        await deleteUser(createdUser.user).catch(() => {});
        throw writeError;
      } finally {
        await signOut(adminAuth).catch(() => {});
      }

      setForm({ name: "", email: "", password: "" });
      showToast("Akun panitia baru berhasil dibuat.", "success");
    } catch (err) {
      console.error(err);
      const message = err?.code === "auth/email-already-in-use"
        ? "Email sudah terdaftar di Firebase Auth."
        : err?.message || "Gagal membuat akun.";
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (user) => {
    try {
      await updateDoc(doc(db, "users", user.id), {
        active: user.active === false ? true : false,
      });
      showToast(user.active === false ? "Akses diaktifkan." : "Akses dinonaktifkan.", "success");
      setUsers((prev) => prev.map((item) => item.id === user.id ? { ...item, active: !user.active } : item));
    } catch (err) {
      showToast("Gagal memperbarui akses user.", "error");
    }
  };

  const deleteAccess = async (user) => {
    try {
      await deleteDoc(doc(db, "users", user.id));
      showToast("Data akses aplikasi dihapus.", "success");
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
    } catch (err) {
      showToast("Gagal menghapus akses user.", "error");
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader
        eyebrow="Admin"
        title="Manajemen Akun Panitia"
        subtitle="Halaman ini hanya bisa diakses oleh akun whitelist admin."
        trailing={
          <StatusBadge tone="brand" size="lg">
            <HiOutlineLockClosed size={14} /> Private
          </StatusBadge>
        }
      />

      <div className="surface p-4 sm:p-5 mb-5">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <Field
              label="Nama"
              placeholder="Nama panitia"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>
          <div className="sm:col-span-4">
            <Field
              label="Email"
              type="email"
              placeholder="nama@katar10.com"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
          </div>
          <div className="sm:col-span-3">
            <Field
              label="Password"
              type="password"
              placeholder="Minimal 6 karakter"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              required
            />
          </div>
          <div className="sm:col-span-1 flex items-end">
            <Button type="submit" variant="primary" className="w-full" loading={saving} leftIcon={<HiOutlineUserAdd size={16} />}>
              Buat
            </Button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        {loading ? (
          <EmptyState compact title="Memuat user…" />
        ) : sortedUsers.length === 0 ? (
          <EmptyState compact title="Belum ada user" description="Buat akun panitia pertama di atas." />
        ) : (
          sortedUsers.map((user) => (
            <div key={user.id} className="surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-semibold text-ink-900 truncate">{user.name || "Tanpa nama"}</h4>
                  <StatusBadge tone={user.active === false ? "neutral" : "success"} size="sm">
                    {user.active === false ? "Nonaktif" : "Aktif"}
                  </StatusBadge>
                  {user.role === "admin" && (
                    <StatusBadge tone="brand" size="sm">Admin</StatusBadge>
                  )}
                </div>
                <p className="text-sm text-ink-600 truncate">{user.email}</p>
                <p className="text-[11px] text-ink-400 truncate">UID: {user.uid}</p>
              </div>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                <Button variant="secondary" size="sm" onClick={() => toggleActive(user)} leftIcon={<HiOutlineRefresh size={14} />}>
                  {user.active === false ? "Aktifkan" : "Nonaktifkan"}
                </Button>
                <Button variant="danger-soft" size="sm" onClick={() => deleteAccess(user)} leftIcon={<HiOutlineTrash size={14} />}>
                  Hapus akun
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <p className="mt-4 text-xs text-ink-500">
        Catatan: tombol Hapus akses menghapus data pengguna di Firestore dan membuat akun itu tidak bisa masuk ke aplikasi. Kalau perlu ubah password akun Firebase Auth, silakan atur langsung dari Firebase Console.
      </p>
    </div>
  );
}
