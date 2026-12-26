import { WATER_CFG, type Props } from "@/config";
import type { RevealRim } from "@/motion/engine";
import { finishProgram, fullTriangle, loseContext, startProgram, startShader, wBayer16, whenLinked, type GL, type Program, type Uniforms } from "../core/gl";
import { W_DOMTEXT, W_GLASS, W_LIVE, W_SIM_DROP, W_SIM_UPD, W_VS } from "./shaders";

// Port of the reference's WaterField (Motion-v3.dc.html, class WaterField): a height-field ripple sim on two half-float
// targets, press rings, the opening reveal's rim, and the Experience band baked from a photo into ribbed glass. One
// WebGL context per field. Logic, constants and draw order are the reference's; only types were added.

export type WaterColors = { tint: number[]; pal: number[][] };
type Rgb = [number, number, number];
type Ring = { x: number; y: number; hw: number; hh: number; age: number };
type Ptr = {
  x: number; y: number; sx: number | null; sy: number | null; dx: number; dy: number; lx: number | null; ly: number | null;
  on: boolean; in?: boolean; cx: number; cy: number; cs: number; ct: number; bx?: number | null; by?: number | null;
};
type DropShape = { w: number; h: number; corner?: number };
type Post = (gl: GL, props: Props, colors: WaterColors, reduce: boolean) => void;
/** The optional programs an island asks for (the sim, live pass and, with a band photo, the glass are always made). */
export type FieldPrograms = { text?: boolean };

const OPTS: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };

export class WaterField {
  cv: HTMLCanvasElement;
  host: HTMLElement;
  src: string | null;
  ok = false;
  vis = true;
  lost = false;
  rings: Ring[] = [];
  dirty = true;
  gl: GL | null = null;
  v2 = false;
  P: { upd: Program | null; drop: Program | null; glass: Program | null; live: Program | null; text: Program | null } = {
    upd: null, drop: null, glass: null, live: null, text: null,
  };
  lastDrop = -1e9;
  cleared = true;
  buf: WebGLBuffer | null = null;
  fmt: { ifmt: number; type: number } | null = null;
  S = { tex: [] as WebGLTexture[], fb: [] as (WebGLFramebuffer | null)[], i: 0, w: 1, h: 1, acc: 0 };
  ptr: Ptr = { x: 0, y: 0, sx: null, sy: null, dx: 0, dy: 0, lx: null, ly: null, on: false, cx: 0, cy: 0, cs: 0, ct: 0 };
  glassTex: WebGLTexture | null = null;
  glassFb: WebGLFramebuffer | null = null;
  img: HTMLImageElement | null = null;
  t = 0;
  lensPhase = 0;
  sweepT = 0;
  needBake = false;
  css: [number, number] = [1, 1];
  dpr = 1;
  simOn = false;
  rsT: ReturnType<typeof setTimeout> | 0 = 0;
  /** Programs started later with load(), deleted with the field. */
  private extra: Program[] = [];
  private vs: WebGLShader | null = null;
  /** Resolves once the programs are linked: true when the field is usable. */
  ready: Promise<boolean> = Promise.resolve(false);
  // set by the owner (reference: wSize, initWorksWater, initHeroTextGL)
  bandEnabled = false;
  diagonal = false;
  /** About (draft aware): the band lies on the page in pools, read from a mask the section builds (setMask). */
  aware = false;
  /** Its own DPR cap (draft f.cap); without it, WATER_CFG.dprCap. */
  cap = 0;
  mask: WebGLTexture | null = null;
  /** The section's height in px (the mask spans it) and how far the canvas has ridden down it. */
  pageH = 1;
  scr = 0;
  bandW = 0;
  bandHalf = 1 / 3;
  fixed = false;
  noLive = false;
  /** Where the pointer may touch the water (client px); without it, anywhere over the canvas (draft f.gate). */
  gate: ((x: number, y: number) => boolean) | null = null;
  rev: RevealRim | null = null;
  pre: (() => boolean) | null = null;
  /** While true, the field holds its last frame, as with reduced motion (About at rest). */
  still: (() => boolean) | null = null;
  /**
   * Drawn first, opaque, before the live pass (the hero wash folded into this context, Experience's night water); the
   * live pass then blends over it.
   */
  under: ((gl: GL, props: Props, reduce: boolean) => void) | null = null;
  /** The band's strength (draft bandK): 0 while something else is drawn under the water. */
  bandK = 1;
  post: Post | null = null;
  onLost: (() => void) | null = null;
  onDrop: ((x: number, y: number, s: number) => void) | null = null;
  private onCtxLost = (e: Event) => {
    e.preventDefault();
    this.ok = false;
    this.lost = true;
    this.cv.style.display = "none";
    if (this.onLost) this.onLost();
  };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement, src: string | null, want: FieldPrograms = {}) {
    this.cv = canvas;
    this.host = host;
    this.src = src;
    let gl: GL | null = null;
    try {
      gl = (canvas.getContext("webgl2", OPTS) as WebGL2RenderingContext | null) || (canvas.getContext("webgl", OPTS) as WebGLRenderingContext | null);
    } catch {
      gl = null;
    }
    if (!gl) return;
    this.gl = gl;
    this.v2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    // a lost context falls back to the DOM (the hero name shows again, pictures show as images)
    canvas.addEventListener("webglcontextlost", this.onCtxLost);
    // the programs compile off the main thread; the field is usable (ok) once `ready` resolves true. Only the ones
    // this field uses: the glass bakes a band photo, the others are asked for by the island
    const vs = (this.vs = startShader(gl, gl.VERTEX_SHADER, W_VS));
    const pend = {
      upd: startProgram(gl, vs, W_SIM_UPD), drop: startProgram(gl, vs, W_SIM_DROP), glass: src ? startProgram(gl, vs, W_GLASS) : null,
      live: startProgram(gl, vs, W_LIVE), text: want.text ? startProgram(gl, vs, W_DOMTEXT) : null,
    };
    this.ready = whenLinked(gl, Object.values(pend)).then(() => {
      if (this.gl !== gl || gl.isContextLost()) return false;
      this.P = {
        upd: finishProgram(gl, pend.upd), drop: finishProgram(gl, pend.drop), glass: finishProgram(gl, pend.glass),
        live: finishProgram(gl, pend.live), text: finishProgram(gl, pend.text),
      };
      this.setup(gl);
      return this.ok;
    });
  }

  /** The rest of the reference constructor, once the programs are linked. */
  private setup(gl: GL) {
    const src = this.src;
    if (!this.P.live || (src && !this.P.glass)) return;
    this.buf = fullTriangle(gl);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    // half-float render targets for the sim; without them the water is the press rings alone
    let fmt: { ifmt: number; type: number } | null = null;
    if (this.v2) {
      const g2 = gl as WebGL2RenderingContext;
      if (g2.getExtension("EXT_color_buffer_float") || g2.getExtension("EXT_color_buffer_half_float")) fmt = { ifmt: g2.RGBA16F, type: g2.HALF_FLOAT };
    } else {
      const hf = gl.getExtension("OES_texture_half_float");
      if (hf && (gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("WEBGL_color_buffer_float"))) {
        gl.getExtension("OES_texture_half_float_linear");
        fmt = { ifmt: gl.RGBA, type: hf.HALF_FLOAT_OES };
      }
    }
    this.fmt = this.P.upd && this.P.drop ? fmt : null;
    this.ok = true;
    if (src) {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        this.img = im;
        this.needBake = true;
      };
      im.src = src;
    }
  }

  /**
   * Another program, started later and linked off the main thread like the rest (an island adds what it needs once
   * the page is calm). With `vsSrc` it gets its own vertex shader, with attribute 1 named `a`. Null if it fails.
   */
  load(fs: string, vsSrc?: string): Promise<Program | null> {
    const gl = this.gl;
    if (!gl || !this.vs || gl.isContextLost()) return Promise.resolve(null);
    const vs = vsSrc ? startShader(gl, gl.VERTEX_SHADER, vsSrc) : this.vs,
      x = startProgram(gl, vs, fs, true, vsSrc ? [1, "a"] : [0, "p"]);
    return whenLinked(gl, [x]).then(() => {
      if (this.gl !== gl || gl.isContextLost()) return null;
      const P = finishProgram(gl, x);
      if (P) this.extra.push(P);
      return P;
    });
  }

  tex(w: number, h: number, ifmt: number, type: number, data?: TexImageSource): WebGLTexture {
    const gl = this.gl!,
      t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, gl.RGBA, type, null);
    return t;
  }

  fbo(t: WebGLTexture): WebGLFramebuffer | null {
    const gl = this.gl!,
      f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? f : null;
  }

  /** How open each spot of the section is (0 paper, 1 water), first row at the top; H = the section's height in px. */
  setMask(data: Uint8Array, w: number, h: number, H: number) {
    if (!this.ok) return;
    const gl = this.gl!;
    if (this.mask) gl.deleteTexture(this.mask);
    gl.activeTexture(gl.TEXTURE3);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.mask = this.tex(1, 1, gl.RGBA, gl.UNSIGNED_BYTE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    this.pageH = H;
    this.dirty = true;
  }

  /** Size the canvas and the sim to the host; the band is baked again after (the caller debounces). */
  resize() {
    if (!this.ok) return;
    const gl = this.gl!;
    this.css = [Math.max(1, this.cv.clientWidth), Math.max(1, this.cv.clientHeight)];
    this.dpr = Math.min(window.devicePixelRatio || 1, this.cap || WATER_CFG.dprCap);
    this.cv.width = Math.round(this.css[0] * this.dpr);
    this.cv.height = Math.round(this.css[1] * this.dpr);
    const S = this.S;
    S.tex.forEach((t) => gl.deleteTexture(t));
    S.fb.forEach((f) => f && gl.deleteFramebuffer(f));
    S.tex = [];
    S.fb = [];
    this.simOn = false;
    if (this.fmt) {
      S.w = Math.max(2, Math.ceil(this.css[0] / WATER_CFG.sim.scale));
      S.h = Math.max(2, Math.ceil(this.css[1] / WATER_CFG.sim.scale));
      for (let k = 0; k < 2; k++) {
        const t = this.tex(S.w, S.h, this.fmt.ifmt, this.fmt.type);
        S.tex.push(t);
        S.fb.push(this.fbo(t));
      }
      this.simOn = S.fb.every(Boolean);
      S.i = 0;
      if (this.simOn)
        S.fb.forEach((f) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f);
          gl.viewport(0, 0, S.w, S.h);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    this.needBake = true;
    this.dirty = true;
  }

  /** Bake: photo -> stretched, faint, fading in from the left -> ordered dither (16x16 Bayer, 3 levels) -> ribbed glass. */
  bake(bandOn: boolean) {
    this.needBake = false;
    if (!this.ok) return;
    const gl = this.gl!,
      B = WATER_CFG.bake;
    if (this.glassTex) {
      gl.deleteTexture(this.glassTex);
      this.glassTex = null;
    }
    if (this.glassFb) {
      gl.deleteFramebuffer(this.glassFb);
      this.glassFb = null;
    }
    if (!bandOn || !this.img || !this.P.glass) return;
    const bw = Math.round(this.bandW * this.dpr),
      bh = this.cv.height;
    if (bw < 2 || bh < 2) return;
    const c = document.createElement("canvas");
    c.width = bw;
    c.height = bh;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x) return;
    const im = this.img,
      sc = bh / im.naturalHeight;
    let dw = im.naturalWidth * sc * B.stretch;
    if (dw < bw) dw = bw;
    x.globalAlpha = B.alpha;
    x.drawImage(im, (bw - dw) / 2, 0, dw, bh);
    x.globalAlpha = 1;
    if (!this.diagonal && !this.aware) {
      x.globalCompositeOperation = "destination-in";
      const g = x.createLinearGradient(0, 0, bw, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(B.fadeIn, "rgba(0,0,0,1)");
      g.addColorStop(1, "rgba(0,0,0,1)");
      x.fillStyle = g;
      x.fillRect(0, 0, bw, bh);
      x.globalCompositeOperation = "source-over";
    }
    let id: ImageData;
    try {
      id = x.getImageData(0, 0, bw, bh);
    } catch {
      return;
    }
    const D = id.data,
      M = wBayer16(),
      cell = Math.max(1, Math.round(B.bayerCell * this.dpr)),
      L = B.levels - 1;
    for (let yy = 0; yy < bh; yy++) {
      const row = M[Math.floor(yy / cell) % 16];
      for (let xx = 0; xx < bw; xx++) {
        const o = (yy * bw + xx) * 4,
          a = D[o + 3];
        if (!a) continue;
        const th = (row[Math.floor(xx / cell) % 16] - 0.5) / L;
        for (let k = 0; k < 3; k++) {
          let v = D[o + k] / 255;
          v = Math.min(1, Math.max(0, (v - 0.5) * B.contrast + 0.5 + B.brightness));
          v = Math.floor((v + th) * L + 0.5) / L;
          D[o + k] = Math.round(Math.min(1, Math.max(0, v)) * 255);
        }
      }
    }
    x.putImageData(id, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const src = this.tex(bw, bh, 0, 0, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.glassTex = this.tex(bw, bh, gl.RGBA, gl.UNSIGNED_BYTE);
    this.glassFb = this.fbo(this.glassTex);
    if (this.glassFb) {
      const P = this.P.glass!;
      gl.useProgram(P.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.glassFb);
      gl.viewport(0, 0, bw, bh);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform1i(P.u.uImg, 0);
      gl.uniform2f(P.u.uSize, this.bandW, this.css[1]);
      gl.uniform1f(P.u.uAngle, B.glassAngle);
      gl.uniform1f(P.u.uRib, B.glassSize);
      gl.uniform1f(P.u.uSmooth, B.glassSmooth);
      gl.uniform1f(P.u.uFrost, B.frost);
      gl.uniform1f(P.u.uAmount, B.glassAmount);
      gl.uniform1f(P.u.uFoot, this.aware ? 0.0001 : this.diagonal ? 0.04 : B.bottomFade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.deleteTexture(src);
    this.dirty = true;
  }

  pass(P: Program, set: (u: Uniforms) => void) {
    const gl = this.gl!,
      S = this.S,
      dst = 1 - S.i;
    gl.useProgram(P.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb[dst]);
    gl.viewport(0, 0, S.w, S.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, S.tex[S.i]);
    gl.uniform1i(P.u.uS, 0);
    set(P.u);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    S.i = dst;
  }

  dropAt(cx: number, cy: number, radius: number, strength: number) {
    if (!this.ok) return;
    const r = this.cv.getBoundingClientRect(),
      k = this.css[0] / Math.max(1, r.width);
    this.drop((cx - r.left) * k, (cy - r.top) * k, radius, strength);
  }

  /** drop(x, y in CSS px from the canvas's top-left, radius px, strength, shape circle | {w, h, corner}) */
  drop(x: number, y: number, radius: number, strength: number, shape?: DropShape) {
    if (this.onDrop) this.onDrop(x, y, strength);
    this.lastDrop = performance.now();
    this.cleared = false;
    if (!this.simOn) return;
    const gl = this.gl!,
      H = this.css[1],
      A = this.css[0] / H;
    this.pass(this.P.drop!, (u) => {
      gl.uniform4f(u.uD, x / this.css[0], 1 - y / H, radius / H, strength);
      gl.uniform1f(u.uA, A);
      if (shape && shape.w) {
        gl.uniform1f(u.uShape, 1);
        gl.uniform3f(u.uRect, shape.w / 2 / H, shape.h / 2 / H, (shape.corner || 0) / H);
      } else {
        gl.uniform1f(u.uShape, 0);
        gl.uniform3f(u.uRect, 0, 0, 0);
      }
    });
  }

  ring(el: Element) {
    if (!this.ok) return;
    this.lastDrop = performance.now();
    this.cleared = false;
    if (this.rings.length >= WATER_CFG.rings.max) this.rings.shift();
    const b = el.getBoundingClientRect(),
      c = this.cv.getBoundingClientRect();
    this.rings.push({ x: b.left + b.width / 2 - c.left, y: b.top + b.height / 2 - c.top, hw: b.width / 2, hh: b.height / 2, age: 0 });
  }

  pointer(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    this.ptr.cx = e.clientX;
    this.ptr.cy = e.clientY;
    this.ptr.ct = performance.now();
    this.ptr.in = true;
  }

  leave() {
    this.ptr.in = false;
  }

  frame(dt: number, props: Props, colors: WaterColors, reduce: boolean) {
    if (!this.ok) return;
    const gl = this.gl!,
      C = WATER_CFG,
      pr = this.cv.getBoundingClientRect(),
      lw = this.cv.clientWidth,
      lh = this.cv.clientHeight;
    if (Math.abs(lw - this.css[0]) > 1 || Math.abs(lh - this.css[1]) > 1) {
      if (!this.rsT)
        this.rsT = setTimeout(() => {
          this.rsT = 0;
          this.resize();
        }, 200);
    }
    const bandOn = this.bandEnabled;
    if (this.needBake) this.bake(bandOn);
    if (reduce && !this.dirty) return; // reduced motion: one still frame, no sim
    const P = (k: keyof Props) => (typeof props[k] === "number" ? props[k] : null);
    // pointer -> drops along its smoothed path
    const p = this.ptr,
      inside = !!p.in && p.cx >= pr.left && p.cx <= pr.right && p.cy >= pr.top && p.cy <= pr.bottom && (!this.gate || this.gate(p.cx, p.cy));
    const ks = lw / Math.max(1, pr.width),
      lx = (p.cx - pr.left) * ks,
      ly = (p.cy - pr.top) * ks;
    if (!reduce && this.simOn) {
      if (p.sx == null || p.sy == null || !inside) {
        p.sx = lx;
        p.sy = ly;
        p.dx = lx;
        p.dy = ly;
      }
      const k = 1 - Math.exp(-C.pointer.follow * dt),
        ox = p.sx,
        oy = p.sy;
      p.sx += (lx - p.sx) * k;
      p.sy += (ly - p.sy) * k;
      const sp = Math.hypot(p.sx - ox, p.sy - oy) / Math.max(dt, 1e-3),
        sc = Math.min(1, sp / C.pointer.speedFull);
      if (inside && sc >= C.pointer.minScale) {
        let n = 0,
          dd = Math.hypot(p.sx - p.dx, p.sy - p.dy);
        while (dd >= C.pointer.spacing && n < C.pointer.maxPerFrame) {
          const f = C.pointer.spacing / dd;
          p.dx += (p.sx - p.dx) * f;
          p.dy += (p.sy - p.dy) * f;
          this.drop(p.dx, p.dy, C.pointer.radius, C.pointer.strength * sc);
          dd = Math.hypot(p.sx - p.dx, p.sy - p.dy);
          n++;
        }
      } else {
        p.dx = p.sx;
        p.dy = p.sy;
      }
      const S = this.S;
      S.acc += Math.min(dt, 0.1);
      if (performance.now() - this.lastDrop > C.settle * 1000) S.acc = 0; // settled: no stepping
      const sp2 = P("waterSpeed") ?? C.sim.speed,
        dm = P("waterDamping") ?? C.sim.damping;
      while (S.acc >= C.sim.step) {
        S.acc -= C.sim.step;
        this.pass(this.P.upd!, (u) => {
          gl.uniform2f(u.uT, 1 / S.w, 1 / S.h);
          gl.uniform1f(u.uSpeed, sp2);
          gl.uniform1f(u.uDamp, dm);
          gl.uniform1f(u.uDecay, C.sim.decay);
          gl.uniform1f(u.uSponge, C.sim.spongeTexels);
          gl.uniform1f(u.uSpongeMin, C.sim.spongeMin);
        });
      }
    }
    // band motion: lens drift, sweep cycle, cursor bulge, flow clock
    const B = C.band;
    if (!reduce) {
      this.t += dt * B.flowRate;
      this.lensPhase = (this.lensPhase + (dt * B.lensDrift) / B.pitch) % 1;
      this.sweepT = (this.sweepT + dt) % (B.sweepRun + B.sweepRest);
      const tgt = inside ? 1 : 0;
      p.cs += (tgt - p.cs) * (tgt ? B.cursorFollow : B.cursorFade * dt * 3);
      p.bx = p.bx == null ? lx : p.bx + (lx - p.bx) * B.cursorFollow;
      p.by = p.by == null ? ly : p.by + (ly - p.by) * B.cursorFollow;
      this.rings.forEach((r) => {
        r.age += dt;
      });
      this.rings = this.rings.filter((r) => r.age < C.rings.life);
    }
    const sweepU = this.sweepT < B.sweepRun ? -0.3 + (1.6 * this.sweepT) / B.sweepRun : 9;
    const sweep = reduce ? 0 : Math.exp(-Math.pow((0.5 - sweepU) / B.sweepWidth, 2)); // the band crossing its middle
    // settle: a while after the last drop the sim is cleared and stepping stops; with nothing else moving
    // (no band, rings, reveal or layout change) nothing is drawn either, so the GPU goes idle
    const active = performance.now() - this.lastDrop < C.settle * 1000;
    if (!active && !this.cleared) {
      this.cleared = true;
      this.dirty = true;
      if (this.simOn)
        this.S.fb.forEach((f) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f);
          gl.viewport(0, 0, this.S.w, this.S.h);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        });
    }
    const pre = this.pre ? this.pre() : false;
    if (!(this.dirty || active || pre || this.rings.length || this.rev || (bandOn && this.glassTex && !reduce))) return;
    // draw
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.noLive) {
      if (this.post) this.post(gl, props, colors, reduce);
      this.dirty = false;
      return;
    }
    if (this.under) this.under(gl, props, reduce);
    const L = this.P.live!,
      u = L.u;
    gl.useProgram(L.p);
    this.setSurf(u, props, reduce);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.glassTex);
    gl.uniform1i(u.uGlass, 1);
    gl.uniform1f(u.uShadeK, P("waterShade") ?? C.shade.k);
    gl.uniform1f(u.uShadeMax, C.shade.max);
    gl.uniform3fv(u.uTint, colors.tint);
    const a = (C.bake.glassAngle * Math.PI) / 180;
    gl.uniform1f(u.uBandOn, bandOn && this.glassTex ? 1 : 0);
    gl.uniform1f(u.uBandW, this.bandW);
    gl.uniform1f(u.uBandA, (P("bandOpacity") ?? B.opacity) * this.bandK);
    gl.uniform1f(u.uT, this.t);
    gl.uniform1f(u.uLensPhase, this.lensPhase);
    gl.uniform1f(u.uPitch, B.pitch);
    gl.uniform1f(u.uLensSmooth, B.lensSmooth);
    gl.uniform1f(u.uLensAmt, P("bandLens") ?? B.lensAmount);
    gl.uniform2f(u.uLensDir, Math.cos(a), Math.sin(a));
    gl.uniform1f(u.uSweep, sweep);
    gl.uniform1f(u.uSweepGain, P("bandSweep") ?? B.sweepGain);
    gl.uniform3f(u.uCur, p.bx || 0, this.css[1] - (p.by || 0), reduce ? 0 : p.cs);
    gl.uniform1f(u.uCurR, B.cursorR);
    gl.uniform1f(u.uCurGain, P("bandCursor") ?? B.cursorGain);
    gl.uniform1f(u.uFlowAmt, P("bandFlow") ?? B.flowAmount);
    gl.uniform1f(u.uFlowScale, B.flowScale);
    gl.uniform1f(u.uRefract, B.refract);
    gl.uniform1f(u.uChroma, P("bandChroma") ?? B.chroma);
    gl.uniform1f(u.uBandMode, this.aware ? 2 : this.diagonal ? 1 : 0);
    if (this.aware && this.mask) {
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.mask);
      gl.uniform1i(u.uMask, 3);
      gl.uniform2f(u.uPage, this.scr || 0, this.pageH);
    }
    gl.uniform1f(u.uBandHalf, this.bandHalf || 1);
    gl.uniform3fv(u.uPal0, colors.pal[0]);
    gl.uniform3fv(u.uPal1, colors.pal[1]);
    gl.uniform3fv(u.uPal2, colors.pal[2]);
    const rv = this.rev;
    gl.uniform4f(u.uRev, rv ? rv.x : 0, rv ? this.css[1] - rv.y : 0, rv ? rv.r : -1, rv ? rv.f : 1);
    gl.uniform1f(u.uRevWob, rv ? rv.w : 0);
    gl.uniform3fv(u.uPaper, rv && rv.paper ? rv.paper : ([1, 1, 1] as Rgb));
    if (this.under) {
      // over the wash: the live output is premultiplied, so composite it as the browser did over the wash canvas
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    if (this.post) this.post(gl, props, colors, reduce);
    this.dirty = false;
  }

  /** The shared surface's uniforms (sim on unit 0, gain, slope step, press rings) for any program that includes W_SURF. */
  setSurf(u: Uniforms, props: Props, reduce: boolean) {
    const gl = this.gl!,
      C = WATER_CFG,
      P = (k: keyof Props) => (typeof props[k] === "number" ? props[k] : null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.simOn ? this.S.tex[this.S.i] : null);
    gl.uniform1i(u.uSim, 0);
    gl.uniform2f(u.uCss, this.css[0], this.css[1]);
    gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform1f(u.uSimOn, this.simOn && !reduce && !this.cleared ? 1 : 0);
    gl.uniform1f(u.uGain, P("waterGain") ?? C.sim.gain);
    gl.uniform1f(u.uE, C.shade.e);
    gl.uniform1f(u.uDiv, C.shade.div);
    const R = new Float32Array(32),
      Ag = new Float32Array(8);
    this.rings.forEach((r, i) => {
      R.set([r.x, this.css[1] - r.y, r.hw, r.hh], i * 4);
      Ag[i] = r.age;
    });
    gl.uniform4fv(u.uRing, R);
    gl.uniform1fv(u.uRingAge, Ag);
    gl.uniform1f(u.uRingN, reduce ? 0 : this.rings.length);
    gl.uniform1f(u.uRSpeed, C.rings.speed);
    gl.uniform1f(u.uRWl, C.rings.wavelength);
    gl.uniform1f(u.uRH, C.rings.height);
    gl.uniform1f(u.uRLife, C.rings.life);
    gl.uniform1f(u.uRTrail, C.rings.trail);
    gl.uniform1f(u.uRTrailS, C.rings.trailStrength);
  }

  dispose() {
    this.cv.removeEventListener("webglcontextlost", this.onCtxLost);
    if (this.rsT) clearTimeout(this.rsT);
    if (this.img) this.img.onload = null;
    const gl = this.gl;
    if (!gl) return;
    this.S.tex.forEach((t) => gl.deleteTexture(t));
    this.S.fb.forEach((f) => f && gl.deleteFramebuffer(f));
    if (this.glassTex) gl.deleteTexture(this.glassTex);
    if (this.glassFb) gl.deleteFramebuffer(this.glassFb);
    if (this.mask) gl.deleteTexture(this.mask);
    Object.values(this.P).forEach((P) => P && gl.deleteProgram(P.p));
    this.extra.forEach((P) => gl.deleteProgram(P.p));
    this.extra = [];
    if (this.buf) gl.deleteBuffer(this.buf);
    loseContext(gl);
    this.gl = null;
    this.ok = false;
  }
}
