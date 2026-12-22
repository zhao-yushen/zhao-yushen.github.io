// Chinese webfonts ship as hundreds of small slices, each with its own @font-face rule. All of those rules sit in the
// render-blocking stylesheet even though a page only ever needs the slices whose characters appear on this site.
// After the build, drop the rules (and files) for slices that no page or script can use, and cut the remaining slices down
// to the characters that do appear. A character typed into a search box that the site itself never uses falls back to the
// visitor's own font.
import { readdir, readFile, writeFile, unlink, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import subsetFont from 'subset-font';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const parseRanges = (text) =>
  text.split(',').map((r) => {
    const v = r.trim().replace(/^u\+/i, '');
    if (v.includes('?')) return [parseInt(v.replace(/\?/g, '0'), 16), parseInt(v.replace(/\?/g, 'f'), 16)];
    const [a, b] = v.split('-');
    return [parseInt(a, 16), parseInt(b ?? a, 16)];
  });

export default function pruneFonts() {
  return {
    name: 'prune-fonts',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await walk(root);
        const used = new Set();
        // everything typeable on a keyboard stays available for the search boxes
        for (let c = 0x20; c < 0x7f; c++) used.add(c);
        for (const f of files.filter((x) => /\.(html|js|svg)$/.test(x))) {
          const text = (await readFile(f, 'utf8'))
            .replace(/\\u\{([0-9a-f]+)\}/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
            .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
          for (const ch of text) used.add(ch.codePointAt(0));
        }
        const codes = [...used];
        const kept = new Set();
        const sheets = files.filter((x) => x.endsWith('.css'));
        let before = 0, after = 0, dropped = 0;
        for (const f of sheets) {
          const css = await readFile(f, 'utf8');
          const next = css.replace(/@font-face\s*\{[^}]*\}/g, (rule) => {
            const m = rule.match(/unicode-range:\s*([^;}]+)/i);
            if (!m) return rule;
            const ranges = parseRanges(m[1]);
            if (codes.some((c) => ranges.some(([a, b]) => c >= a && c <= b))) return rule;
            dropped++;
            return '';
          });
          before += Buffer.byteLength(css);
          after += Buffer.byteLength(next);
          if (next !== css) await writeFile(f, next);
          for (const m of next.matchAll(/([\w.-]+\.(?:woff2?|ttf|otf))/g)) kept.add(m[1]);
        }
        let bytes = 0;
        for (const f of files.filter((x) => /_astro[\\/].*\.(woff2?|ttf|otf)$/.test(x))) {
          if (kept.has(path.basename(f)) || kept.has(encodeURIComponent(path.basename(f)))) continue;
          bytes += (await stat(f)).size;
          await unlink(f);
        }
        const text = String.fromCodePoint(...codes);
        let whole = 0, cut = 0;
        await Promise.all(files.filter((x) => /_astro[\\/].*\.woff2$/.test(x) && kept.has(path.basename(x))).map(async (f) => {
          const font = await readFile(f), small = await subsetFont(font, text, { targetFormat: 'woff2' });
          whole += font.length;
          cut += Math.min(font.length, small.length);
          if (small.length < font.length) await writeFile(f, small);
        }));
        logger.info(`fonts cut to the ${codes.length} characters in use: ${(whole / 1048576).toFixed(1)} MB -> ${(cut / 1048576).toFixed(1)} MB`);
        logger.info(`stylesheet ${(before / 1024) | 0} KB -> ${(after / 1024) | 0} KB, ${dropped} unused font slices removed (${(bytes / 1048576).toFixed(1)} MB)`);
      },
    },
  };
}
