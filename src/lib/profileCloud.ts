import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import type { Profile } from "./types";
import { getFirebaseFirestore, isFirebaseConfigured } from "./firebase";
import { parseProfile, profileForCloud } from "./profileData";

function firestore() {
  if (!isFirebaseConfigured) throw new Error("Firebase is not configured.");
  const db = getFirebaseFirestore();
  if (!db) throw new Error("Firestore is only available in the browser.");
  return db;
}

export async function loadAccountProfile(uid: string): Promise<Profile | null> {
  if (!uid) throw new Error("A signed-in account is required to load a profile.");
  const snapshot = await getDoc(doc(firestore(), "users", uid));
  if (!snapshot.exists()) return null;

  const profile = parseProfile(snapshot.data().profile);
  if (!profile) throw new Error("The saved profile is invalid. Contact support before replacing it.");
  return profile;
}

export async function saveAccountProfile(uid: string, profile: Profile): Promise<void> {
  if (!uid) throw new Error("A signed-in account is required to save a profile.");
  const validated = parseProfile(profile);
  if (!validated) throw new Error("The profile contains invalid information.");
  await setDoc(doc(firestore(), "users", uid), {
    profile: profileForCloud(validated),
    updatedAt: serverTimestamp(),
  });
}
