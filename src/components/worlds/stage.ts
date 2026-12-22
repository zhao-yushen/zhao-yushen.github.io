import { buildProgram, loadBitmap, releaseBitmap } from '../../lib/gl';
import type { Story } from './story';
import { LAKE_GLSL } from './lake';
import { DUNES_GLSL } from './dunes';
import { VALLEY_GLSL } from './valley';
import { CANYON_GLSL } from './canyon';
import { OCEAN_GLSL } from './ocean';

// Full-screen WebGL stage behind every station:
// - Depth Anything V2 depth maps give each picture parallax and let the pointer light its surfaces
// - every station has its own small program with only its own weather and its own effect
//   (lake.ts, dunes.ts, valley.ts, canyon.ts, ocean.ts), so nobody waits for shaders they do not see
// - switching stations draws both into textures and lets a third program wipe from one to the other

export type Scene = {
  id: string;
  day: string;
  night?: string;
  depth: string;
  /** Smooth depth for the camera movement only. The study needs one: at the edge of a thin post the true depth jumps, and
      moving the picture by it tears straight lines. Made from studio-depth at 418 × 235: gaps closed (91 px), the house grown outwards (51 px), then blurred (16 px). */
  parallax?: string;
  focus: [number, number];
  atmo: number; // 0=studio, 1=canyon, 2=dunes, 3=valley, 4=glacier, 5=ocean
  clouds?: boolean;
  sun?: [number, number];
  /** drives the camera and the station's own effect */
  story?: Story<any>;
};

export type StageFrame = {
  a: number; b: number; t: number;
  pushA: number; pushB: number;
  nightA: number; nightB: number;
  dir: number;
  dim: number;
};

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const BASE_GLSL = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uDim;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.04 + vec2(1.7, 9.2); a *= 0.5; } return v; }

// The last touch on every frame: a cooler grade, darker corners, a trace of grain.
vec3 grade(vec3 col){
  col = mix(mix(col, col * vec3(0.89, 0.95, 1.04), 0.25), col, 0.25);
  vec2 v = vUv - 0.5;
  col *= 1.0 - 0.32 * dot(v, v) * 2.2;
  col = mix(col, col * vec3(0.18, 0.23, 0.32), uDim);
  return col + (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.011;
}
`;

const OPTICS_GLSL = `
uniform sampler2D uPic, uPic2, uDepth, uSoft;
uniform vec2 uMouse, uSun;
uniform vec3 uCam;
uniform float uAspect, uPush, uPan, uNight, uWarp, uClouds, uRays, uFinal;

vec2 frame(float zoom){
  float sa = uRes.x / uRes.y;
  vec2 s = vec2(1.0);
  if (sa > uAspect) s.y = uAspect / sa; else s.x = sa / uAspect;
  return s * 0.94 / zoom;
}

vec2 cover(vec2 uv, vec3 cam){
  vec2 s = frame(cam.z);
  vec2 c = vec2(clamp(cam.x, s.x * 0.5, 1.0 - s.x * 0.5), clamp(cam.y, s.y * 0.5, 1.0 - s.y * 0.5));
  return c + (uv - 0.5) * s;
}

// Sample color with optional 9-tap circular optical Bokeh blur when scrolling into reading sheets
vec3 sampleOptic(sampler2D col, sampler2D col2, vec2 uv, float night, float blurR){
  if (blurR < 0.0005) {
    return mix(texture2D(col, uv).rgb, texture2D(col2, uv).rgb, night);
  }
  vec2 ar = vec2(uRes.y / uRes.x, 1.0) * blurR;
  vec3 acc = mix(texture2D(col, uv).rgb, texture2D(col2, uv).rgb, night) * 0.24;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.785398;
    vec2 o = vec2(cos(ang), sin(ang)) * ar;
    vec2 p = clamp(uv + o, vec2(0.001), vec2(0.999));
    acc += mix(texture2D(col, p).rgb, texture2D(col2, p).rgb, night) * 0.095;
  }
  return acc;
}
`;

const SCENE_GLSL = `  vec2 base = cover(vUv, uCam), focus = uCam.xy;
  vec2 t = base; float d = 0.0;
  for (int i = 0; i < 5; i++){
    d = texture2D(uSoft, t).r;
    float k = 1.0 + uPush * (0.1 + 0.52 * d);
    t = focus + (base - focus) / k + vec2(uPan * (0.1 + 0.56 * d), 0.0) + uMouse * (d - 0.25) * 0.022;
  }
  t = clamp(t, vec2(0.002), vec2(0.998));
  d = texture2D(uDepth, t).r;

  float blurR = uDim * 0.011;
  vec3 c;
  if (uWarp > 0.001) {
    vec2 shift = vec2(uWarp * 0.0075 * (0.4 + d), 0.0);
    float r = mix(texture2D(uPic, clamp(t + shift, 0.001, 0.999)).r, texture2D(uPic2, clamp(t + shift, 0.001, 0.999)).r, uNight);
    float g = mix(texture2D(uPic, t).g, texture2D(uPic2, t).g, uNight);
    float b = mix(texture2D(uPic, clamp(t - shift, 0.001, 0.999)).b, texture2D(uPic2, clamp(t - shift, 0.001, 0.999)).b, uNight);
    c = vec3(r, g, b);
  } else {
    c = sampleOptic(uPic, uPic2, t, uNight, blurR);
  }

  // Real-time 3D surface-normal relighting from depth map gradients
  float dimMask = 1.0 - uDim;
  if (dimMask > 0.05) {
    float eps = 0.0045;
    float dL = texture2D(uDepth, clamp(t - vec2(eps, 0.0), 0.001, 0.999)).r;
    float dR = texture2D(uDepth, clamp(t + vec2(eps, 0.0), 0.001, 0.999)).r;
    float dD = texture2D(uDepth, clamp(t - vec2(0.0, eps), 0.001, 0.999)).r;
    float dU = texture2D(uDepth, clamp(t + vec2(0.0, eps), 0.001, 0.999)).r;
    vec3 N = normalize(vec3((dL - dR) * 6.8, (dD - dU) * 6.8, 1.0));
    vec2 lightUv = uMouse * 0.5 + 0.5;
    vec2 aspectCorr = vec2(uRes.x / uRes.y, 1.0);
    vec3 L = normalize(vec3((lightUv - vUv) * aspectCorr, 0.42));
    float dist = length((vUv - lightUv) * aspectCorr);
    float atten = exp(-dist * dist * 2.1) * smoothstep(0.16, 0.84, d);
    float diff = max(dot(N, L), 0.0);
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(N, H), 0.0), 18.0);
    float edgeSlope = clamp(length(vec2(dL - dR, dD - dU)) * 12.0, 0.0, 1.0);
    vec3 rimTint = mix(vec3(0.31, 0.82, 0.94), vec3(0.92, 0.75, 0.48), vUv.x);
    c += (rimTint * (diff * 0.14 + edgeSlope * 0.13) + vec3(0.95, 0.85, 0.68) * spec * 0.24) * atten * dimMask;
  }

  /*EFFECT*/

  if (uClouds > 0.0) {
    float mask = smoothstep(0.4, 0.62, t.y) * (1.0 - smoothstep(0.38, 0.62, d));
    float n = fbm(t * vec2(3.2, 7.0) + vec2(uTime * 0.016, uTime * 0.002));
    c = mix(c, mix(vec3(0.86, 0.93, 0.98), vec3(0.42, 0.56, 0.72), uNight), smoothstep(0.48, 0.9, n) * mask * 0.34 * uClouds);
  }

  c += air(vUv + uMouse * 0.012, d, uTime, dimMask);
  /*OVER*/

  if (uRays > 0.0) {
    vec2 dir = (base - uSun) / 22.0, q = base; float acc = 0.0, decay = 1.0;
    for (int i = 0; i < 22; i++){ q -= dir; float l = dot(texture2D(uPic, q).rgb, vec3(0.299, 0.587, 0.114)); acc += smoothstep(0.55, 0.9, l) * decay; decay *= 0.96; }
    c += vec3(0.95, 0.82, 0.62) * (acc / 22.0) * uRays * (1.0 - uNight) * 0.82;
  }
  gl_FragColor = vec4(uFinal > 0.5 ? grade(c) : c, 1.0);
}`;

/** Wipes from the picture in uA to the picture in uB behind a seam of light. */
const WIPE_GLSL = `
uniform sampler2D uA, uB;
uniform float uT, uDir;
void main(){
  float e = uT * uT * (3.0 - 2.0 * uT), warp = sin(e * 3.14159);
  vec2 q = gl_FragCoord.xy / uRes;
  vec3 col = texture2D(uA, q).rgb, colB = texture2D(uB, q).rgb;
  float x = uDir > 0.0 ? vUv.x : 1.0 - vUv.x;
  float edge = 1.06 - e * 1.2;
  float n = (fbm(vUv * vec2(2.6, 4.2) + vec2(uTime * 0.06, 0.0)) - 0.5) * 0.24;
  float m = smoothstep(edge - 0.065, edge + 0.065, x + n);
  col = mix(col, colB, m);
  float band = exp(-pow((x + n - edge) / 0.048, 2.0)) * warp;
  col += vec3(0.32, 0.78, 0.95) * band * 0.55;
  float halo = exp(-pow((x + n - edge) / 0.12, 2.0)) * warp;
  col = mix(col, vec3(0.76, 0.88, 0.96), halo * 0.34);
  gl_FragColor = vec4(grade(col), 1.0);
}`;

/** What each station adds to its picture, and what drifts through the air above it. */
const EFFECT: Record<number, { glsl: string; under?: string; over?: string }> = {
  0: { glsl: '' },
  1: { glsl: CANYON_GLSL, under: 'c = canyon(c, t, d);' },
  2: { glsl: DUNES_GLSL, under: 'c = dunes(c, uPic, t, d);' },
  3: { glsl: VALLEY_GLSL, over: 'c = valley(c, t, d);' },
  4: { glsl: LAKE_GLSL, under: 'c = river(c, uPic, t, d, uCam.z);' },
  5: { glsl: OCEAN_GLSL, under: 'c = ocean(c, uPic, t, d);' },
};
const AIR: Record<number, string> = {
  // Studio: gentle luminous stardust motes
  0: `  float acc = 0.0;
  for (int l = 0; l < 2; l++) {
    float sc = l == 0 ? 15.0 : 26.0;
    vec2 p = pUv * sc + vec2(time * 0.08, -time * 0.12);
    vec2 id = floor(p), gv = fract(p) - 0.5;
    float r = hash(id + float(l) * 37.1);
    if (r > 0.87) {
      vec2 off = (vec2(hash(id + 2.3), hash(id + 8.1)) - 0.5) * 0.55;
      float pulse = 0.55 + 0.45 * sin(time * (1.5 + r * 2.2) + r * 18.0);
      acc += smoothstep(0.08, 0.0, length(gv - off)) * pulse * (l == 0 ? 0.28 : 0.16);
    }
  }
  return mix(vec3(0.32, 0.82, 0.95), vec3(0.94, 0.78, 0.50), uv.x) * acc * dimMask;`,
  // Canyon: warm amber thermal dust rising softly in sunlit air
  1: `  float acc = 0.0;
  vec2 p = pUv * 18.0 + vec2(-time * 0.05, time * 0.24);
  vec2 id = floor(p), gv = fract(p) - 0.5;
  float r = hash(id + 19.4);
  if (r > 0.82) {
    vec2 off = (vec2(hash(id + 4.2), hash(id + 9.7)) - 0.5) * 0.58;
    float pulse = 0.5 + 0.5 * sin(time * 2.0 + r * 22.0);
    acc += smoothstep(0.09, 0.0, length(gv - off)) * pulse * 0.34;
  }
  float sunGlow = exp(-length((uv - vec2(0.82, 0.18)) * vec2(ar, 1.0)) * 2.6) * 0.12;
  return (vec3(0.96, 0.76, 0.45) * acc + vec3(0.95, 0.72, 0.42) * sunGlow) * dimMask;`,
  // Dunes: wind-sheared luminous sand streaks sweeping horizontally across dunes
  2: `  float band = smoothstep(0.36, 0.88, uv.y);
  float s1 = fbm(vec2(uv.x * 4.5 - time * 0.22, uv.y * 18.0 + sin(uv.x * 4.0) * 0.4));
  float s2 = fbm(vec2(uv.x * 9.0 - time * 0.38, uv.y * 30.0));
  float drift = smoothstep(0.54, 0.92, s1) * 0.22 + smoothstep(0.62, 0.95, s2) * 0.14;
  return vec3(0.94, 0.78, 0.54) * drift * band * dimMask;`,
  // Valley (PeerTrace): diagonal Tyndall sun shafts + drifting mountain mist dust
  3: `  vec2 rayCoord = vec2((uv.x - 0.82) * ar + uv.y * 0.58, uv.y);
  float rays = smoothstep(0.45, 0.92, sin(rayCoord.x * 16.0 + time * 0.18) * 0.5 + 0.5);
  float beamMask = smoothstep(1.15, 0.05, length((uv - vec2(0.8, 0.15)) * vec2(ar, 1.0))) * (1.0 - smoothstep(0.65, 0.95, uv.y));
  vec2 p = pUv * 20.0 + vec2(-time * 0.16, -time * 0.09);
  vec2 id = floor(p), gv = fract(p) - 0.5;
  float r = hash(id + 51.2);
  float speck = r > 0.85 ? smoothstep(0.08, 0.0, length(gv - (vec2(hash(id + 1.1), hash(id + 5.9)) - 0.5) * 0.55)) * 0.28 : 0.0;
  return (vec3(0.96, 0.84, 0.62) * rays * beamMask * 0.12 + vec3(0.55, 0.88, 0.96) * speck) * dimMask;`,
  // Glacier (InsightFlow): 2-layer crisp alpine snow flakes + subtle upper-sky glacial aurora
  4: `  float snow = 0.0;
  for (int l = 0; l < 2; l++) {
    float sc = l == 0 ? 16.0 : 28.0;
    float sp = l == 0 ? 0.36 : 0.22;
    vec2 p = pUv * sc + vec2(-time * sp * 0.65 - sin(uv.y * 4.0 + time) * 0.15, -time * sp);
    vec2 id = floor(p), gv = fract(p) - 0.5;
    float r = hash(id + float(l) * 73.7);
    if (r > 0.78) {
      vec2 off = (vec2(hash(id + 3.7), hash(id + 6.4)) - 0.5) * 0.6;
      snow += smoothstep(l == 0 ? 0.095 : 0.075, 0.0, length(gv - off)) * (l == 0 ? 0.42 : 0.24);
    }
  }
  float skyMask = smoothstep(0.45, 0.02, uv.y) * (1.0 - smoothstep(0.25, 0.55, depth));
  float aur = smoothstep(0.52, 0.9, fbm(vec2(uv.x * 3.8 + time * 0.04, uv.y * 6.5 - time * 0.02)));
  vec3 aurCol = mix(vec3(0.22, 0.82, 0.88), vec3(0.46, 0.92, 0.76), uv.x) * aur * skyMask * 0.14;
  return (vec3(0.88, 0.96, 1.0) * snow + aurCol) * dimMask;`,
  // Ocean: the only light is the lamp in the hut, see ocean.ts
  5: `  return vec3(0.0);`,
};

const stationShader = (n: number) => `${BASE_GLSL}${OPTICS_GLSL}${EFFECT[n].glsl}
vec3 air(vec2 uv, float depth, float time, float dimMask){
  float ar = uRes.x / uRes.y;
  vec2 pUv = vec2(uv.x * ar, uv.y);
${AIR[n]}
}
void main(){
${SCENE_GLSL.replace('/*EFFECT*/', EFFECT[n].under ?? '').replace('/*OVER*/', EFFECT[n].over ?? '')}`;

type Program = { prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Target = { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
type Tex = { color: WebGLTexture; color2: WebGLTexture; depth: WebGLTexture; soft: WebGLTexture } | null;

export class Stage {
  private gl: WebGLRenderingContext;
  private programs: (Program | null)[];
  private wipe: Program | null = null;
  private targets: Target[] = [];
  private tex: Tex[];
  private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private t0 = performance.now();
  // The scenes are 2560px wide and slightly over-scanned, so more than 1.6 device pixels per CSS pixel shows no extra detail.
  private dpr = Math.min(devicePixelRatio || 1, 1.6);
  private readonly floor = Math.min(devicePixelRatio || 1, 1.2);
  private last = 0;
  private slow = 0;
  private seen = 0;
  private onMove: (e: PointerEvent) => void;
  ready: Promise<void>;
  /** called when a station can be drawn */
  onLoad?: (i: number) => void;
  private asked: (Promise<void> | undefined)[] = [];
  private gone = false;
  private dusk?: () => void;

  constructor(private canvas: HTMLCanvasElement, private scenes: Scene[], first = 0, private aspect = 2560 / 1441) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    this.tex = scenes.map(() => null);
    this.programs = scenes.map(() => null);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.resize();
    this.onMove = (e: PointerEvent) => { this.mouse.x = (e.clientX / innerWidth) * 2 - 1; this.mouse.y = (e.clientY / innerHeight) * 2 - 1; };
    addEventListener('pointermove', this.onMove, { passive: true });
    const order = scenes.map((_, i) => i).sort((x, y) => Math.abs(x - first) - Math.abs(y - first) || x - y);
    const idle = () => new Promise<void>((ok) => { const w = window as any; w.requestIdleCallback ? w.requestIdleCallback(() => ok(), { timeout: 2500 }) : setTimeout(ok, 600); });
    // First the station on screen, then the wipe and the neighbours, then the rest once the page is idle.
    // Whoever goes to a station earlier than that asks for it with need().
    this.ready = this.need(order[0]).then(() => {
      this.build(BASE_GLSL + WIPE_GLSL).then((p) => { this.wipe = p; }).catch(() => {});
      // the others wait for the fonts of the first screen, so that nothing holds up what the visitor is looking at
      order.slice(1).reduce((p, i) => p.then(idle).then(() => this.need(i)).catch(() => {}), document.fonts.ready.then(() => {})).then(() => this.dusk?.());
    });
  }

  /** Fetch a station now. Asking twice fetches once; after a failure it may be asked for again. */
  need(i: number): Promise<void> {
    return (this.asked[i] ??= Promise.all([
      this.programs[i] ?? this.build(stationShader(this.scenes[i].atmo)).then((p) => { this.programs[i] = p; }),
      this.load(i),
    ]).then(() => { if (!this.gone) this.onLoad?.(i); }, (e) => { this.asked[i] = undefined; throw e; }));
  }

  private async build(frag: string): Promise<Program> {
    const gl = this.gl, prog = await buildProgram(gl, VERT, frag), u: Program['u'] = {};
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(prog, i)!.name.replace('[0]', '');
      u[n] = gl.getUniformLocation(prog, n);
    }
    return { prog, u };
  }

  destroy() {
    this.gone = true;
    removeEventListener('pointermove', this.onMove);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  resize() {
    const c = this.canvas;
    const k = Math.min(this.dpr, 2560 / Math.max(1, c.clientWidth));
    c.width = Math.max(1, Math.round(c.clientWidth * k));
    c.height = Math.max(1, Math.round(c.clientHeight * k));
    this.gl.viewport(0, 0, c.width, c.height);
  }

  /** smoothed pointer, −1…1 */
  get pointer() { return this.mouse; }

  isLoaded(i: number) { return !!(this.tex[i] && this.programs[i]); }

  // Lower the render resolution when the GPU cannot keep up. It only ever steps down, so it never flickers between sizes.
  private govern() {
    const now = performance.now(), dt = now - this.last;
    this.last = now;
    if (this.dpr <= this.floor || dt > 250 || now - this.t0 < 1800) return;
    this.seen++;
    if (dt > 21) this.slow++;
    if (this.seen < 45) return;
    if (this.slow > 27) { this.dpr = Math.max(this.floor, this.dpr * 0.86); this.resize(); }
    this.seen = this.slow = 0;
  }

  private async load(i: number) {
    const s = this.scenes[i];
    // a dropped connection is not the end: try again after 1.5, 3, 6 and 12 seconds
    const fetched = async (src: string, n = 0): Promise<TexImageSource> => {
      try { return await loadBitmap(src); } catch (e) {
        if (n > 3 || this.gone) throw e;
        await new Promise((ok) => setTimeout(ok, 1500 * 2 ** n));
        return fetched(src, n + 1);
      }
    };
    const [a, d, p] = await Promise.all([s.day, s.depth, s.parallax].map((x) => (x ? fetched(x) : null)));
    if (this.gone) return;
    const gl = this.gl;
    const make = (im: TexImageSource) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      releaseBitmap(im);
      return t;
    };
    const color = make(a!), depth = make(d!);
    const tex = { color, color2: color, depth, soft: p ? make(p) : depth };
    this.tex[i] = tex;
    // night only shows further down the page: it is fetched last, or when someone scrolls there
    if (s.night) this.dusk = () => { this.dusk = undefined; fetched(s.night!).then((b) => { if (!this.gone) tex.color2 = make(b); }).catch(() => {}); };
  }

  private bind(unit: number, t: WebGLTexture) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }

  /** An off-screen picture of the current size, one for each side of a wipe. */
  private target(k: number) {
    const gl = this.gl, { width: w, height: h } = this.canvas;
    const t = (this.targets[k] ??= { fbo: gl.createFramebuffer()!, tex: gl.createTexture()!, w: 0, h: 0 });
    if (t.w !== w || t.h !== h) {
      this.bind(4, t.tex);
      for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
      t.w = w; t.h = h;
    }
    return t;
  }

  render(f: StageFrame, reduce: boolean, measure = true) {
    if (measure) this.govern(); else this.last = performance.now();
    const pick = (i: number) => { for (let d = 0; d < this.tex.length; d++) for (const k of [i - d, i + d]) if (this.isLoaded(k)) return k; return -1; };
    const a = pick(f.a), b = pick(f.b);
    if (f.nightA > 0 || f.nightB > 0) this.dusk?.();
    if (a < 0) return;
    const gl = this.gl, m = this.mouse, W = this.canvas.width, H = this.canvas.height;
    m.sx += (m.x - m.sx) * 0.05; m.sy += (m.y - m.sy) * 0.05;
    const time = reduce ? 20 : (performance.now() - this.t0) / 1000;
    const t = a === b ? 0 : f.t, e = t * t * (3 - 2 * t), wiping = t > 0.0005 && !!this.wipe;

    const draw = (i: number, side: 'A' | 'B', into: Target | null) => {
      const s = this.scenes[i], x = this.tex[i]!, { prog, u } = this.programs[i]!, k = s.story?.cam, away = side === 'A' ? e : 1 - e;
      gl.bindFramebuffer(gl.FRAMEBUFFER, into?.fbo ?? null);
      gl.useProgram(prog);
      this.bind(0, x.color); this.bind(1, x.color2); this.bind(2, x.depth); this.bind(5, x.soft);
      gl.uniform1i(u.uPic, 0); gl.uniform1i(u.uPic2, 1); gl.uniform1i(u.uDepth, 2); gl.uniform1i(u.uSoft, 5);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uAspect, this.aspect);
      gl.uniform3f(u.uCam, k?.x ?? s.focus[0], k?.y ?? s.focus[1], k?.z ?? 1);
      gl.uniform2f(u.uSun, s.sun?.[0] ?? 0, s.sun?.[1] ?? 0);
      gl.uniform2f(u.uMouse, reduce ? 0 : m.sx, reduce ? 0 : m.sy);
      gl.uniform1f(u.uPush, (side === 'A' ? f.pushA : f.pushB) + (into ? away * 0.36 : 0));
      gl.uniform1f(u.uPan, into ? away * 0.85 * f.dir * (side === 'A' ? 1 : -1) : 0);
      gl.uniform1f(u.uWarp, into ? Math.sin(e * Math.PI) : 0);
      gl.uniform1f(u.uNight, s.night ? (side === 'A' ? f.nightA : f.nightB) : 0);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uClouds, s.clouds ? 1 : 0);
      gl.uniform1f(u.uRays, s.sun ? (into ? 1 - away : 1) : 0);
      gl.uniform1f(u.uDim, f.dim);
      gl.uniform1f(u.uFinal, into ? 0 : 1);
      s.story?.upload(gl, u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    if (!wiping) return draw(t > 0.5 ? b : a, t > 0.5 ? 'B' : 'A', null);
    const [ta, tb] = [this.target(0), this.target(1)];
    draw(a, 'A', ta);
    draw(b, 'B', tb);
    const { prog, u } = this.wipe!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(prog);
    this.bind(3, ta.tex); this.bind(4, tb.tex);
    gl.uniform1i(u.uA, 3); gl.uniform1i(u.uB, 4);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uDir, f.dir);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uDim, f.dim);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
