import { adminAuthServer, adminDbServer } from "@/lib/firebase/adminServer";
import { isAdminEmail } from "@/lib/auth/admin";

async function verifyAdminRequest(req, res) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ message: "Missing auth token." });
    return null;
  }

  try {
    const decoded = await adminAuthServer.verifyIdToken(token);
    if (!isAdminEmail(decoded.email)) {
      res.status(403).json({ message: "Forbidden." });
      return null;
    }
    return decoded;
  } catch (error) {
    res.status(401).json({ message: "Invalid auth token." });
    return null;
  }
}

export default async function handler(req, res) {
  const adminUser = await verifyAdminRequest(req, res);
  if (!adminUser) return;

  if (req.method === "GET") {
    try {
      const snap = await adminDbServer.collection("users").orderBy("createdAt", "desc").get();
      const users = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return res.status(200).json({ users });
    } catch (error) {
      return res.status(500).json({ message: "Failed to load users." });
    }
  }

  if (req.method === "POST") {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }

    try {
      const emailLower = String(email).trim().toLowerCase();
      const userRecord = await adminAuthServer.createUser({
        email: emailLower,
        password,
        displayName: String(name).trim(),
      });

      await adminDbServer.collection("users").doc(userRecord.uid).set({
        uid: userRecord.uid,
        name: String(name).trim(),
        email: emailLower,
        active: true,
        role: isAdminEmail(emailLower) ? "admin" : "panitia",
        createdAt: new Date(),
      });

      return res.status(200).json({ ok: true });
    } catch (error) {
      if (error?.code === "auth/email-already-exists") {
        return res.status(409).json({ message: "Email already exists." });
      }
      return res.status(500).json({ message: error?.message || "Failed to create user." });
    }
  }

  return res.status(405).json({ message: "Method not allowed." });
}
