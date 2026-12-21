import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://zhao-yushen.github.io',
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  // Keep the old page addresses (work/insightflow.html, research.html) working.
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
