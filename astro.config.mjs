import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import pruneFonts from './scripts/prune-fonts.mjs';
import preloadModules from './scripts/preload-modules.mjs';

export default defineConfig({
  site: 'https://zhao-yushen.github.io',
  integrations: [react(), pruneFonts(), preloadModules()],
  vite: { plugins: [tailwindcss()] },
  // Keep the old page addresses (work/insightflow.html, research.html) working.
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
