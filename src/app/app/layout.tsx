"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { Onboarding } from "@/components/Onboarding";
import { actions, startAccountSync, useStore } from "@/lib/store";
import { demoState } from "@/lib/demo";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { loadAccountProfile, saveAccountProfile } from "@/lib/profileCloud";
import { parseProfile } from "@/lib/profileData";
import type { Profile } from "@/lib/types";
import { onAuthStateChanged } from "firebase/auth";
import { Btn, Card } from "@/components/ui";

type AccountState =
  | { status: "checking" | "loading" }
  | { status: "guest" }
  | { status: "needsProfile"; uid: string }
  | { status: "conflict"; uid: string; accountProfile: Profile }
  | { status: "ready"; uid: string }
  | { status: "error"; message: string };

const NAV = [
  { href: "/app", label: "Today", icon: "today" },
  { href: "/app/plan", label: "My Plan", icon: "plan" },
  { href: "/app/nutrition", label: "Nutrition", icon: "nutrition" },
  { href: "/app/ask", label: "Ask", icon: "ask" },
  { href: "/app/progress", label: "Progress", icon: "progress" },
] as const;

const EXTRA = [
  { href: "/app/profile/supplements", label: "Supplements", icon: "supplement", optional: true },
  { href: "/app/profile", label: "Profile", icon: "profile", optional: false },
] as const;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, ready, sync } = useStore();
  const path = usePathname();
  const [account, setAccount] = useState<AccountState>(() => ({ status: isFirebaseConfigured ? "checking" : "guest" }));
  const [startFresh, setStartFresh] = useState(false);
  const [saveError, setSaveError] = useState("");
  const activeUid = useRef<string | null>(null);
  const profileRef = useRef(profile);

  // Waits for the sign-in check: the demo is only for guests.
  useEffect(() => {
    if (account.status === "checking" || account.status === "loading") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("demo") !== "1") return;
    url.searchParams.delete("demo");
    window.history.replaceState(null, "", url.pathname + url.search);
    if (account.status === "guest") actions.startDemo(demoState());
  }, [account.status]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;

    let request = 0;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const currentRequest = ++request;
      if (!user) {
        if (activeUid.current) actions.clearProfile();
        activeUid.current = null;
        setStartFresh(false);
        setSaveError("");
        setAccount({ status: "guest" });
        return;
      }

      if (activeUid.current && activeUid.current !== user.uid) actions.clearProfile();
      if (activeUid.current !== user.uid) {
        setStartFresh(false);
        setSaveError("");
      }
      activeUid.current = user.uid;
      setAccount({ status: "loading" });
      void loadAccountProfile(user.uid).then((savedProfile) => {
        if (currentRequest !== request) return;
        if (savedProfile) {
          const localProfile = profileRef.current ? parseProfile(profileRef.current) : null;
          if (profileRef.current && (!localProfile || JSON.stringify(localProfile) !== JSON.stringify(savedProfile))) {
            setAccount({ status: "conflict", uid: user.uid, accountProfile: savedProfile });
          } else {
            actions.setProfile(savedProfile);
            setAccount({ status: "ready", uid: user.uid });
          }
        } else {
          setAccount({ status: "needsProfile", uid: user.uid });
        }
      }).catch((error: unknown) => {
        if (currentRequest !== request) return;
        setAccount({
          status: "error",
          message: error instanceof Error ? error.message : "Could not load your account profile.",
        });
      });
    });
    return () => {
      request++;
      unsubscribe();
    };
  }, []);

  const syncUid = account.status === "ready" ? account.uid : null;
  useEffect(() => (syncUid ? startAccountSync(syncUid) : undefined), [syncUid]);

  async function saveForAccount(uid: string, nextProfile: Profile) {
    setSaveError("");
    try {
      await saveAccountProfile(uid, nextProfile);
      actions.setProfile(nextProfile);
      setAccount({ status: "ready", uid });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save your profile.");
      throw error;
    }
  }

  async function importLocalProfile() {
    if (!profile || (account.status !== "needsProfile" && account.status !== "conflict")) return;
    try {
      await saveForAccount(account.uid, profile);
    } catch {
      // The visible save error keeps the user on this choice screen.
    }
  }

  if (!ready || account.status === "checking" || account.status === "loading")
    return <div className="flex flex-1 items-center justify-center text-muted">Loading your profile…</div>;

  if (account.status === "error") {
    return (
      <div className="mx-auto my-auto w-full max-w-md px-5">
        <Card>
          <h1 className="font-semibold">We couldn&apos;t load your account profile</h1>
          <p role="alert" className="mt-2 break-words text-sm text-muted">{account.message}</p>
          <p className="mt-3 text-sm text-muted">Check that Cloud Firestore is enabled in asia-south1 and the rules in firestore.rules are deployed. Your account data has not been replaced.</p>
          <Link href="/signin?account=1" className="mt-4 inline-block text-sm font-medium text-brand-600">Account settings</Link>
        </Card>
      </div>
    );
  }

  if (sync.status === "error") {
    return (
      <div className="mx-auto my-auto w-full max-w-md px-5">
        <Card>
          <h1 className="font-semibold">We couldn&apos;t load your account records</h1>
          <p role="alert" className="mt-2 break-words text-sm text-muted">{sync.message}</p>
          <p className="mt-3 text-sm text-muted">Nothing on your account or this device has been replaced.</p>
          <Btn className="mt-4" onClick={() => window.location.reload()}>Try again</Btn>
          <Link href="/signin?account=1" className="ml-4 text-sm font-medium text-brand-600">Account settings</Link>
        </Card>
      </div>
    );
  }

  if (syncUid && sync.status !== "ready") {
    return (
      <div className="flex flex-1 items-center justify-center px-5 text-center text-muted">
        {sync.offline ? "Waiting for a connection to load your records…" : "Loading your records…"}
      </div>
    );
  }

  if (profile && profile.age < 18) {
    return (
      <div className="mx-auto my-auto w-full max-w-md px-5">
        <Card>
          <h1 className="font-semibold">Personalized targets are for adults</h1>
          <p className="mt-2 text-sm text-muted">This version does not calculate nutrition targets for people under 18. Your profile is not shown in the app.</p>
          <button onClick={actions.clearProfile} className="mt-4 rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-brand-400">Clear profile and start over</button>
        </Card>
      </div>
    );
  }

  if (account.status === "conflict") {
    if (startFresh) {
      return <Onboarding allowDemoSkip={false} onSave={(nextProfile) => saveForAccount(account.uid, nextProfile)} />;
    }
    return (
      <div className="mx-auto my-auto w-full max-w-md px-5 py-8">
        <Logo />
        <Card className="mt-6">
          <h1 className="text-xl font-semibold">Choose which profile to keep</h1>
          <p className="mt-2 text-sm text-muted">The profile on this device is different from the one on your account. Nothing is merged or overwritten until you choose.</p>
          <div className="mt-5 space-y-3">
            <Btn className="w-full" onClick={() => {
              actions.setProfile(account.accountProfile);
              setAccount({ status: "ready", uid: account.uid });
            }}>Use account profile</Btn>
            <button onClick={importLocalProfile} className="w-full rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-brand-400">Save this device profile to my account</button>
            <button onClick={() => setStartFresh(true)} className="w-full text-sm font-medium text-muted underline underline-offset-4">Create a new profile</button>
          </div>
          {saveError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-200">{saveError}</p>}
        </Card>
      </div>
    );
  }

  if (account.status === "needsProfile") {
    if (profile && !startFresh) {
      return (
        <div className="mx-auto my-auto w-full max-w-md px-5 py-8">
          <Logo />
          <Card className="mt-6">
            <h1 className="text-xl font-semibold">Create your account profile</h1>
            <p className="mt-2 text-sm text-muted">There&apos;s already a profile on this device. Choose whether to save it to your signed-in account or start a separate profile. Nothing is uploaded unless you choose to use it.</p>
            <div className="mt-5 space-y-3">
              <Btn className="w-full" onClick={importLocalProfile}>Use this profile</Btn>
              <button onClick={() => setStartFresh(true)} className="w-full rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-brand-400">Start a new profile</button>
            </div>
            {saveError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-200">{saveError}</p>}
          </Card>
        </div>
      );
    }
    return <Onboarding allowDemoSkip={false} onSave={(nextProfile) => saveForAccount(account.uid, nextProfile)} />;
  }

  if (!profile) return <Onboarding />;

  const signedIn = account.status === "ready";
  const isActive = (href: string) => path === href || (href === "/app" && path === "/app/log");
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="sticky top-0 z-20 w-full border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:gap-8 md:px-8">
          <div className="flex items-center gap-8">
            <Logo href="/app" small />
            <nav aria-label="App sections" className="hidden items-center gap-6 md:flex">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined}
                  className={`border-b-2 py-1 text-[15px] font-semibold ${isActive(n.href) ? "border-brand-600 text-brand-600" : "border-transparent text-muted hover:text-fg"}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <span className="hidden text-[13px] text-muted lg:block" title={signedIn ? `Signed in as ${getFirebaseAuth()?.currentUser?.email ?? "your account"}` : undefined}>
              {signedIn ? "Saved to your account" : "Saved on this device"}
            </span>
            {EXTRA.map((n) => (
              <Link key={n.href} href={n.href} aria-current={path === n.href ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-[13px] font-semibold ${path === n.href ? "bg-brand-100 text-brand-700" : "text-muted hover:bg-soft hover:text-fg"}`}>
                <Icon name={n.icon} className="h-4 w-4" /><span className={n.optional ? "hidden sm:inline" : ""}>{n.label}</span>
              </Link>
            ))}
            {!signedIn && (
              <Link href="/signin" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-line bg-card px-4 text-[13px] font-semibold hover:bg-soft md:text-[15px]"><span className="sm:hidden">Sync</span><span className="hidden sm:inline">Save &amp; sync</span></Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8">
        {syncUid && sync.message && <p role="alert" className="mb-4 rounded-xl border border-line bg-card p-3 text-sm text-protein">{sync.message}</p>}
        {syncUid && (sync.pending || sync.offline) && (
          <p role="status" className="mb-4 text-xs text-muted">
            {sync.pending
              ? (sync.offline ? "Not saved yet. Keep this page open until you're back online." : "Saving…")
              : "You're offline. Records may be out of date."}
          </p>
        )}
        {syncUid && sync.hasDeviceRecords && (
          <p className="mb-4 rounded-xl border border-line bg-card p-3 text-xs text-muted">Earlier meals or water saved on this device are still here, but aren&apos;t part of your account yet. Import is coming soon.</p>
        )}
        {children}
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[13px] text-muted">
          <span>Hi {profile.name}. Nutrition estimates are approximate and not medical advice.</span>
          <span className="flex gap-4">
            <a href="https://www.linkedin.com/in/shubham-joshi92/" target="_blank" rel="noopener noreferrer" className="hover:text-fg">LinkedIn</a>
            <a href="https://shubham-joshi.com/" target="_blank" rel="noopener noreferrer" className="hover:text-fg">Developer</a>
          </span>
        </footer>
      </main>

      <nav aria-label="App sections" className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-around border-t border-line bg-card/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur md:hidden">
        {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? "page" : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 px-2 text-[11px] font-semibold ${isActive(n.href) ? "text-brand-600" : "text-muted"}`}>
              <Icon name={n.icon} />{n.label}
            </Link>
        ))}
      </nav>
    </div>
  );
}
