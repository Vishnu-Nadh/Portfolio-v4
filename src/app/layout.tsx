import type { Metadata, Viewport } from "next";
import { neueMontreal, roxborough } from "@/lib/fonts";
import { person, site } from "@/content/site";
import MotionProvider from "@/motion/MotionProvider";
import Cursor from "@/components/chrome/Cursor";
import "./globals.css";

// Canonical, og:url and the card images resolve against the production origin (content/site.ts). The images are the
// logo (app/opengraph-image.tsx, app/twitter-image.tsx), as the owner asked.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  alternates: { canonical: "/" },
  title: site.title,
  description: site.description,
  authors: [{ name: person.name }],
  openGraph: {
    type: "website",
    title: site.title,
    description: site.description,
    siteName: person.name,
    locale: site.locale,
    url: "/",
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
        <MotionProvider>
          {children}
          <Cursor />
        </MotionProvider>
      </body>
    </html>
  );
}
