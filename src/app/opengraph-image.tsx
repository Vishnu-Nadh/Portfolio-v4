import { logoCard, OG_ALT } from "@/lib/og";

export const alt = OG_ALT;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Open Graph image: the logo, centred (see lib/og.tsx). */
export default function Image() {
  return logoCard(size.width, size.height);
}
