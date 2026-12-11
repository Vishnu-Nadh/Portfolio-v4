import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The share-card images (Open Graph and Twitter): the logo (public/brand/vn-favicon.svg), centred on the page's paper
// colour. Rendered once at build time.

export const OG_ALT = "Vishnu Nadh logo: the letters VN in white on deep teal, with a coral full stop";
const PAPER = "#FEFEFB";
// read when the module loads (at build), so the image routes need no request-time I/O and prerender as static files
const LOGO = `data:image/svg+xml;base64,${readFileSync(join(process.cwd(), "public/brand/vn-favicon.svg")).toString("base64")}`;

export function logoCard(width: number, height: number) {
  const side = Math.round(Math.min(width, height) * 0.44);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: PAPER }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to a PNG by next/og, not a page element */}
        <img src={LOGO} width={side} height={side} alt="" />
      </div>
    ),
    { width, height },
  );
}
