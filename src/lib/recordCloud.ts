import {
  collection, deleteDoc, deleteField, doc, increment, onSnapshot, query, serverTimestamp, setDoc, where, documentId,
  type FirestoreError,
} from "firebase/firestore";
import type { DayRecord, Entry } from "./types";
import { getFirebaseFirestore, isFirebaseConfigured } from "./firebase";
import { groupByDay, parseEntry, parseWater, SYNC_DAYS } from "./recordData";
import { parseDay, type DayPatch } from "./dayData";
import { dayKey } from "./nutrition";

export interface RecordsUpdate {
  logs?: Record<string, Entry[]>;
  water?: Record<string, number>;
  days?: Record<string, DayRecord>;
  fromCache: boolean;
  pending: boolean;
  invalid: number;
}

function firestore(uid: string) {
  if (!uid) throw new Error("A signed-in account is required.");
  if (!isFirebaseConfigured) throw new Error("Firebase is not configured.");
  const db = getFirebaseFirestore();
  if (!db) throw new Error("Firestore is only available in the browser.");
  return db;
}

export function watchRecords(
  uid: string,
  onEntries: (update: RecordsUpdate) => void,
  onWater: (update: RecordsUpdate) => void,
  onDays: (update: RecordsUpdate) => void,
  onError: (error: FirestoreError) => void,
): () => void {
  const db = firestore(uid);
  const start = new Date();
  start.setDate(start.getDate() - SYNC_DAYS);
  const since = dayKey(start);

  const stopEntries = onSnapshot(
    query(collection(db, "users", uid, "entries"), where("day", ">=", since)),
    { includeMetadataChanges: true },
    (snap) => {
      const parsed = snap.docs.map((d) => parseEntry(d.id, d.data()));
      const valid = parsed.filter((r) => r !== null);
      onEntries({
        logs: groupByDay(valid), fromCache: snap.metadata.fromCache,
        pending: snap.metadata.hasPendingWrites, invalid: parsed.length - valid.length,
      });
    }, onError);

  const stopWater = onSnapshot(
    query(collection(db, "users", uid, "water"), where(documentId(), ">=", since)),
    { includeMetadataChanges: true },
    (snap) => {
      const water: Record<string, number> = {};
      let invalid = 0;
      for (const d of snap.docs) {
        const glasses = parseWater(d.id, d.data());
        if (glasses === null) invalid++;
        else water[d.id] = glasses;
      }
      onWater({ water, fromCache: snap.metadata.fromCache, pending: snap.metadata.hasPendingWrites, invalid });
    }, onError);

  const stopDays = onSnapshot(
    query(collection(db, "users", uid, "days"), where(documentId(), ">=", since)),
    { includeMetadataChanges: true },
    (snap) => {
      const days: Record<string, DayRecord> = {};
      let invalid = 0;
      for (const d of snap.docs) {
        const record = parseDay(d.id, d.data());
        if (record) days[d.id] = record;
        else invalid++;
      }
      onDays({ days, fromCache: snap.metadata.fromCache, pending: snap.metadata.hasPendingWrites, invalid });
    }, onError);

  return () => { stopEntries(); stopWater(); stopDays(); };
}

export async function saveEntry(uid: string, day: string, entry: Entry): Promise<void> {
  const { id, ...fields } = entry;
  const parsed = parseEntry(id, { ...fields, day });
  if (!parsed) throw new Error("The meal contains invalid information.");
  const { id: docId, ...valid } = parsed.entry;
  await setDoc(doc(firestore(uid), "users", uid, "entries", docId), { ...valid, day, updatedAt: serverTimestamp() });
}

export async function deleteEntry(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(firestore(uid), "users", uid, "entries", id));
}

/** Uses an atomic increment so taps on two devices both count. */
export async function changeWater(uid: string, day: string, delta: number): Promise<void> {
  await setDoc(doc(firestore(uid), "users", uid, "water", day),
    { glasses: increment(delta), updatedAt: serverTimestamp() }, { merge: true });
}

/** Merges only the changed values, so edits on two devices don't overwrite each other. */
export async function changeDay(uid: string, day: string, patch: DayPatch): Promise<void> {
  // A new swap replaces the old one whole: merging would keep its old dish, size and added-food changes.
  const cleared = () => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, null]));
  const swaps = patch.swaps && Object.fromEntries(Object.entries(patch.swaps).map(([type, s]) => [type,
    s && { meal: s.meal, parts: { ...cleared(), ...s.parts }, sizes: { ...cleared(), ...s.sizes }, extras: s.extras?.length ? s.extras : null }]));
  patch = swaps ? { ...patch, swaps: swaps as DayPatch["swaps"] } : patch;
  const data = JSON.parse(JSON.stringify(patch), (_key, value) => (value === null ? deleteField() : value));
  await setDoc(doc(firestore(uid), "users", uid, "days", day), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}
