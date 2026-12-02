"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Minimal typing for the Web Speech API (not in lib.dom for all browsers). */
interface SR extends EventTarget {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
}
type SRCtor = new () => SR;
const getCtor = (): SRCtor | undefined =>
  typeof window === "undefined" ? undefined
    : ((window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: SRCtor }).webkitSpeechRecognition);

function speechErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed": return "The microphone is blocked. Allow it in your browser's site settings, then try again.";
    case "service-not-allowed": return "This browser doesn't allow voice typing. Open the app in Chrome or Safari, or type below.";
    case "network": return "This browser couldn't reach its voice service. Check your internet, or open the app in Chrome.";
    case "audio-capture": return "No working microphone was found. Check that one is connected and turned on.";
    case "language-not-supported": return "Voice typing doesn't support your browser's language. Please type below.";
    case "no-speech": return "We didn't hear anything. Check your microphone, tap again, and speak right away.";
    case "aborted": return "Voice typing was stopped. Tap to try again.";
    default: return `Voice typing didn't start (${code}). Try again, or type below.`;
  }
}

/** Free, in-browser speech-to-text. Falls back to typing where unsupported (e.g. Firefox). */
export function useSpeech(onFinal: (text: string) => void) {
  const supported = useSyncExternalStore(() => () => {}, () => !!getCtor(), () => false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<SR | null>(null);
  const finalCb = useRef(onFinal);
  useEffect(() => { finalCb.current = onFinal; });

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return;
    if (rec.current) return;
    const r = new Ctor();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    // Allows short pauses. Android repeats results in this mode, so it is off there.
    r.continuous = !/android/i.test(navigator.userAgent);
    let heard = "";
    let failed = false;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    r.onresult = (e) => {
      heard = Array.from(e.results, (x) => x[0].transcript.trim()).filter(Boolean).join(" ");
      setInterim(heard);
      clearTimeout(quiet);
      quiet = setTimeout(() => r.stop(), 2500); // finish after a pause
    };
    r.onerror = (e) => {
      failed = true;
      if (!heard) setError(speechErrorMessage(e.error));
    };
    r.onend = () => {
      clearTimeout(quiet);
      rec.current = null;
      setListening(false);
      setInterim("");
      // Words already heard are kept even if the browser stopped early.
      if (heard) finalCb.current(heard);
      else if (!failed) setError(speechErrorMessage("no-speech"));
    };
    rec.current = r;
    setError(null);
    setListening(true);
    try {
      r.start();
    } catch {
      rec.current = null;
      setListening(false);
      setError(speechErrorMessage("start-failed"));
    }
  }, []);

  const stop = useCallback(() => rec.current?.stop(), []);
  useEffect(() => () => {
    const r = rec.current;
    if (!r) return;
    r.onresult = r.onerror = r.onend = null; // the page is gone
    r.stop();
    rec.current = null;
  }, []);
  return { supported, listening, interim, error, start, stop };
}
