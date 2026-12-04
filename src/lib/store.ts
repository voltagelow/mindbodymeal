"use client";
import { useSyncExternalStore } from "react";
import type { AppState, Entry, Profile } from "./types";
import { dayKey } from "./nutrition";
import { allowedWaterDelta, parseEntry, syncErrorMessage } from "./recordData";
import { applyPatch, EMPTY_DAY, parseDay, type DayPatch } from "./dayData";
import { changeDay, changeWater, deleteEntry, saveEntry, watchRecords, type RecordsUpdate } from "./recordCloud";

const KEY = "mbm:v1";
const EMPTY: AppState = { profile: null, logs: {}, water: {}, days: {} };

export interface SyncState {
  status: "off" | "loading" | "ready" | "error";
  message: string;
  /** Changes not yet confirmed by the server. */
  pending: boolean;
  offline: boolean;
  /** This device also holds guest records, which are kept separate from the account. */
  hasDeviceRecords: boolean;
}
type StoreState = AppState & { sync: SyncState };

const OFF: SyncState = { status: "off", message: "", pending: false, offline: false, hasDeviceRecords: false };
const EMPTY_STORE: StoreState = { ...EMPTY, sync: OFF };
let state: StoreState = EMPTY_STORE;
// While signed in, `state` holds account records and these hold the device's own.
let device: Pick<AppState, "logs" | "water" | "days"> = { logs: {}, water: {}, days: {} };
let accountUid: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved: AppState = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    state = { profile: saved.profile, logs: saved.logs, water: saved.water, days: saved.days, sync: OFF };
  } catch { state = EMPTY_STORE; }
}

function publish(next: StoreState) {
  state = next;
  listeners.forEach((l) => l());
}

function set(patch: Partial<AppState>) {
  const next = { ...state, ...patch };
  // Account records are never written to this device's storage.
  const records = accountUid ? device : { logs: next.logs, water: next.water, days: next.days };
  localStorage.setItem(KEY, JSON.stringify({ profile: next.profile, ...records }));
  publish(next);
}

function setSync(patch: Partial<SyncState>) {
  publish({ ...state, sync: { ...state.sync, ...patch } });
}

function save(uid: string, write: Promise<void>) {
  write.catch((error: { code?: string }) => {
    if (accountUid === uid) setSync({ message: syncErrorMessage(error.code) });
  });
}

/** Shows the account's records instead of this device's. Returns a function that switches back. */
export function startAccountSync(uid: string): () => void {
  load();
  if (accountUid) throw new Error("Account sync is already running.");
  accountUid = uid;
  device = { logs: state.logs, water: state.water, days: state.days };
  const hasDeviceRecords = Object.values(device.logs).some((e) => e.length) || Object.values(device.water).some((n) => n > 0) || Object.keys(device.days).length > 0;
  publish({ ...state, logs: {}, water: {}, days: {}, sync: { ...OFF, status: "loading", hasDeviceRecords } });

  let active = true;
  const latest: { entries?: RecordsUpdate; water?: RecordsUpdate; days?: RecordsUpdate } = {};
  const confirmed = { entries: false, water: false, days: false };

  const fail = (message: string) => {
    if (!active) return;
    publish({ ...state, logs: {}, water: {}, days: {}, sync: { ...state.sync, status: "error", message } });
  };
  const receive = (kind: "entries" | "water" | "days", update: RecordsUpdate) => {
    if (!active || state.sync.status === "error") return;
    latest[kind] = update;
    if (!update.fromCache) confirmed[kind] = true;
    const all = [latest.entries, latest.water, latest.days];
    const invalid = all.reduce((n, u) => n + (u?.invalid ?? 0), 0);
    publish({
      ...state,
      logs: update.logs ?? state.logs,
      water: update.water ?? state.water,
      days: update.days ?? state.days,
      sync: {
        ...state.sync,
        status: confirmed.entries && confirmed.water && confirmed.days ? "ready" : "loading",
        pending: all.some((u) => u?.pending),
        offline: all.some((u) => u?.fromCache),
        message: invalid ? `${invalid} saved record(s) couldn't be read and are hidden.` : state.sync.message,
      },
    });
  };

  let stop = () => {};
  try {
    stop = watchRecords(uid, (u) => receive("entries", u), (u) => receive("water", u), (u) => receive("days", u), (e) => fail(syncErrorMessage(e.code)));
  } catch (error) {
    fail(error instanceof Error ? error.message : syncErrorMessage(undefined));
  }

  return () => {
    if (!active) return;
    active = false;
    stop();
    accountUid = null;
    publish({ ...state, ...device, sync: OFF });
  };
}

export function useStore(): StoreState & { ready: boolean } {
  const s = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => { load(); return state; },
    () => EMPTY_STORE,
  );
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  return { ...s, ready };
}

/** True when account records may be changed. Throws rather than writing somewhere else. */
function assertWritable() {
  if (state.sync.status !== "ready") throw new Error("Your account data isn't loaded yet. Please try again.");
}

export const actions = {
  setProfile: (profile: Profile) => set({ profile }),
  clearProfile: () => set({ profile: null }),
  addEntry: (e: Entry, day = dayKey()) => {
    if (!parseEntry(e.id, { ...e, day })) throw new Error("Check the meal: calories, protein, carbs and fat must be 0 or more, with at most 50 items.");
    if (accountUid) {
      assertWritable();
      setSync({ message: "" });
      save(accountUid, saveEntry(accountUid, day, e));
      return;
    }
    set({ logs: { ...state.logs, [day]: [...(state.logs[day] ?? []).filter((x) => x.id !== e.id), e] } });
  },
  removeEntry: (id: string, day = dayKey()) => {
    if (accountUid) {
      assertWritable();
      setSync({ message: "" });
      save(accountUid, deleteEntry(accountUid, id));
      return;
    }
    set({ logs: { ...state.logs, [day]: (state.logs[day] ?? []).filter((e) => e.id !== id) } });
  },
  addWater: (delta: number, day = dayKey()) => {
    const current = state.water[day] ?? 0;
    if (accountUid) {
      assertWritable();
      const change = allowedWaterDelta(current, delta);
      if (!change) return;
      setSync({ message: "" });
      save(accountUid, changeWater(accountUid, day, change));
      return;
    }
    set({ water: { ...state.water, [day]: Math.max(0, current + delta) } });
  },
  patchDay: (patch: DayPatch, day = dayKey()) => {
    const next = applyPatch(state.days[day] ?? EMPTY_DAY, patch);
    if (!parseDay(day, next)) throw new Error("Check the values you entered.");
    if (accountUid) {
      assertWritable();
      setSync({ message: "" });
      save(accountUid, changeDay(accountUid, day, patch));
      return;
    }
    set({ days: { ...state.days, [day]: next } });
  },
  // Demo data and reset only ever affect this device, never an account.
  /** Asks first when this device already has something to lose. */
  startDemo: (demo: AppState) => {
    load();
    if (accountUid) return;
    const some = (o: object | undefined) => Object.keys(o ?? {}).length > 0;
    if ((state.profile || some(state.logs) || some(state.water) || some(state.days))
      && !window.confirm("This replaces your profile and everything logged on this device with sample data. You can't undo it. Continue?")) return;
    set(demo);
  },
  reset: () => { if (!accountUid) set(EMPTY); },
};
