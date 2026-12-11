"use client";

import { useEffect } from "react";
import { useMotion } from "./MotionProvider";
import { ORDER } from "./engine";

type Theme = "hero" | "light" | "dark";

/**
 * Header (reference updHeader): slides away while the page is scrolling and comes back 220ms after it stops (always
 * shown within 80px of the top, with the menu open, or when it holds keyboard focus). Its colours follow what sits
 * under its middle (y = 32px): the hero's split, paper sections (frosted paper bar), or About and Contact's water band
 * (frosted teal bar). Read from scroll position in the loop, never from scroll events.
 */
export function useHeaderTheme() {
  const m = useMotion();
  useEffect(() => {
    const hd = document.querySelector<HTMLElement>("[data-hd]");
    if (!hd) return;
    const bloom = hd.querySelector<HTMLElement>(".vn-on-bloom");
    const H = { y: window.scrollY || 0, moved: 0, hid: false, theme: hd.getAttribute("data-theme") as Theme };
    const secs = ["#top", "#what", "#impact", "#work", "#about", "#contact"]
      .map((q) => document.querySelector<HTMLElement>(q))
      .filter((x): x is HTMLElement => !!x);
    const P = 32;
    return m.add((_dt, now) => {
      const y = window.scrollY || 0;
      if (Math.abs(y - H.y) > 0.5) {
        H.moved = now;
        H.y = y;
      }
      const busy = m.menuOpen || hd.contains(document.activeElement);
      const hide = !busy && y > 80 && now - H.moved < 220;
      if (hide !== H.hid) {
        H.hid = hide;
        hd.classList.toggle("is-hid", hide);
      }
      let pick: HTMLElement | null = null;
      secs.forEach((sc) => {
        const r = sc.getBoundingClientRect();
        if (r.top <= P && r.bottom > P) pick = sc; // later sections slide over earlier ones
      });
      const p = pick as HTMLElement | null;
      let th: Theme = "light";
      if (!p || p.id === "top") th = y < 4 ? "hero" : p ? "hero" : "light";
      else if (p.id === "about") th = "dark";
      else if (p.id === "contact") {
        const w = p.querySelector("[data-ct-water]"),
          r = w && w.getBoundingClientRect();
        if (r && r.top <= P && r.bottom > P) th = "dark";
      }
      if (th !== H.theme) {
        H.theme = th;
        hd.setAttribute("data-theme", th);
        // custom cursor ground: the frosted bars decide for the whole header; on the hero only the light-on-bloom
        // nav sits on dark (the rest of the header is clear, so the hero below decides)
        if (th === "hero") hd.removeAttribute("data-cursor");
        else hd.setAttribute("data-cursor", th);
        if (bloom) {
          if (th === "hero") bloom.setAttribute("data-cursor", "dark");
          else bloom.removeAttribute("data-cursor");
        }
      }
    }, ORDER.header);
  }, [m]);
}
