"use client";

import { useEffect } from "react";
import { FINE_POINTER, PROPS, WATER_CFG } from "@/config";
import { wHex } from "@/lib/color";
import { ORDER } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { glTexture, makeCanvas } from "../core/gl";
import { WashLayer } from "../wash/WashLayer";
import { waterHub } from "../water/hub";
import { WaterField } from "../water/WaterField";

const BAND_SRC = "/images/what-architecture.webp";

/**
 * Hero WebGL (reference initGL/renderGL, the hero's WaterField, initHeroTextGL/captureHero), in one context: the teal
 * wash behind the name, the water over it (pointer ripples, click drops, press rings, the opening reveal's rim) and,
 * on fine pointers, the name itself drawn refracted in the water while the DOM text stays for screen readers, search
 * and selection. Without WebGL the CSS blooms (.vn-fb) and the DOM name remain. Renders nothing; its canvas lives
 * while mounted.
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
    const hf = new WaterField(cvW, top, BAND_SRC);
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
          if (document.hidden || !hf.vis || m.reduce || m.idle()) return;
          time += dt * PROPS.washSpeed;
          moved = true;
        }, ORDER.washClock);
        hf.pre = () => {
          const r = moved;
          moved = false;
          return r;
        };
        hf.under = (gl) => wash.draw(gl, hf.cv.width, hf.cv.height, hf.css[1], time, intro());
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
      const fine = window.matchMedia(FINE_POINTER).matches;
      if (el && h1 && !m.reduce && fine && hf.P.text) {
        const TG = { tex: null as WebGLTexture | null, rect: null as number[] | null, on: false, hold: false, wait: false, busy: false, dead: false };
        let tgT: ReturnType<typeof setTimeout> | 0 = 0;
        const paper = wHex("#FEFEFB")!;
        const off = () => {
          top.classList.remove("is-text-in-gl");
          TG.on = false;
        };
        hf.onLost = () => {
          off();
          TG.dead = true;
        };
        hf.post = (gl, props, colors, reduce) => {
          if (TG.dead || !TG.tex || !TG.rect) return;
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
          if (!TG.dead && !TG.tex && !TG.wait && H && H.tlDone && !m.revealing && performance.now() > (H.tlDoneAt || 0) + 500) capture();
        });
        offs.unshift(() => {
          unAfter();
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
