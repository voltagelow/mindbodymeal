import test, { after, before, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, deleteField, doc, documentId, getDoc, getDocs, increment, query, serverTimestamp, setDoc, Timestamp, where } from "firebase/firestore";

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-mindbodymeal", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
});
beforeEach(() => env.clearFirestore());
after(() => env.cleanup());

const alice = () => env.authenticatedContext("alice").firestore();
const bob = () => env.authenticatedContext("bob").firestore();
const guest = () => env.unauthenticatedContext().firestore();
const entry = (extra = {}) => ({
  day: "2026-12-02", time: Date.now(), meal: "lunch", text: "apple",
  items: [{ name: "Apple", qty: "1", kcal: 95, protein: 0, carbs: 25, fat: 0 }],
  updatedAt: serverTimestamp(), ...extra,
});
const water = (extra = {}) => ({ glasses: 2, updatedAt: serverTimestamp(), ...extra });
const profile = () => ({ profile: { name: "A" }, updatedAt: serverTimestamp() });
const day = (extra = {}) => ({ checks: { workout: { status: "done", title: "Yoga", at: 1 } }, updatedAt: serverTimestamp(), ...extra });
const docs = { "users/alice/days/2026-12-02": day, "users/alice": profile, "users/alice/entries/e1": entry, "users/alice/water/2026-12-02": water };

for (const [path, make] of Object.entries(docs)) {
  test(`owner can write, read and delete ${path}`, async () => {
    await assertSucceeds(setDoc(doc(alice(), path), make()));
    await assertSucceeds(getDoc(doc(alice(), path)));
    await assertSucceeds(deleteDoc(doc(alice(), path)));
  });

  for (const [who, db] of [["another user", bob], ["a signed-out visitor", guest]])
    test(`${who} is denied ${path}`, async () => {
      await assertFails(setDoc(doc(db(), path), make()));
      await setDoc(doc(alice(), path), make());
      await assertFails(getDoc(doc(db(), path)));
      await assertFails(setDoc(doc(db(), path), make()));
      await assertFails(deleteDoc(doc(db(), path)));
    });
}

test("only the owner can run the app's queries", async () => {
  const entries = (db) => getDocs(query(collection(db, "users/alice/entries"), where("day", ">=", "2026-09-01")));
  const waters = (db) => getDocs(query(collection(db, "users/alice/water"), where(documentId(), ">=", "2026-09-01")));
  for (const run of [entries, waters]) {
    await assertSucceeds(run(alice()));
    await assertFails(run(bob()));
    await assertFails(run(guest()));
  }
  await assertFails(getDocs(collection(alice(), "users")));
});

test("water increments work but cannot leave the allowed range", async () => {
  const ref = doc(alice(), "users/alice/water/2026-12-02");
  const change = (n) => setDoc(ref, { glasses: increment(n), updatedAt: serverTimestamp() }, { merge: true });
  await assertSucceeds(change(1));
  await assertSucceeds(change(1));
  await assertFails(change(-3));
  await assertFails(change(99));
});

test("malformed records are denied", async () => {
  const ref = doc(alice(), "users/alice/entries/e1");
  for (const bad of [{ extra: 1 }, { meal: "brunch" }, { items: [] }, { day: "today" }, { text: "x".repeat(501) }, { time: -1 }, { updatedAt: Timestamp.fromMillis(0) }])
    await assertFails(setDoc(ref, entry(bad)));
  await assertFails(setDoc(doc(alice(), "users/alice/water/today"), water()));
  await assertFails(setDoc(doc(alice(), "users/alice/water/2026-12-02"), water({ glasses: 1.5 })));
});

test("day records can be merged and cleared, but not malformed", async () => {
  const ref = doc(alice(), "users/alice/days/2026-12-02");
  const merge = (data) => setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
  await assertSucceeds(merge({ mood: 4 }));
  await assertSucceeds(merge({ swaps: { lunch: { meal: "khichdi-curd", parts: { 0: "rice", 1: deleteField() } } } }));
  await assertFails(merge({ swaps: { brunch: { meal: "x" } } }));
  await assertSucceeds(merge({ checks: { a: { status: "done", title: "A", at: 1 } } }));
  await assertSucceeds(merge({ checks: { a: deleteField() }, mood: deleteField() }));
  for (const bad of [{ mood: 9 }, { weightKg: 5 }, { sleepHours: 30 }, { note: "x".repeat(501) }, { plan: {} }, { checks: [] }]) await assertFails(merge(bad));
});

test("unlisted collections are denied even to the owner", async () => {
  await assertFails(setDoc(doc(alice(), "users/alice/other/x"), { a: 1 }));
  await assertFails(setDoc(doc(alice(), "public/x"), { a: 1 }));
});
