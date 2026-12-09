import Link from "next/link";
import { Card } from "@/components/ui";

export function FoodPrompt() {
  return (
    <Card>
      <h2 className="font-semibold">Tell us what you eat</h2>
      <p className="mt-1 text-sm text-muted">We need your diet and allergies before we suggest meals.</p>
      <Link href="/app/profile/food" className="mt-3 inline-block rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-on-brand hover:bg-brand-700">Answer now</Link>
    </Card>
  );
}
