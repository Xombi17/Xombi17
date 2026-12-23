// npm run build   bundles the live page into ../docs
// npm run loop    also draws the README loop (needs Playwright, then encode.py packs it)
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url)), opts = { bundle: true, minify: true, format: 'iife', legalComments: 'none', loader: { '.json': 'json' }, logLevel: 'error' };
await build({ ...opts, entryPoints: [join(here, 'page.js')], outfile: join(here, '../docs/station.js') });

if (process.argv.includes('--loop')) {
  const FRAMES = +(process.env.FRAMES || 120), SIZE = +(process.env.SIZE || 960), only = process.env.ONLY, out = process.env.OUT || join(here, 'frames');
  const code = (await build({ ...opts, entryPoints: [join(here, 'render.js')], write: false })).outputFiles[0].text;
  const { chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, night] of [['day', 0], ['night', 1]]) {
    if (only && only !== name) continue;
    const page = await browser.newPage(); await page.setContent('<canvas></canvas>'); await page.addScriptTag({ content: code });
    await page.evaluate(([size, night]) => { window.s = createStation(document.querySelector('canvas'), { shadow: 4096 }); s.size(size, size); s.night = night; }, [SIZE, night]);
    mkdirSync(join(out, name), { recursive: true });
    for (let i = 0; i < FRAMES; i++) {
      // starts mid-pass, so a paused or slow browser still shows the train
      const url = await page.evaluate(k => { const l = (k + .42) % 1; s.orbit(Math.PI / 4 + .13 * Math.sin(k * Math.PI * 2), .54 + .03 * Math.cos(k * Math.PI * 2)); s.draw(l); return s.gl.domElement.toDataURL('image/png'); }, i / FRAMES);
      writeFileSync(join(out, name, String(i).padStart(3, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    }
    await page.close();
  }
  await browser.close();
}
