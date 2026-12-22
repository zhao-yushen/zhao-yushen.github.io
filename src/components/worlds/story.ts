// A station whose scroll position moves a camera through its landscape.
// Every station extends this with its own camera table and its own small piece of shader (lake, dunes, valley, canyon, ocean).

export type Cam = { x: number; y: number; z: number; push: number };
type Uniforms = Record<string, WebGLUniformLocation | null>;

export const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** `drawn` is false when the browser cannot run WebGL; stations then show the same facts without the landscape.
    The rest is how the study is being looked at right now: pointer (−1…1) and camera push. */
export const scene = { drawn: true, mx: 0, my: 0, push: 0 };

export abstract class Story<C extends Cam = Cam> {
  /** position in the story: 0 on the first screen, shots − 1 on the last */
  at = 0;
  cam: C;
  narrow = false;
  calm = false;
  time = 0;
  protected view = { aspect: 1.6, image: 2560 / 1441, mx: 0, my: 0 };
  protected fresh = true;

  /** `step` is the scroll distance between two screens, in viewport heights */
  constructor(private wide: C[], private tall: C[], readonly step = 1.15) {
    this.cam = { ...wide[0] };
  }

  get shots() {
    return this.wide.length;
  }
  get drawn() {
    return scene.drawn;
  }

  /** Advance one frame. `scroll` is in viewport heights. */
  advance(scroll: number, dt: number, aspect: number, mx: number, my: number, calm: boolean) {
    Object.assign(this.view, { aspect, mx, my });
    this.calm = calm;
    this.time += dt;
    const pos = Math.min(this.shots - 1, Math.max(0, scroll / this.step));
    this.at = pos;
    this.narrow = aspect < 0.9;
    const shots = this.narrow ? this.tall : this.wide;
    const i = Math.min(this.shots - 2, Math.floor(pos)),
      k = calm ? Math.round(pos - i) : smooth(0.16, 0.84, pos - i),
      ease = this.fresh || calm ? 1 : 1 - Math.exp(-dt * 9);
    for (const n of Object.keys(this.cam) as (keyof C)[]) {
      const to = mix(shots[i][n] as number, shots[i + 1][n] as number, k);
      (this.cam as Record<keyof C, number>)[n] = mix(this.cam[n] as number, to, ease);
    }
    this.tick(dt, this.fresh);
    this.fresh = false;
  }

  protected tick(_dt: number, _first: boolean) {}
  upload(_gl: WebGLRenderingContext, _u: Uniforms) {}

  /** How far between two screens we are: 0 on a screen, 1 exactly half-way. */
  protected get between() {
    const f = this.at - Math.floor(this.at);
    return this.calm ? 0 : Math.pow(Math.sin(f * Math.PI), 2);
  }

  /** Picture size on screen under the current camera. */
  private frame() {
    const { aspect, image } = this.view,
      c = this.cam;
    const sx = ((aspect > image ? 1 : aspect / image) * 0.94) / c.z,
      sy = ((aspect > image ? image / aspect : 1) * 0.94) / c.z;
    return { sx, sy, cx: Math.min(1 - sx / 2, Math.max(sx / 2, c.x)), cy: Math.min(1 - sy / 2, Math.max(sy / 2, c.y)) };
  }

  /** Picture coordinates → fractions of the screen, with the shader's camera and parallax. `d` is the depth at that point. */
  toScreen(x: number, y: number, d = 0): [number, number] {
    const { sx, sy, cx, cy } = this.frame(),
      { mx, my } = this.view,
      c = this.cam,
      k = 1 + c.push * (0.1 + 0.52 * d);
    const bx = c.x + (x - mx * (d - 0.25) * 0.022 - c.x) * k,
      by = c.y + (y - my * (d - 0.25) * 0.022 - c.y) * k;
    return [(bx - cx) / sx + 0.5, (by - cy) / sy + 0.5];
  }

  /** Fractions of the screen → picture coordinates (parallax ignored). */
  toPicture(u: number, v: number): [number, number] {
    const { sx, sy, cx, cy } = this.frame();
    return [cx + (u - 0.5) * sx, cy + (v - 0.5) * sy];
  }
}
