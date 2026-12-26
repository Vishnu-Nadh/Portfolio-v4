// Small raw-WebGL helpers shared by the fields (reference: the sh/prog closures in each constructor, glTexture, wHex,
// wBayer16). No three.js.

export type GL = WebGLRenderingContext | WebGL2RenderingContext;
export type Uniforms = Record<string, WebGLUniformLocation | null>;
export type Program = { p: WebGLProgram; u: Uniforms };

/** Full-screen triangle, attribute 0 = `p` (reference: [-1,-1, 3,-1, -1,3]). */
const TRI = new Float32Array([-1, -1, 3, -1, -1, 3]);

/** Started, not yet checked: compiling and linking run off the main thread until its status is first read. */
type Pending = { p: WebGLProgram; vs: WebGLShader | null; fs: WebGLShader | null; warn: boolean };

/** KHR_parallel_shader_compile, enabled before any compile so status can be polled instead of waited on. */
function parallel(gl: GL): KHR_parallel_shader_compile | null {
  return gl.getExtension("KHR_parallel_shader_compile");
}

/** Start a shader compile without reading its status (that read would block until it is done). */
export function startShader(gl: GL, type: number, src: string): WebGLShader | null {
  parallel(gl);
  const x = gl.createShader(type);
  if (!x) return null;
  gl.shaderSource(x, src);
  gl.compileShader(x);
  return x;
}

/**
 * Start linking a program against a shared vertex shader, with `p` bound to attribute 0. `attr` binds another
 * location and name instead (the What I do pictures' quad: attribute 1, `a`).
 */
export function startProgram(gl: GL, vs: WebGLShader | null, fsSrc: string, warn = true, attr: [number, string] = [0, "p"]): Pending | null {
  const fs = startShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.bindAttribLocation(p, attr[0], attr[1]);
  gl.linkProgram(p);
  return { p, vs, fs, warn };
}

/**
 * Resolves once every started program has finished compiling and linking (polled through KHR_parallel_shader_compile,
 * so the main thread is never held while the GPU process compiles). Without the extension it resolves at once and
 * the first status read waits, as before.
 */
export function whenLinked(gl: GL, pending: (Pending | null)[]): Promise<void> {
  const ext = parallel(gl),
    list = pending.filter((x): x is Pending => !!x);
  if (!ext || !list.length) return Promise.resolve();
  return new Promise((res) => {
    const poll = () => {
      if (gl.isContextLost() || list.every((x) => gl.getProgramParameter(x.p, ext.COMPLETION_STATUS_KHR))) res();
      else setTimeout(poll, 16);
    };
    poll();
  });
}

/**
 * Check a started program; every active uniform is looked up by name, array names without their `[0]` (reference
 * `prog`). Unknown names read as null, as the reference's Proxy. A failed shader logs its info log (reference `sh`).
 */
export function finishProgram(gl: GL, x: Pending | null): Program | null {
  if (!x) return null;
  const { p } = x;
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    if (x.warn)
      [x.vs, x.fs].forEach((sh) => {
        if (sh && !gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh));
      });
    gl.deleteProgram(p);
    return null;
  }
  const found: Uniforms = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(p, i);
    if (a) found[a.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, a.name);
  }
  const u = new Proxy(found, { get: (o, k: string) => (k in o ? o[k] : null) });
  return { p, u };
}

/** Bind the full-screen triangle to attribute 0; returns the buffer. */
export function fullTriangle(gl: GL): WebGLBuffer | null {
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, TRI, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return buf;
}

/** A texture from an image or canvas: linear, clamped, no mips, top row first; premultiplied when asked (reference glTexture). */
export function glTexture(gl: GL, unit: number, src: TexImageSource, premult: boolean): WebGLTexture | null {
  let t: WebGLTexture | null = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!premult);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  } catch {
    gl.deleteTexture(t);
    t = null;
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  return t;
}

/** Drop the context now instead of waiting for GC (counts against the browser's live-context limit). */
export function loseContext(gl: GL) {
  const lc = gl.getExtension("WEBGL_lose_context");
  if (lc) lc.loseContext();
}

/** 16x16 ordered-dither matrix, thresholds in (0,1) (reference wBayer16). */
export function wBayer16(): number[][] {
  let m = [[0]];
  for (let s = 1; s < 16; s *= 2) {
    const n: number[][] = [];
    for (let y = 0; y < s * 2; y++) {
      n.push([]);
      for (let x = 0; x < s * 2; x++) {
        const b = m[y % s][x % s] * 4;
        n[y].push(b + [[0, 2], [3, 1]][y < s ? 0 : 1][x < s ? 0 : 1]);
      }
    }
    m = n;
  }
  return m.map((r) => r.map((v) => (v + 0.5) / 256));
}

/** A fresh canvas for one field's lifetime (a canvas whose context was lost cannot get a new one). */
export function makeCanvas(attrs: Record<string, string>, className?: string): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  if (className) cv.className = className;
  cv.setAttribute("aria-hidden", "true");
  for (const k in attrs) cv.setAttribute(k, attrs[k]);
  return cv;
}
