import type { Metadata } from "next";
import { InfoPage } from "@/components/InfoPage";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return <InfoPage title="Privacy" updated="4 December 2026" sections={[
    ["What you give us", [
      "Profile: name, age, sex, height, weight, goal, diet, allergies, work hours and supplements.",
      "Daily records: meals, water, activity, weight, sleep, mood and notes.",
      "Your email address, if you sign in.",
    ]],
    ["Where it is kept", [
      "Without an account: only in this browser.",
      "With an account: in Google Firebase, under your account. Your profile is also kept in your browser until you sign out.",
      "The site runs on Vercel, which handles web requests and sees technical details such as your IP address. We also use your IP address for a short time to limit how often features are used.",
    ]],
    ["What goes to AI", [
      "Meal text and questions always go to our server. If you are signed in and AI is available, that text is sent to Google Gemini.",
      "Your profile, saved meals, weight, mood and notes are not added to it.",
      "On the free Gemini service, Google may use what is sent to improve its products, and people may review it. Don't type private health details.",
    ]],
    ["Other services", [
      "Voice: your browser turns speech into text. Some browsers send the audio to their own maker, such as Google or Apple. We receive only the text.",
      "Supplement search: the name or link you enter is used to look up brand websites.",
    ]],
    ["Your choices", [
      "Export: Progress, then Export. For accounts it covers the last 90 days.",
      "Delete one record: use Delete next to it in Today.",
      "Delete everything on this device: without an account, Progress, then Reset.",
      "Delete your account: Profile, then Delete account. Daily counts of AI use under a random account ID may remain. They hold no name, email or food.",
      "Copies in our providers' backups or logs can take longer to disappear.",
    ]],
    ["Age", ["MindBodyMeal is for adults aged 18 and over."]],
  ]} />;
}
