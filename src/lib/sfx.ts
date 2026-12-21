// Zero-dependency procedural Web Audio micro-soundscape (Teenage Engineering / VisionOS tactile feel).
// Opt-in by default (muted until toggled via top bar or CLI `sfx on`).

const STORAGE_KEY = 'zlt_sfx_enabled';

let ctx: AudioContext | null = null;
let enabled = false;

if (typeof window !== 'undefined') {
  try {
    enabled = localStorage.getItem(STORAGE_KEY) === '1';
  } catch {}
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || !enabled) return null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function isSfxEnabled() {
  return enabled;
}

export function setSfxEnabled(next: boolean) {
  enabled = next;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {}
    window.dispatchEvent(new CustomEvent('sfx-changed', { detail: next }));
    if (next) sfx.confirm();
  }
}

export function toggleSfx() {
  setSfxEnabled(!enabled);
  return enabled;
}

export const sfx = {
  // Subtle damped mechanical click (tabs, dock pills, cards)
  tick() {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  },

  // Airy filtered sweep for WebGL lateral warp transitions
  warp() {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.26);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);

    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.6, now);
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.13);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.25);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  },

  // Luminous glass two-tone confirmation chime (PeerTrace verify, SEA pass)
  confirm() {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.035, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  },

  // Restrained low double-pulse alert (SEA Scout risk block / rollback)
  alert() {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    [185, 138].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sawtooth';
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      const t0 = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.032, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.15);
    });
  },

  // Spatial harmonic swell for 3D Mission Control Overview toggle
  portal() {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime;
    [329.63, 493.88, 659.25].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.28);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.018 / (i * 0.4 + 1), now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  },
};
