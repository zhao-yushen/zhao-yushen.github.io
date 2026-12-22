// The InsightFlow lake: one small profit model, and the river that draws it.
// Every stream is as wide as the money it carries. The shader (end of this file) and the HTML labels read the same numbers here,
// so what a visitor sees on the water and what they read next to it can never disagree.

import { Story, mix, type Cam } from './story';

/* ---------- money ---------- */

/** Teaching example: list price 100, 1,000 units sold, variable cost 70 a unit. */
export const BASE = { price: 100, qty: 1000, cost: 70 };

export type Profit = ReturnType<typeof profitOf>;

export function profitOf(discount: number, volume: number) {
  const price = BASE.price * (1 - discount / 100),
    qty = BASE.qty * (1 + volume / 100),
    unit = price - BASE.cost;
  const revenue = price * qty,
    cost = BASE.cost * qty,
    profit = revenue - cost;
  const baseRevenue = BASE.price * BASE.qty,
    baseProfit = (BASE.price - BASE.cost) * BASE.qty;
  return {
    discount,
    volume,
    price,
    qty,
    unit,
    revenue,
    cost,
    profit,
    baseProfit,
    revenueChange: (revenue / baseRevenue - 1) * 100,
    profitChange: (profit / baseProfit - 1) * 100,
    /** given away on the units that would have sold anyway */
    givenAway: (BASE.price - price) * BASE.qty,
    /** earned on the extra units, at the new price */
    wonBack: unit * (qty - BASE.qty),
    /** volume growth that brings profit back to where it was; null when every unit loses money */
    breakEven: unit > 0 ? ((BASE.price - BASE.cost) / unit - 1) * 100 : null,
  };
}

/** InsightFlow demo ledger, Q4 2025, simulated data. Thousands of pounds, in the order the money leaves. */
export const LEDGER = {
  gross: 1760,
  profit: 493.9,
  out: [
    { id: 'discount', label: '折扣', k: 118.5 },
    { id: 'refund', label: '退款', k: 38.1 },
    { id: 'cogs', label: '商品成本', k: 974.7 },
    { id: 'shipping', label: '物流', k: 43.3 },
    { id: 'payment', label: '支付', k: 26.8 },
    { id: 'marketing', label: '营销', k: 62.9 },
    { id: 'returns', label: '退货处理', k: 2.3 },
  ],
} as const;

/* ---------- river ---------- */

export const BANDS = 8;
/** Slot 0 is the profit; slots 1–7 are the outflows from the inside out, so the first to leave is the outermost. */
export const slotOf = (ledgerIndex: number) => 7 - ledgerIndex;
const COST = slotOf(2);

/** Width of the whole river, in lake units, for 100,000 yuan or for the full ledger. */
const K = 0.3;
const HORIZON = 0.607;
const AXIS = 0.565;

/** where each outflow leaves (0 = horizon, 1 = foreground), how far it drifts to the right, and how much of that way it lasts */
const LEDGER_PATH = [
  [0.07, 1.3, 0.34],
  [0.15, 1.15, 0.36],
  [0.24, 0.42, 0.98],
  [0.4, 0.36, 0.5],
  [0.49, 0.3, 0.56],
  [0.58, 0.235, 0.66],
  [0.68, 0.17, 0.78],
];

const water = (y: number) => 0.09 + (y - 0.62) * 1.47;
const meander = (v: number) => 0.11 * Math.sin(1.15 / (v + 0.24) + 0.9);
const bend = (v: number, split: number) => Math.pow(Math.min(1, Math.max(0, (v - split) / (1 - split))), 1.35);

/** The patch of open water beside the river where the buoy floats: across it the price cut, towards the viewer the volume. */
export const PAD = { l: [-0.64, -0.29], v: [0.24, 0.6], discount: [0, 40], volume: [-20, 100] } as const;
const depthOf = (v: number) => 1 / (0.1 + 0.9 * v);
const far = depthOf(PAD.v[0]),
  close = depthOf(PAD.v[1]);

type LakeCam = Cam & { river: number };
/** One camera position per screen of the story. */
const WIDE: LakeCam[] = [
  { x: 0.47, y: 0.58, z: 1.1, push: 0, river: 1 },
  { x: 0.42, y: 0.78, z: 1.42, push: 0.12, river: 1 },
  { x: 0.56, y: 0.7, z: 1.18, push: 0.05, river: 1 },
  { x: 0.6, y: 0.36, z: 1.22, push: 0.1, river: 0 },
  { x: 0.78, y: 0.66, z: 1.34, push: 0.12, river: 0 },
];
const TALL: LakeCam[] = [
  { x: 0.57, y: 0.68, z: 1.35, push: 0, river: 1 },
  { x: 0.55, y: 0.76, z: 1.3, push: 0.06, river: 1 },
  { x: 0.6, y: 0.7, z: 1.12, push: 0.04, river: 1 },
  { x: 0.74, y: 0.42, z: 1.12, push: 0.06, river: 0 },
  { x: 0.9, y: 0.52, z: 1.2, push: 0.1, river: 0 },
];
export const SHOTS = WIDE.length;
export const STEP = 1.15;

class Lake extends Story<LakeCam> {
  /** width, split, drift and fate (0 = profit, 1 + where it ends) for each of the eight streams */
  bands = new Float32Array(BANDS * 4);
  ghost = 0;
  hot = -1;
  unit = 1;
  model = profitOf(0, 0);
  /** ledger outflows the visitor has cut off, by slot */
  cut = new Set<number>();
  /** the buoy on the water: where it floats, and how much it has just stirred the lake */
  private buoy: [number, number] = [0, 0];
  private stir = 0;
  private aim = new Float32Array(BANDS * 4);

  protected tick(dt: number, first: boolean) {
    const { aspect, image } = this.view,
      pos = this.at;
    this.unit = Math.min(1, Math.max(0.36, (0.94 * Math.min(1, aspect / image)) / 0.8));
    this.target(pos > 1.5 ? 1 : 0);
    const f = first || this.calm ? 1 : 1 - Math.exp(-dt * 5.2);
    for (let n = 0; n < this.bands.length; n++) this.bands[n] = mix(this.bands[n], this.aim[n], f);
    const was = this.buoy;
    this.buoy = this.afloat(this.model.discount, this.model.volume);
    this.stir = first || this.calm ? 0 : Math.min(1, this.stir * Math.exp(-dt * 1.6) + Math.hypot(this.buoy[0] - was[0], (this.buoy[1] - was[1]) * 0.4) * 9);
    this.ghost = mix(this.ghost, pos < 1.5 && this.model.discount + Math.abs(this.model.volume) > 0 ? 1 : 0, f);
  }

  upload(gl: WebGLRenderingContext, u: Record<string, WebGLUniformLocation | null>) {
    gl.uniform1f(u.uRiver, this.cam.river);
    gl.uniform4fv(u.uBand, this.bands);
    gl.uniform1f(u.uUnit, this.unit);
    gl.uniform1f(u.uGhost, this.ghost);
    gl.uniform1f(u.uHot, this.hot);
    gl.uniform4f(u.uBuoy, this.buoy[0], this.buoy[1], this.narrow ? 0 : Math.max(0, 1 - this.at * 2.2), this.stir);
  }

  private set(slot: number, w: number, split: number, drift: number, fate: number) {
    this.aim.set([w, split, drift, fate], slot * 4);
  }

  private target(ledger: 0 | 1) {
    if (ledger) {
      const s = K / LEDGER.gross;
      this.set(0, (LEDGER.profit + this.saved) * s, 0.3, -0.1, 0);
      LEDGER.out.forEach((o, n) => this.set(slotOf(n), this.cut.has(slotOf(n)) ? 0 : o.k * s, LEDGER_PATH[n][0], LEDGER_PATH[n][1], 1 + LEDGER_PATH[n][2]));
      return;
    }
    const s = K / 100000,
      m = this.model;
    LEDGER.out.forEach((_, n) => this.set(slotOf(n), 0, LEDGER_PATH[n][0], LEDGER_PATH[n][1], 1 + LEDGER_PATH[n][2]));
    this.set(0, Math.max(0, m.profit) * s, 0.3, -0.1, 0);
    this.set(COST, Math.min(m.cost, m.revenue) * s, 0.3, 0.2, 2);
  }

  /** What the cut streams were carrying, thousands of pounds. */
  get saved() {
    return LEDGER.out.reduce((a, o, n) => a + (this.cut.has(slotOf(n)) ? o.k : 0), 0);
  }

  /** Middle of a ledger outflow from where it has left the river to where it runs dry, in picture coordinates. */
  course(n: number): [number, number][] {
    const [split, , end] = LEDGER_PATH[n];
    return Array.from({ length: 12 }, (_, i) => {
      const [l, r, y] = this.span(slotOf(n), split + (1 - split) * end * mix(0.3, 1, i / 11));
      return [(l + r) / 2, y];
    });
  }

  /** Ground position of the buoy for a price cut and a change in volume (both in percent): sideways, and distance. */
  private afloat(discount: number, volume: number): [number, number] {
    const a = (discount - PAD.discount[0]) / (PAD.discount[1] - PAD.discount[0]),
      b = (volume - PAD.volume[0]) / (PAD.volume[1] - PAD.volume[0]);
    return [mix(PAD.l[0], PAD.l[1], a), mix(far, close, b)];
  }
  /** The same place in picture coordinates. */
  pad(discount: number, volume: number): [number, number] {
    const [g, z] = this.afloat(discount, volume),
      v = (1 / z - 0.1) / 0.9;
    return [AXIS + (g / z) * this.unit, HORIZON + v * (1 - HORIZON)];
  }
  /** What a place on the screen (fractions) means on the pad, kept within its edges. */
  unpad(u: number, w: number): [number, number] {
    let [x, y] = this.toPicture(u, w);
    // take the parallax out, so the buoy stays exactly under the pointer
    for (let i = 0; i < 2; i++) {
      const at = this.toPicture(...this.toScreen(x, y)),
        to = this.toPicture(u, w);
      x += to[0] - at[0];
      y += to[1] - at[1];
    }
    const z = depthOf(Math.max(0.02, (y - HORIZON) / (1 - HORIZON))),
      g = ((x - AXIS) * z) / this.unit;
    const hold = (k: number) => Math.min(1, Math.max(0, k));
    return [mix(PAD.discount[0], PAD.discount[1], hold((g - PAD.l[0]) / (PAD.l[1] - PAD.l[0]))), mix(PAD.volume[0], PAD.volume[1], hold((z - far) / (close - far)))];
  }

  /** Distance at which a ledger outflow is labelled: where it has nearly run dry, or evenly spaced on a phone. */
  tail(n: number) {
    if (this.narrow) return [0.34, 0.415, 0.5, 0.585, 0.66, 0.735, 0.81][n];
    if (LEDGER.out[n].id === 'cogs') return 0.6;
    const [split, , end] = LEDGER_PATH[n];
    return split + (1 - split) * end * 0.86;
  }

  /** Left and right edge of a stream at distance `v`, in picture coordinates. */
  span(slot: number, v: number): [number, number, number] {
    const b = this.bands;
    let total = 0,
      before = 0;
    for (let n = 0; n < BANDS; n++) {
      total += b[n * 4];
      if (n < slot) before += b[n * 4];
    }
    const l = meander(v) - total / 2 + before + b[slot * 4 + 2] * bend(v, b[slot * 4 + 1]);
    const sc = (0.1 + 0.9 * v) * this.unit;
    return [AXIS + l * sc, AXIS + (l + b[slot * 4]) * sc, HORIZON + v * (1 - HORIZON)];
  }

  /** A point on the water at distance `v` (0 = horizon, 1 = foreground). */
  lakeAt(v: number): [number, number] {
    return [AXIS, HORIZON + v * (1 - HORIZON)];
  }

  /** Where the edge of the profit stream was before the price cut (the dashed line in the shader). */
  was(v: number): [number, number] {
    const [l, , y] = this.span(0, v);
    return [l + 0.09 * (0.1 + 0.9 * v) * this.unit, y];
  }

  /** Fractions of the screen for a point on the water. */
  toScreen(x: number, y: number): [number, number] {
    return super.toScreen(x, y, Math.max(0, water(y)));
  }
}

export const lake = new Lake(WIDE, TALL, STEP);

export const LAKE_GLSL = `
uniform vec4 uBand[8]; // width, split, drift, and 0 for profit or 1 + the point where an outflow has faded away
uniform float uRiver, uUnit, uGhost, uHot;
uniform vec4 uBuoy; // sideways, distance, whether it floats here, and how much it has stirred the water

// The river lies flat on the lake: everything is measured in ground units that shrink towards the horizon.
// Geometry must stay in step with Lake.span() above, which places the labels.
// Colours are taken from the photograph: lit glacier ice, the sunset on the water, the rose of the evening clouds.
const vec3 ICE = vec3(0.63, 0.78, 0.90), SUN = vec3(0.98, 0.77, 0.55), ROSE = vec3(0.74, 0.42, 0.45);

vec3 river(vec3 c, sampler2D pic, vec2 t, float d, float zoom){
  float v = (t.y - 0.607) / 0.393;
  if (v < 0.004) return c;
  float rock = smoothstep(0.04, 0.1, d - (0.09 + (t.y - 0.62) * 1.47)); // ice and rock stand in front of the water
  if (rock > 0.98) return c;
  float z = 1.0 / (v + 0.14);

  // a few low sparks where the lake already catches the light
  float tw = noise(vec2(t.x * 210.0, z * 46.0 + uTime * 0.7)) * noise(vec2(t.x * 90.0 + uTime * 0.5, z * 31.0));
  c += c * smoothstep(0.58, 0.85, tw) * smoothstep(0.05, 0.3, v) * (1.0 - rock) * 0.6;
  if (uRiver < 0.004) return c;

  float sc = (0.1 + 0.9 * v) * uUnit;
  float g = (t.x - 0.565) / sc;
  float px = frame(zoom).x / uRes.x / sc; // one screen pixel in ground units
  if (uBuoy.z > 0.004) {
    // rings run out from the buoy, and its small light lies on the water
    float r = length(vec2((g - uBuoy.x) * 1.28, 1.0 / (0.1 + 0.9 * v) - uBuoy.y));
    float ring = sin(r * 118.0 - uTime * 4.6) * exp(-r * mix(17.0, 7.5, uBuoy.w)) * (0.26 + 0.9 * uBuoy.w);
    vec3 mirror = texture2D(pic, clamp(t + vec2(ring * 0.004, ring * 0.007), 0.002, 0.998)).rgb;
    float on = uBuoy.z * (1.0 - rock) * smoothstep(1.1, 0.5, r);
    c = mix(c, mirror * (1.0 + ring * 0.55), on);
    c += SUN * (exp(-r * r * 420.0) * 0.34 + exp(-r * 13.0) * 0.10) * on;
  }
  float total = 0.0, reach = 0.0;
  for (int i = 0; i < 8; i++) { total += uBand[i].x; if (uBand[i].x > 0.0002) reach = max(reach, uBand[i].z); }
  float left = 0.11 * sin(1.15 / (v + 0.24) + 0.9) - total * 0.5;
  if (g < left - 0.3 || g > left + total + reach + 0.16) return c;

  float ge = g + (noise(vec2(g * 16.0, z * 3.4 + uTime * 0.5)) - 0.5) * 0.008; // living banks
  float swell = fbm(vec2(g * 13.0, z * 1.7 + uTime * 0.34));
  float body = 0.0, foam = 0.0, near = 9.0, lit = 0.0, lane = 0.0;
  vec3 tint = vec3(0.0);
  float at = left, prevR = -9.0, h = px * 0.9;
  for (int i = 0; i < 8; i++) {
    vec4 b = uBand[i];
    if (b.x > 0.00006) {
      float k = clamp((v - b.y) / (1.0 - b.y), 0.0, 1.0);
      float l = at + b.z * pow(k, 1.35);
      float w = max(b.x, px * 1.6);
      float r = l + w;
      float cov = clamp((min(r, ge + h) - max(l, ge - h)) / (2.0 * h), 0.0, 1.0);
      float end = max(b.w - 1.0, 0.05);
      float fade = b.w > 0.5 ? 1.0 - smoothstep(end * 0.55, end, k) : 1.0; // what is spent sinks back into the lake
      float turn = smoothstep(0.0, b.w > 0.5 ? min(0.34, end * 0.45) : 0.34, k + (swell - 0.47) * 0.1);
      vec3 hue = mix(ICE, b.w > 0.5 ? ROSE : SUN, turn);
      float hot = 1.0 - step(0.5, abs(float(i) - uHot));
      cov *= fade;
      body += cov; tint += hue * cov; lit += cov * hot;
      lane += cov * (ge - l + float(i) * 1.7 * turn);
      float open = smoothstep(px, px * 6.0, l - prevR);
      foam += (exp(-abs(ge - l) / (0.0045 + px)) + (prevR > -8.0 ? exp(-abs(ge - prevR) / (0.0045 + px)) : 0.0)) * open * fade;
      near = min(near, max(l - ge, ge - r) + (1.0 - fade) * 0.3);
      prevR = r;
      at += b.x;
    }
  }
  foam += exp(-abs(ge - prevR) / (0.0045 + px)) * (uBand[7].x > 0.0002 ? 0.0 : 1.0);
  float inside = min(body, 1.0);
  float veil = smoothstep(0.0, 0.1, v) * (1.0 - rock) * uRiver;
  vec3 hue = body > 0.001 ? tint / max(body, 0.001) : ICE;

  // current: long bright threads that follow each stream round its bends
  float q = body > 0.001 ? lane / max(body, 0.001) : g;
  float calm = smoothstep(0.1, 0.42, v); // too far away to make out single threads
  float a = noise(vec2(q * 52.0 + swell * 1.2, z * 1.3 + uTime * 0.6)), e = noise(vec2(q * 132.0 + 7.0 + swell * 1.6, z * 2.4 + uTime * 1.25));
  float thread = pow(1.0 - abs(2.0 * a - 1.0), 6.0) * (1.0 - smoothstep(0.25, 0.7, px * 52.0)) * calm;
  float fine = pow(1.0 - abs(2.0 * e - 1.0), 5.0) * (1.0 - smoothstep(0.25, 0.7, px * 132.0)) * calm;

  vec3 under = texture2D(pic, clamp(t + vec2((swell - 0.47) * 0.045, (a - 0.5) * 0.018) * sc, 0.002, 0.998)).rgb;
  float lum = dot(under, vec3(0.3, 0.59, 0.11));
  float deep = smoothstep(0.0, 0.05, -near); // darker in the middle, bright towards the banks
  vec3 water = under * mix(vec3(1.0), hue, 0.62) * 0.8 + hue * (0.08 + 0.24 * swell + 0.3 * lum) * mix(1.2, 0.86, deep);
  water += hue * thread * (0.1 + 0.34 * lum) + mix(hue, vec3(1.0), 0.7) * fine * smoothstep(0.44, 0.74, swell) * 0.34;
  water += hue * lit * 0.24;
  c = mix(c, water, inside * veil * 0.93);
  float broken = 0.35 + 0.65 * noise(vec2(g * 30.0, z * 7.0 + uTime * 0.9));
  c += mix(hue, vec3(1.0), 0.6) * min(foam, 1.0) * broken * veil * 0.4;
  c += hue * exp(-max(near, 0.0) * 26.0) * (1.0 - inside) * veil * 0.05; // light thrown on the lake

  // where the profit used to reach
  if (uGhost > 0.01) {
    float k = clamp((v - uBand[0].y) / (1.0 - uBand[0].y), 0.0, 1.0);
    float was = left + uBand[0].z * pow(k, 1.35) + 0.09;
    float on = smoothstep(0.3, 0.42, k) * uGhost * (1.0 - rock) * uRiver;
    c += vec3(1.0, 0.88, 0.64) * exp(-pow((g - was) / (px * 1.2), 2.0)) * step(0.42, fract(z * 9.0)) * on * 0.85;
  }
  return c;
}
`;
