"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { getFirebaseAuth, isFirebaseConfigured, isLocalFirebase, missingConfig } from "@/lib/firebase";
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
  const router = useRouter();

  async function complete(address: string) {
    const auth = getFirebaseAuth();
    if (!auth || completing.current) return;
    completing.current = true;
    setBusy(true);
    setError("");
    try {
      await signInWithEmailLink(auth, address.trim(), window.location.href);
      window.localStorage.removeItem(PENDING_EMAIL_KEY);
      router.replace("/app");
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
      if (u) {
        setPhase("signedIn");
        // Already signed in: go straight to the app, unless the account page was asked for.
        if (!linkOpened && new URLSearchParams(window.location.search).get("account") !== "1") router.replace("/app");
      }
      else setPhase((p) => (p === "loading" ? "signedOut" : p === "signedIn" ? "signedOut" : p));
    });
    if (linkOpened) {
      const stored = window.localStorage.getItem(PENDING_EMAIL_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) void complete(stored);
      else setPhase("needEmail"); // opened on another device: ask for the email
    }
    return unsub;
    // Runs once; the router is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  /** Local testing only: opens the link the Firebase emulator would have emailed. */
  async function openTestLink() {
    setError("");
    try {
      const projectId = getFirebaseAuth()?.app.options.projectId;
      const res = await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${projectId}/oobCodes`);
      const { oobCodes } = (await res.json()) as { oobCodes: { email: string; oobLink: string }[] };
      const code = oobCodes.filter((c) => c.email === email.trim().toLowerCase()).at(-1);
      if (!code) throw new Error("No link found");
      window.location.assign(code.oobLink);
    } catch {
      setError("The local test sign-in isn't running. Start it with npm run dev:local.");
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

  const input = "mt-1 w-full rounded-2xl border border-line bg-soft px-4 py-3 text-base outline-none focus:border-brand-600";
  const btn = "mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-600 px-6 text-[15px] font-semibold text-on-brand hover:bg-brand-700 disabled:opacity-40";

  return (
    <div className="text-[15px]">
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
      {phase === "loading" && <p className="text-muted">Loading…</p>}
      {phase === "signedIn" && user && (
        <>
          <p>Signed in as <strong>{user.email}</strong></p>
          <Link href="/app" className="mr-4 font-medium text-brand-600">Go to the app</Link>
          <button onClick={logOut} disabled={busy} className={btn}>Sign out</button>
        </>
      )}
      {phase === "signedOut" && (
        <form onSubmit={sendLink}>
          <label className="block text-[13px] font-medium">Email address
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          <button disabled={busy} className={btn}>Send sign-in link</button>
        </form>
      )}
      {phase === "sent" && (
        isLocalFirebase ? (
          <>
            <p>This is a local test, so no email was sent.</p>
            <button onClick={openTestLink} className={btn}>Sign in now</button>
          </>
        ) : (
          <p>Check <strong>{email}</strong> for your sign-in link. Open it on this device, or on another and re-enter your email there.</p>
        )
      )}
      {phase === "needEmail" && (
        <form onSubmit={confirmEmail}>
          <p className="text-muted">To finish signing in, confirm the email address this link was sent to.</p>
          <label className="mt-3 block text-[13px] font-medium">Email address
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          <button disabled={busy} className={btn}>Confirm and sign in</button>
        </form>
      )}
    </div>
  );
}
