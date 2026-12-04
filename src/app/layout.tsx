import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://mindbodymeal.com"),
  title: { default: "MindBodyMeal — Voice-first nutrition & fitness companion", template: "%s · MindBodyMeal" },
  description: "A free Indian meal plan for your goal: calories, protein, vitamins and minerals. Log meals by voice or text. No sign-up needed.",
  openGraph: { title: "MindBodyMeal", description: "Your meal plan, ready in a minute. Built for your goal.", url: "/", siteName: "MindBodyMeal", type: "website" },
  appleWebApp: { capable: true, title: "MindBodyMeal", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#faf8f5" }, { media: "(prefers-color-scheme: dark)", color: "#0f1210" }],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
