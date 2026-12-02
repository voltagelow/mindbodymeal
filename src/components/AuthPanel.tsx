"use client";
import { useEffect, useRef, useState } from "react";
import {
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signOut,
  type User,
} from "firebase/auth";
import { authErrorMessage, isValidEmail, PENDING_EMAIL_KEY } from "@/lib/authLogic";
import { getFirebaseAuth, isFirebaseConfigured, missingConfig } from "@/lib/firebase";
import { actions } from "@/lib/store";

type Phase = "loading" | "signedOut" | "needEmail" | "sent" | "signedIn";

const errCode = (e: unknown) => (e as { code?: string })?.code;

export function AuthPanel() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const completing = useRef(false);

  async function complete(address: string) {
    const auth = getFirebaseAuth();
    if (!auth || completing.current) return;
    completing.current = true;
    setBusy(true);
    setError("");
    try {
      await signInWithEmailLink(auth, address.trim(), window.location.href);
      window.localStorage.removeItem(PENDING_EMAIL_KEY);
      window.history.replaceState(null, "", window.location.pathname);
    } catch (e) {
      const code = errCode(e);
      setError(authErrorMessage(code));
      if (code === "auth/invalid-email") setPhase("needEmail");
      else {
        window.localStorage.removeItem(PENDING_EMAIL_KEY);
        window.history.replaceState(null, "", window.location.pathname);
        setPhase("signedOut");
      }
    } finally {
      completing.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    const linkOpened = isSignInWithEmailLink(auth, window.location.href);
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) setPhase("signedIn");
      else setPhase((p) => (p === "loading" ? "signedOut" : p === "signedIn" ? "signedOut" : p));
    });
    if (linkOpened) {
      const stored = window.localStorage.getItem(PENDING_EMAIL_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) void complete(stored);
      else setPhase("needEmail"); // opened on another device: ask for the email
    }
    return unsub;
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div role="alert" className="rounded-2xl border border-line bg-card p-6 text-sm">
        <h2 className="font-semibold">Sign-in isn&apos;t set up yet</h2>
        <p className="mt-2 text-muted">
          Firebase configuration is missing. Set these environment variables (see the README) and restart:
        </p>
        <ul className="mt-2 list-disc pl-5 font-mono text-xs">{missingConfig.map((k) => <li key={k}>{k}</li>)}</ul>
        <p className="mt-3 text-muted">The app still works fully without an account; your data stays on this device.</p>
      </div>
    );
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const auth = getFirebaseAuth();
    if (!auth) return;
    if (!isValidEmail(email)) return setError("Enter a valid email address.");
    setBusy(true);
    setError("");
    try {
      await sendSignInLinkToEmail(auth, email.trim(), {
        // The email is NOT placed in this URL; it is kept in localStorage on this device only.
        url: `${window.location.origin}/signin`,
        handleCodeInApp: true,
      });
      window.localStorage.setItem(PENDING_EMAIL_KEY, email.trim());
      setPhase("sent");
    } catch (err) {
      setError(authErrorMessage(errCode(err)));
    } finally {
      setBusy(false);
    }
  }

  async function confirmEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email)) return setError("Enter a valid email address.");
    await complete(email);
  }

  async function logOut() {
    const auth = getFirebaseAuth();
    setBusy(true);
    try {
      window.localStorage.removeItem(PENDING_EMAIL_KEY);
      if (auth) await signOut(auth);
      actions.clearProfile();
      setUser(null);
      setPhase("signedOut");
    } catch (err) {
      setError(authErrorMessage(errCode(err)));
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2";
  const btn = "mt-4 rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60";

  return (
    <div className="rounded-2xl border border-line bg-card p-6 text-sm">
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
      {phase === "loading" && <p className="text-muted">Loading…</p>}
      {phase === "signedIn" && user && (
        <>
          <p>Signed in as <strong>{user.email}</strong></p>
          <button onClick={logOut} disabled={busy} className={btn}>Sign out</button>
        </>
      )}
      {phase === "signedOut" && (
        <form onSubmit={sendLink}>
          <label className="block font-medium">Email
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          <button disabled={busy} className={btn}>Email me a sign-in link</button>
        </form>
      )}
      {phase === "sent" && (
        <p>Check <strong>{email}</strong> for your sign-in link. Open it on this device, or on another and re-enter your email there.</p>
      )}
      {phase === "needEmail" && (
        <form onSubmit={confirmEmail}>
          <p className="text-muted">To finish signing in, confirm the email address this link was sent to.</p>
          <label className="mt-3 block font-medium">Email
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          <button disabled={busy} className={btn}>Confirm and sign in</button>
        </form>
      )}
    </div>
  );
}
