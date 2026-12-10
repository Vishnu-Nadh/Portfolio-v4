import type { Metadata, Viewport } from "next";
import { neueMontreal, roxborough } from "@/lib/fonts";
import { person, site } from "@/content/site";
import MotionProvider from "@/motion/MotionProvider";
import "./globals.css";

// Open Graph and Twitter cards carry text only for now: the 1200x630 image is out of scope until the owner asks
// (CLAUDE.md). Canonical and og:url need the production origin (SITE_URL); without it they are omitted.
export const metadata: Metadata = {
  ...(site.url ? { metadataBase: new URL(site.url), alternates: { canonical: "/" } } : {}),
  title: site.title,
  description: site.description,
  authors: [{ name: person.name }],
  openGraph: {
    type: "website",
    title: site.title,
    description: site.description,
    siteName: person.name,
    locale: site.locale,
    ...(site.url ? { url: "/" } : {}),
  },
  twitter: { card: "summary", title: site.title, description: site.description },
};

export const viewport: Viewport = {
  themeColor: site.themeColor,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${neueMontreal.variable} ${roxborough.variable}`} suppressHydrationWarning>
      <head>
        {/* Before first paint: motion is coming, so held sections and waiting states may apply (see sections.css). */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add(\"vn-js\")" }} />
      </head>
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
