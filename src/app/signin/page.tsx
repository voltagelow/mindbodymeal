import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/AuthPanel";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="w-full border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4 md:px-8">
          <Link href="/app" className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[15px] font-semibold text-muted hover:text-fg">
            <Icon name="arrowLeft" className="h-4 w-4" /> Back to today&apos;s plan
          </Link>
          <Logo small />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12 md:px-8 md:py-16">
        <article className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-line bg-card p-6 shadow-float sm:p-8">
          <header className="flex flex-col items-center gap-1 text-center">
            <span className="mb-1 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name="cloud" className="h-6 w-6" /></span>
            <h1 className="text-balance text-[24px] font-bold leading-[30px] md:text-[34px] md:leading-10">Save your plan across devices</h1>
            <p className="text-pretty text-[15px] text-muted">Your meals are already saved in this browser. Sign in to keep your plan, meals and preferences on your phone too. New here? The same link creates your account.</p>
          </header>
          <AuthPanel />
          <footer className="flex flex-col gap-2 border-t border-line pt-3 text-center text-[13px] text-muted">
            <p>Free · No password needed · What&apos;s on this device stays yours</p>
            <p>By signing in you agree to our <Link href="/terms" className="underline">Terms</Link>. See how we handle data in <Link href="/privacy" className="underline">Privacy</Link>.</p>
            <Link href="/app" className="font-semibold text-brand-600 hover:underline">Continue without an account</Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
