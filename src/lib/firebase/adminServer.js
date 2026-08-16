import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (raw) {
    const parsed = JSON.parse(raw);
    return cert(parsed);
  }

  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;

  if (clientEmail && privateKey && projectId) {
    return cert({ clientEmail, privateKey, projectId });
  }

  return null;
}

const serviceAccount = getServiceAccount();

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp(serviceAccount ? { credential: serviceAccount } : {});

export const adminAuthServer = getAuth(adminApp);
export const adminDbServer = getFirestore(adminApp);
