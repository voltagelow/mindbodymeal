import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/AuthPanel";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <div className="mx-auto w-full max-w-md flex-1 px-5 py-10">
      <Logo />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mb-6 mt-2 text-sm text-muted">We&apos;ll email you a one-time link. No password needed.</p>
      <AuthPanel />
      <Link href="/app" className="mt-6 inline-block text-sm text-muted hover:text-fg">← Back to the app</Link>
    </div>
  );
}
