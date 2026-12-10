import { WATER_CFG } from "@/config";
import { wHex } from "@/lib/color";
import { EZ, type MotionEngine } from "./engine";

// Opening reveal (reference startReveal): the page opens on plain paper. The hero's ink (its teal blooms, the name,
// the header) appears inside one circle that grows from the centre, feathered 90px, sine-out over 1.9s after a 0.35s
// hold. A drop lands at the centre as it starts, and the circle's rim is pushed by the water's own height, so it
// ripples with that drop and with any pointer trail across it (step 5: the water field reads `rev`). The DOM is cut by
// a matching CSS mask (unwobbled, as in the reference); the background layers get a wider mask (--vr2) and the water
// canvas paints the wobbled paper edge over them. No scroll lock (that toggled the scrollbar and caused the flash).

const PREMASK_PROPS = ["-webkit-mask-image", "mask-image", "-webkit-mask-repeat", "mask-repeat"];
const VARS = ["--vr", "--vr2", "--vx", "--vy", "--vs"];

/**
 * Run the opening reveal, then `go` (the hero entry) once the circle is entryAt into its travel. Reduced motion, or
 * markup without `data-rev`, unmasks at once and calls `go`. Returns a cancel that unmasks everything (the server
 * markup's final state), so a remount finds no `data-rev` and starts its entry straight away.
 */
export function openingReveal(m: MotionEngine, go: () => void): () => void {
  const sec = document.getElementById("top"),
    f = m.heroWater;
  const hd = document.querySelector<HTMLElement>("[data-hd]"),
    els = [sec, hd].filter((e): e is HTMLElement => !!e);
  let dead = false;
  const end = () => {
    document.querySelectorAll<HTMLElement>("[data-premask]").forEach((el) => {
      PREMASK_PROPS.forEach((k) => el.style.removeProperty(k));
      el.removeAttribute("data-premask");
    });
    els.forEach((el) => {
      el.removeAttribute("data-rev");
      el.classList.remove("is-run");
      VARS.forEach((k) => el.style.removeProperty(k));
    });
    if (f) {
      f.rev = null;
      f.dirty = true;
    }
    m.revealing = false;
    m.setRevealed();
  };
  if (!sec || !sec.hasAttribute("data-rev") || m.reduce) {
    end();
    go();
    return () => {};
  }
  m.revealing = true;
  els.forEach((el) => el.classList.add("is-run"));
  const C = WATER_CFG.reveal,
    b = sec.getBoundingClientRect(),
    cx = b.width / 2,
    cy = b.height / 2,
    wob = f ? 80 : 0;
  const R = Math.hypot(cx, cy) + C.soft + wob,
    paper = wHex("#FEFEFB");
  els.forEach((el) => {
    el.style.setProperty("--vx", cx + "px");
    el.style.setProperty("--vy", cy + "px");
    el.style.setProperty("--vs", C.soft + "px");
  });
  let started = false,
    dropped = false;
  m.tw(
    C.hold + C.travel,
    0,
    EZ.lin,
    (v) => {
      if (dead) return;
      const t = Math.max(0, (v * (C.hold + C.travel) - C.hold) / C.travel),
        r = Math.sin((Math.min(1, t) * Math.PI) / 2) * R;
      if (hd) hd.style.setProperty("--vr", r.toFixed(1) + "px");
      sec.style.setProperty("--vr", r.toFixed(1) + "px");
      sec.style.setProperty("--vr2", (t > 0 ? r + wob : 0).toFixed(1) + "px");
      if (f) {
        f.rev = { x: cx, y: cy, r, f: C.soft, w: C.wobble, paper };
        f.dirty = true;
      }
      if (!dropped && t > 0) {
        dropped = true;
        if (f) f.drop(cx, cy, C.dropRadius, C.dropStrength);
      }
      if (!started && t > C.entryAt) {
        started = true;
        go();
      }
    },
    () => {
      if (dead) return;
      if (!started) go();
      end();
    },
  );
  return () => {
    if (dead) return;
    dead = true;
    end();
  };
}
