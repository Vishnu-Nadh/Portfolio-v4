import { person, site, social } from "@/content/site";

/** JSON-LD for the page (guide: Person and WebSite), built from content/site.ts. */
export function structuredData() {
  const url = site.url ?? undefined;
  const [locality, country] = person.location.split(",").map((s) => s.trim());
  const sameAs = [social.linkedin.href, social.instagram.href];
  return [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      name: person.name,
      jobTitle: person.role,
      email: `mailto:${person.email}`,
      address: { "@type": "PostalAddress", addressLocality: locality, addressCountry: country },
      sameAs,
      ...(url ? { url } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: person.name,
      description: site.description,
      inLanguage: "en",
      ...(url ? { url } : {}),
    },
  ];
}

/** Serialised for a <script type="application/ld+json"> (no "<" survives, so the markup cannot be closed early). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
