"use client";

import { useEffect } from "react";
import { FINE_POINTER, WATER_CFG } from "@/config";
import { ORDER, type MotionEngine } from "@/motion/engine";
import { useMotion } from "@/motion/MotionProvider";
import { glTexture, makeCanvas, type Program } from "../core/gl";
import { waterHub } from "../water/hub";
import { W_FLAT_VS, W_PANEL_FS, W_PANEL_VS, W_SHADE_FS } from "../water/shaders";
import { WaterField } from "../water/WaterField";

/** Each picture's shadow ink, in sheet order (draft initWorksWater). */
const INK = [[0.03, 0.09, 0.12], [0.0, 0.07, 0.08], [0.2, 0.07, 0.04], [0.0, 0.04, 0.08]];

/**
 * What I do pictures in the water (Motion draft initWorksWater; fine pointers, no reduced motion, the held stage only):
 * one fixed, screen-sized canvas over the sheets draws each picture as a plain rectangle where the stage has put it,
 * cover-fitted and read through the water, so the pointer's ripples run over it, with a soft shadow on its sheet. The
 * pointer touches the water only over a picture. Each texture fades in over 0.6s; once it has, the picture's CSS shadow
 * is switched off (.is-gl), as the canvas draws its own. The <img>s stay visible beneath (owner fix: see sections.css).
 * It draws only while the section is near view and something changes; the sim settles 8s after the last drop.
 */
export default function WorksWater() {
  const m = useMotion();
  useEffect(() => {
    if (m.reduce || !window.matchMedia(FINE_POINTER).matches) return;
    let stop: (() => void) | null = null,
      dead = false,
      unWait = () => {};
    // made the first time What I do is a held stage, and not during the opening reveal (compiling would stutter it)
    m.whenRevealed().then(() => {
      if (dead) return;
      unWait = m.add(() => {
        if (!m.stage.what.pinned) return;
        unWait();
        stop = setupWorks(m);
      }, ORDER.water - 1);
    });
    return () => {
      dead = true;
      unWait();
      if (stop) stop();
    };
  }, [m]);
  return null;
}

function setupWorks(m: MotionEngine): (() => void) | null {
  const sec = document.querySelector<HTMLElement>("[data-wd]"),
    pin = sec && sec.querySelector<HTMLElement>(".wd-pin");
  if (!sec || !pin) return null;
  const cv = makeCanvas({ "data-water-band": "none" }, "wd-water");
  pin.appendChild(cv);
  const f = new WaterField(cv, sec, null);
  let stop: (() => void) | null = null,
    dead = false;
  const drop = () => {
    f.dispose();
    cv.remove();
  };
  // set up once its shaders have linked (compiled off the main thread), with the pictures' and shadows' own programs
  // on attribute 1; dropped if any never does
  f.ready
    .then((ok) => (ok ? Promise.all([f.load(W_PANEL_FS, W_PANEL_VS), f.load(W_SHADE_FS, W_FLAT_VS)]) : null))
    .then((P) => {
      if (dead) return;
      if (P && P[0] && P[1]) stop = runWorks(m, sec, pin, f, cv, P[0], P[1]);
      else drop();
    });
  return () => {
    dead = true;
    if (stop) stop();
    else drop();
  };
}

function runWorks(m: MotionEngine, sec: HTMLElement, pin: HTMLElement, f: WaterField, cv: HTMLCanvasElement, PP: Program, PS: Program): () => void {
  const S = m.stage.what,
    media = Array.from(sec.querySelectorAll<HTMLElement>("[data-wd-media]")),
    imgs = Array.from(sec.querySelectorAll<HTMLImageElement>("[data-wd-img]"));
  const unGl = () => {
    S.gd = true;
    media.forEach((md) => md.classList.remove("is-gl"));
    sec.classList.remove("is-gl");
  };
  // the pointer touches the water only over a picture, and only where its sheet shows
  f.gate = (x, y) =>
    media.some((md, i) => {
      const c = S.clip[i],
        g = S.geo[i];
      if (!g || !g.vis || !c || x < c[0] || y < c[1] || x > c[2] || y > c[3]) return false;
      const b = md.getBoundingClientRect();
      return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
    });
  f.fixed = true;
  f.noLive = true;
  f.bandEnabled = false;
  const T = imgs.map(() => ({ tex: null as WebGLTexture | null, a: 0, t0: 0, w: 1, h: 1 }));
  const loads: (() => void)[] = [];
  imgs.forEach((im, i) => {
    if (i > 3) return;
    const up = () => {
      const gl = f.gl;
      if (!gl || !f.ok || !im.naturalWidth) return;
      const t = glTexture(gl, 1 + i, im, false);
      if (!t) return;
      Object.assign(T[i], { tex: t, t0: performance.now(), w: im.naturalWidth, h: im.naturalHeight });
      f.dirty = true;
    };
    im.loading = "eager";
    if (im.complete && im.naturalWidth) up();
    else {
      im.addEventListener("load", up, { once: true });
      loads.push(() => im.removeEventListener("load", up));
    }
  });
  // the full-screen triangle (shadows) and the unit square (pictures), on attribute 1 so the shared triangle stays bound
  const gl0 = f.gl!,
    vb = gl0.createBuffer(),
    was = gl0.getParameter(gl0.ARRAY_BUFFER_BINDING);
  gl0.bindBuffer(gl0.ARRAY_BUFFER, vb);
  gl0.bufferData(gl0.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl0.STATIC_DRAW);
  gl0.enableVertexAttribArray(1);
  gl0.vertexAttribPointer(1, 2, gl0.FLOAT, false, 0, 0);
  gl0.bindBuffer(gl0.ARRAY_BUFFER, was);
  let key = "";
  f.pre = () => {
    const k = S.pv + "," + Math.round(pin.getBoundingClientRect().top),
      fading = T.some((t) => t.tex && t.a < 1);
    if (k !== key || fading) {
      key = k;
      return true;
    }
    return false;
  };
  f.post = (gl, props, colors, reduce) => {
    const now = performance.now(),
      top = pin.getBoundingClientRect().top - f.cv.getBoundingClientRect().top;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    media.forEach((md, i) => {
      const t = T[i],
        g = S.geo[i];
      if (i > 3 || !t || !t.tex) return;
      t.a = Math.min(1, (now - t.t0) / 600);
      if (t.a >= 1 && !md.classList.contains("is-gl")) {
        md.classList.add("is-gl");
        sec.classList.add("is-gl");
        S.gd = true;
      }
      const cl = S.clip[i];
      if (!g || !g.vis || !cl || g.left > f.css[0] || g.left + g.w < -200) return;
      const x = g.left,
        y = g.top + top,
        w = g.w,
        h = g.h,
        clip = [cl[0] - 0.5, f.css[1] - cl[3] - top, cl[2], f.css[1] - cl[1] - top + 0.5];
      if (g.amt > 0.002) {
        const u = PS.u;
        gl.useProgram(PS.p);
        gl.uniform2fv(u.uCss, f.css);
        gl.uniform1f(u.uDpr, f.cv.width / f.css[0]);
        gl.uniform4fv(u.uClip, clip);
        gl.uniform4f(u.uBox, x, y, x + w, y + h);
        gl.uniform3fv(u.uInk, INK[i]);
        gl.uniform1f(u.uK, f.css[0] / 1440);
        gl.uniform1f(u.uAmt, g.amt * t.a * (i % 2 ? 1.5 : 1));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      const u = PP.u;
      gl.useProgram(PP.p);
      f.setSurf(u, props, reduce);
      const pos = (imgs[i].style.objectPosition || "50% 50%").split(/\s+/).map((v) => parseFloat(v) / 100),
        ca = w / Math.max(1, h),
        ia = t.w / Math.max(1, t.h),
        sx = Math.min(1, ca / ia) / g.z,
        sy = Math.min(1, ia / ca) / g.z,
        px = isNaN(pos[0]) ? 0.5 : pos[0],
        py = isNaN(pos[1]) ? 0.5 : pos[1];
      gl.uniform4f(u.uC, sx, sy, (1 - sx) * px, (1 - sy) * py);
      gl.uniform4f(u.uR, x, y, w, h);
      gl.uniform4fv(u.uClip, clip);
      gl.uniform2fv(u.uCss, f.css);
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.uniform1i(u.uI, 1 + i);
      gl.uniform1f(u.uA, t.a);
      gl.uniform1f(u.uWRefract, (WATER_CFG.works.refract * f.css[0]) / 1440);
      gl.uniform1f(u.uShadeK, WATER_CFG.works.shade);
      gl.uniform3fv(u.uTint, colors.tint);
      gl.drawArrays(gl.TRIANGLES, 3, 6);
    });
    gl.disable(gl.BLEND);
  };
  f.onLost = unGl;
  const hub = waterHub(m);
  hub.add(f, false);
  // shown while the section is near view and What I do is a held stage
  let seen = false,
    pinned = S.pinned;
  const show = () => {
    f.vis = seen && pinned;
    cv.classList.toggle("on", f.vis);
    f.dirty = true;
  };
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        seen = e.isIntersecting;
        show();
      }),
    { rootMargin: "120px 0px" },
  );
  io.observe(sec);
  const unPin = m.add(() => {
    if (S.pinned === pinned) return;
    pinned = S.pinned;
    show();
    if (!pinned) unGl();
  }, ORDER.water - 1);
  return () => {
    io.disconnect();
    unPin();
    loads.forEach((x) => x());
    hub.remove(f);
    unGl();
    const gl = f.gl;
    if (gl) {
      T.forEach((t) => t.tex && gl.deleteTexture(t.tex));
      gl.deleteBuffer(vb);
    }
    f.dispose();
    cv.remove();
  };
}
