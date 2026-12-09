"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { aiNotice } from "@/lib/aiNotice";
import { authHeader } from "@/lib/authHeader";
import { useSpeech } from "@/lib/useSpeech";
import { Icon } from "@/components/Icon";
import { Btn } from "@/components/ui";

interface Msg { role: "user" | "coach"; text: string }
const SUGGESTIONS = ["What's a high-protein vegetarian snack?", "How much water should I drink?", "What should I eat for dinner to hit my protein?", "Tips to stop late-night snacking"];

export default function Ask() {
  const { profile } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  // Braces matter: newer browsers return a promise here, and React would run it as a cleanup function.
  useEffect(() => { void end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function ask(question = q) {
    if (!question.trim() || busy || !profile) return;
    setMsgs((m) => [...m, { role: "user", text: question }]); setQ(""); setBusy(true);
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify({ question }) });
      const data = await res.json();
      setMsgs((m) => [...m, { role: "coach", text: [data.answer ?? data.error ?? "Sorry, something went wrong.", aiNotice(data, "answer")].filter(Boolean).join("\n\n") }]);
    } catch {
      setMsgs((m) => [...m, { role: "coach", text: "I couldn't reach the server. Check your connection and try again." }]);
    } finally { setBusy(false); }
  }

  const speech = useSpeech((t) => ask(t));

  return (
    <div className="flex min-h-[calc(100vh-10rem)] flex-col">
      <h1 className="text-2xl font-semibold">Ask a question</h1>
      <p className="text-sm text-muted">General nutrition and fitness questions. Answers come from AI when it&apos;s available, and from our basic answers when it isn&apos;t. Your profile and meal logs are not sent with your question.</p>

      <div className="mt-6 flex-1 space-y-3">
        {msgs.length === 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => ask(s)} className="rounded-2xl border border-line bg-card p-4 text-left text-sm hover:border-brand-400">{s}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === "user" ? "bg-brand-600 text-on-brand" : "border border-line bg-card"}`}>{m.text}</div>
          </div>
        ))}
        {busy && <div className="w-16 animate-pulse rounded-2xl border border-line bg-card px-4 py-3 text-sm">…</div>}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="sticky bottom-24 mt-4 flex gap-2 md:bottom-4">
        {speech.supported && (
          <button type="button" onClick={speech.listening ? speech.stop : speech.start} aria-label="Ask by voice"
            className={`relative isolate h-12 w-12 shrink-0 rounded-full text-on-brand ${speech.listening ? "pulse-ring bg-brand-500" : "bg-brand-600"}`}><Icon name="mic" className="mx-auto h-5 w-5" /></button>
        )}
        <input value={speech.listening ? speech.interim : q} onChange={(e) => setQ(e.target.value)} placeholder="Ask anything about food or fitness…"
          aria-label="Your question" maxLength={800} className="min-w-0 flex-1 rounded-full border border-line bg-card px-5 py-3 outline-none focus:border-brand-500" />
        <Btn disabled={busy || !q.trim()}>Send</Btn>
      </form>
      <p className="mt-2 text-center text-[11px] text-muted">General guidance only, not medical advice.</p>
    </div>
  );
}
