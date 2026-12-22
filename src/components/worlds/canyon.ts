import { Story, mix, type Cam } from './story';

// Research: the camera hardly moves, the day does. Sunset turns to night over four screens.
// The last screen lets a visitor knock on the rock and watch the tremor run through 42 strata.

type CanyonCam = Cam & { dusk: number };
const WIDE: CanyonCam[] = [
  { x: 0.5, y: 0.42, z: 1.03, push: 0, dusk: 0 },
  { x: 0.74, y: 0.38, z: 1.24, push: 0.05, dusk: 0.22 },
  { x: 0.6, y: 0.64, z: 1.3, push: 0, dusk: 0.5 },
  { x: 0.8, y: 0.46, z: 1.34, push: 0.08, dusk: 0.86 },
];
const TALL: CanyonCam[] = [
  { x: 0.5, y: 0.42, z: 1, push: 0, dusk: 0 },
  { x: 0.84, y: 0.4, z: 1.05, push: 0.03, dusk: 0.22 },
  { x: 0.6, y: 0.56, z: 1.05, push: 0, dusk: 0.5 },
  { x: 0.86, y: 0.5, z: 1.1, push: 0.05, dusk: 0.86 },
];
export const STRATA = 42;
const TOP = 0.215,
  FOOT = 0.8;

class Canyon extends Story<CanyonCam> {
  /** stratum that was knocked on, and how far the tremor has travelled */
  layer = 30;
  wave = -9;
  constructor() {
    super(WIDE, TALL, 1.15);
  }
  protected tick(dt: number) {
    if (this.wave > -9) this.wave = Math.min(STRATA * 2, this.wave + dt * 11);
  }
  /** Knock at a point of the screen (fractions). Returns the stratum, counted from the bottom. */
  knock(u: number, v: number) {
    const y = this.toPicture(u, v)[1];
    this.layer = Math.round(mix(0, STRATA - 1, Math.min(1, Math.max(0, (y - TOP) / (FOOT - TOP)))));
    this.wave = this.calm ? 8 : 0;
    return STRATA - this.layer;
  }
  upload(gl: WebGLRenderingContext, u: Record<string, WebGLUniformLocation | null>) {
    gl.uniform3f(u.uCanyon, this.cam.dusk, this.layer, this.wave);
  }
}
export const canyon = new Canyon();

export const CANYON_GLSL = `
uniform vec3 uCanyon; // dusk, knocked stratum, distance the tremor has travelled

vec3 canyon(vec3 c, vec2 t, float d){
  float k = uCanyon.x;
  if (k > 0.004) {
    float lum = dot(c, vec3(0.3, 0.59, 0.11));
    vec3 night = mix(vec3(lum), c, 0.62) * vec3(0.25, 0.32, 0.52) + vec3(0.012, 0.02, 0.05);
    night += c * vec3(0.20, 0.09, 0.03) * smoothstep(0.55, 1.0, lum);
    float sky = (1.0 - smoothstep(0.004, 0.02, d)) * (1.0 - smoothstep(0.12, 0.27, t.y));
    vec2 g = t * vec2(uAspect, 1.0) * 95.0, id = floor(g);
    float h = hash(id + 3.1);
    vec2 at = vec2(hash(id + 1.7), hash(id + 5.3)) * 0.7 + 0.15;
    float star = step(0.93, h) * smoothstep(0.13, 0.0, length(fract(g) - at)) * (0.55 + 0.45 * sin(uTime * (0.7 + h) + h * 90.0));
    night += vec3(0.80, 0.88, 1.0) * star * sky * smoothstep(0.35, 0.9, k) * (h - 0.9) * 11.0;
    c = mix(c, night, k);
  }
  if (uCanyon.z > -8.0) {
    float wall = smoothstep(0.60, 0.70, t.x) * (1.0 - smoothstep(0.76, 0.83, t.y)) * smoothstep(0.012, 0.03, d) * (1.0 - smoothstep(0.2, 0.3, d));
    float y = t.y + (noise(vec2(t.x * 9.0, t.y * 3.0)) - 0.5) * 0.02 - (t.x - 0.8) * 0.05;
    float s = clamp((y - ${TOP}) / ${FOOT - TOP}, 0.0, 1.0) * ${STRATA}.0;
    float id = floor(s), gone = abs(id - uCanyon.y) - uCanyon.z;
    float glow = exp(-gone * gone * (gone < 0.0 ? 0.035 : 0.9)) * exp(-uCanyon.z * 0.03);
    glow += 0.42 * exp(-pow((id - uCanyon.y) * 1.6, 2.0)); // the stratum that was hit keeps glowing
    float seam = smoothstep(0.0, 0.18, fract(s)) * (1.0 - smoothstep(0.72, 1.0, fract(s)));
    c += (c * vec3(3.6, 2.2, 1.2) + vec3(0.34, 0.17, 0.07) * (0.5 + noise(t * vec2(260.0, 420.0)))) * glow * (0.35 + 0.65 * seam) * wall;
  }
  return c;
}
`;
