import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return <InfoPage title="Terms" updated="4 December 2026" sections={[
    ["Not medical advice", [
      "Calories, targets, meal plans, workouts and AI answers are general estimates and can be wrong.",
      "Ask a doctor or dietitian first if you are pregnant, have a health condition, take medicine, or have had an eating disorder.",
      "Stop any exercise that hurts. In an emergency, call your local emergency number.",
    ]],
    ["Allergies", [
      "Our allergy labels are in beta and haven't been checked by a dietitian. Never rely on them alone.",
      "Always read food labels and ask how food was made.",
    ]],
    ["Using the app", [
      "You must be 18 or over.",
      "Check each meal before saving it, and keep your details up to date.",
      "Don't misuse the service, try to break it, or try to see other people's data.",
    ]],
    ["The service", [
      "The app is free and in beta. Features may change, stop, or be unavailable at times.",
      "Keep your own copy of records that matter to you.",
    ]],
  ]} />;
}
