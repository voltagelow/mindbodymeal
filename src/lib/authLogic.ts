// Pure helpers for email-link auth (no Firebase imports so they are unit-testable).

export const PENDING_EMAIL_KEY = "mbm.signin.email";

export const REQUIRED_FIREBASE_ENV = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

/** Names of required env vars that are missing or blank. */
export function missingFirebaseEnv(env: Record<string, string | undefined>): string[] {
  return REQUIRED_FIREBASE_ENV.filter((k) => !env[k]?.trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Map Firebase auth error codes to user-facing messages. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case "auth/invalid-action-code":
      return "This sign-in link is invalid or has already been used. Request a new link.";
    case "auth/expired-action-code":
      return "This sign-in link has expired. Request a new link.";
    case "auth/invalid-email":
      return "That email address doesn't match the one the link was sent to, or isn't valid.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/unauthorized-continue-uri":
    case "auth/invalid-continue-uri":
      return "This domain isn't authorized for sign-in. Add it under Firebase Authentication → Settings → Authorized domains.";
    case "auth/operation-not-allowed":
      return "Email-link sign-in isn't enabled for this Firebase project.";
    case "auth/too-many-requests":
    case "auth/quota-exceeded":
      return "Too many attempts. Please wait a while and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    default:
      return "Something went wrong signing you in. Please try again.";
  }
}
