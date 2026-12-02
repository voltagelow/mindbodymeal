// Server-only: AI needs a signed-in user and stays within daily limits that firestore.rules enforce.
import { verifyIdToken } from "./idToken";

/** Keep in step with firestore.rules. */
export const AI_DAILY = { perUser: 30, everyone: 300 };
export type AiAccess = "ok" | "signin" | "limit" | "off";

export async function claimAi(req: Request): Promise<AiAccess> {
  if (!process.env.GEMINI_API_KEY) return "off";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";
  const emulator = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? "";
  const uid = token ? await verifyIdToken(token, projectId, { emulator }) : null;
  if (!uid) return "signin";
  return (await countUse(uid, token, projectId, emulator ? "http://127.0.0.1:8080" : "https://firestore.googleapis.com")) ? "ok" : "limit";
}

/** Adds one to the user's and everyone's count together, using the user's own token. Any failure means no AI. */
export async function countUse(uid: string, token: string, projectId: string, host: string): Promise<boolean> {
  const day = String(Math.floor(Date.now() / 86400000));
  const root = `projects/${projectId}/databases/(default)/documents`;
  const add = (name: string) => ({ transform: { document: `${root}/${name}`, fieldTransforms: [{ fieldPath: "count", increment: { integerValue: "1" } }] } });
  try {
    const res = await fetch(`${host}/v1/${root}:commit`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ writes: [add(`users/${uid}/aiUsage/${day}`), add(`aiUsage/${day}`)] }),
    });
    return res.ok;
  } catch { return false; }
}
