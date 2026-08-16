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

  const { uid } = req.query;
  if (!uid) {
    return res.status(400).json({ message: "Missing uid." });
  }

  if (req.method === "PATCH") {
    const { active } = req.body || {};
    try {
      await adminDbServer.collection("users").doc(uid).set(
        { active: Boolean(active) },
        { merge: true }
      );
      return res.status(200).json({ ok: true });
    } catch (error) {
      return res.status(500).json({ message: "Failed to update user." });
    }
  }

  if (req.method === "DELETE") {
    try {
      await adminDbServer.collection("users").doc(uid).delete();
      await adminAuthServer.deleteUser(uid);
      return res.status(200).json({ ok: true });
    } catch (error) {
      return res.status(500).json({ message: "Failed to delete user." });
    }
  }

  return res.status(405).json({ message: "Method not allowed." });
}
