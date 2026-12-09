import { redirect } from "next/navigation";

/** My Plan is now part of Today: old links open Today on the same day. */
export default async function Plan({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { day } = await searchParams;
  redirect(typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? `/app?day=${day}` : "/app");
}
