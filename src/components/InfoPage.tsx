import Link from "next/link";
import { Logo } from "./Logo";

export function InfoPage({ title, updated, sections }: { title: string; updated: string; sections: [heading: string, points: string[]][] }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
      <Logo />
      <h1 className="mt-8 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      {sections.map(([heading, points]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-lg font-semibold">{heading}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">{points.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      ))}
      <p className="mt-10 text-sm"><a href="https://shubham-joshi.com/" className="text-brand-600">Contact the developer</a> · <Link href="/privacy" className="text-brand-600">Privacy</Link> · <Link href="/terms" className="text-brand-600">Terms</Link> · <Link href="/" className="text-brand-600">Home</Link></p>
    </main>
  );
}
