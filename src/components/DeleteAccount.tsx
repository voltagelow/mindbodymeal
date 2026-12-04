"use client";
import Link from "next/link";
import { useState } from "react";
import { getFirebaseAuth } from "@/lib/firebase";
import { deleteAccount, signedInRecently } from "@/lib/accountCloud";
import { Card, GhostBtn } from "@/components/ui";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signInAgain, setSignInAgain] = useState(false);

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    const user = getFirebaseAuth()?.currentUser;
    if (!user || busy || word !== "DELETE") return;
    setBusy(true); setError(""); setSignInAgain(false);
    try {
      if (!(await signedInRecently(user))) { setSignInAgain(true); return; }
      await deleteAccount(user); // the app layout then clears the profile from this device
    } catch {
      setError("We couldn't finish deleting your account. Some data may already be gone. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  return (
    <Card>
      <h2 className="font-semibold">Delete account</h2>
      <p className="mt-1 text-sm text-muted">Permanently deletes your sign-in, profile, meals, water, weight and notes from your account. You can&apos;t undo it.</p>
      {!open ? <GhostBtn className="mt-3 hover:!border-protein" onClick={() => setOpen(true)}>Delete my account</GhostBtn> : (
        <form onSubmit={remove} className="mt-3">
          <p className="text-sm">Want a copy first? <Link href="/app/progress" className="text-brand-600">Export the last 90 days</Link>.</p>
          <p className="mt-2 text-xs text-muted">Meals logged on this device without signing in stay here. After deleting, use Reset in Progress to remove them.</p>
          <label className="mt-3 block text-sm">Type DELETE to confirm
            <input value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" />
          </label>
          {signInAgain && <p role="alert" className="mt-3 text-sm text-protein">To protect your account, sign out, sign in again, and come back here within 4 minutes. <Link href="/signin?account=1" className="underline">Go to sign out</Link></p>}
          {error && <p role="alert" className="mt-3 text-sm text-protein">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button disabled={busy || word !== "DELETE"} className="rounded-full bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{busy ? "Deleting…" : "Delete forever"}</button>
            <GhostBtn type="button" disabled={busy} onClick={() => { setOpen(false); setWord(""); setError(""); setSignInAgain(false); }}>Cancel</GhostBtn>
          </div>
        </form>
      )}
    </Card>
  );
}
