import { GRAD_CFG, type Props } from "@/config";
import { wHex } from "@/lib/color";
import { finishProgram, fullTriangle, loseContext, startProgram, startShader, whenLinked, type GL } from "../core/gl";
import { G_FS } from "./shader";

// Port of the reference's GradientField: a slow, domain-warped gradient in the brand's deep greens and teals with a
// whisper of coral, dithered by fine grain. Used by About, the Contact band and the menu sheet (whose reveal circle
// it draws with a rippled rim, from `rev`).

export type MenuRim = { x: number; y: number; r: number; f: number; amp: number; t: number };

const OPTS: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
const UNIFORMS = ["uRes", "uDpr", "uTime", "uScale", "uWarp", "uCoral", "uGrain", "uShore", "uShoreTop", "uShoreAmp", "uTilt", "uC0", "uC1", "uC2", "uC3", "uC4", "uRev", "uRevAmp", "uRevT"];

export class GradientField {
  cv: HTMLCanvasElement;
  shore: boolean;
  ok = false;
  vis = true;
  dirty = true;
  t = Math.random() * 40;
  rev: MenuRim | null = null;
  gl: GL | null = null;
  private p: WebGLProgram | null = null;
  private buf: WebGLBuffer | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private key = "";
  onLost: (() => void) | null = null;
  /** Resolves once the program is linked: true when the field can draw. */
  ready: Promise<boolean> = Promise.resolve(false);
  private onCtxLost = (e: Event) => {
    e.preventDefault();
    this.ok = false;
    this.cv.style.display = "none";
    if (this.onLost) this.onLost();
  };

  constructor(canvas: HTMLCanvasElement, shore: boolean) {
    this.cv = canvas;
    this.shore = !!shore;
    let gl: GL | null = null;
    try {
      gl = canvas.getContext("webgl", OPTS) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl) return;
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", this.onCtxLost);
    // compiled off the main thread; usable (ok) once `ready` resolves true
    const pend = startProgram(gl, startShader(gl, gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }"), G_FS, false);
    this.ready = whenLinked(gl, [pend]).then(() => {
      if (this.gl !== gl || gl.isContextLost()) return false;
      const P = finishProgram(gl, pend);
      if (!P) return false;
      const p = P.p;
      this.p = p;
      gl.useProgram(p);
      this.buf = fullTriangle(gl);
      UNIFORMS.forEach((k) => {
        this.u[k] = gl.getUniformLocation(p, k);
      });
      this.ok = true;
      return true;
    });
  }

  frame(dt: number, props: Props, cols: number[][], reduce: boolean) {
    if (!this.ok) return;
    const gl = this.gl!,
      C = GRAD_CFG,
      P = (k: keyof Props) => (typeof props[k] === "number" ? props[k] : null);
    const r = this.cv.getBoundingClientRect(),
      dpr = Math.min(window.devicePixelRatio || 1, C.dprCap),
      w = Math.max(1, Math.round(r.width * dpr)),
      hh = Math.max(1, Math.round(r.height * dpr));
    if (this.cv.width !== w || this.cv.height !== hh) {
      this.cv.width = w;
      this.cv.height = hh;
      this.dirty = true;
    }
    const key = [P("gradSpeed"), P("gradScale"), P("gradWarp"), P("gradCoral"), P("gradGrain")].join();
    if (key !== this.key) {
      this.key = key;
      this.dirty = true;
    }
    if (reduce && !this.dirty) return;
    if (!reduce) this.t += dt * (P("gradSpeed") ?? C.speed);
    gl.viewport(0, 0, w, hh);
    const u = this.u;
    gl.uniform2f(u.uRes, w, hh);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uTime, this.t);
    gl.uniform1f(u.uScale, P("gradScale") ?? C.scale);
    gl.uniform1f(u.uWarp, P("gradWarp") ?? C.warp);
    gl.uniform1f(u.uCoral, P("gradCoral") ?? C.coral);
    gl.uniform1f(u.uGrain, P("gradGrain") ?? C.grain);
    gl.uniform1f(u.uShore, this.shore ? 1 : 0);
    // Verbatim from the reference, including its quirk: there, the uShoreAmp and uTilt calls sit after a `//` comment on
    // this line, so they never run and both stay 0. Shore mode is unused (Contact uses data-grad="band"), so it never shows.
    gl.uniform1f(u.uShoreTop, 60 + C.shoreAmp * 0.4);
    (["uC0", "uC1", "uC2", "uC3", "uC4"] as const).forEach((k, i) => gl.uniform3fv(u[k], cols[i]));
    const rv = this.rev;
    gl.uniform4f(u.uRev, rv ? rv.x : 0, rv ? r.height - rv.y : 0, rv ? rv.r : -1, rv ? rv.f : 1);
    gl.uniform1f(u.uRevAmp, rv ? rv.amp : 0);
    gl.uniform1f(u.uRevT, rv ? rv.t : 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.dirty = false;
  }

  dispose() {
    this.cv.removeEventListener("webglcontextlost", this.onCtxLost);
    const gl = this.gl;
    if (!gl) return;
    if (this.p) gl.deleteProgram(this.p);
    if (this.buf) gl.deleteBuffer(this.buf);
    loseContext(gl);
    this.gl = null;
    this.ok = false;
  }
}

/** The gradient's five colours from the tokens (reference initGrad's gCol). */
export function gradColors(): number[][] {
  const cs = getComputedStyle(document.documentElement);
  const hex = (n: string, d: string) => wHexOr(cs.getPropertyValue(n), d);
  return [hex("--grad-1", "#142E2A"), hex("--grad-2", "#0A4A50"), hex("--grad-3", "#0F6F74"), hex("--grad-4", "#2E8A87"), hex("--grad-5", "#E08A73")];
}
function wHexOr(v: string, d: string): number[] {
  return wHex(v) || wHex(d)!;
}
