// Server-only: checks a Firebase ID token without needing a service account.
import { createPublicKey, verify, type JsonWebKey } from "node:crypto";

type Key = JsonWebKey & { kid?: string };
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let cache: { keys: Key[]; until: number } | null = null;

async function googleKeys(): Promise<Key[]> {
  if (cache && cache.until > Date.now()) return cache.keys;
  const res = await fetch(JWKS, { signal: AbortSignal.timeout(5000), cache: "no-store" });
  if (!res.ok) throw new Error("Sign-in keys unavailable");
  cache = { keys: (await res.json()).keys, until: Date.now() + 3600_000 };
  return cache.keys;
}

/** Returns the user id, or null when the token is not valid for this project. `emulator` accepts unsigned local test tokens. */
export async function verifyIdToken(token: string, projectId: string, opts: { emulator?: boolean; keys?: () => Promise<Key[]>; now?: number } = {}): Promise<string | null> {
  try {
    const [h, p, s] = token.split(".");
    if (!projectId || !h || !p || token.length > 4096) return null;
    const header = JSON.parse(Buffer.from(h, "base64url").toString());
    const claims = JSON.parse(Buffer.from(p, "base64url").toString());
    if (!opts.emulator) {
      if (header.alg !== "RS256" || !s) return null;
      const key = (await (opts.keys ?? googleKeys)()).find((k) => k.kid === header.kid);
      if (!key || !verify("RSA-SHA256", Buffer.from(`${h}.${p}`), createPublicKey({ key, format: "jwk" }), Buffer.from(s, "base64url"))) return null;
    }
    const now = (opts.now ?? Date.now()) / 1000;
    const ok = claims.aud === projectId && claims.iss === `https://securetoken.google.com/${projectId}` && claims.exp > now && claims.iat <= now + 60
      && claims.email_verified === true && typeof claims.sub === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(claims.sub);
    return ok ? claims.sub : null;
  } catch { return null; }
}
