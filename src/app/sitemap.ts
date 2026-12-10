import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/** One page. Empty until SITE_URL is set: a sitemap needs absolute URLs. */
export default function sitemap(): MetadataRoute.Sitemap {
  return site.url ? [{ url: `${site.url}/`, changeFrequency: "monthly", priority: 1 }] : [];
}
