/**
 * All pages in fixtures/, several at once, with the result in a file:
 *   node harness/all.mjs out.json [--failed earlier.json] [--only lever,ashby] [--workers 6]
 * `--failed`: only the pages that failed then. HASANIFY_SLOTS has to allow that many browsers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { runFixture } from './check.mjs';
import { filesIn } from './files.mjs';

const args = process.argv.slice(2), opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const [out] = args, only = opt('--only')?.split(','), WORKERS = Number(opt('--workers')) || 6;
const again = opt('--failed') && new Set(JSON.parse(fs.readFileSync(opt('--failed'), 'utf8')).filter((r) => r.problems.length).map((r) => r.id));
const DIR = path.resolve(import.meta.dirname, '..', 'fixtures'), pages = [], results = [];
for (const f of filesIn(DIR, '.mjs').map((x) => x.replaceAll('\\', '/'))) {
  if (path.basename(f).startsWith('_') || (only && !only.some((w) => f.includes(w)))) continue;
  [].concat((await import(pathToFileURL(path.join(DIR, f)).href)).default).forEach((fx, n) => { const id = `${f}#${n}`; if (!again || again.has(id)) pages.push({ id, fx }); });
}
const total = pages.length, t0 = Date.now(), save = () => fs.writeFileSync(out, JSON.stringify(results, null, 1));
await Promise.all(Array.from({ length: Math.min(WORKERS, total) }, async () => {
  let chrome = await launch();
  for (let next; (next = pages.shift());) {
    const at = Date.now();
    let timer, problems;
    try {
      ({ problems } = await Promise.race([runFixture(chrome, next.fx), new Promise((_, no) => { timer = setTimeout(() => no(new Error('nothing for 2 minutes')), 120000); })]));
    } catch (err) {
      problems = [`crashed: ${err.message}`];
      await chrome.close().catch(() => {}); chrome = await launch();
    }
    clearTimeout(timer);
    results.push({ id: next.id, name: next.fx.name, ms: Date.now() - at, problems: problems.map(String) });
    save();
  }
  await chrome.close();
}));
save();
const failed = results.filter((r) => r.problems.length);
for (const r of failed) console.log(`✖ ${r.id}  ${r.problems.slice(0, 2).join(' · ').slice(0, 300)}`);
console.log(`${total - failed.length} of ${total} pages pass, in ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed.length ? 1 : 0);
