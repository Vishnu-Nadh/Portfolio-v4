"use client";

import { useEffect } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { EZ, ORDER } from "@/motion/engine";
import { MENU_CFG, PROPS } from "@/config";
import type { GradientField } from "@/webgl/gradient/GradientField";

type MenuGL = typeof import("@/webgl/gradient/menu");

/**
 * Menu sheet behaviour (reference initMenu): opens over the right half from the Menu button; words rise in, index
 * and foot fade in; Esc, scrim and Close shut it, focus is trapped inside and returns to the button; the page under
 * it does not scroll (wheel and touchmove are blocked on the overlay rather than hiding the scrollbar, which would
 * resize the page). The sheet opens as a feathered circle grown from the Menu button (1.05s sine-out) and shuts back
 * into it (0.8s cosine after 0.08s). While it is open the theme gradient draws the sheet and the circle's rippled rim
 * (its WebGL context lives only while the menu is visible); without WebGL the CSS .mn-bg and the mask's edge show.
 */
export default function MenuController() {
  const m = useMotion();
  useEffect(() => {
    const btn = document.querySelector<HTMLButtonElement>("[data-menu-open]"),
      mn = document.querySelector<HTMLElement>("[data-menu]");
    if (!btn || !mn) return;
    const sheet = mn.querySelector<HTMLElement>("[data-menu-sheet]")!,
      scrim = mn.querySelector<HTMLElement>("[data-menu-scrim]")!;
    const ins = Array.from(mn.querySelectorAll<HTMLElement>("[data-mn-in]")),
      idx = Array.from(mn.querySelectorAll<HTMLElement>(".mn-i")),
      foot = mn.querySelector<HTMLElement>("[data-mn-foot]");
    const fades = foot ? idx.concat(foot) : idx;
    const SOFT = MENU_CFG.soft,
      AMP = MENU_CFG.amp;
    const M = { open: false, vis: false, gen: 0, r: 0, R: 1, ox: 0, oy: 0, t: 0, amp: 0, back: null as Element | null };
    let GL: MenuGL | null = null,
      G: GradientField | null = null,
      cols: number[][] = [],
      dead = false;
    import("@/webgl/gradient/menu")
      .then((mod) => {
        if (!dead) GL = mod;
      })
      .catch(() => {});
    const gradOn = () => {
      if (G || !GL) return;
      const g = GL.menuGradient(sheet);
      G = g;
      if (!g) return;
      cols = GL.gradColors();
      g.onLost = gradOff;
      // its shader compiles off the main thread (no stall on the click); the CSS circle (.mn-bg) shows until it can draw
      g.ready.then((ok) => {
        if (G !== g) return;
        if (!ok) return gradOff();
        mn.classList.add("has-grad");
        setR();
      });
    };
    const gradOff = () => {
      mn.classList.remove("has-grad");
      if (!G) return;
      G.dispose();
      G.cv.remove();
      G = null;
    };

    const setR = () => {
      sheet.style.setProperty("--mr", M.r.toFixed(1) + "px");
      scrim.style.opacity = Math.min(1, M.r / (M.R * 0.6)).toFixed(3);
      if (G) {
        G.rev = { x: M.ox, y: M.oy, r: M.r, f: SOFT, amp: M.amp, t: M.t };
        G.dirty = true;
      }
    };
    // the circle's origin is the Menu button (or the top-right corner when the button is off screen)
    const origin = () => {
      const sb = sheet.getBoundingClientRect(),
        bb = btn.getBoundingClientRect(),
        on = bb.bottom > 0 && bb.top < window.innerHeight && bb.width > 0;
      M.ox = on ? bb.left + bb.width / 2 - sb.left : sb.width - 48;
      M.oy = on ? bb.top + bb.height / 2 - sb.top : 32;
      M.R =
        Math.max(
          Math.hypot(M.ox, M.oy),
          Math.hypot(sb.width - M.ox, M.oy),
          Math.hypot(M.ox, sb.height - M.oy),
          Math.hypot(sb.width - M.ox, sb.height - M.oy),
        ) +
        SOFT +
        AMP;
      sheet.style.setProperty("--mx", M.ox + "px");
      sheet.style.setProperty("--my", M.oy + "px");
      sheet.style.setProperty("--ms", SOFT + "px");
    };

    const open = () => {
      if (M.open) return;
      M.open = true;
      m.menuOpen = true;
      const g = ++M.gen;
      M.back = document.activeElement;
      gradOn();
      mn.classList.add("is-on");
      M.vis = true;
      btn.setAttribute("aria-expanded", "true");
      origin();
      mn.querySelector<HTMLElement>("[data-menu-close]")?.focus({ preventScroll: true });
      if (m.reduce) {
        M.r = M.R;
        M.amp = 0;
        setR();
        ins.forEach((e) => (e.style.transform = ""));
        return;
      }
      const r0 = M.r,
        D = MENU_CFG.open;
      ins.forEach((e) => (e.style.transform = "translateY(110%)"));
      fades.forEach((e) => (e.style.opacity = "0"));
      m.tw(
        D,
        0,
        EZ.lin,
        (v) => {
          if (g !== M.gen) return;
          M.t = v * D;
          M.r = r0 + (M.R - r0) * Math.sin((v * Math.PI) / 2);
          M.amp = AMP * Math.sin(Math.PI * v);
          setR();
        },
        () => {
          if (g !== M.gen) return;
          M.amp = 0;
          setR();
        },
      );
      ins.forEach((e, i) =>
        m.tw(0.9, 0.22 + i * 0.06, EZ.expo, (v) => {
          if (g === M.gen) e.style.transform = v >= 1 ? "" : "translateY(" + (110 * (1 - v)).toFixed(2) + "%)";
        }),
      );
      idx.forEach((e, i) =>
        m.tw(0.6, 0.4 + i * 0.06, EZ.soft, (v) => {
          if (g === M.gen) e.style.opacity = v >= 1 ? "" : (0.55 * v).toFixed(3);
        }),
      );
      if (foot)
        m.tw(0.6, 0.6, EZ.soft, (v) => {
          if (g === M.gen) foot.style.opacity = v >= 1 ? "" : v.toFixed(3);
        });
    };

    const shut = (keepFocus = false) => {
      if (!M.open) return;
      M.open = false;
      m.menuOpen = false;
      const g = ++M.gen;
      btn.setAttribute("aria-expanded", "false");
      const done = () => {
        mn.classList.remove("is-on");
        M.vis = false;
        M.r = 0;
        setR();
        gradOff();
        ins.forEach((e) => (e.style.transform = ""));
        fades.forEach((e) => (e.style.opacity = ""));
        const back = M.back as HTMLElement | null;
        if (!keepFocus && back && back.focus) back.focus({ preventScroll: true });
      };
      if (m.reduce) {
        done();
        return;
      }
      origin();
      const r0 = M.r,
        D = MENU_CFG.close;
      ins.forEach((e) =>
        m.tw(0.35, 0, EZ.exit, (v) => {
          if (g === M.gen) e.style.transform = "translateY(" + (110 * v).toFixed(2) + "%)";
        }),
      );
      fades.forEach((e) =>
        m.tw(0.25, 0, EZ.lin, (v) => {
          if (g === M.gen) e.style.opacity = (1 - v).toFixed(3);
        }),
      );
      m.tw(
        D,
        MENU_CFG.closeDelay,
        EZ.lin,
        (v) => {
          if (g !== M.gen) return;
          M.t = v * D;
          M.r = r0 * Math.cos((v * Math.PI) / 2);
          M.amp = AMP * Math.sin(Math.PI * v);
          setR();
        },
        () => {
          if (g === M.gen) done();
        },
      );
    };

    const onBtn = () => (M.open ? shut() : open());
    const onMenuClick = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest("[data-menu-close]") || t === scrim) {
        shut();
        return;
      }
      if (t.closest('a[href^="#"]')) shut(true); // the page's anchor scrolling carries on underneath
    };
    // keep the page still under the sheet without hiding the scrollbar (that resized the page)
    const stop = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const onKey = (e: KeyboardEvent) => {
      if (!M.open) return;
      if (e.key === "Escape") {
        e.preventDefault();
        shut();
        return;
      }
      if (e.key === "Tab") {
        const f = Array.from(mn.querySelectorAll<HTMLElement>("a[href], button"));
        if (!f.length) return;
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault();
          f[0].focus();
        }
      }
      const t = e.target as Element;
      if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) && !t.closest("a, button"))
        e.preventDefault();
    };
    const onResize = () => {
      if (M.open) {
        origin();
        M.r = M.R;
        setR();
      }
    };

    const unFrame = m.add((dt) => {
      if (!M.vis || !G || document.hidden) return;
      G.frame(dt, PROPS, cols, m.reduce || m.idle()); // still at rest; the circle's own changes mark it dirty
    }, ORDER.menu);

    btn.addEventListener("click", onBtn);
    mn.addEventListener("click", onMenuClick);
    mn.addEventListener("wheel", stop, { passive: false });
    mn.addEventListener("touchmove", stop, { passive: false });
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      btn.removeEventListener("click", onBtn);
      mn.removeEventListener("click", onMenuClick);
      mn.removeEventListener("wheel", stop);
      mn.removeEventListener("touchmove", stop);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      M.gen++;
      m.menuOpen = false;
      dead = true;
      unFrame();
      gradOff();
    };
  }, [m]);
  return null;
}
