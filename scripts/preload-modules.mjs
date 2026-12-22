// The home page cannot answer a click until its main script and the ones it imports have arrived. Left alone the
// browser finds them in three rounds, and each round costs a full trip to the server. After the build, name them all in
// the page itself so that they are fetched together, with those of the search panel and the dossier.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export default function preloadModules() {
  return {
    name: 'preload-modules',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        for (const page of (await readdir(root)).filter((f) => f.endsWith('.html'))) {
          const html = await readFile(path.join(root, page), 'utf8');
          if (!/<astro-island[^>]*client="load"/.test(html)) continue;
          const need = new Set();
          for (const [tag] of html.matchAll(/<astro-island[^>]*>/g))
            for (const [, url] of tag.matchAll(/(?:component|renderer)-url="([^"]+)"/g)) need.add(url);
          for (const url of need) {
            const js = await readFile(path.join(root, url), 'utf8');
            for (const [, file] of js.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) need.add(path.posix.join(path.posix.dirname(url), file));
          }
          const links = [...need].map((url) => `<link rel="modulepreload" href="${url}">`).join('');
          await writeFile(path.join(root, page), html.replace('</head>', () => `${links}</head>`));
          logger.info(`${page}: ${need.size} scripts named in advance`);
        }
      },
    },
  };
}
