import { PROPS } from "@/config";
import { ORDER, type MotionEngine } from "@/motion/engine";
import { gradColors, type GradientField } from "./GradientField";

// Port of the reference's initGrad + renderGrad for the page gradients (About, the Contact band): one frame callback
// and one IntersectionObserver for the live fields. The menu sheet's gradient is driven by the menu itself.

class GradHub {
  private m: MotionEngine;
  private GF: GradientField[] = [];
  private cols: number[][] = [];
  private io: IntersectionObserver | null = null;
  private unsub: (() => void) | null = null;

  constructor(m: MotionEngine) {
    this.m = m;
  }

  add(f: GradientField) {
    if (!this.GF.length) {
      this.cols = gradColors();
      this.io = new IntersectionObserver((es) =>
        es.forEach((e) => {
          const f = this.GF.find((g) => g.cv === e.target);
          if (f) {
            f.vis = e.isIntersecting;
            f.dirty = true;
          }
        }),
      );
      this.unsub = this.m.add((dt) => {
        if (document.hidden) return;
        // still (no drift, redrawn only when resized) under reduced motion or once the page is at rest (guide: 0 draws
        // when nothing moves)
        const still = this.m.reduce || this.m.idle();
        this.GF.forEach((g) => {
          if (g.vis) g.frame(dt, PROPS, this.cols, still);
        });
      }, ORDER.grad);
    }
    f.vis = false;
    this.GF.push(f);
    this.io!.observe(f.cv);
  }

  remove(f: GradientField) {
    this.io?.unobserve(f.cv);
    this.GF = this.GF.filter((g) => g !== f);
    if (!this.GF.length) {
      this.io?.disconnect();
      this.io = null;
      if (this.unsub) this.unsub();
      this.unsub = null;
    }
  }
}

const hubs = new WeakMap<MotionEngine, GradHub>();
export function gradHub(m: MotionEngine): GradHub {
  let h = hubs.get(m);
  if (!h) hubs.set(m, (h = new GradHub(m)));
  return h;
}
