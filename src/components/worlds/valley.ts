import { Story, type Cam } from './story';

// PeerTrace: the only bright station. Mist fills the valley and carries dark ink; scrolling sinks through it, layer by layer,
// from a finished figure on the ridge down to the page it was copied from.

type ValleyCam = Cam & { line: number };
const WIDE: ValleyCam[] = [
  { x: 0.52, y: 0.4, z: 1.06, push: 0, line: 0.43 },
  { x: 0.56, y: 0.56, z: 1.22, push: 0.05, line: -0.12 },
  { x: 0.6, y: 0.72, z: 1.32, push: 0.1, line: -0.06 },
  { x: 0.64, y: 0.6, z: 1.12, push: 0.05, line: -0.14 },
];
const TALL: ValleyCam[] = [
  { x: 0.54, y: 0.4, z: 1.02, push: 0, line: 0.3 },
  { x: 0.62, y: 0.56, z: 1.1, push: 0.03, line: -0.14 },
  { x: 0.7, y: 0.66, z: 1.14, push: 0.05, line: -0.14 },
  { x: 0.74, y: 0.6, z: 1.06, push: 0.03, line: -0.16 },
];

class Valley extends Story<ValleyCam> {
  constructor() {
    super(WIDE, TALL, 1.2);
  }
  upload(gl: WebGLRenderingContext, u: Record<string, WebGLUniformLocation | null>) {
    // in a low window the words start higher, and the mist with them
    gl.uniform2f(u.uMist, this.cam.line - Math.min(0.15, Math.max(0, this.view.aspect - 1.65) * 0.26), this.between);
  }
}
export const valley = new Valley();

export const VALLEY_GLSL = `
uniform vec2 uMist; // screen height where the mist begins, and how hard it is blowing past

vec3 valley(vec3 c, vec2 t, float d){
  float n = fbm(vec2(t.x * 2.3 + uTime * 0.02, t.y * 4.4 - uTime * 0.008 + uMist.y * 0.6));
  float m = fbm(vec2(t.x * 5.6 - uTime * 0.03, t.y * 10.0 + n * 1.4));
  float y = vUv.y + (n - 0.47) * 0.34 + (m - 0.47) * 0.1;
  float thick = smoothstep(uMist.x - 0.13, uMist.x + 0.17, y);
  float solid = smoothstep(uMist.x + 0.1, uMist.x + 0.34, vUv.y); // where words are set the mist is even
  float w = mix(thick * (0.78 + 0.3 * m), 0.93, solid * thick);
  w *= 1.0 - 0.24 * smoothstep(0.24, 0.5, d);                      // the nearest trees still show through
  w = max(w, uMist.y * 0.97);
  vec3 air = mix(vec3(0.885, 0.925, 0.955), vec3(1.02, 0.985, 0.93), clamp(t.x * 0.9 + 0.25 - t.y * 0.45, 0.0, 1.0));
  air += (m - 0.47) * 0.06;
  air *= 1.0 + 0.6 * dot(vUv - 0.5, vUv - 0.5); // morning light has no dark corners
  return mix(c, air, clamp(w, 0.0, 0.985));
}
`;
