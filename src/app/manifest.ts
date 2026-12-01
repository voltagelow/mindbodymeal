import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MindBodyMeal",
    short_name: "MindBodyMeal",
    description: "Voice-first nutrition & fitness companion",
    start_url: "/app",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#168751",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
