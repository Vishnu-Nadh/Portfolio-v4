"use client";

import { useEffect } from "react";
import { useMotion } from "./MotionProvider";
import { ORDER } from "./engine";

type Theme = "hero" | "light" | "dark";

/**
 * Header (reference updHeader): slides away while the page is scrolling and comes back 220ms after it stops (always
 * shown within 80px of the top, with the menu open, or when it holds keyboard focus). Its colours follow what sits
 * under its middle (y = 32px): the hero's split (then paper, then dark as its full stop opens into a picture), What I do's
 * sheet (dark on the dark sheets and over a full-screen picture), Experience's night, paper sections (frosted paper
 * bar, About included), or Contact's water band (frosted teal bar). Read from scroll position
 * and the shared stage state in the loop, never from scroll events (Motion draft updHeader).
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
    const sheets = Array.from(document.querySelectorAll<HTMLElement>("#what .sh"));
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
      if (!p || p.id === "top") {
        // the hero's split until the full stop has opened a little, then paper, then the picture (dark) once it fills
        // the screen; held still (reduced motion, short windows), paper once scrolled
        const S = m.stage.hero,
          hp = S.live ? S.p : y > 40 ? 0.5 : 0;
        th = !p ? "light" : hp > 0.8 ? "dark" : hp > 0.12 ? "light" : "hero";
      } else if (p.id === "what" && !m.reduce) {
        // the sheet under the bar: dark on Performance and Intelligence, and while a picture fills the screen
        let a = m.stage.what.at;
        if (!m.stage.what.pinned) {
          a = 0;
          sheets.forEach((e, i) => {
            if (e.getBoundingClientRect().top <= P) a = i;
          });
        }
        th = a === -1 || a === 1 || a === 3 ? "dark" : "light";
      } else if (p.id === "contact") {
        const w = p.querySelector("[data-ct-water]"),
          r = w && w.getBoundingClientRect();
        if (r && r.top <= P && r.bottom > P) th = "dark";
      }
      // Experience once its night has fallen
      if (p && p.id === "work" && m.stage.night > 0.62) th = "dark";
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
