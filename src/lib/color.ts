/** "#rrggbb" to 0..1 RGB, as the reference's wHex (null when it is not a 6-digit hex). */
export function wHex(c: string | null | undefined): [number, number, number] | null {
  const m = String(c || "")
    .trim()
    .match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
