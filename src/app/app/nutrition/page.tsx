import { redirect } from "next/navigation";

/** Nutrition is now part of Progress (what you ate) and Today (your plan). */
export default function Nutrition() {
  redirect("/app/progress#nutrients");
}
