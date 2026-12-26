"use client";

import {
  GoogleAuthProvider,
  signInWithPopup,
  type User,
} from "firebase/auth";
import { clientAuth } from "@/lib/firebase-client";

export interface GooglePopupResult {
  user: User | null;
  cancelled: boolean;
  error: string | null;
}

/**
 * Runs Firebase Google popup sign-in with standardized account selection and
 * human-friendly error normalization across all Scholarlink portals and forms.
 */
export async function signInWithGooglePopup(options?: {
  reportCancelled?: boolean;
}): Promise<GooglePopupResult> {
  if (!clientAuth) {
    return {
      user: null,
      cancelled: false,
      error: "Google Sign-In is not configured in this environment.",
    };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const credential = await signInWithPopup(clientAuth, provider);
    return { user: credential.user, cancelled: false, error: null };
  } catch (err) {
    const code =
      typeof err === "object" && err && "code" in err
        ? String((err as { code?: string }).code)
        : "";
    const message = err instanceof Error ? err.message : "";

    if (
      code === "auth/popup-closed-by-user" ||
      code === "auth/cancelled-popup-request" ||
      message.includes("popup-closed-by-user")
    ) {
      return {
        user: null,
        cancelled: true,
        error: options?.reportCancelled
          ? "Sign-in popup was closed. Click the button again whenever you're ready."
          : null,
      };
    }

    if (code === "auth/operation-not-allowed") {
      return {
        user: null,
        cancelled: false,
        error:
          "Google Sign-In needs to be enabled in Firebase Console (Authentication → Sign-in method → Google).",
      };
    }

    return {
      user: null,
      cancelled: false,
      error: message || "Could not sign in with Google.",
    };
  }
}
