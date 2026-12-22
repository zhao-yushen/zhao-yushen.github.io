import { Story, mix, smooth, type Cam } from './story';

// 钨、钼: numbers stand in the desert like monuments, half hidden by real dunes, and the tungsten price is a dune you can walk along.
// The camera travels sideways; between two stops a sandstorm passes and the monuments are exchanged behind it.

/** APT price in China, 10,000 yuan a tonne. Points as in the deck (page 6), not evenly spaced in time. */
export const PRICE = [
  { when: '2025.01', p: 21.1, note: '出口管制之前' },
  { when: '2025.10', p: 40.5, note: '第 10 号公告后，开采指标又降 6.45%，惜售推着价格爬坡' },
  { when: '2025.12', p: 67.5, note: '2025 全年涨 220%' },
  { when: '2026.01', p: 90, note: '对日管制升级，补库情绪接上' },
  { when: '2026.03', p: 150, note: '抢货冲到顶点' },
  { when: '2026.06', p: 79, note: '下游刀具厂传不动高价，需求急冻' },
  { when: '2026.08', p: 61, note: '去库存，继续回落' },
  { when: '2026.10', p: 47, note: '回踩谷底' },
  { when: '2026.11', p: 56, note: '减产托底，企稳在管制前的 2.65 倍' },
] as const;

/** The part of the picture the drawn layer covers. */
const BOX = { x: 0.04, y: 0.04, w: 0.92, h: 0.96 };
/** where the price dune begins and ends; a phone shows a much narrower slice of the picture */
const SPAN = { wide: [0.2, 0.81], tall: [0.415, 0.612] } as const;

/** Height of the price dune at picture x, a smooth curve through every price point. */
function crest(x: number, [X0, X1]: readonly [number, number], tall: number) {
  const n = PRICE.length - 1,
    f = Math.min(n, Math.max(0, ((x - X0) / (X1 - X0)) * n)),
    i = Math.min(n - 1, Math.floor(f)),
    k = f - i,
    P = (j: number) => PRICE[Math.min(n, Math.max(0, j))].p;
  const m0 = i === 4 ? -58 : (P(i + 1) - P(i - 1)) / 2.6,
    m1 = i === 3 ? 62 : (P(i + 2) - P(i)) / 2.6;
  const v = (2 * k ** 3 - 3 * k ** 2 + 1) * P(i) + (k ** 3 - 2 * k ** 2 + k) * m0 + (-2 * k ** 3 + 3 * k ** 2) * P(i + 1) + (k ** 3 - k ** 2) * m1;
  const out = x < X0 ? (X0 - x) * 0.22 : x > X1 ? (x - X1) * 0.3 : 0;
  return 0.93 - (v / 150) * tall + out;
}

const WIDE: Cam[] = [
  { x: 0.43, y: 0.5, z: 1.16, push: 0 },
  { x: 0.505, y: 0.56, z: 1.2, push: 0 },
  { x: 0.56, y: 0.5, z: 1.16, push: 0.04 },
  { x: 0.62, y: 0.48, z: 1.24, push: 0.08 },
  { x: 0.8, y: 0.42, z: 1.3, push: 0.1 },
];
const TALL: Cam[] = [
  { x: 0.52, y: 0.5, z: 1, push: 0 },
  { x: 0.515, y: 0.6, z: 1, push: 0 },
  { x: 0.6, y: 0.53, z: 1, push: 0.02 },
  { x: 0.63, y: 0.55, z: 1.05, push: 0.04 },
  { x: 0.82, y: 0.42, z: 1.1, push: 0.06 },
];

type Sign = { text: string; x: number; base: number; h: number; cn?: boolean };
/** Monuments per stop, in picture coordinates: centre, foot and height. The foot is lower than the dune in front, so sand covers it. */
const SIGNS: Record<number, [Sign[], Sign[]]> = {
  0: [[{ text: '79%', x: 0.448, base: 0.6, h: 0.365 }], [{ text: '79%', x: 0.515, base: 0.565, h: 0.135 }]],
  2: [
    [
      { text: '−23%', x: 0.36, base: 0.68, h: 0.14 },
      { text: '+198%', x: 0.63, base: 0.53, h: 0.2 },
    ],
    [
      { text: '−23%', x: 0.535, base: 0.588, h: 0.056 },
      { text: '+198%', x: 0.6, base: 0.5, h: 0.074 },
    ],
  ],
  3: [[{ text: '×3', x: 0.74, base: 0.585, h: 0.35 }], [{ text: '×3', x: 0.65, base: 0.53, h: 0.19 }]],
};

/** The dune over the last number (crest, foot, height) and the patch in which that number stands (centre, top, half width, height), in picture coordinates. */
const HEAP = { wide: [0.79, 0.62, 0.435], tall: [0.677, 0.56, 0.248] } as const;
const UNDER = { wide: [0.74, 0.25, 0.145, 0.33], tall: [0.65, 0.35, 0.078, 0.175] } as const;
/** resolution of the layer that remembers where the sand has been brushed away */
const DUST = { w: 368, h: 216 };

class Dunes extends Story {
  private canvas?: HTMLCanvasElement;
  private tex: WebGLTexture | null = null;
  private shown = '';
  private stale = false;
  private seen = 0;
  /** the visitor has uncovered the number (or asked for it) */
  cleared = false;
  private left = 1;
  private dust?: HTMLCanvasElement;
  private dustTex: WebGLTexture | null = null;
  private dusty = true;
  private swept = new Set<number>();
  private hand: [number, number, number] = [0, 0, 0];

  constructor() {
    super(WIDE, TALL, 1.1);
  }

  private get span() {
    return this.narrow ? SPAN.tall : SPAN.wide;
  }

  /** height of the highest price; lower where the window leaves little room above it */
  private get peak() {
    if (this.narrow) return this.view.aspect > 0.5 ? 0.36 : 0.43;
    return this.view.aspect > 1.95 ? 0.51 : 0.58;
  }

  /** Where price point `i` sits on the crest, in picture coordinates. */
  point(i: number): [number, number] {
    const x = mix(this.span[0], this.span[1], i / (PRICE.length - 1));
    return [x, crest(x, this.span, this.peak)];
  }

  private get heap() {
    return this.narrow ? HEAP.tall : HEAP.wide;
  }

  /** Brush the sand away along a stroke; both ends are fractions of the screen. */
  brush(from: [number, number], to: [number, number]) {
    const g = this.sand();
    if (!g || this.cleared) return;
    const [cx, y0, hw, h] = this.narrow ? UNDER.tall : UNDER.wide,
      a = this.toPicture(...from),
      b = this.toPicture(...to),
      r = hw * 0.4;
    this.hand = [b[0], b[1], 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r * 0.3)));
    for (let i = 1; i <= steps; i++) {
      const x = mix(a[0], b[0], i / steps),
        y = mix(a[1], b[1], i / steps),
        X = ((x - BOX.x) / BOX.w) * DUST.w,
        Y = ((y - BOX.y) / BOX.h) * DUST.h,
        R = (r / BOX.w) * DUST.w;
      const soft = g.createRadialGradient(X, Y, 0, X, Y, R);
      soft.addColorStop(0, 'rgba(0,0,0,0.62)');
      soft.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      soft.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = soft;
      g.fillRect(X - R, Y - R, R * 2, R * 2);
      // how much of the number has been uncovered, on a grid of 9 × 6 cells
      for (let k = 0; k < 54; k++) {
        const gx = cx + ((k % 9) / 4 - 1) * hw,
          gy = y0 + (Math.floor(k / 9) / 5) * h;
        if (Math.hypot(gx - x, (gy - y) / 1.777) < r * 0.62) this.swept.add(k);
      }
    }
    this.dusty = true;
    if (this.swept.size >= 33) this.cleared = true;
  }
  private sand() {
    if (this.dust) return this.dust.getContext('2d');
    if (typeof document === 'undefined') return null;
    this.dust = document.createElement('canvas');
    Object.assign(this.dust, { width: DUST.w, height: DUST.h });
    const g = this.dust.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, DUST.w, DUST.h);
    return g;
  }

  protected tick(dt = 0) {
    this.hand[2] *= Math.exp(-dt * 3);
    this.left = this.calm ? (this.cleared ? 0 : 1) : Math.max(0, this.left - (this.cleared ? dt / 1.5 : 0));
    const near = Math.round(this.at),
      key = `${near}${this.peak}`;
    if (key !== this.shown && typeof document !== 'undefined') {
      this.shown = key;
      this.paint(near);
    }
    // a freshly cut monument appears only as the storm clears
    this.seen = this.calm ? 1 : 1 - smooth(0.12, 0.46, Math.abs(this.at - near));
  }

  private paint(shot: number) {
    const c = (this.canvas ??= document.createElement('canvas')),
      W = (c.width = 2048),
      H = (c.height = Math.round((2048 * BOX.h * 1441) / (BOX.w * 2560)));
    const g = c.getContext('2d')!,
      X = (x: number) => ((x - BOX.x) / BOX.w) * W,
      Y = (y: number) => ((y - BOX.y) / BOX.h) * H;
    const draw = () => {
      if (Math.round(this.at) !== shot) return;
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (const s of SIGNS[shot]?.[this.narrow ? 1 : 0] ?? []) {
        const px = (s.h / BOX.h) * H;
        g.font = `800 ${px / 0.7}px "Cinzel Variable", serif`; // capitals are 0.7 em tall
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillStyle = '#f00';
        g.fillText(s.text, X(s.x), Y(s.base));
      }
      if (shot === 1) {
        // green: the dune; blue: the side the evening sun reaches
        const line = new Path2D();
        line.moveTo(0, H);
        for (let i = 0; i <= 240; i++) {
          const x = BOX.x + (i / 240) * BOX.w;
          line.lineTo(X(x), Y(crest(x, this.span, this.peak)));
        }
        line.lineTo(W, H);
        line.closePath();
        g.fillStyle = '#0f0';
        g.fill(line);
        const [px, py] = this.point(4);
        const lit = new Path2D();
        lit.moveTo(X(px), Y(py) - 3);
        lit.bezierCurveTo(X(px - 0.005), Y(0.46), X(px + 0.055), Y(0.52), X(px + 0.02), Y(0.62));
        lit.bezierCurveTo(X(px - 0.015), Y(0.72), X(px - 0.09), Y(0.76), X(px - 0.1), Y(0.86));
        lit.bezierCurveTo(X(px - 0.105), Y(0.93), X(px - 0.17), Y(0.97), X(px - 0.19), Y(1.02));
        lit.lineTo(W, H * 1.02);
        lit.lineTo(W, 0);
        lit.closePath();
        g.save();
        g.clip(line);
        g.fillStyle = '#00f';
        g.fill(lit);
        g.restore();
      }
      this.stale = true;
    };
    draw();
    document.fonts?.load('800 80px "Cinzel Variable"', '79%−+×').then(draw, () => {});
  }

  upload(gl: WebGLRenderingContext, u: Record<string, WebGLUniformLocation | null>) {
    gl.activeTexture(gl.TEXTURE6);
    if (!this.tex) {
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    } else gl.bindTexture(gl.TEXTURE_2D, this.tex);
    if (this.stale && this.canvas) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.canvas);
      this.stale = false;
    }
    gl.uniform1i(u.uSign, 6);
    gl.uniform4f(u.uSignBox, BOX.x, BOX.y, BOX.w, BOX.h);
    gl.uniform1f(u.uSignOn, this.seen);
    gl.uniform1f(u.uGust, this.between);
    const heap = this.left > 0 && Math.round(this.at) === 3;
    gl.uniform1f(u.uHeapOn, heap ? this.left : 0);
    if (!heap) return;
    gl.activeTexture(gl.TEXTURE7);
    if (!this.dustTex) {
      this.dustTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.dustTex);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    } else gl.bindTexture(gl.TEXTURE_2D, this.dustTex);
    if (this.dusty && this.sand()) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.dust!);
      this.dusty = false;
    }
    gl.uniform1i(u.uDust, 7);
    const [crest, foot, height] = this.heap;
    gl.uniform3f(u.uHeap, crest, foot, height);
    gl.uniform3f(u.uHand, ...this.hand);
  }
}

export const dunes = new Dunes();

export const DUNES_GLSL = `
uniform sampler2D uSign; // red: monuments, green: the price dune, blue: its sunlit side
uniform vec4 uSignBox;
uniform float uSignOn, uGust;
uniform sampler2D uDust; // 1 where sand still lies, 0 where it was brushed away
uniform vec3 uHeap;      // crest, foot, height
uniform vec3 uHand;      // where the sand is being brushed, and how hard
uniform float uHeapOn;

vec3 signAt(vec2 t){ vec2 q = (t - uSignBox.xy) / uSignBox.zw; vec2 in01 = step(vec2(0.001), q) * step(q, vec2(0.999)); return texture2D(uSign, q).rgb * in01.x * in01.y; }

// Wind ripples: finer towards the horizon, bent by the ground.
float ripple(vec2 t){
  float bend = noise(t * vec2(7.0, 11.0)) * 5.0 + noise(t * vec2(19.0, 31.0)) * 1.4;
  float r = sin(150.0 / (t.y + 0.16) + 34.0 * t.x + bend);
  return (r * 0.5 + 0.5) * (0.55 + 0.9 * noise(t * vec2(13.0, 17.0) + 3.0));
}

// Skyline of the dune that has drifted over the number: two long slopes, no steeper than sand can lie.
float heapTop(float x){
  float q = x - uHeap.x;
  return uHeap.y - uHeap.z + (q < 0.0 ? -0.72 * q : 0.80 * q) - 0.006 * exp(-q * q * 900.0) + 0.004 * sin(x * 31.0) * smoothstep(0.02, 0.2, abs(q));
}

vec3 heap(vec3 c, sampler2D pic, vec2 t, float d){
  float top = heapTop(t.x), deep = t.y - top;
  float in0 = smoothstep(-0.0010, 0.0010, deep) * (1.0 - smoothstep(0.125, 0.185, d + (noise(t * vec2(60.0, 130.0)) - 0.5) * 0.05));
  in0 *= 1.0 - smoothstep(uHeap.y - 0.05, uHeap.y + 0.01, t.y + noise(t * vec2(24.0, 9.0)) * 0.035);
  if (in0 > 0.002) {
    vec2 q = (t - uSignBox.xy) / uSignBox.zw;
    float grain = noise(t * vec2(170.0, 240.0)), torn = fbm(t * vec2(13.0, 26.0)) - 0.47;
    // the last sand runs off by itself, from the crest down
    float a = texture2D(uDust, q).r - (1.0 - uHeapOn) * (1.6 - deep / uHeap.z * 0.6) + torn * 0.55 + (grain - 0.5) * 0.26;
    float keep = smoothstep(0.44, 0.56, a);
    // It is the big dune of this very photograph, laid along the new skyline: its ripples, its winding edge of light.
    float u = 0.595 + (t.x - uHeap.x) * 1.05, sky = 0.558 + (u < 0.595 ? (0.595 - u) * 0.27 : (u - 0.595) * 0.55);
    vec3 s = texture2D(pic, vec2(clamp(u, 0.004, 0.996), min(0.985, sky + 0.014 + deep * 0.94))).rgb;
    s = mix(s, vec3(0.80, 0.46, 0.24), 0.10); // a little air between it and the foreground
    s += vec3(1.0, 0.70, 0.38) * exp(-deep * 330.0) * (0.16 + 0.44 * smoothstep(-0.2, 0.05, t.x - uHeap.x));
    float up = texture2D(uDust, q - vec2(0.004, 0.014)).r - texture2D(uDust, q + vec2(0.004, 0.014)).r; // slopes left by the hand
    s *= 1.0 + clamp(up, -1.0, 1.0) * 0.8;
    float rim = keep * (1.0 - smoothstep(0.56, 0.80, a)); // crumbling edge
    s = mix(s, s * 1.35 + vec3(0.10, 0.055, 0.025), rim * 0.7);
    c = mix(c, s, in0 * keep);
  }
  if (uHand.z > 0.01) {
    // what the hand throws up is carried off by the wind
    vec2 w = t - uHand.xy;
    float wide = 0.022 + max(w.x, 0.0) * 0.30, plume = smoothstep(-0.03, 0.02, w.x) * exp(-max(w.x, 0.0) * 8.5) * exp(-pow((w.y + 0.10 * max(w.x, 0.0)) / wide, 2.0));
    float dust = fbm(vec2(t.x * 16.0 - uTime * 3.4, t.y * 46.0 + t.x * 9.0));
    c = mix(c, vec3(1.0, 0.74, 0.44), plume * smoothstep(0.26, 0.74, dust) * uHand.z * 0.85);
  }
  return c;
}

vec3 dunes(vec3 c, sampler2D pic, vec2 t, float d){
  float blow = fbm(vec2(t.x * 5.0 - uTime * 0.5, t.y * 22.0 + sin(t.x * 5.0) * 0.6));
  if (uSignOn > 0.004) {
    vec3 s = signAt(t);
    // monuments stand between the far ridge and the big dune, whose edge is softened by drifting sand
    float open = (1.0 - smoothstep(0.125, 0.185, d + (noise(t * vec2(60.0, 130.0)) - 0.5) * 0.05)) * uSignOn;
    // their feet are buried: whatever is close to the ground line disappears under uneven sand
    float deep = 0.004 + 0.02 * noise(t * vec2(38.0, 9.0));
    open *= 1.0 - s.r * (1.0 - signAt(t + vec2(0.0, deep)).r) * smoothstep(0.495, 0.525, t.y);
    if (open > 0.002) {
      float side = 0.0;
      for (int i = 1; i <= 12; i++) side = max(side, signAt(t + vec2(0.00095, 0.0003) * float(i)).r);
      float bevel = s.r * (1.0 - signAt(t + vec2(0.0042, -0.0022)).r), edge = s.r * (1.0 - signAt(t + vec2(0.0015, -0.001)).r);
      float sun = smoothstep(0.12, 0.92, t.x);
      float strata = fbm(vec2(t.x * 5.0, t.y * 62.0 + noise(t * vec2(9.0, 6.0)) * 3.5));
      float worn = smoothstep(0.5, 0.78, fbm(t * vec2(34.0, 48.0) + 4.0));
      // sandstone in the last light: we look at its shaded face, the sun catches only the edges
      vec3 face = mix(vec3(0.60, 0.43, 0.36), vec3(0.93, 0.60, 0.35), sun) * (0.72 + 0.56 * strata) * (1.0 - 0.2 * worn);
      face = mix(face, vec3(0.86, 0.50, 0.25), smoothstep(0.36, 0.6, t.y) * 0.5);
      vec3 flank = mix(vec3(0.13, 0.10, 0.12), vec3(0.30, 0.16, 0.10), sun) * (0.75 + 0.5 * strata);
      c = mix(c, flank, side * open);
      c = mix(c, face, s.r * open);
      c += vec3(1.0, 0.74, 0.42) * (bevel * 0.22 + edge * 0.55) * open;
      c = mix(c, vec3(0.95, 0.63, 0.34), smoothstep(0.44, 0.72, blow) * smoothstep(0.38, 0.58, t.y) * max(side, s.r) * open * 0.6);
    }
    if (s.g > 0.002) {
      // the price dune: rippled sand, sunlit on one side and in cool shadow on the other
      float up = 0.0;
      for (int i = 1; i <= 5; i++) up += (1.0 - signAt(t - vec2(0.0, 0.017 * float(i))).g) * 0.2;
      float rip = ripple(t), soft = fbm(t * vec2(6.0, 9.0));
      vec3 lit = mix(vec3(0.62, 0.31, 0.12), vec3(0.93, 0.53, 0.21), clamp(1.25 - t.y + (soft - 0.47) * 0.9 + up * 0.35, 0.0, 1.0));
      lit *= 0.80 + 0.36 * rip;
      lit += vec3(0.16, 0.11, 0.06) * up;
      vec3 shade = mix(vec3(0.090, 0.095, 0.135), vec3(0.150, 0.110, 0.105), t.y) * (0.82 + 0.34 * rip + 0.3 * (soft - 0.47)) + vec3(0.05, 0.045, 0.055) * up;
      vec3 dune = mix(shade, lit, smoothstep(0.2, 0.8, s.b));
      float rim = s.g * (1.0 - signAt(t - vec2(0.0, 0.0026)).g);
      dune += vec3(1.0, 0.72, 0.40) * rim * (0.22 + 0.4 * s.b);
      c = mix(c, dune, s.g * uSignOn);
    } else {
      // sand torn off the crest by the wind
      float lee = 0.0, j = hash(t * 913.0);
      for (int i = 0; i < 7; i++) { float k = float(i) + j; lee += signAt(t + vec2(-0.0105, 0.0052) * k).g * (1.0 - k / 7.0) * 0.26; }
      float streak = fbm(vec2(t.x * 9.0 - uTime * 0.8, (t.y + t.x * 0.5) * 54.0));
      c = mix(c, vec3(1.0, 0.72, 0.42), min(lee, 1.0) * smoothstep(0.34, 0.74, streak) * 0.75 * uSignOn);
    }
  }
  if (uHeapOn > 0.003) c = mix(c, heap(c, pic, t, d), uSignOn);
  if (uGust > 0.004) {
    float g = fbm(vec2(vUv.x * 2.4 - uTime * 0.9, vUv.y * 7.0 + 0.5 * sin(vUv.x * 3.0 + uTime * 0.4)));
    float f = fbm(vec2(vUv.x * 9.0 - uTime * 2.3, vUv.y * 40.0));
    float w = clamp(uGust * (0.35 + 0.95 * g + 0.35 * f), 0.0, 0.94);
    c = mix(c, mix(vec3(0.44, 0.25, 0.15), vec3(0.95, 0.63, 0.34), g * 0.75 + vUv.x * 0.35), w);
  }
  return c;
}
`;
