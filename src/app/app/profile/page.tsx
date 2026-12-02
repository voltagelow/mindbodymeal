"use client";
import { useRouter } from "next/navigation";
import { Onboarding } from "@/components/Onboarding";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import type { Profile } from "@/lib/types";

export default function ProfilePage() {
  const { profile } = useStore();
  const router = useRouter();

  if (!profile) return null;

  async function save(updatedProfile: Profile) {
    const user = getFirebaseAuth()?.currentUser;
    if (user) await saveAccountProfile(user.uid, updatedProfile);
    actions.setProfile(updatedProfile);
    router.replace("/app");
  }

  return (
    <Onboarding
      initialProfile={profile}
      isEditing
      onSave={save}
      onCancel={() => router.back()}
    />
  );
}
