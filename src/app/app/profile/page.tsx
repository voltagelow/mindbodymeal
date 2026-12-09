"use client";
import Link from "next/link";
import { useState } from "react";
import { DeleteAccount } from "@/components/DeleteAccount";
import { Onboarding } from "@/components/Onboarding";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { Card, GhostBtn } from "@/components/ui";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { DIET_LABELS } from "@/lib/foodPrefs";
import { targets, targetWarnings } from "@/lib/nutrition";
import { saveAccountProfile } from "@/lib/profileCloud";
import type { Profile } from "@/lib/types";

const GOALS = { lose: "Lose weight", maintain: "Maintain", gain: "Build muscle" };
const ACTIVITY = { sedentary: "Mostly sitting", light: "Lightly active", moderate: "Active", active: "Very active" };

export default function ProfilePage() {
  const { profile } = useStore();
  const [editing, setEditing] = useState(false);
  if (!profile) return null;

  async function save(edited: Profile) {
    // The details form doesn't include food answers, so keep them.
    const updated: Profile = { ...edited, ...(profile?.food ? { food: profile.food } : {}) };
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
    ["Diet", DIET_LABELS[profile.diet]],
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
        {targetWarnings(profile).map((w) => <p key={w} className="mt-3 rounded-xl border border-protein p-3 text-sm">{w}</p>)}
      </Card>
      <Card className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold">Food and allergies</h2><p className="text-sm text-muted">{profile.food ? "Used to choose your meals." : "Not answered yet."}</p></div>
        <Link href="/app/profile/food" className="text-sm font-medium text-brand-600">{profile.food ? "Edit" : "Answer"}</Link>
      </Card>
      {profile.food && (
        <Card className="flex items-center justify-between gap-3">
          <div><h2 className="font-semibold">Dish preferences</h2><p className="text-sm text-muted">{profile.food.liked?.length ? `${profile.food.liked.length} favourites. They come up more often in your plan.` : "Swipe meals you like, so they come up more often."}</p></div>
          <Link href="/app/profile/dishes" className="text-sm font-medium text-brand-600">Swipe</Link>
        </Card>
      )}
      <Card className="flex items-center justify-between gap-3">
        <div><h2 className="font-semibold">My foods</h2><p className="text-sm text-muted">{profile.myFoods?.length ? `${profile.myFoods.length} saved. Add them to meals or log them in Today.` : "Add foods you eat that aren't in our list."}</p></div>
        <Link href="/app/profile/foods" className="text-sm font-medium text-brand-600">{profile.myFoods?.length ? "Edit" : "Add"}</Link>
      </Card>
      {user && <DeleteAccount />}
      <p className="text-center text-xs text-muted"><Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link></p>
    </div>
  );
}
