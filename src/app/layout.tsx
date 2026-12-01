import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://mindbodymeal.com"),
  title: { default: "MindBodyMeal — Voice-first nutrition & fitness companion", template: "%s · MindBodyMeal" },
  description: "Log meals by talking, get a personalised daily meal and workout plan, and ask an AI nutrition coach anything. Free, private, no sign-up.",
  openGraph: { title: "MindBodyMeal", description: "Say what you ate. We'll handle the numbers.", url: "/", siteName: "MindBodyMeal", type: "website" },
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
