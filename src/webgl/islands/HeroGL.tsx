"use client";

import { useEffect } from "react";
import { FINE_POINTER, PROPS, WATER_CFG } from "@/config";
import { wHex } from "@/lib/color";
import { c01, ORDER, type PortalRect } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { glTexture, makeCanvas, type GL, type Program } from "../core/gl";
import { WashLayer } from "../wash/WashLayer";
import { waterHub } from "../water/hub";
import { W_PORT_FS } from "../water/shaders";
import { WaterField, type WaterColors } from "../water/WaterField";
import type { Props } from "@/config";

/** The hero water has no band photo (docs/motion-update.md 2.6). */
const BAND_SRC = null;

/**
 * Cut a hole in a text layer where the opening picture is, so the picture (drawn in the canvas beneath) shows in front
 * of it. [L, T, w, h]: the picture's box in #top; dx, dy: the layer's own current movement (docs/motion-update.md 2.1).
 */
function hole(el: HTMLElement, open: boolean, [L, T, w, h]: readonly [number, number, number, number], dx: number, dy: number) {
  if (!open) { el.style.clipPath = ""; return; }
  const a = L - el.offsetLeft - dx, b = T - el.offsetTop - dy, c = a + w, d = b + h, o = 9999;
  const pts = [[-o, -o], [o, -o], [o, o], [-o, o], [-o, -o], [a, b], [a, d], [c, d], [c, b], [a, b]];
  el.style.clipPath = "polygon(evenodd," + pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",") + ")";
}

/**
 * Hero WebGL (reference initGL/renderGL, the hero's WaterField, initHeroTextGL/captureHero), in one context: the teal
 * wash behind the name, the water over it (pointer ripples, click drops, press rings, the opening reveal's rim) and,
 * on fine pointers, the name itself drawn refracted in the water while the DOM text stays for screen readers, search
 * and selection. As the full stop opens (motion/stage.ts), the wash thins out and the opening picture is drawn in this
 * water too, so the pointer ripples it from the first moment it shows; the text layers get a hole where it is, and the
 * canvas stays under them. Without WebGL the CSS blooms (.vn-fb), the DOM name and the .pt picture remain. Renders
 * nothing; its canvas lives while mounted.
 */
export default function HeroGL() {
  const m = useMotion();
  useEffect(() => {
    const top = document.getElementById("top");
    if (!top) {
      m.setHeroWater(null);
      return;
    }
    const offs: (() => void)[] = [];
    const fb = top.querySelector(".vn-fb");

    // ---- water, with the wash drawn as its first layer (the guide's fold: one WebGL context for the hero) ----
    const cvW = makeCanvas({ "data-water": "", "data-water-band": "none" });
    if (fb) fb.after(cvW);
    else top.prepend(cvW);
    // made after the reveal began without it (a very slow load): take the reveal's wider mask, as the wash layer had
    if (m.revealing) cvW.classList.add("vn-late");
    const fine = window.matchMedia(FINE_POINTER).matches;
    const hf = new WaterField(cvW, top, BAND_SRC, { text: fine && !m.reduce });
    const drop = () => {
      if (m.heroWater === hf) m.setHeroWater(null);
      hf.dispose();
      cvW.remove();
    };
    if (!hf.gl) {
      drop();
      m.setHeroWater(null);
      return;
    }
    const gl0 = hf.gl,
      wash = new WashLayer(gl0);
    let dead = false;
    // the water's and the wash's shaders compile off the main thread; the field joins the page once they have linked
    // (the opening reveal waits for that, as the reference's reveal always had its water)
    Promise.all([hf.ready, wash.ready]).then(([ok, washOk]) => {
      if (dead) return;
      if (!ok) {
        drop();
        m.setHeroWater(null);
        return;
      }
      live(washOk);
    });
    const live = (washOk: boolean) => {
      if (washOk) {
        // The wash drifts while the visitor is active and stops drawing once the page is at rest (no input for 20s) or
        // under reduced motion (one still frame, the entry shown complete), as the guide asks; input wakes it.
        let time = 0,
          moved = false;
        const intro = () => (m.reduce ? 1 : m.hero ? m.hero.intro : 1);
        const unClock = m.add((dt) => {
          if (document.hidden || !hf.vis || m.reduce || m.idle() || m.stage.hero.gone) return;
          time += dt * PROPS.washSpeed;
          moved = true;
        }, ORDER.washClock);
        hf.pre = () => {
          const r = moved;
          moved = false;
          return r;
        };
        // the full stop's opening thins the wash out and enlarges it (docs/motion-update.md 2.1)
        hf.under = (gl) => {
          const p = m.stage.hero.p,
            o = 1 - 0.75 * c01((p - 0.1) / 0.6),
            fade = 1 - (1 - o) * (1 - o), // the draft fades two stacked layers; this is their sum
            zoom = 1 + 0.3 * Math.pow(c01(p / 0.72), 1.7);
          wash.draw(gl, hf.cv.width, hf.cv.height, hf.css[1], time, intro(), fade, zoom);
        };
        offs.push(() => {
          unClock();
          hf.pre = null;
          hf.under = null;
          wash.dispose(gl0);
        });
      }
      const hub = waterHub(m);
      hub.add(hf);
      m.setHeroWater(hf);
      offs.push(() => hub.remove(hf));

      // ---- the name in the water (fine pointers, no reduced motion) ----
      const el = top.querySelector<HTMLElement>(".vn-name"),
        h1 = top.querySelector<HTMLElement>("h1");
      if (el && h1 && !m.reduce && fine && hf.P.text) {
        // scr: the full stop is opening; the GL name is a still picture of the text, so the real letters take over
        const TG = { tex: null as WebGLTexture | null, rect: null as number[] | null, on: false, hold: false, wait: false, busy: false, dead: false, scr: false };
        let tgT: ReturnType<typeof setTimeout> | 0 = 0;
        const paper = wHex("#FEFEFB")!;
        const off = () => {
          top.classList.remove("is-text-in-gl");
          TG.on = false;
        };
        // ---- the opening picture (draft drawPortal); its program is compiled once the opening reveal is over ----
        const S = m.stage.hero,
          pt = top.querySelector<HTMLElement>("[data-pt]"),
          im = top.querySelector<HTMLImageElement>("[data-pt-img]"),
          desc = top.querySelector<HTMLElement>(".vn-desc");
        let port: Program | null = null,
          ptex: WebGLTexture | null = null,
          shown = false,
          holed = false;
        m.whenRevealed().then(() => {
          if (dead || TG.dead) return;
          hf.load(W_PORT_FS).then((P) => {
            if (dead || TG.dead) return;
            port = P;
            hf.dirty = true;
          });
        });
        const holes = (rc: PortalRect | null) => {
          if (!rc && !holed) return;
          holed = !!rc;
          const r = rc || ([0, 0, 0, 0] as const);
          hole(el, !!rc, [r[0], r[1], r[2], r[3]], 0, 0);
          if (desc) hole(desc, !!rc, [r[0], r[1], r[2], r[3]], S.dd[0], S.dd[1]);
        };
        const unshow = () => {
          shown = false;
          if (pt) pt.classList.remove("is-gl");
          holes(null);
        };
        const drawPortal = (gl: GL, props: Props, colors: WaterColors, reduce: boolean) => {
          const rc = S.rc;
          if (!port || !rc || !pt || !im || !im.complete || !im.naturalWidth) return;
          if (!ptex) {
            ptex = glTexture(gl, 3, im, false);
            if (!ptex) return;
          }
          const [L, T, w, h, sc] = rc,
            k = hf.css[0] / Math.max(1, S.vw),
            vw = S.vw,
            vh = S.vh,
            u = port.u,
            ca = vw / vh,
            ia = im.naturalWidth / im.naturalHeight,
            ch = hf.css[1];
          const sx = Math.min(1, ca / ia) / sc,
            sy = Math.min(1, ia / ca) / sc;
          if (w * k < 1 || h * k < 1) return;
          gl.useProgram(port.p);
          hf.setSurf(u, props, reduce);
          gl.activeTexture(gl.TEXTURE3);
          gl.bindTexture(gl.TEXTURE_2D, ptex);
          gl.uniform1i(u.uI, 3);
          gl.uniform1f(u.uCh, ch);
          gl.uniform4f(u.uR, L * k, T * k, w * k, h * k);
          gl.uniform4f(u.uClip, L * k, ch - (T + h) * k, (L + w) * k, ch - T * k);
          gl.uniform4f(u.uC, (sx * w) / vw, (sy * h) / vh, 0.5 - sx / 2 + (sx * L) / vw, 0.5 - sy / 2 + (sy * T) / vh);
          gl.uniform1f(u.uA, 1);
          gl.uniform1f(u.uWRefract, (WATER_CFG.works.refract * hf.css[0]) / 1440);
          gl.uniform1f(u.uShadeK, WATER_CFG.works.shade);
          gl.uniform3fv(u.uTint, colors.tint);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.disable(gl.BLEND);
          if (!shown) {
            shown = true;
            pt.classList.add("is-gl");
          }
          holes(rc);
        };
        // the moment the letters move, the real DOM name takes over from the GL one (draft updHeroP's TG lines)
        const unScr = m.add(() => {
          const mv = S.p > 0.0005;
          if (mv && !TG.scr) {
            TG.scr = true;
            off();
            hf.dirty = true;
          } else if (!mv && TG.scr) {
            TG.scr = false;
            holes(null);
            hf.dirty = true;
          }
        }, ORDER.stage + 1);

        hf.onLost = () => {
          off();
          unshow();
          TG.dead = true;
        };
        hf.post = (gl, props, colors, reduce) => {
          if (TG.dead) return;
          if (TG.scr) {
            drawPortal(gl, props, colors, reduce); // on the move: only the real letters
            return;
          }
          if (!TG.tex || !TG.rect) return;
          const P = hf.P.text!,
            u = P.u,
            dp = hf.css[0] / 1440;
          gl.useProgram(P.p);
          hf.setSurf(u, props, reduce);
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, TG.tex);
          gl.uniform1i(u.uDom, 2);
          gl.uniform4f(u.uRect, TG.rect[0], TG.rect[1], TG.rect[2], TG.rect[3]);
          gl.uniform1f(u.uDomRefract, WATER_CFG.text.refract * dp);
          gl.uniform1f(u.uDisp, WATER_CFG.text.dispersion * dp);
          gl.uniform3fv(u.uBg, paper);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.disable(gl.BLEND);
          if (!TG.on && !TG.hold) {
            TG.on = true;
            top.classList.add("is-text-in-gl"); // swap in the same frame the GL name is first shown
          }
        };
        const again = () => {
          off();
          TG.tex = null;
          TG.wait = true;
          if (tgT) clearTimeout(tgT);
          tgT = setTimeout(() => {
            TG.wait = false;
          }, 250);
        };
        const onVis = () => {
          if (!document.hidden) again();
        };
        // keyboard focus inside the hero shows the real DOM until focus leaves
        const onIn = (e: FocusEvent) => {
          let fv = false;
          try {
            fv = (e.target as Element).matches(":focus-visible");
          } catch {}
          if (fv) {
            TG.hold = true;
            off();
          }
        };
        const onOut = () => {
          if (TG.hold) {
            TG.hold = false;
            hf.dirty = true;
          }
        };
        const capture = () => {
          if (TG.busy) return;
          TG.busy = true;
          try {
            const gl = hf.gl;
            if (!gl || !hf.ok) return;
            const cr = hf.cv.getBoundingClientRect(),
              ks = hf.css[0] / Math.max(1, cr.width),
              dpr = hf.dpr,
              er = el.getBoundingClientRect();
            const fs = parseFloat(getComputedStyle(h1).fontSize) || 100,
              mg = Math.ceil(fs * 0.35);
            // snapped to whole device pixels, so each texel lands on one screen pixel at rest (no resampling blur)
            const L = Math.floor(((er.left - cr.left) * ks - mg) * dpr) / dpr,
              T = Math.floor(((er.top - cr.top) * ks - mg) * dpr) / dpr;
            const c = document.createElement("canvas");
            c.width = Math.ceil((er.width * ks + 2 * mg) * dpr);
            c.height = Math.ceil((er.height * ks + 2 * mg) * dpr);
            const Wd = c.width / dpr,
              Ht = c.height / dpr;
            const x = c.getContext("2d");
            if (!x) return;
            x.scale(dpr, dpr);
            x.textBaseline = "alphabetic";
            const leaves: HTMLElement[] = [];
            const walk = (n: Element) =>
              Array.from(n.children).forEach((k) => {
                if (k.classList.contains("vn-sr") || k.hasAttribute("data-nblk")) return;
                if (k.children.length) walk(k);
                else if ((k.textContent || "").trim()) leaves.push(k as HTMLElement);
              });
            walk(el);
            leaves.forEach((k) => {
              const cs = getComputedStyle(k),
                r = k.getBoundingClientRect(),
                t = k.textContent || "";
              x.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
              if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
              // the exact baseline, as the browser placed it: a zero-size probe sitting on the leaf's baseline
              x.fillStyle = cs.color;
              const pr = document.createElement("span");
              pr.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
              k.appendChild(pr);
              const by = (pr.getBoundingClientRect().top - cr.top) * ks - T;
              pr.remove();
              x.fillText(t, (r.left - cr.left) * ks - L, by);
            });
            if (TG.tex) gl.deleteTexture(TG.tex);
            const tx = glTexture(gl, 2, c, true);
            if (!tx) return;
            TG.tex = tx;
            TG.rect = [L, T, Wd, Ht];
            hf.dirty = true;
          } catch {
            TG.dead = true;
            top.classList.remove("is-text-in-gl");
          } finally {
            TG.busy = false;
          }
        };
        window.addEventListener("resize", again);
        document.fonts?.addEventListener?.("loadingdone", again);
        document.addEventListener("visibilitychange", onVis);
        top.addEventListener("focusin", onIn);
        top.addEventListener("focusout", onOut);
        const unAfter = hub.onAfter(() => {
          const H = m.hero;
          if (!TG.dead && !TG.tex && !TG.wait && H && H.tlDone && !m.revealing && !(S.p > 0.0005) && performance.now() > (H.tlDoneAt || 0) + 500) capture();
        });
        offs.unshift(() => {
          unAfter();
          unScr();
          unshow();
          if (ptex && hf.gl) hf.gl.deleteTexture(ptex);
          ptex = null;
          if (tgT) clearTimeout(tgT);
          window.removeEventListener("resize", again);
          document.fonts?.removeEventListener?.("loadingdone", again);
          document.removeEventListener("visibilitychange", onVis);
          top.removeEventListener("focusin", onIn);
          top.removeEventListener("focusout", onOut);
          off();
          if (TG.tex && hf.gl) hf.gl.deleteTexture(TG.tex);
          hf.post = null;
          hf.onLost = null;
        });
      }
    };

    return () => {
      dead = true;
      offs.forEach((f) => f());
      drop();
    };
  }, [m]);
  return null;
}
