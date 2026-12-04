import { deleteUser, type User } from "firebase/auth";
import { collection, deleteDoc, doc, getDocsFromServer, writeBatch } from "firebase/firestore";
import { getFirebaseFirestore } from "./firebase";

// Firebase only deletes a sign-in soon after signing in. Checked first, so data isn't removed and then the sign-in left behind.
const RECENT_MS = 4 * 60 * 1000;

export async function signedInRecently(user: User): Promise<boolean> {
  const { authTime } = await user.getIdTokenResult();
  return Date.now() - Date.parse(authTime) < RECENT_MS;
}

/** Deletes every saved record, then the profile, then the sign-in. Safe to run again if it stops part-way. */
export async function deleteAccount(user: User): Promise<void> {
  const db = getFirebaseFirestore();
  if (!db) throw new Error("Your account can't be reached.");
  // The server's list, because this device only holds recent days.
  for (const name of ["entries", "water", "days"]) {
    const { docs } = await getDocsFromServer(collection(db, "users", user.uid, name));
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(db, "users", user.uid));
  await deleteUser(user);
}
