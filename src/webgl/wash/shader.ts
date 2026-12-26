// GENERATED VERBATIM from reference/Motion-v3.dc.html lines 733-776 (only `export` added). Do not edit or retune.
// One change, by docs/motion-update.md 2.1: uFade and uZoom thin out and enlarge the wash as the hero's full stop opens
// (the Motion draft does this to its own wash canvas with CSS opacity and scale). Both must be set on every draw.

const VN_PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
export const VN_VS = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
export const VN_FS = VN_PREC + `
uniform vec2 uRes;
uniform float uTime, uIntro, uTide, uFade, uZoom;
const vec3 BG = vec3(0.996, 0.996, 0.984);   // #FEFEFB, the What I do paper
const vec3 TEAL = vec3(0.059, 0.435, 0.455);
const vec3 DEEP = vec3(0.039, 0.290, 0.314);
const vec3 FOREST = vec3(0.078, 0.180, 0.165);
float asp, S;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
float blob(vec2 q, vec2 c, float r){ vec2 d = (q - c) * vec2(asp, 1.0); r *= S * min(asp, 1.0); return exp(-dot(d, d) * 0.693 / (r * r)); }
vec3 wash(vec2 uv){
  float t = uTime * 0.035;
  vec2 p = vec2(uv.x * asp, uv.y) / S;
  vec2 w = vec2(fbm(p * 1.4 + vec2(t, -t)), fbm(p * 1.4 + vec2(4.7 - t, 2.3 + t)));
  float n1 = fbm(p * 2.2 + w * 1.6 + vec2(0.0, t));
  float n2 = fbm(p * 2.6 - w * 1.4 + vec2(8.0, -t));
  float g = (fbm(p * 38.0 + w * 6.0) - 0.5) * 0.07;
  float gi = 0.45 + 0.55 * uIntro, ai = smoothstep(0.0, 0.25, uIntro);
  float fA = blob(uv, vec2(1.02, 1.04), 0.30) + blob(uv, vec2(0.8, 1.1), 0.13) + blob(uv, vec2(0.6, 1.08), 0.10);
  // portrait screens: blooms are sized by width (in blob) and the lower one is tucked into its corner,
  // so the description above it stays on clean paper
  float fB = asp < 1.0 ? blob(uv, vec2(-0.06, -0.06), 0.18)
                       : blob(uv, vec2(-0.03, -0.05), 0.25) + blob(uv, vec2(0.17, -0.1), 0.11);
  float f = fA + fB, wB = fB / (f + 0.0001);
  float d = f * gi + ((n1 - 0.5) * 0.32 + g) * smoothstep(0.0, 0.08, f);
  vec3 A1 = mix(mix(TEAL, DEEP, 0.15), mix(DEEP, FOREST, 0.3), wB);
  vec3 A2 = mix(DEEP, FOREST, 0.45 + 0.35 * wB);
  vec3 grad = mix(mix(BG, A1, 0.3), A1, smoothstep(0.04, 0.2, d + (n2 - 0.5) * 0.15));
  grad = mix(grad, A2, smoothstep(0.18, 0.6, d + (n2 - 0.5) * 0.25));
  grad = mix(grad, FOREST * 0.8, smoothstep(0.5, 1.15, d) * 0.5);
  return mix(BG, grad, smoothstep(0.03, 0.42, d) * ai);
}
void main(){
  vec2 uv0 = gl_FragCoord.xy / uRes;
  asp = uRes.x / uRes.y; S = asp < 1.0 ? 0.8 : 1.0;
  vec3 col = mix(BG, wash((uv0 - 0.5) / uZoom + 0.5), uFade);
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0 * 2.0;
  gl_FragColor = vec4(col, 1.0);
}`;
