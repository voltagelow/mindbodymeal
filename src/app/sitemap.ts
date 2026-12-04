import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://mindbodymeal.com",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    { url: "https://mindbodymeal.com/privacy" },
    { url: "https://mindbodymeal.com/terms" },
  ];
}
