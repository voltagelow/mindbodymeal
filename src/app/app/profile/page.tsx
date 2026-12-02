"use client";
import Link from "next/link";
import { useState } from "react";
import { Onboarding } from "@/components/Onboarding";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { Card, GhostBtn } from "@/components/ui";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { targets } from "@/lib/nutrition";
import { saveAccountProfile } from "@/lib/profileCloud";
import type { Profile } from "@/lib/types";

const GOALS = { lose: "Lose weight", maintain: "Maintain", gain: "Build muscle" };
const DIETS = { omnivore: "Everything", vegetarian: "Vegetarian", vegan: "Vegan", pescatarian: "Pescatarian" };
const ACTIVITY = { sedentary: "Mostly sitting", light: "Lightly active", moderate: "Active", active: "Very active" };

export default function ProfilePage() {
  const { profile } = useStore();
  const [editing, setEditing] = useState(false);
  if (!profile) return null;

  async function save(updated: Profile) {
    const user = getFirebaseAuth()?.currentUser;
    if (user) await saveAccountProfile(user.uid, updated);
    actions.setProfile(updated);
    setEditing(false);
  }

  if (editing) return <Onboarding initialProfile={profile} isEditing onSave={save} onCancel={() => setEditing(false)} />;

  // The app layout waits for the sign-in check before showing this page.
  const user = getFirebaseAuth()?.currentUser;
  const t = targets(profile);
  const rows: [string, string][] = [
    ["Age", String(profile.age)],
    ["Height", `${profile.heightCm} cm`],
    ["Weight", `${profile.weightKg} kg`],
    ["Goal", GOALS[profile.goal]],
    ["Diet", DIETS[profile.diet]],
    ["Activity", ACTIVITY[profile.activity]],
    ["Daily target", `${t.kcal.toLocaleString()} kcal · ${t.protein} g protein`],
    ...(profile.workHours ? [["Work hours", `${profile.workHours.start}–${profile.workHours.end}`] as [string, string]] : []),
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <Card className="flex items-center gap-3">
        <ProfileAvatar avatarId={profile.avatarId} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{profile.name}</div>
          <p className="truncate text-sm text-muted">{user ? `Signed in as ${user.email ?? "your account"}` : "Not signed in. Saved on this device."}</p>
        </div>
        <Link href="/signin?account=1" className="shrink-0 text-sm font-medium text-brand-600">{user ? "Account" : "Sign in"}</Link>
      </Card>
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Your details</h2>
          <GhostBtn onClick={() => setEditing(true)}>Edit</GhostBtn>
        </div>
        <dl className="mt-3 divide-y divide-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
