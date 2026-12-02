import type { AvatarId } from "@/lib/types";

const ICONS: Record<AvatarId, string> = {
  woman: "👩",
  man: "👨",
  person: "🧑",
  fox: "🦊",
  cat: "🐈",
  panda: "🐼",
  sun: "☀️",
  leaf: "🌿",
  moon: "🌙",
  mountain: "⛰️",
  wave: "🌊",
};

export function ProfileAvatar({ avatarId = "sun" }: { avatarId?: AvatarId }) {
  return (
    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl dark:bg-brand-700/20">
      {ICONS[avatarId]}
    </span>
  );
}
