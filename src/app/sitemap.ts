import type { MetadataRoute } from "next";
import { getAllProducts } from "@/lib/catalog";
import teesData from "@/data/tshirts.json";
import cushionsData from "@/data/cushions.json";

const BASE = "https://www.inewton.ca";
const POLICY_PAGES = ["about", "faq", "shipping", "returns", "privacy", "terms", "cookies", "accessibility", "contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/tshirts`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    ...(teesData as { handle: string }[]).map((t) => ({
      url: `${BASE}/tshirts/${t.handle}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: `${BASE}/cushions`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE}/phone-covers`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE}/fridge-magnets`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    ...(cushionsData as { handle: string }[]).map((c) => ({
      url: `${BASE}/cushions/${c.handle}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...POLICY_PAGES.map((slug) => ({
      url: `${BASE}/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...getAllProducts().map((p) => ({
      url: `${BASE}/products/${p.handle}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
