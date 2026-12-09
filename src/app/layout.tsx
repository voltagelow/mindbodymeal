import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Wix_Madefor_Display } from "next/font/google";
import "./globals.css";

// Free Google fonts from the design system, served from our own site by Next.js.
const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });
const heading = Wix_Madefor_Display({ variable: "--font-heading", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://mindbodymeal.com"),
  title: { default: "MindBodyMeal — Voice-first nutrition & fitness companion", template: "%s · MindBodyMeal" },
  description: "A free Indian meal plan for your goal: calories, protein, vitamins and minerals. Log meals by voice or text. No sign-up needed.",
  openGraph: { title: "MindBodyMeal", description: "Your meal plan, ready in a minute. Built for your goal.", url: "/", siteName: "MindBodyMeal", type: "website" },
  appleWebApp: { capable: true, title: "MindBodyMeal", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6fbf3" }, { media: "(prefers-color-scheme: dark)", color: "#0f1510" }],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${heading.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
