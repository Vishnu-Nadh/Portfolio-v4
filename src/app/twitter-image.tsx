import { logoCard, OG_ALT } from "@/lib/og";

export const alt = OG_ALT;
export const size = { width: 600, height: 600 };
export const contentType = "image/png";

/** Twitter/X image: square, for the "summary" card (see lib/og.tsx). */
export default function Image() {
  return logoCard(size.width, size.height);
}
