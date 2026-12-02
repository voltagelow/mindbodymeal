import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { browserLocalPersistence, connectAuthEmulator, getAuth, setPersistence, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { missingFirebaseEnv } from "./authLogic";

// NEXT_PUBLIC_* vars must be referenced statically so Next.js can inline them.
const env = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const missingConfig = missingFirebaseEnv(env);
export const isFirebaseConfigured = missingConfig.length === 0;

/** Local test sign-in (`npm run dev:local`). Never active in a production build. */
export const isLocalFirebase = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";

let auth: Auth | null = null;
let firestore: Firestore | null = null;

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured || typeof window === "undefined") return null;
  return getApps().length
    ? getApp()
    : initializeApp({
        apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
      });
}

/** Returns the Firebase Auth instance, or null when config is missing / on the server. */
export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!auth) {
    auth = getAuth(app);
    if (isLocalFirebase) connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    void setPersistence(auth, browserLocalPersistence);
  }
  return auth;
}

/** Returns Firestore in the browser, or null when Firebase config is unavailable. */
export function getFirebaseFirestore(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!firestore) {
    firestore = getFirestore(app);
    if (isLocalFirebase) connectFirestoreEmulator(firestore, "127.0.0.1", 8080);
  }
  return firestore;
}
