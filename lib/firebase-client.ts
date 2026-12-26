import { getApps, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export const isFirebaseClientConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let clientAuthInstance: Auth | null = null;

if (isFirebaseClientConfigured) {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  clientAuthInstance = getAuth(app);
  if (typeof window !== "undefined") {
    void setPersistence(clientAuthInstance, browserLocalPersistence).catch(() => {
      // Fallback to default persistence if browser storage is restricted
    });
  }
}

export const clientAuth: Auth | null = clientAuthInstance;
