// GENERATED VERBATIM from reference/Motion-v3.dc.html lines 1214-1252 (only `export` added). Do not edit or retune.

export const G_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uDpr, uTime, uScale, uWarp, uCoral, uGrain, uShore, uShoreTop, uShoreAmp, uTilt;
uniform vec3 uC0, uC1, uC2, uC3, uC4; uniform vec4 uRev; uniform float uRevAmp, uRevT;
float h(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; mat2 r = mat2(0.8, -0.6, 0.6, 0.8); for (int i = 0; i < 3; i++){ s += a * n(p); p = r * p * 1.9 + 3.7; a *= 0.42; } return s / 0.79; }
void main(){
  vec2 px = gl_FragCoord.xy / uDpr, css = uRes / uDpr; float t = uTime;
  vec2 p = px / max(css.y, 480.0) * uScale;
  // two rounds of domain warping: soft currents that fold the colours into each other
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.05)), fbm(p + vec2(5.2, 1.3) - t * 0.04));
  vec2 r = vec2(fbm(p + 3.0 * q * uWarp + vec2(1.7, 9.2) + t * 0.03), fbm(p + 3.0 * q * uWarp + vec2(8.3, 2.8) - t * 0.025));
  float f = fbm(p + 3.0 * r * uWarp);
  vec3 col = mix(uC0, uC1, smoothstep(0.2, 0.7, f));                       // forest into deep teal
  col = mix(col, uC2, smoothstep(0.4, 0.9, f * (0.6 + 0.8 * q.x)));        // teal currents
  col = mix(col, uC3, smoothstep(0.6, 1.0, r.x) * 0.35);                    // a lighter glint along the folds
  col = mix(col, uC4, smoothstep(0.7, 1.0, q.y * r.y * 1.6) * uCoral);        // the coral, barely
  col += (h(gl_FragCoord.xy + fract(t)) - 0.5) * uGrain;                       // grain: no banding
  float a = 1.0;
  if (uShore > 0.5){
    // torn shoreline: a long, slow swell with fine ragged teeth, tilted 2 degrees (lower on the left)
    float yTop = css.y - px.y;
    float e = uShoreTop + (px.x - css.x * 0.5) * -tan(radians(uTilt))
            + (fbm(vec2(px.x * 0.006, 1.3)) - 0.5) * uShoreAmp * 2.0 + (n(vec2(px.x * 0.06, 7.1)) - 0.5) * uShoreAmp * 0.35;
    a = smoothstep(e - 0.8, e + 0.8, yTop);
  }
  if (uRev.z > -0.5){
    // menu reveal: a feathered circle from the Menu button whose rim carries travelling ripples and a slow wobble
    vec2 dv = px - uRev.xy; float dd = length(dv), an = atan(dv.y, dv.x);
    float w = uRevAmp * (0.5 * sin(dd * 0.045 - uRevT * 7.0) + 0.3 * sin(an * 3.0 + uRevT * 2.1) + 0.2 * sin(an * 5.0 - uRevT * 3.3 + dd * 0.01));
    a *= 1.0 - smoothstep(uRev.z - uRev.w, uRev.z, dd - w);
  }
  gl_FragColor = vec4(col * a, a);
}`;
