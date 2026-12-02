"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";
import { Onboarding } from "@/components/Onboarding";
import { actions, useStore } from "@/lib/store";
import { demoState } from "@/lib/demo";

const NAV = [
  { href: "/app", label: "Today", icon: "◎" },
  { href: "/app/plan", label: "Plan", icon: "▦" },
  { href: "/app/log", label: "Log", icon: "🎙️", primary: true },
  { href: "/app/ask", label: "Ask", icon: "✦" },
  { href: "/app/progress", label: "Progress", icon: "▲" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, ready } = useStore();
  const path = usePathname();

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("demo") === "1") {
      actions.replace(demoState());
      url.searchParams.delete("demo");
      window.history.replaceState(null, "", url.pathname);
    }
  }, []);

  if (!ready) return <div className="flex flex-1 items-center justify-center text-muted">Loading…</div>;
  if (!profile) return <Onboarding />;

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-card p-5 md:flex">
        <Logo href="/app" />
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${path === n.href ? "bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100" : "text-muted hover:bg-bg hover:text-fg"}`}>
              <span className="w-5 text-center" aria-hidden>{n.icon}</span>{n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto text-xs text-muted">Hi {profile.name} 👋<br />Data is stored on this device.
          <div className="mt-3"><Link href="/signin" className="hover:text-fg">Account / sign in</Link></div>
          <div className="mt-3 flex gap-3">
            <a href="https://www.linkedin.com/in/shubham-joshi92/" target="_blank" rel="noopener noreferrer" className="hover:text-fg">LinkedIn</a>
            <a href="https://shubham-joshi.com/" target="_blank" rel="noopener noreferrer" className="hover:text-fg">Developer</a>
          </div>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-around border-t border-line bg-card/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur md:hidden">
        {NAV.map((n) =>
          n.primary ? (
            <Link key={n.href} href={n.href} aria-label={n.label}
              className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-2xl text-white shadow-lg">{n.icon}</Link>
          ) : (
            <Link key={n.href} href={n.href}
              className={`flex flex-col items-center gap-0.5 px-2 text-[11px] font-medium ${path === n.href ? "text-brand-600" : "text-muted"}`}>
              <span className="text-lg leading-none" aria-hidden>{n.icon}</span>{n.label}
            </Link>
          ),
        )}
      </nav>
    </div>
  );
}
