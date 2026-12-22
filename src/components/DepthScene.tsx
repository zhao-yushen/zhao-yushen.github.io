import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { afterPaint, buildProgram, loadBitmap, releaseBitmap } from '../lib/gl';

// A painted landscape rendered as a "3D photo": a depth map (Depth Anything V2) lets near things
// (the studio, the cliff, the pines) move and grow faster than the sky when the camera pushes in or
// the pointer moves. The picture stays at full resolution; nothing is broken into points.

export type SceneState = { push: number; night: number };

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform sampler2D uDay, uNight, uDepth;
uniform vec2 uRes, uFocus, uMouse, uSun;
uniform float uImgAspect, uPush, uNightAmt, uTime, uClouds, uRays, uHasNight;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }

void main(){
  // object-fit: cover, with 4% overscan so pointer parallax never reaches the edge
  float sa = uRes.x / uRes.y;
  vec2 s = vec2(1.0);
  if (sa > uImgAspect) s.y = uImgAspect / sa; else s.x = sa / uImgAspect;
  s *= 0.96;
  vec2 c = vec2(clamp(uFocus.x, s.x * 0.5, 1.0 - s.x * 0.5), clamp(uFocus.y, s.y * 0.5, 1.0 - s.y * 0.5));
  vec2 base = c + (vUv - 0.5) * s;

  // depth-aware dolly: solve t = focus + (base - focus) / scale(depth(t)) by fixed-point iteration
  vec2 t = base;
  float d = 0.0;
  for (int i = 0; i < 5; i++){
    d = texture2D(uDepth, t).r;
    float k = 1.0 + uPush * (0.1 + 0.5 * d);
    t = uFocus + (base - uFocus) / k + uMouse * (d - 0.25) * 0.02;
  }
  t = clamp(t, vec2(0.001), vec2(0.999));

  vec3 day = texture2D(uDay, t).rgb;
  vec3 col = mix(day, texture2D(uNight, t).rgb, uNightAmt * uHasNight);

  // mist drifting over the sea of clouds (far-to-mid depth, below the horizon)
  float mask = smoothstep(0.4, 0.62, t.y) * (1.0 - smoothstep(0.38, 0.62, d));
  float n = fbm(t * vec2(3.2, 7.0) + vec2(uTime * 0.014, uTime * 0.002));
  float haze = smoothstep(0.48, 0.9, n) * mask * uClouds;
  col = mix(col, mix(vec3(0.95, 0.94, 0.96), vec3(0.55, 0.62, 0.75), uNightAmt), haze * 0.38);

  // low sun: light streaks toward the viewer (screen-space scattering of the bright horizon)
  if (uRays > 0.0) {
    vec2 dir = (t - uSun) / 30.0;
    vec2 q = t; float acc = 0.0, decay = 1.0;
    for (int i = 0; i < 30; i++){ q -= dir; float l = dot(texture2D(uDay, q).rgb, vec3(0.299, 0.587, 0.114)); acc += smoothstep(0.55, 0.9, l) * decay; decay *= 0.962; }
    acc /= 30.0;
    col += vec3(1.0, 0.78, 0.55) * acc * uRays * (1.0 - uNightAmt) * (0.5 + 0.08 * sin(uTime * 0.5));
  }

  // lens: soft vignette and a whisper of film grain
  vec2 v = vUv - 0.5;
  col *= 1.0 - 0.32 * dot(v, v) * 2.2;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}`;

type Props = {
  day: string;
  night?: string;
  depth: string;
  focus?: [number, number];
  sun?: [number, number];
  clouds?: boolean;
  rays?: boolean;
  intro?: boolean;
  aspect?: number;
  state?: MutableRefObject<SceneState>;
  className?: string;
  alt?: string;
};

export default function DepthScene({ day, night, depth, focus = [0.5, 0.5], sun = [0.25, 0.41], clouds = false, rays = false, intro = false, aspect = 1672 / 941, state, className = '', alt = '' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const cv = canvas.current!;
    let disposed = false, stop = () => {};
    const start = async () => {
      await afterPaint(); // the still picture and the text come first
      if (disposed) return;
      const ctx = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
      if (!ctx) return;
      const gl: WebGLRenderingContext = ctx;
      stop = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const prog = await buildProgram(gl, VERT, FRAG);
      if (disposed) return;
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const U = (n: string) => gl.getUniformLocation(prog, n);
      const u = {
        res: U('uRes'), focus: U('uFocus'), mouse: U('uMouse'), sun: U('uSun'), aspect: U('uImgAspect'), push: U('uPush'),
        night: U('uNightAmt'), time: U('uTime'), clouds: U('uClouds'), rays: U('uRays'), hasNight: U('uHasNight'),
      };
      gl.uniform1i(U('uDay'), 0); gl.uniform1i(U('uNight'), 1); gl.uniform1i(U('uDepth'), 2);

      const tex = (unit: number, img: TexImageSource) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        releaseBitmap(img);
      };
      let raf = 0, visible = true, ready = false;
      const t0 = performance.now();
      const own = { push: 0, night: 0 };
      const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
      const onMove = (e: PointerEvent) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; };
      addEventListener('pointermove', onMove, { passive: true });

      let dpr = Math.min(devicePixelRatio || 1, 1.6), last = 0, seen = 0, slow = 0;
      const floor = Math.min(devicePixelRatio || 1, 1.2);
      const resize = () => { const k = Math.min(dpr, 2560 / Math.max(1, cv.clientWidth)); cv.width = Math.max(1, Math.round(cv.clientWidth * k)); cv.height = Math.max(1, Math.round(cv.clientHeight * k)); gl.viewport(0, 0, cv.width, cv.height); };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(cv);

      Promise.all([loadBitmap(day), loadBitmap(night ?? day), loadBitmap(depth)]).then(([a, b, c]) => {
        if (disposed) return;
        tex(0, a); tex(1, b); tex(2, c);
        ready = true;
        requestAnimationFrame(() => setLive(true));
        loop();
      }).catch(() => {});

      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && ready) loop(); });
      io.observe(host.current!);

      function loop() {
        cancelAnimationFrame(raf);
        if (!visible || !ready) return;
        const now = performance.now(), dt = now - last;
        last = now;
        // step the render resolution down (never up) when the GPU cannot keep pace
        if (dpr > floor && dt < 250 && now - t0 > 1800) {
          seen++;
          if (dt > 21) slow++;
          if (seen >= 45) { if (slow > 27) { dpr = Math.max(floor, dpr * 0.86); resize(); } seen = slow = 0; }
        }
        const time = reduce ? 20 : (now - t0) / 1000;
        if (!state) {
          // standalone: push in a little as the scene scrolls away
          const r = host.current!.getBoundingClientRect();
          own.push = Math.min(Math.max(-r.top / r.height, 0), 1) * 0.6;
        }
        const st = state?.current ?? own;
        const introPush = intro && !reduce ? Math.max(0, 1 - (now - t0) / 2800) : 0;
        const e = introPush * introPush * introPush; // ease-out pull-back on load
        mouse.sx += (mouse.x - mouse.sx) * 0.04; mouse.sy += (mouse.y - mouse.sy) * 0.04;
        gl.uniform2f(u.res, cv.width, cv.height);
        gl.uniform2f(u.focus, focus[0], focus[1]);
        gl.uniform2f(u.sun, sun[0], sun[1]);
        gl.uniform2f(u.mouse, reduce ? 0 : mouse.sx, reduce ? 0 : mouse.sy);
        gl.uniform1f(u.aspect, aspect);
        gl.uniform1f(u.push, st.push + e * 0.45);
        gl.uniform1f(u.night, st.night);
        gl.uniform1f(u.time, time);
        gl.uniform1f(u.clouds, clouds ? 1 : 0);
        gl.uniform1f(u.rays, rays ? 1 : 0);
        gl.uniform1f(u.hasNight, night ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!reduce || state) raf = requestAnimationFrame(loop);
      }

      stop = () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('pointermove', onMove); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
    };
    start().catch(() => {});
    return () => { disposed = true; stop(); };
  }, [day, night, depth]);

  return (
    <div ref={host} className={`absolute inset-0 overflow-hidden ${className}`}>
      <img src={day} alt={alt} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%` }} fetchPriority={intro ? 'high' : 'auto'} decoding="async" />
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${live ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}
