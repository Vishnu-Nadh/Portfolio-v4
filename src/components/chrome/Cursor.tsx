"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { ORDER } from "@/motion/engine";

// Owner's addition (2026-12-11), not in the reference: an 8px coral square that follows the pointer. Mouse only, never with
// reduced motion; touch and reduced motion keep the native cursor and get no element at all.
const FINE = "(hover: hover) and (pointer: fine)";
const REDUCE = "(prefers-reduced-motion: reduce)";
const LINK = 'a, button, [role="button"], label, summary';
/** Re-check what is under a still pointer this often (the page can scroll under it). */
const RECHECK_MS = 120;
/**
 * Follow (owner's change, 2026-12-11): the square trails the pointer and eases onto it, frame-rate independent
 * (it closes 1 - e^(-FOLLOW * dt) of the gap each frame: about 63% in 1/FOLLOW s, on the point within ~0.4s of a pause).
 */
const FOLLOW = 12;
/** Within this many px it lands exactly on the pointer and stops writing. */
const SETTLE = 0.1;

function subscribe(cb: () => void) {
  const a = window.matchMedia(FINE),
    b = window.matchMedia(REDUCE);
  a.addEventListener("change", cb);
  b.addEventListener("change", cb);
  return () => {
    a.removeEventListener("change", cb);
    b.removeEventListener("change", cb);
  };
}
const enabled = () => window.matchMedia(FINE).matches && !window.matchMedia(REDUCE).matches;
const never = () => false;

/**
 * Dark ground under the pointer: walk everything stacked at the point, top first. The first `data-cursor` mark
 * decides ("dark" or "light"); a section with no mark ends the walk as light. A plain elementFromPoint is not
 * enough: Contact's text block lies over its water band, so the band is never the top element.
 */
function darkAt(stack: Element[]): boolean {
  for (const el of stack) {
    const v = el.getAttribute("data-cursor");
    if (v === "dark") return true;
    if (v === "light" || el.tagName === "SECTION") return false;
  }
  return false;
}

export default function Cursor() {
  const on = useSyncExternalStore(subscribe, enabled, never);
  const m = useMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const root = document.documentElement;
    // x, y: the pointer; cx, cy: the square (trailing it); snap: place it straight on the pointer (first move, re-entry)
    const S = { x: 0, y: 0, cx: 0, cy: 0, moved: false, snap: true, seen: false, drawn: false, check: false, last: 0 };
    const cls = { "is-on": false, "is-link": false, "is-down": false, "is-dark": false };
    const set = (k: keyof typeof cls, v: boolean) => {
      if (cls[k] === v) return;
      cls[k] = v;
      el.classList.toggle(k, v);
    };
    const look = (now: number) => {
      S.check = false;
      S.last = now;
      const stack = document.elementsFromPoint(S.x, S.y);
      set("is-link", !!(stack[0] && stack[0].closest(LINK)));
      set("is-dark", darkAt(stack));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      S.x = e.clientX;
      S.y = e.clientY;
      S.moved = S.seen = S.check = true;
      if (!cls["is-on"]) S.snap = true; // back from outside the window: appear on the pointer, not fly in
      const t = e.target instanceof Element ? e.target : null;
      set("is-link", !!(t && t.closest(LINK)));
      set("is-on", true);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") set("is-down", true);
    };
    const onUp = () => set("is-down", false);
    const onLeave = () => {
      set("is-on", false);
      set("is-down", false);
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget && e.pointerType === "mouse") onLeave();
    };

    const P = { passive: true } as const;
    window.addEventListener("pointermove", onMove, P);
    window.addEventListener("pointerdown", onDown, P);
    window.addEventListener("pointerup", onUp, P);
    window.addEventListener("pointercancel", onUp, P);
    window.addEventListener("blur", onLeave, P);
    window.addEventListener("pointerout", onOut, P);
    document.addEventListener("pointerleave", onLeave, P);

    // position straight to the style on the shared loop, only while the square is still catching up; the native
    // cursor is hidden only after the square has been placed once
    const off = m.add((dt, now) => {
      if (!S.seen) return;
      if (S.moved || S.cx !== S.x || S.cy !== S.y) {
        S.moved = false;
        if (S.snap) {
          S.snap = false;
          S.cx = S.x;
          S.cy = S.y;
        } else {
          const k = 1 - Math.exp(-FOLLOW * dt);
          S.cx += (S.x - S.cx) * k;
          S.cy += (S.y - S.cy) * k;
          if (Math.abs(S.x - S.cx) < SETTLE && Math.abs(S.y - S.cy) < SETTLE) {
            S.cx = S.x;
            S.cy = S.y;
          }
        }
        el.style.transform = `translate3d(${S.cx.toFixed(2)}px, ${S.cy.toFixed(2)}px, 0)`;
        if (!S.drawn) {
          S.drawn = true;
          root.classList.add("vn-curs");
        }
      }
      // what is under the pointer: after a move, and every RECHECK_MS while input (scrolling) is recent
      if (cls["is-on"] && (S.check || (now - S.last > RECHECK_MS && !m.idle(4)))) look(now);
    }, ORDER.cursor);

    return () => {
      off();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerleave", onLeave);
      root.classList.remove("vn-curs");
    };
  }, [on, m]);

  if (!on) return null;
  return (
    <div className="vn-cur" ref={ref} aria-hidden="true">
      <i />
    </div>
  );
}
