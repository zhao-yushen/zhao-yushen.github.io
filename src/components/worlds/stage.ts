// Full-screen WebGL 2.5D Optical Cinema Stage:
// - Depth Anything V2 3D photo parallax + real-time 3D surface-normal cursor relighting
// - 6 bespoke per-world atmospheric physics modes (studio clouds/stardust, canyon thermal motes,
//   desert wind-sheared sand streaks, valley Tyndall rays, glacier alpine snowfall + aurora,
//   moonlit ocean sparkles + distant cliffside lighthouse sweep)
// - True 9-tap circular optical Bokeh / Depth-of-Field blur when scrolling down into Bento sheets
// - Chromatic dispersion warp + ice-cyan optical seam on lateral world switches

export type Scene = {
  id: string;
  day: string;
  night?: string;
  depth: string;
  focus: [number, number];
  atmo: number; // 0=studio, 1=canyon, 2=dunes, 3=valley, 4=glacier, 5=ocean
  clouds?: boolean;
  water?: boolean;
  sun?: [number, number];
};

export type StageFrame = {
  a: number; b: number; t: number;
  pushA: number; pushB: number;
  nightA: number; nightB: number;
  dir: number;
  dim: number;
};

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D uA, uA2, uDA, uB, uB2, uDB;
uniform vec2 uRes, uFocusA, uFocusB, uMouse, uSunA;
uniform float uAspect, uT, uPushA, uPushB, uNightA, uNightB, uTime, uCloudsA, uCloudsB, uWaterA, uWaterB, uAtmoA, uAtmoB, uRaysA, uDir, uDim;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.04 + vec2(1.7, 9.2); a *= 0.5; } return v; }

vec2 cover(vec2 uv, vec2 focus){
  float sa = uRes.x / uRes.y;
  vec2 s = vec2(1.0);
  if (sa > uAspect) s.y = uAspect / sa; else s.x = sa / uAspect;
  s *= 0.94;
  vec2 c = vec2(clamp(focus.x, s.x * 0.5, 1.0 - s.x * 0.5), clamp(focus.y, s.y * 0.5, 1.0 - s.y * 0.5));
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

// Bespoke per-world atmospheric physics overlay
vec3 worldAtmosphere(float atmo, vec2 uv, float depth, float time, float dimMask){
  float ar = uRes.x / uRes.y;
  vec2 pUv = vec2(uv.x * ar, uv.y);

  // 0 = Studio: gentle luminous stardust motes
  if (atmo < 0.5) {
    float acc = 0.0;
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
    return mix(vec3(0.32, 0.82, 0.95), vec3(0.94, 0.78, 0.50), uv.x) * acc * dimMask;
  }

  // 1 = Canyon: warm amber thermal dust rising softly in sunlit air
  if (atmo < 1.5) {
    float acc = 0.0;
    vec2 p = pUv * 18.0 + vec2(-time * 0.05, time * 0.24);
    vec2 id = floor(p), gv = fract(p) - 0.5;
    float r = hash(id + 19.4);
    if (r > 0.82) {
      vec2 off = (vec2(hash(id + 4.2), hash(id + 9.7)) - 0.5) * 0.58;
      float pulse = 0.5 + 0.5 * sin(time * 2.0 + r * 22.0);
      acc += smoothstep(0.09, 0.0, length(gv - off)) * pulse * 0.34;
    }
    float sunGlow = exp(-length((uv - vec2(0.82, 0.18)) * vec2(ar, 1.0)) * 2.6) * 0.12;
    return (vec3(0.96, 0.76, 0.45) * acc + vec3(0.95, 0.72, 0.42) * sunGlow) * dimMask;
  }

  // 2 = Dunes: wind-sheared luminous sand streaks sweeping horizontally across dunes
  if (atmo < 2.5) {
    float band = smoothstep(0.36, 0.88, uv.y);
    float s1 = fbm(vec2(uv.x * 4.5 - time * 0.22, uv.y * 18.0 + sin(uv.x * 4.0) * 0.4));
    float s2 = fbm(vec2(uv.x * 9.0 - time * 0.38, uv.y * 30.0));
    float drift = smoothstep(0.54, 0.92, s1) * 0.22 + smoothstep(0.62, 0.95, s2) * 0.14;
    return vec3(0.94, 0.78, 0.54) * drift * band * dimMask;
  }

  // 3 = Valley (PeerTrace): diagonal Tyndall sun shafts + drifting mountain mist dust
  if (atmo < 3.5) {
    vec2 rayCoord = vec2((uv.x - 0.82) * ar + uv.y * 0.58, uv.y);
    float rays = smoothstep(0.45, 0.92, sin(rayCoord.x * 16.0 + time * 0.18) * 0.5 + 0.5);
    float beamMask = smoothstep(1.15, 0.05, length((uv - vec2(0.8, 0.15)) * vec2(ar, 1.0))) * (1.0 - smoothstep(0.65, 0.95, uv.y));
    vec2 p = pUv * 20.0 + vec2(-time * 0.16, -time * 0.09);
    vec2 id = floor(p), gv = fract(p) - 0.5;
    float r = hash(id + 51.2);
    float speck = r > 0.85 ? smoothstep(0.08, 0.0, length(gv - (vec2(hash(id + 1.1), hash(id + 5.9)) - 0.5) * 0.55)) * 0.28 : 0.0;
    return (vec3(0.96, 0.84, 0.62) * rays * beamMask * 0.12 + vec3(0.55, 0.88, 0.96) * speck) * dimMask;
  }

  // 4 = Glacier (InsightFlow): 2-layer crisp alpine snow flakes + subtle upper-sky glacial aurora
  if (atmo < 4.5) {
    float snow = 0.0;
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
    return (vec3(0.88, 0.96, 1.0) * snow + aurCol) * dimMask;
  }

  // 5 = Ocean (SEA Scout): distant cliffside lighthouse beam sweep + moonlit sea mist
  vec2 lh = vec2(0.905, 0.165);
  vec2 dLh = (uv - lh) * vec2(ar, 1.0);
  float distLh = length(dLh);
  float ang = atan(dLh.y, dLh.x);
  float sweepAng = -2.65 + sin(time * 0.55) * 0.42;
  float beam = exp(-pow((ang - sweepAng) * 7.5, 2.0)) * exp(-distLh * 1.45) * 0.22;
  float beacon = exp(-distLh * 26.0) * (0.6 + 0.4 * sin(time * 2.2)) * 0.75;
  return (vec3(0.96, 0.84, 0.58) * (beam + beacon)) * dimMask;
}

vec3 scene(sampler2D col, sampler2D col2, sampler2D dep, float night, vec2 focus, float push, float pan, float clouds, float water, float atmo, float warp){
  vec2 base = cover(vUv, focus);
  vec2 t = base; float d = 0.0;
  for (int i = 0; i < 5; i++){
    d = texture2D(dep, t).r;
    float k = 1.0 + push * (0.1 + 0.52 * d);
    t = focus + (base - focus) / k + vec2(pan * (0.1 + 0.56 * d), 0.0) + uMouse * (d - 0.25) * 0.022;
  }
  t = clamp(t, vec2(0.002), vec2(0.998));

  float blurR = uDim * 0.011;
  vec3 c;
  if (warp > 0.001) {
    vec2 shift = vec2(warp * 0.0075 * (0.4 + d), 0.0);
    float r = mix(texture2D(col, clamp(t + shift, 0.001, 0.999)).r, texture2D(col2, clamp(t + shift, 0.001, 0.999)).r, night);
    float g = mix(texture2D(col, t).g, texture2D(col2, t).g, night);
    float b = mix(texture2D(col, clamp(t - shift, 0.001, 0.999)).b, texture2D(col2, clamp(t - shift, 0.001, 0.999)).b, night);
    c = vec3(r, g, b);
  } else {
    c = sampleOptic(col, col2, t, night, blurR);
  }

  // Real-time 3D surface-normal relighting from depth map gradients
  float dimMask = 1.0 - uDim;
  if (dimMask > 0.05) {
    float eps = 0.0045;
    float dL = texture2D(dep, clamp(t - vec2(eps, 0.0), 0.001, 0.999)).r;
    float dR = texture2D(dep, clamp(t + vec2(eps, 0.0), 0.001, 0.999)).r;
    float dD = texture2D(dep, clamp(t - vec2(0.0, eps), 0.001, 0.999)).r;
    float dU = texture2D(dep, clamp(t + vec2(0.0, eps), 0.001, 0.999)).r;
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

  if (water > 0.0 && dimMask > 0.05) {
    float wMask = smoothstep(0.52, 0.88, vUv.y) * (1.0 - smoothstep(0.42, 0.82, d));
    float rip = sin(t.x * 115.0 + uTime * 1.7 + noise(t * 22.0) * 4.2) * sin(t.y * 165.0 - uTime * 1.35);
    float glint = smoothstep(0.62, 0.98, rip) * wMask * water * dimMask;
    c += mix(vec3(0.35, 0.84, 0.96), vec3(0.96, 0.84, 0.62), vUv.x) * glint * 0.22;
  }

  if (clouds > 0.0) {
    float mask = smoothstep(0.4, 0.62, t.y) * (1.0 - smoothstep(0.38, 0.62, d));
    float n = fbm(t * vec2(3.2, 7.0) + vec2(uTime * 0.016, uTime * 0.002));
    c = mix(c, mix(vec3(0.86, 0.93, 0.98), vec3(0.42, 0.56, 0.72), night), smoothstep(0.48, 0.9, n) * mask * 0.34 * clouds);
  }

  c += worldAtmosphere(atmo, vUv + uMouse * 0.012, d, uTime, dimMask);
  return c;
}

void main(){
  float t = uT;
  float e = t * t * (3.0 - 2.0 * t);
  float warp = sin(e * 3.14159);

  vec3 col = scene(uA, uA2, uDA, uNightA, uFocusA, uPushA + e * 0.36, e * 0.85 * uDir, uCloudsA, uWaterA, uAtmoA, warp);

  if (uRaysA > 0.0) {
    vec2 base = cover(vUv, uFocusA);
    vec2 dir = (base - uSunA) / 22.0; vec2 q = base; float acc = 0.0, decay = 1.0;
    for (int i = 0; i < 22; i++){ q -= dir; float l = dot(texture2D(uA, q).rgb, vec3(0.299, 0.587, 0.114)); acc += smoothstep(0.55, 0.9, l) * decay; decay *= 0.96; }
    col += vec3(0.95, 0.82, 0.62) * (acc / 22.0) * uRaysA * (1.0 - uNightA) * (1.0 - e) * 0.82;
  }

  if (t > 0.0005) {
    vec3 colB = scene(uB, uB2, uDB, uNightB, uFocusB, uPushB + (1.0 - e) * 0.36, -(1.0 - e) * 0.85 * uDir, uCloudsB, uWaterB, uAtmoB, warp);
    float x = uDir > 0.0 ? vUv.x : 1.0 - vUv.x;
    float edge = 1.06 - e * 1.2;
    float n = (fbm(vUv * vec2(2.6, 4.2) + vec2(uTime * 0.06, 0.0)) - 0.5) * 0.24;
    float m = smoothstep(edge - 0.065, edge + 0.065, x + n);
    col = mix(col, colB, m);
    float band = exp(-pow((x + n - edge) / 0.048, 2.0)) * warp;
    col += vec3(0.32, 0.78, 0.95) * band * 0.55;
    float halo = exp(-pow((x + n - edge) / 0.12, 2.0)) * warp;
    col = mix(col, vec3(0.76, 0.88, 0.96), halo * 0.34);
  }

  vec3 graded = mix(col, col * vec3(0.89, 0.95, 1.04), 0.25);
  col = mix(graded, col, 0.25);

  vec2 v = vUv - 0.5;
  col *= 1.0 - 0.32 * dot(v, v) * 2.2;
  col = mix(col, col * vec3(0.18, 0.23, 0.32), uDim);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.011;
  gl_FragColor = vec4(col, 1.0);
}`;

type Tex = { color: WebGLTexture; color2: WebGLTexture; depth: WebGLTexture } | null;

export class Stage {
  private gl: WebGLRenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex: Tex[];
  private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private t0 = performance.now();
  private dpr = Math.min(devicePixelRatio || 1, 1.85);
  private onMove: (e: PointerEvent) => void;
  ready: Promise<void>;

  constructor(private canvas: HTMLCanvasElement, private scenes: Scene[], first = 0, private aspect = 2560 / 1441) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    this.gl = gl;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uRes', 'uFocusA', 'uFocusB', 'uMouse', 'uSunA', 'uAspect', 'uT', 'uPushA', 'uPushB', 'uNightA', 'uNightB', 'uTime', 'uCloudsA', 'uCloudsB', 'uWaterA', 'uWaterB', 'uAtmoA', 'uAtmoB', 'uRaysA', 'uDir', 'uDim']) this.u[n] = gl.getUniformLocation(prog, n);
    ['uA', 'uA2', 'uDA', 'uB', 'uB2', 'uDB'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i));
    this.tex = scenes.map(() => null);
    this.resize();
    this.onMove = (e: PointerEvent) => { this.mouse.x = (e.clientX / innerWidth) * 2 - 1; this.mouse.y = (e.clientY / innerHeight) * 2 - 1; };
    addEventListener('pointermove', this.onMove, { passive: true });
    const order = scenes.map((_, i) => i).sort((x, y) => Math.abs(x - first) - Math.abs(y - first) || x - y);
    this.ready = this.load(order[0]).then(() => { order.slice(1).reduce((p, i) => p.then(() => this.load(i)), Promise.resolve()); });
  }

  destroy() {
    removeEventListener('pointermove', this.onMove);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  resize() {
    const c = this.canvas;
    c.width = Math.max(1, Math.round(c.clientWidth * this.dpr));
    c.height = Math.max(1, Math.round(c.clientHeight * this.dpr));
    this.gl.viewport(0, 0, c.width, c.height);
  }

  isLoaded(i: number) { return !!this.tex[i]; }

  private async load(i: number) {
    const s = this.scenes[i];
    const img = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = no; im.src = src; });
    const [a, b, d] = await Promise.all([img(s.day), s.night ? img(s.night) : Promise.resolve(null), img(s.depth)]);
    const gl = this.gl;
    const make = (im: HTMLImageElement) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      return t;
    };
    const color = make(a);
    this.tex[i] = { color, color2: b ? make(b) : color, depth: make(d) };
  }

  private bind(unit: number, t: WebGLTexture) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }

  render(f: StageFrame, reduce: boolean) {
    const gl = this.gl;
    const pick = (i: number) => { if (this.tex[i]) return i; for (let d = 1; d < this.tex.length; d++) { if (this.tex[i - d]) return i - d; if (this.tex[i + d]) return i + d; } return -1; };
    const a = pick(f.a), b = pick(f.b);
    if (a < 0) return;
    const A = this.tex[a]!, B = this.tex[b < 0 ? a : b]!;
    this.bind(0, A.color); this.bind(1, A.color2); this.bind(2, A.depth);
    this.bind(3, B.color); this.bind(4, B.color2); this.bind(5, B.depth);
    const m = this.mouse;
    m.sx += (m.x - m.sx) * 0.05; m.sy += (m.y - m.sy) * 0.05;
    const sa = this.scenes[a], sb = this.scenes[b < 0 ? a : b];
    const u = this.u;
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uAspect, this.aspect);
    gl.uniform2f(u.uFocusA, sa.focus[0], sa.focus[1]);
    gl.uniform2f(u.uFocusB, sb.focus[0], sb.focus[1]);
    gl.uniform2f(u.uSunA, sa.sun?.[0] ?? 0, sa.sun?.[1] ?? 0);
    gl.uniform2f(u.uMouse, reduce ? 0 : m.sx, reduce ? 0 : m.sy);
    gl.uniform1f(u.uT, b === a ? 0 : f.t);
    gl.uniform1f(u.uPushA, f.pushA);
    gl.uniform1f(u.uPushB, f.pushB);
    gl.uniform1f(u.uNightA, sa.night ? f.nightA : 0);
    gl.uniform1f(u.uNightB, sb.night ? f.nightB : 0);
    gl.uniform1f(u.uTime, reduce ? 20 : (performance.now() - this.t0) / 1000);
    gl.uniform1f(u.uCloudsA, sa.clouds ? 1 : 0);
    gl.uniform1f(u.uCloudsB, sb.clouds ? 1 : 0);
    gl.uniform1f(u.uWaterA, sa.water ? 1 : 0);
    gl.uniform1f(u.uWaterB, sb.water ? 1 : 0);
    gl.uniform1f(u.uAtmoA, sa.atmo);
    gl.uniform1f(u.uAtmoB, sb.atmo);
    gl.uniform1f(u.uRaysA, sa.sun ? 1 : 0);
    gl.uniform1f(u.uDir, f.dir);
    gl.uniform1f(u.uDim, f.dim);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
