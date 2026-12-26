import { finishProgram, startProgram, startShader, whenLinked, type GL, type Program } from "../core/gl";
import { VN_FS, VN_VS } from "./shader";

// The hero wash (reference initGL/renderGL: the two teal blooms, slow fbm drift, fine grain), drawn as the first layer
// of the hero water's canvas. The guide folds it into that context so the hero is one WebGL context, not two; the
// shader and its uniforms are the reference's. It relies on the water's full-screen triangle on attribute 0.

export class WashLayer {
  private main: Program | null = null;
  /** Resolves once the program is linked (compiled off the main thread): true when it can draw. */
  ready: Promise<boolean>;

  constructor(gl: GL) {
    const pend = startProgram(gl, startShader(gl, gl.VERTEX_SHADER, VN_VS), VN_FS);
    this.ready = whenLinked(gl, [pend]).then(() => {
      this.main = gl.isContextLost() ? null : finishProgram(gl, pend);
      return !!this.main;
    });
  }

  get ok() {
    return !!this.main;
  }

  /**
   * Opaque draw over the whole bound target (w x h device px). time: the wash clock; intro: the hero entry (1 = full);
   * fade and zoom: the full stop's opening (1, 1 at rest). Every uniform is set on every draw (an unset one reads 0).
   */
  draw(gl: GL, w: number, h: number, cssH: number, time: number, intro: number, fade = 1, zoom = 1) {
    const m = this.main;
    if (!m) return;
    gl.disable(gl.BLEND);
    gl.useProgram(m.p);
    gl.uniform2f(m.u.uRes, w, h);
    gl.uniform1f(m.u.uTime, time);
    gl.uniform1f(m.u.uIntro, intro);
    gl.uniform1f(m.u.uFade, fade);
    gl.uniform1f(m.u.uZoom, zoom);
    gl.uniform1f(m.u.uTide, Math.min(80, Math.max(40, window.innerHeight * 0.07)) * (h / (cssH || h)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(gl: GL) {
    if (this.main) gl.deleteProgram(this.main.p);
    this.main = null;
  }
}
