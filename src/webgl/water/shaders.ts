// GENERATED VERBATIM from reference/Motion-v3.dc.html lines 798-1017 (only `export` added). Do not edit or retune.
// That covers the canvas's programs (reference/Hero-v2.dc.html lines 546-705, W_LIVE since given the About band mode)
// and the Motion draft's own (W_PANEL_VS, W_PANEL_FS, W_PORT_FS, W_SHADE_FS, W_FLAT_VS, W_WAY, W_TRAIL); the draft
// drops W_WORKS.

export const W_VS = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const W_PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';

// Heightfield update: R = height, G = velocity. A sponge at the borders soaks up waves instead of bouncing them.
export const W_SIM_UPD = W_PREC + `varying vec2 vUv; uniform sampler2D uS; uniform vec2 uT; uniform float uSpeed, uDamp, uDecay, uSponge, uSpongeMin;
void main(){
  vec4 c = texture2D(uS, vUv); float h = c.r, v = c.g;
  float avg = 0.25 * (texture2D(uS, vUv + vec2(uT.x, 0.0)).r + texture2D(uS, vUv - vec2(uT.x, 0.0)).r
                    + texture2D(uS, vUv + vec2(0.0, uT.y)).r + texture2D(uS, vUv - vec2(0.0, uT.y)).r);
  v += (avg - h) * 2.0 * uSpeed;
  float e = min(min(vUv.x, 1.0 - vUv.x) / uT.x, min(vUv.y, 1.0 - vUv.y) / uT.y);   // distance to the edge, in texels
  v *= uDamp * mix(uSpongeMin, 1.0, smoothstep(0.0, 1.0, e / uSponge));
  h += v; h *= uDecay;
  gl_FragColor = vec4(h, v, 0.0, 1.0);
}`;
// One drop: a cosine bump, circle or rounded rect, aspect-corrected (radius and sizes in height-uv units).
export const W_SIM_DROP = W_PREC + `varying vec2 vUv; uniform sampler2D uS; uniform vec4 uD; uniform vec3 uRect; uniform float uShape, uA;
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec4 c = texture2D(uS, vUv); vec2 d = (vUv - uD.xy) * vec2(uA, 1.0);
  float drop = uShape < 0.5 ? max(0.0, 1.0 - length(d) / uD.z) : 1.0 - smoothstep(-uD.z, uD.z, sdRR(d, uRect.xy, uRect.z));
  c.r += (0.5 - cos(drop * 3.14159265) * 0.5) * uD.w;
  gl_FragColor = c;
}`;

// Ribbed-glass prepass (once per bake): every pixel averages 6x6 refracted samples of the dithered image through
// a field of slanted glass ribs with a little frost, and fades out over the band's foot.
export const W_GLASS = W_PREC + `varying vec2 vUv; uniform sampler2D uImg; uniform vec2 uSize; uniform float uAngle, uRib, uSmooth, uFrost, uAmount, uFoot;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float lensHeight(vec2 p){
  float a = radians(uAngle); vec2 pos = mat2(cos(a), sin(a), -sin(a), cos(a)) * p / uRib;
  vec2 g = fract(pos) * 2.0 - 1.0;
  float h = pow(sin((g.x * 0.5 + 0.5) * 3.14159265), 0.7);
  h *= pow(h, uSmooth);
  return h + (vn3(vec3(p * 0.5, 0.0)) - 0.5) * uFrost;
}
vec3 lensNormal(vec2 p){ float h = lensHeight(p), hx = lensHeight(p + vec2(0.125, 0.0)), hy = lensHeight(p + vec2(0.0, 0.125));
  return normalize(vec3(h - hx, h - hy, 0.0125)); }
void main(){
  vec2 p = vUv * uSize; vec4 acc = vec4(0.0);
  for (int j = 0; j < 6; j++) for (int i = 0; i < 6; i++){
    vec2 sp = p + (vec2(float(i), float(j)) + 0.5) / 6.0 - 0.5;
    vec3 ray = refract(vec3(0.0, 0.0, -1.0), lensNormal(sp), 1.333);
    vec4 c = texture2D(uImg, clamp((sp + ray.xy * uAmount) / uSize, 0.0, 1.0)); acc += vec4(c.rgb * c.a, c.a);   // premultiplied average
  }
  acc /= 36.0;
  gl_FragColor = acc * smoothstep(0.0, uFoot, vUv.y);
}`;

// Shared water surface (one chunk for every program that reads the sim): height = sim x gain + press rings;
// slope over +/-uE css px. Used by the live pass, the hero text and the What I do pictures.
export const W_SURF = `uniform sampler2D uSim; uniform vec2 uCss; uniform float uDpr, uSimOn, uGain, uE, uDiv;
uniform vec4 uRing[8]; uniform float uRingAge[8]; uniform float uRingN, uRSpeed, uRWl, uRH, uRLife, uRTrail, uRTrailS;
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float packet(float x, float wl){ float k = x / (wl * 0.55); return sin(x / wl * 6.2831853) * exp(-k * k); }
// press rings: a wave packet leaves the element's outline and rounds into a circle as it travels
float rings(vec2 p){
  float s = 0.0;
  for (int i = 0; i < 8; i++){
    if (float(i) >= uRingN) break;
    vec4 R = uRing[i]; float age = uRingAge[i]; vec2 d = p - R.xy;
    float travel = age * uRSpeed + 6.0, mh = max(R.z, R.w);
    float rounding = smoothstep(0.0, max(120.0, mh * 1.5), travel);
    float dist = mix(sdRR(d, R.zw, 0.0), length(d) - mh, rounding);
    float a = atan(d.y, d.x), wob = (sin(a * 3.0 + 1.3 + age * 0.8) * 0.6 + sin(a * 5.0 - age * 1.7) * 0.4) * 4.0 * rounding;
    float life = smoothstep(0.0, 0.3, age) * (1.0 - smoothstep(uRLife * 0.35, uRLife, age));
    s += (packet(dist - travel + wob, uRWl) + uRTrailS * packet(dist - travel * uRTrail + wob, uRWl)) * uRH * life;
  }
  return s;
}
float surface(vec2 p){ return (uSimOn > 0.5 ? texture2D(uSim, p / uCss).r * uGain : 0.0) + rings(p); }
vec2 slope(vec2 p){ return vec2(surface(p + vec2(uE, 0.0)) - surface(p - vec2(uE, 0.0)), surface(p + vec2(0.0, uE)) - surface(p - vec2(0.0, uE))) / uDiv; }
`;
// Hero name through the water: the name, rasterised once to a texture, is drawn refracted by the slope with an RGB
// split, over the paper it sits on (uBg), so it rests pixel-for-pixel where the DOM text was.
export const W_DOMTEXT = W_PREC + `varying vec2 vUv;
${W_SURF}
uniform sampler2D uDom; uniform vec4 uRect; uniform float uDomRefract, uDisp; uniform vec3 uBg;
vec4 dom(vec2 p){ vec2 q = vec2(p.x - uRect.x, (uCss.y - p.y) - uRect.y) / uRect.zw;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0); return texture2D(uDom, q); }
void main(){
  vec2 p = gl_FragCoord.xy / uDpr, s = slope(p), q = p + vec2(s.x, -s.y) * uDomRefract, sp = vec2(s.x, -s.y) * uDisp;
  vec4 g = dom(q), r = dom(q + sp), b = dom(q - sp);
  vec3 a = vec3(r.a, g.a, b.a); float A = max(a.r, max(a.g, a.b));
  gl_FragColor = vec4(vec3(r.r, g.g, b.b) + uBg * (A - a), A);
}`;
// What I do pictures (fine pointers): each one is a plain rectangle, cover-fitted and read through the water, so ripples
// run over it, with a soft shadow on its sheet.
export const W_PANEL_VS = `attribute vec2 a; uniform vec4 uR; uniform vec2 uCss; varying vec2 vQ;
void main(){ vQ = a; vec2 c = uR.xy + a * uR.zw; gl_Position = vec4(c.x / uCss.x * 2.0 - 1.0, 1.0 - c.y / uCss.y * 2.0, 0.0, 1.0); }`;
export const W_PANEL_FS = W_PREC + `varying vec2 vQ;
${W_SURF}
uniform sampler2D uI; uniform vec4 uR, uC; uniform vec4 uClip; uniform float uA, uWRefract, uShadeK; uniform vec3 uTint;
void main(){
  vec2 p = gl_FragCoord.xy / uDpr; if (p.x < uClip.x || p.y < uClip.y || p.x > uClip.z || p.y > uClip.w) discard;
  vec2 s = slope(p), q = clamp(vQ + vec2(s.x, -s.y) * uWRefract / uR.zw, 0.002, 0.998);
  vec3 c = texture2D(uI, uC.zw + q * uC.xy).rgb; float lit = dot(s, vec2(0.6, 0.8)) * uShadeK;
  c = mix(c, uTint, clamp(lit, 0.0, 0.3)); c = mix(c, vec3(1.0), clamp(-lit, 0.0, 0.3) * 0.6);
  gl_FragColor = vec4(c, 1.0) * uA;
}`;
// the hero's opening picture: the same, drawn over the whole canvas
export const W_PORT_FS = W_PANEL_FS.replace('varying vec2 vQ;', 'varying vec2 vUv; uniform float uCh;').replace('  vec2 s = slope(p), q', '  vec2 vQ = vec2((p.x - uR.x) / uR.z, (uCh - p.y - uR.y) / uR.w), s = slope(p), q');
// Its shadow on the sheet: a thin contact edge and a low, wide fall-off, lit from above.
export const W_SHADE_FS = W_PREC + `uniform vec2 uCss; uniform vec4 uBox, uClip; uniform float uDpr, uAmt, uK; uniform vec3 uInk;
float ph(float x){ float t = 1.0 / (1.0 + 0.47047 * abs(x) * 0.70711), e = 1.0 - t * (0.3480242 + t * (-0.0958798 + t * 0.7478556)) * exp(-x * x * 0.5); return x < 0.0 ? 0.5 - 0.5 * e : 0.5 + 0.5 * e; }
float box(vec2 p, float dy, float in_, float sg){ p.y -= dy; vec2 a = uBox.xy + in_, b = uBox.zw - in_; return (ph((p.x - a.x) / sg) - ph((p.x - b.x) / sg)) * (ph((p.y - a.y) / sg) - ph((p.y - b.y) / sg)); }
void main(){
  vec2 p = gl_FragCoord.xy / uDpr; if (p.x < uClip.x || p.y < uClip.y || p.x > uClip.z || p.y > uClip.w) discard; p.y = uCss.y - p.y;
  float a = box(p, 3.0 * uK, 0.0, 5.0 * uK) * 0.12 + box(p, 18.0 * uK, 10.0 * uK, 24.0 * uK) * 0.24;
  gl_FragColor = vec4(uInk, 1.0) * a * uAmt;
}`;
export const W_FLAT_VS = `attribute vec2 a; void main(){ gl_Position = vec4(a * 2.0 - 1.0, 0.0, 1.0); }`;
// Experience, desktop: the night water and the path of light on it. The path is a chain of short pieces in screen px;
// distance to it gives a crisp line and its glow, both read through the water, so ripples bend the light itself.
export const W_WAY = W_PREC + `varying vec2 vUv;
${W_SURF}
uniform vec3 uPt[97]; uniform float uN, uS, uZ, uR, uTm, uFar; uniform vec2 uH, uCam;
float hs(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0)), f.x), f.y); }
void main(){
  vec2 p0 = gl_FragCoord.xy / uDpr, s = slope(p0), p = p0 + s * 18.0;
  float best = 1e9, bl = 1e9, at = 0.0, al = 0.0;
  //LOOP
  for (int i = 0; i < 96; i++){
    if (float(i) >= uN) break;
    vec2 a = uPt[i].xy, b = uPt[i + 1].xy, ab = b - a, pa = p - a; float h = clamp(dot(pa, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
    vec2 d = pa - ab * h; float dd = dot(d, d); if (dd < best){ best = dd; at = mix(uPt[i].z, uPt[i + 1].z, h); }
    // the lit part on its own, cut off at the light, so its glow rounds the tip without a seam
    float hs1 = (uS - uPt[i].z) / max(uPt[i + 1].z - uPt[i].z, 1e-3);
    if (hs1 > 0.0){ float g = min(h, hs1); d = pa - ab * g; dd = dot(d, d); if (dd < bl){ bl = dd; al = mix(uPt[i].z, uPt[i + 1].z, g); } }
  }
  //END
  best = sqrt(best); bl = sqrt(bl);
  vec2 hd = uH - p0; float hl = length(hd);
  // night: forest into deep teal, drifting slowly with the camera
  vec2 w = (p0 + vec2(uCam.x, -uCam.y) * 0.35) / 620.0; float n = ns(w + vec2(uTm * 0.02, 0.0)) * 0.6 + ns(w * 2.3 - uTm * 0.015) * 0.4;
  vec3 col = mix(vec3(0.055, 0.135, 0.125), vec3(0.039, 0.235, 0.255), smoothstep(0.3, 0.85, n) * 0.75);
  // the light pools on the water around the square
  col += (vec3(0.040, 0.215, 0.225) * exp(-hl / 260.0) + vec3(0.33, 0.155, 0.105) * exp(-hl / 74.0) * 0.8) * 0.45;
  // ripples catch it on the side that faces it
  float face = dot(s, normalize(hd + 1e-3)); col += (vec3(0.94, 0.66, 0.57) * exp(-hl / 330.0) * 0.6 + vec3(0.45, 0.72, 0.72) * 0.14) * max(face, 0.0) * 1.2; col *= 1.0 - clamp(-face, 0.0, 0.35) * 0.7;
  // the path: faint ahead, lit behind, hottest close to the light
  float px = 1.0 / uDpr, wd = mix(1.0, 1.35, uFar), behind = uS - at, lit = smoothstep(-6.0, 6.0, behind), hot = exp(-hl / 300.0) * (1.0 - uFar * 0.4);
  vec3 lc = mix(vec3(0.835, 0.910, 0.902), vec3(0.941, 0.655, 0.573), clamp(hot + uFar * 0.35, 0.0, 1.0));
  float line = 1.0 - smoothstep(wd - px, wd + px, best);
  // a slow pulse runs up the lit part, so the finished route stays alive
  float pulse = pow(0.5 + 0.5 * sin(al * 0.006 - uTm * 1.6), 12.0) * 0.18;
  col += lc * (exp(-bl / 6.0) * (0.20 + 0.14 * hot + pulse) + exp(-bl / 30.0) * (0.055 + 0.06 * hot));
  vec3 night = mix(col, mix(vec3(0.835, 0.910, 0.902), lc, lit), line * mix(0.22, 0.82, lit));
  // paper, until the dark reaches it: a feathered edge that the water pushes about
  float wob = (ns(p0 / 130.0 + uTm * 0.2) - 0.5) * 90.0 + surface(p0) * 6.0, m = 1.0 - smoothstep(uR - 150.0, uR, hl + wob); if (uR < 1.0) m = 0.0;
  vec3 paper = mix(vec3(0.996, 0.996, 0.984), vec3(0.067, 0.078, 0.071), line * mix(0.16, 0.85, lit));
  col = mix(paper, night, m); col += (hs(gl_FragCoord.xy + fract(uTm)) - 0.5) / 170.0;
  gl_FragColor = vec4(col, 1.0);
}`;
// The same water for phones and tablets, where the path is one straight line down the margin.
export const W_TRAIL = W_WAY.replace('uniform vec3 uPt[97];', 'uniform vec3 uLn;').replace(/\/\/LOOP[\s\S]*\/\/END/, `float dn = clamp(uLn.y - p.y, 0.0, uLn.z), dl = clamp(uLn.y - p.y, 0.0, max(uS, 0.001));   // uLn: x, top, length
  vec2 d0 = p - vec2(uLn.x, uLn.y - dn), d1 = p - vec2(uLn.x, uLn.y - dl); best = dot(d0, d0); at = dn; bl = dot(d1, d1); al = dl;`);
// Live pass, every frame. All positions in CSS px, y up. Draws the band (left) and the water shading over the
// whole section, premultiplied, transparent where nothing is happening.
export const W_LIVE = W_PREC + `varying vec2 vUv;
${W_SURF}
uniform sampler2D uGlass; uniform float uShadeK, uShadeMax; uniform vec3 uTint;
uniform float uBandOn, uBandW, uBandA, uT, uLensPhase, uPitch, uLensSmooth, uLensAmt, uSweep, uSweepGain, uCurGain, uCurR, uFlowAmt, uFlowScale, uRefract, uChroma;
uniform vec2 uLensDir; uniform vec3 uCur; uniform vec3 uPal0, uPal1, uPal2; uniform float uBandMode, uBandHalf;
uniform vec4 uRev; uniform float uRevWob; uniform vec3 uPaper; uniform sampler2D uMask; uniform vec2 uPage;
vec3 palette(float l){ return l < 0.5 ? mix(uPal0, uPal1, l * 2.0) : mix(uPal1, uPal2, (l - 0.5) * 2.0); }
vec4 glassAt(vec2 q){
  if (uBandMode > 1.5){ float y = uPage.x + uCss.y - q.y, m = abs(mod(y, 2.0 * uCss.y) - uCss.y); return texture2D(uGlass, clamp(vec2(q.x / uBandW, m / uCss.y), 0.0, 1.0)); }   // laid on the page, mirrored from screen to screen
  return texture2D(uGlass, clamp(q / vec2(uBandW, uCss.y), 0.0, 1.0)); }   // clamped: distortion never opens holes at the edges
void main(){
  vec2 p = gl_FragCoord.xy / uDpr;
  vec2 s = slope(p);
  vec4 band = vec4(0.0);
  if (uBandOn > 0.5 && p.x < uBandW){
    // moving lens: a sawtooth-to-sine slope across slanted strips that drift sideways
    float ph = fract(dot(p, uLensDir) / uPitch + uLensPhase) - 0.5;
    float ls = mix(ph * 2.0, sin(ph * 6.2831853) * 0.5, uLensSmooth);
    vec2 cd = p - uCur.xy; float cr2 = uCurR * uCurR, d2 = dot(cd, cd);
    float cur = (exp(-d2 / cr2) + 0.55 / (1.0 + d2 / (5.0 * cr2))) * uCur.z * uCurGain;
    float amt = uLensAmt * (1.0 + uSweep * uSweepGain + cur);
    vec2 q = p + uLensDir * ls * amt;
    vec2 f = p / uFlowScale;
    q += vec2(sin(f.y * 1.3 + uT) + 0.6 * sin((f.x + f.y) * 0.8 - uT * 0.74), cos(f.x * 1.1 - uT * 0.84) + 0.6 * cos((f.x - f.y) * 1.6 + uT * 0.6)) * uFlowAmt;
    q += s * uRefract;
    vec2 split = s * uChroma;
    vec4 cr = glassAt(q + split), cg = glassAt(q), cb = glassAt(q - split);
    float a = max(cr.a, max(cg.a, cb.a));
    // re-tint: the baked luminance goes through the brand palette, whatever the source photo's hues
    vec3 lum = vec3(dot(cr.rgb, vec3(0.299, 0.587, 0.114)), dot(cg.rgb, vec3(0.299, 0.587, 0.114)), dot(cb.rgb, vec3(0.299, 0.587, 0.114))) / max(a, 1e-3);
    vec3 rgb = vec3(palette(clamp(lum.r, 0.0, 1.0)).r, palette(clamp(lum.g, 0.0, 1.0)).g, palette(clamp(lum.b, 0.0, 1.0)).b) * a;
    rgb *= 1.0 + clamp(dot(s, vec2(0.6, 0.8)) * 1.6, -0.3, 0.0);
    band = vec4(min(rgb, vec3(a)), a) * uBandA;
    if (uBandMode > 1.5){
      // aware: read the pools through the same moving glass as the picture, then let its waves eat into their edges,
      // so the outline belongs to the water: bright crests reach out, dark troughs draw back
      vec2 mp = mix(p, q, 1.6); float py = uPage.x + uCss.y - mp.y, open = texture2D(uMask, vec2(mp.x / uCss.x, py / uPage.y)).r;
      float wv = lum.g - 0.5, ed = clamp(open + wv * 1.1 * open * (1.0 - open) * 4.0 * 0.5, 0.0, 1.0); ed = smoothstep(0.02, 0.98, ed);
      band *= min(mix(0.10 * smoothstep(0.0, 170.0, uPage.y - py), mix(1.7, 2.0, smoothstep(480.0, 1100.0, uCss.x)), ed), 0.9 / max(band.a, 1e-3));
    } else if (uBandMode > 0.5){
      // corner: the band spreads from the bottom-left corner along the diagonal and fades out before a third of the
      // way across, reaching a third of the width and a third of the height, mirroring the teal bloom top-right
      float r = length(p / (uCss * uBandHalf));
      band *= 1.0 - smoothstep(0.42, 1.0, r);
    }
  }
  float shade = clamp(dot(s, vec2(0.6, 0.8)) * uShadeK, 0.0, uShadeMax);
  vec4 o = vec4(band.rgb * (1.0 - shade) + uTint * shade, band.a + shade * (1.0 - band.a));
  // opening reveal: paper everywhere outside a feathered circle whose edge is pushed by the water's own height,
  // so the rim ripples with the drop that starts it and with any pointer trail that crosses it
  if (uRev.z > -0.5){
    float d = length(p - uRev.xy) - surface(p) * uRevWob;
    float m = 1.0 - smoothstep(uRev.z - uRev.w, uRev.z, d);
    o = o * m + vec4(uPaper, 1.0) * (1.0 - m);
  }
  gl_FragColor = o;
}`;
