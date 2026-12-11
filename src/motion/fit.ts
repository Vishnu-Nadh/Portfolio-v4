// Layout fits measured in the browser (reference fitName, fitMail, fitImpact). Each restores the authored size first
// (the CSS value: the inline style is cleared), measures, then writes an inline size.

type Fitted = HTMLElement & { _fs?: string; _b?: string };

/**
 * The name is fitted by measurement. Phones/tablets: the end of "Vishnu" lands on the line where the statement
 * starts. Desktop: the name is right-aligned to the centre line and may grow leftwards to the page margin (the
 * reference then added 12px; the owner removed that on 2026-12-11). Capped so the name and its role line always clear the statement. Phones: the statement then follows the
 * name instead of waiting at the foot.
 */
export function fitName(root: HTMLElement, h: Fitted | null, d: Fitted | null) {
  const role = h && h.querySelector<HTMLElement>(".vn-role");
  if (!h || !d || !role || !h.parentElement) return;
  if (h._fs == null) h._fs = h.style.fontSize;
  h.style.fontSize = h._fs;
  // fitted by "Vishnu": "Nadh" is right-aligned under it, so once the name is the widest line they end together
  const L = Array.from(h.querySelectorAll<HTMLElement>('[data-l="1"]'));
  if (!L.length) return;
  const fs0 = parseFloat(getComputedStyle(h).fontSize) || 100,
    hb = h.getBoundingClientRect(),
    db = d.getBoundingClientRect(),
    sb = root.getBoundingClientRect();
  const left = h.parentElement.getBoundingClientRect().left;
  let right = -1e9;
  L.forEach((c) => {
    right = Math.max(right, c.getBoundingClientRect().right);
  });
  const narrow = sb.width < 760,
    wide = sb.width >= 1024,
    target = narrow ? sb.right - (db.left - sb.left) : db.left;
  let kW = (target - left) / Math.max(1, right - left);
  // desktop: the name is right-aligned to the centre line; it may grow leftwards as far as the page margin
  if (wide) {
    let l0 = 1e9;
    L.forEach((c) => {
      l0 = Math.min(l0, c.getBoundingClientRect().left);
    });
    kW = (h.parentElement.getBoundingClientRect().right - sb.left - (sb.right - db.right)) / Math.max(1, right - l0);
  }
  const rr = role.getBoundingClientRect(),
    mt = parseFloat(getComputedStyle(role).marginTop) || 0,
    nameH = rr.top - mt - hb.top;
  const kH = (db.top - 32 - hb.top - mt - rr.height) / Math.max(1, nameH);
  h.style.fontSize = Math.max(84, Math.min(380, fs0 * Math.min(kW, kH))).toFixed(1) + "px";
  // phones: the statement follows the name instead of waiting at the foot, so the open space below it is the
  // water (the tide and the corner bloom) rather than a blank band in the middle of the screen
  if (d._b == null) d._b = d.style.bottom;
  d.style.bottom = d._b;
  const nm = h.parentElement as Fitted,
    rl = role as Fitted;
  if (nm._b == null) nm._b = nm.style.top;
  if (rl._b == null) rl._b = rl.style.marginTop;
  nm.style.top = nm._b;
  rl.style.marginTop = rl._b;
  if (narrow) {
    const d2 = d.getBoundingClientRect(),
      H = sb.height,
      gap = Math.max(40, H * 0.06);
    // Owner's change (2026-12-11), on top of the reference: on tall phones the stack used to end high and leave a
    // large empty foot. The foot is now held to 18% of the screen height (about the corner bloom's reach); whatever
    // room is left over goes to the three gaps, the largest share between the role and the statement, so the name
    // and its role still read as one group and the statement as the next.
    const extra = Math.max(0, sb.bottom - (role.getBoundingClientRect().bottom + gap + d2.height) - H * 0.18);
    if (extra > 0) {
      nm.style.top = ((parseFloat(getComputedStyle(nm).top) || 0) + extra * 0.25).toFixed(1) + "px";
      rl.style.marginTop = ((parseFloat(getComputedStyle(role).marginTop) || 0) + extra * 0.2).toFixed(1) + "px";
    }
    const want = role.getBoundingClientRect().bottom + gap + extra * 0.55;
    if (d2.top > want) d.style.setProperty("bottom", (sb.bottom - want - d2.height).toFixed(1) + "px", "important");
  }
}

/** The address is fitted to its column, so it always sits on one line at the size of a heading or less. */
export function fitMail(el: Fitted | null) {
  if (!el || !el.parentElement) return;
  // measured at its natural one-line width (max-content), then sized so that width fits the column
  if (el._fs == null) el._fs = el.style.fontSize;
  el.style.fontSize = el._fs;
  el.style.whiteSpace = "nowrap";
  el.style.width = "max-content";
  const fs0 = parseFloat(getComputedStyle(el).fontSize) || 32,
    w = el.getBoundingClientRect().width,
    col = el.parentElement.getBoundingClientRect().width;
  if (w > 0 && col > 0) el.style.fontSize = Math.min(64, (fs0 * (col - 8)) / w).toFixed(1) + "px";
}

/** Impact: the lead figure fills its column (capped by the screen height); the others are half its size, +8px. */
export function fitImpact() {
  const lead = document.querySelector<HTMLElement>(".im-lead"),
    subs = Array.from(document.querySelectorAll<HTMLElement>(".im-sub"));
  if (!lead) return;
  const fit = (row: HTMLElement, maxFs: number) => {
    const lock = row.querySelector<HTMLElement>(".im-lock")!,
      col = row.getBoundingClientRect().width;
    // measured as the reference measures it: without the counter's held width (motion/sections.ts impactCounters
    // holds it from the start, to avoid a layout shift; the reference only held it once counting began)
    const cnt = lock.querySelector<HTMLElement>("[data-count]"),
      held = cnt ? cnt.style.minWidth : "";
    if (cnt) cnt.style.minWidth = "";
    row.style.setProperty("--fs", "100px");
    lock.style.width = "max-content";
    const w = lock.getBoundingClientRect().width;
    lock.style.width = "";
    if (cnt) cnt.style.minWidth = held;
    const fs = Math.max(64, Math.min(maxFs, (100 * col) / Math.max(1, w)));
    row.style.setProperty("--fs", fs.toFixed(1) + "px");
    return fs;
  };
  const lf = fit(lead, Math.min(360, window.innerHeight * 0.42));
  const narrow = window.innerWidth < 760;
  subs.forEach((r) => {
    const f = fit(r, narrow ? lf : lf * 0.5);
    if (!narrow) r.style.setProperty("--fs", (f + 8).toFixed(1) + "px");
    else r.style.setProperty("--fs", (f - 8).toFixed(1) + "px"); // owner's change (2026-12-11): phones, 8px under the fit
  });
  // owner's change (2026-12-11): on phones every figure is 8px under its fit (set after the subs, which follow the lead's fit)
  if (narrow) lead.style.setProperty("--fs", (lf - 8).toFixed(1) + "px");
}
