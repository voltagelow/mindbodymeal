"use client";
import { useSyncExternalStore } from "react";
import type { AppState, Entry, Profile } from "./types";
import { dayKey } from "./nutrition";

const KEY = "mbm:v1";
const EMPTY: AppState = { profile: null, logs: {}, water: {} };
let state: AppState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { state = EMPTY; }
}

function set(next: AppState) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function useStore(): AppState & { ready: boolean } {
  const s = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => { load(); return state; },
    () => EMPTY,
  );
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  return { ...s, ready };
}

export const actions = {
  setProfile: (profile: Profile) => set({ ...state, profile }),
  clearProfile: () => set({ ...state, profile: null }),
  addEntry: (e: Entry, day = dayKey()) =>
    set({ ...state, logs: { ...state.logs, [day]: [...(state.logs[day] ?? []), e] } }),
  removeEntry: (id: string, day = dayKey()) =>
    set({ ...state, logs: { ...state.logs, [day]: (state.logs[day] ?? []).filter((e) => e.id !== id) } }),
  addWater: (delta: number, day = dayKey()) =>
    set({ ...state, water: { ...state.water, [day]: Math.max(0, (state.water[day] ?? 0) + delta) } }),
  replace: (s: AppState) => set(s),
  reset: () => set(EMPTY),
};
