import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./init";

const adminApp = getApps().some((app) => app.name === "admin-tools")
  ? getApp("admin-tools")
  : initializeApp(firebaseConfig, "admin-tools");

export const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);
