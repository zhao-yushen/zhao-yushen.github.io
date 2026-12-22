import { Story, mix, type Cam } from './story';

// SEA Scout: night, and one lamp in the hut on the cliff. The visitor aims it over the water and finds the costs that lie below the surface.

/** Synthetic demo product VN001 from the public SEA Scout repository, yuan per unit (reports/demo/02_profit_audit.csv). */
export const PRODUCT = { name: '鞋袋旅行收纳套装', gross: 38.18, goods: 11.5, freight: 10.2 };
export const REEFS = [
  { id: 'coupon', label: '优惠券', yuan: 1.91, at: [0.455, 0.56], tall: [0.508, 0.541] },
  { id: 'refund', label: '预计退款，扣掉能再卖的', yuan: 2.82, at: [0.385, 0.65], tall: [0.413, 0.71] },
  { id: 'platform', label: '平台佣金、交易和换汇', yuan: 4.4, at: [0.6, 0.585], tall: [0.412, 0.622] },
  { id: 'fixed', label: '仓配、杂费和月固定分摊', yuan: 4.4, at: [0.645, 0.8], tall: [0.511, 0.722] },
  { id: 'ads', label: '广告', yuan: 3.26, at: [0.535, 0.7], tall: [0.512, 0.63] },
] as const;

/** The opening of the stone arch, picture coordinates, and the water in front of it. */
export const GATE = { x: 0.808, y: 0.462, water: 0.565 };

type OceanCam = Cam & { dark: number };
const WIDE: OceanCam[] = [
  { x: 0.6, y: 0.47, z: 1.05, push: 0, dark: 0.62 },
  { x: 0.72, y: 0.46, z: 1.34, push: 0.08, dark: 0.25 },
  { x: 0.86, y: 0.3, z: 1.6, push: 0.1, dark: 0.12 },
];
const TALL: OceanCam[] = [
  { x: 0.46, y: 0.59, z: 1.15, push: 0, dark: 0.58 },
  { x: 0.76, y: 0.46, z: 1.05, push: 0.04, dark: 0.3 },
  { x: 0.86, y: 0.32, z: 1.2, push: 0.05, dark: 0.15 },
];

class Ocean extends Story<OceanCam> {
  /** where the lamp points, picture coordinates */
  aim: [number, number] = [0.45, 0.64];
  private spot: [number, number] = [0.45, 0.64];
  steered = false;
  found = new Float32Array(REEFS.length);
  known = new Set<number>();
  /** light in the arch: 1 just after something was let through, −1 just after something was turned back */
  private gate = 0;
  private splash: [number, number, number] = [0, 0, 9];
  answer(let_through: boolean) {
    this.gate = let_through ? 1 : -1;
  }
  /** Something falls into the sea at a place on the screen (fractions). */
  drop(u: number, v: number) {
    const [x, y] = this.toPicture(u, v);
    this.splash = [x, Math.max(0.55, y), 0];
  }
  private idle = 0;
  private data = new Float32Array(REEFS.length * 4);

  constructor() {
    super(WIDE, TALL, 1.2);
  }
  /** Point the lamp at a place on the screen (fractions). */
  point(u: number, v: number) {
    const [x, y] = this.toPicture(u, v);
    this.steered = true;
    this.idle = 0;
    this.aim = [x, Math.max(0.52, Math.min(0.9, y))];
  }
  /** Where reef `i` lies, in picture coordinates. */
  place(i: number) {
    return REEFS[i][this.narrow ? 'tall' : 'at'];
  }
  /** Index of the reef under the light, or −1. */
  hit() {
    return REEFS.findIndex((_, i) => Math.hypot((this.place(i)[0] - this.spot[0]) * 1.78, (this.place(i)[1] - this.spot[1]) * 2.2) < 0.11);
  }
  protected tick(dt: number, first: boolean) {
    this.idle += dt;
    this.gate *= Math.exp(-dt * 1.5);
    this.splash[2] += dt;
    if (!this.steered && !this.calm) this.aim = this.narrow ? [0.46 + 0.07 * Math.sin(this.time * 0.42), 0.63 + 0.05 * Math.sin(this.time * 0.71)] : [0.54 + 0.17 * Math.sin(this.time * 0.42), 0.635 + 0.045 * Math.sin(this.time * 0.71)];
    const f = first || this.calm ? 1 : 1 - Math.exp(-dt * 7);
    this.spot = [mix(this.spot[0], this.aim[0], f), mix(this.spot[1], this.aim[1], f)];
    REEFS.forEach((r, i) => {
      this.found[i] = mix(this.found[i], this.known.has(i) ? 1 : 0, this.calm ? 1 : 1 - Math.exp(-dt * 3));
      const [x, y] = this.place(i);
      this.data.set([x, y, (0.072 + 0.16 * (y - 0.5) + r.yuan * 0.0085) * (this.narrow ? 0.5 : 1), this.found[i]], i * 4);
    });
  }
  upload(gl: WebGLRenderingContext, u: Record<string, WebGLUniformLocation | null>) {
    const on = Math.max(0, 1 - this.at * 1.6);
    gl.uniform4f(u.uBeam, this.spot[0], this.spot[1], on, this.cam.dark);
    gl.uniform4fv(u.uReef, this.data);
    gl.uniform1f(u.uGate, this.calm ? 0 : this.gate);
    gl.uniform3f(u.uSplash, this.splash[0], this.splash[1], this.calm ? 9 : this.splash[2]);
  }
}
export const ocean = new Ocean();

export const OCEAN_GLSL = `
uniform vec4 uBeam; // where the lamp points, its strength, and how dark the night is
uniform vec4 uReef[5]; // place, size, 1 once found
uniform float uGate;   // the arch answers: gold when it lets something through, red when it does not
uniform vec3 uSplash;  // place on the water, seconds since something fell in

vec3 ocean(vec3 c, sampler2D pic, vec2 t, float d){
  vec3 day = c;
  c = mix(c, c * vec3(0.30, 0.36, 0.46), uBeam.w);
  vec2 lamp = vec2(0.927, 0.131), asp = vec2(uAspect, 1.0);
  float hut = length((t - lamp) * asp);
  c += vec3(1.0, 0.72, 0.38) * (exp(-hut * 60.0) * 0.8 + exp(-hut * 14.0) * 0.12);
  float on = uBeam.z;
  float sea = smoothstep(0.503, 0.512, t.y);
  float rock = smoothstep(0.045, 0.09, d - (0.055 + (t.y - 0.55) * 1.07)) * sea;
  float R = 0.115 + 0.3 * (uBeam.y - 0.5);
  vec2 e = (t - uBeam.xy) * vec2(uAspect, 2.3);
  float chop = noise(vec2(t.x * 60.0, t.y * 150.0 + uTime * 1.2)) - 0.5;
  float pool = exp(-pow(length(e) / R, 2.0) * 1.15 + chop * 0.5) * sea * (1.0 - rock) * on;

  for (int i = 0; i < 5; i++) {
    vec4 r = uReef[i];
    float see = max(pool, r.w * 0.72) * sea * (1.0 - rock);
    if (see > 0.01) {
      // the reefs are real: two rocks from the right-hand shore of this photograph, with their own surf
      bool surf = i != 0; // the smallest one is a plain skerry
      vec4 from = surf ? vec4(0.882, 0.6235, 0.050, 0.0295) : vec4(0.601, 0.5275, 0.030, 0.0145);
      vec2 q = (t - r.xy) * vec2(uAspect, uAspect * from.z / from.w) / r.z;
      if (i == 1 || i == 2) q.x = -q.x;
      float away = length(q * vec2(1.0, 0.94));
      if (away < 1.0) {
        vec2 sway = vec2(noise(vec2(t.x * 90.0, uTime * 0.8)), noise(vec2(t.x * 70.0 + 9.0, uTime * 0.9))) - 0.5;
        vec3 rock3 = texture2D(pic, from.xy + q * from.zw + sway * vec2(0.0012, 0.0016)).rgb;
        float lum = dot(rock3, vec3(0.3, 0.59, 0.11));
        // keep the dark stone and the white surf, let the borrowed water go
        float keep = max(1.0 - smoothstep(0.13, 0.24, lum), smoothstep(0.0, 0.07, rock3.b - rock3.r + 0.035) * smoothstep(0.26, 0.5, lum));
        rock3 = pow(rock3, vec3(0.74)) * vec3(1.06, 0.88, 0.68) * (0.62 + 1.0 * pool);
        c = mix(c, rock3, keep * (1.0 - smoothstep(0.62, 1.0, away + chop * 0.3)) * smoothstep(0.0, 0.55, see));
      }
    }
  }
  float wave = smoothstep(0.42, 0.95, noise(vec2(t.x * 130.0, t.y * 330.0 + uTime * 1.6)));
  c += (day * vec3(1.9, 1.45, 0.85) + vec3(0.15, 0.115, 0.055) + vec3(1.0, 0.84, 0.56) * wave * 0.2) * pool * 0.62;

  if (abs(uGate) > 0.01) {
    vec2 q = (t - vec2(0.809, 0.470)) * vec2(uAspect, 0.86);
    float r = length(q), far = 1.0 - smoothstep(0.02, 0.06, d), lum = dot(day, vec3(0.3, 0.59, 0.11));
    vec3 tone = uGate > 0.0 ? vec3(1.0, 0.80, 0.46) : vec3(0.95, 0.36, 0.24);
    float path = sea * exp(-pow((t.x - 0.80) * 11.0, 2.0)) * exp(-(t.y - 0.52) * 7.0); // it also falls on the water in front
    c += tone * abs(uGate) * (uGate > 0.0 ? 0.85 : 0.62) * (exp(-r * r * 210.0) * mix(0.10, 0.95, far) + exp(-r * 9.0) * 0.22 + path * (0.1 + 1.5 * lum) * 0.8);
  }
  if (uSplash.z < 2.6) {
    float age = uSplash.z, dx = (t.x - uSplash.x) * uAspect, dy = t.y - uSplash.y;
    float r = length(vec2(dx, dy * 5.2)), rough = noise(vec2(t.x * 160.0, t.y * 420.0 + age * 3.0));
    float ring = exp(-pow((r - age * 0.085) / 0.010, 2.0)) + 0.6 * exp(-pow((r - age * 0.05) / 0.008, 2.0));
    c += vec3(0.80, 0.88, 0.98) * ring * (0.35 + 0.9 * rough) * exp(-age * 1.9) * sea * (1.0 - rock) * 0.75;
    // a short crown of spray
    float up = -dy, h = 0.075 * age * (1.0 - age / 0.95) * 4.0;
    float jet = age < 0.95 && up > 0.0 ? smoothstep(h, h * 0.2, up) * smoothstep(0.030 + 0.03 * age, 0.0, abs(dx) - up * 0.16) : 0.0;
    float drops = smoothstep(0.42, 0.78, noise(vec2(t.x * 420.0, t.y * 260.0 + age * 26.0)));
    c += vec3(0.86, 0.93, 1.0) * jet * (0.18 + 0.82 * drops) * 0.62;
  }

  if (on > 0.004) {
    vec2 ax = (uBeam.xy - lamp) * asp, p = (t - lamp) * asp;
    float L = length(ax);
    vec2 u = ax / L;
    float a = dot(p, u), o = abs(p.x * u.y - p.y * u.x);
    float w = mix(0.004, R * 0.92, clamp(a / L, 0.0, 1.0));
    float cone = smoothstep(w, w * 0.12, o) * step(0.0, a) * (1.0 - smoothstep(L * 0.86, L * 1.02, a));
    cone *= (0.55 + 0.6 * fbm(vec2(a * 7.0 - uTime * 0.25, o * 24.0))) * mix(1.0, 0.36, clamp(a / L, 0.0, 1.0));
    c += vec3(1.0, 0.86, 0.60) * cone * on * 0.42 * (1.0 - smoothstep(0.3, 0.5, d));
  }
  return c;
}
`;
