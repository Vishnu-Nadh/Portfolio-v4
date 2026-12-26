/** "#rrggbb" to 0..1 RGB, as the reference's wHex (null when it is not a 6-digit hex). */
export function wHex(c: string | null | undefined): [number, number, number] | null {
  const m = String(c || "")
    .trim()
    .match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** A colour token from :root ("#rgb" or "#rrggbb") as 0..255 RGB, for 2D canvases and inline mixes. */
export function tokenRgb(name: string, cs: CSSStyleDeclaration = getComputedStyle(document.documentElement)): [number, number, number] {
  const h = cs.getPropertyValue(name).trim().replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
