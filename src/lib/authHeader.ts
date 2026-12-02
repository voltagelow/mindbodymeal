import { getFirebaseAuth } from "./firebase";

/** Sent with AI requests so the server can check who is asking. Empty for guests. */
export async function authHeader(): Promise<Record<string, string>> {
  try {
    const token = await getFirebaseAuth()?.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}
