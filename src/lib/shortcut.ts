// The palette opens with Ctrl+K, or Command+K on Apple devices. Client-only text can use this directly;
// server-rendered text says "Ctrl K" inside [data-palette-key] and Base.astro swaps it on Apple devices.
export const paletteKey =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
