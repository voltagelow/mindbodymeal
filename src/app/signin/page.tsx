import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/AuthPanel";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <div className="mx-auto w-full max-w-md flex-1 px-5 py-10">
      <Logo />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign in or sign up</h1>
      <p className="mb-6 mt-2 text-sm text-muted">Enter your email and we&apos;ll send you a link. Open it to sign in. New here? The same link creates your account.</p>
      <AuthPanel />
      <p className="mt-4 text-xs text-muted">By signing in you agree to our <Link href="/terms" className="underline">Terms</Link>. See how we handle data in <Link href="/privacy" className="underline">Privacy</Link>.</p>
      <Link href="/app" className="mt-6 inline-block text-sm text-muted hover:text-fg">Continue without an account</Link>
    </div>
  );
}
