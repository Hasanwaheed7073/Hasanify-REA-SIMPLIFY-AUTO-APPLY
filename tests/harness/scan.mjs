/**
 * What does Hasanify see on a page? Lists every question it finds, the words
 * it read for it and what it would answer. Nothing is filled.
 *
 *   node harness/scan.mjs fixtures/lever/apply.mjs [more.mjs …]
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, sleep } from './browser.mjs';

const files = process.argv.slice(2).filter((a) => /\.mjs$/.test(a));
const wide = process.argv.includes('--all');
const chrome = await launch();
try {
  for (const file of files) {
    const mod = await import(pathToFileURL(path.resolve(file)).href);
    for (const fx of [].concat(mod.default)) {
      const page = typeof fx.page === 'function' ? await fx.page() : fx.page;
      const src = typeof page === 'string' ? { html: page } : page ?? { html: fx.html };
      const tab = await chrome.open({ url: fx.url, ...src, routes: { ...src.routes, ...fx.routes }, profile: fx.profile, storage: fx.storage });
      if (fx.before) await fx.before(tab);
      await sleep(900);
      console.log(`\n■ ${fx.name}   (${file})`);
      const parts = await tab.engine((_, all) => {
        const C = globalThis.HasanifyControls, Q = globalThis.HasanifyQuestions;
        const t0 = performance.now();
        const fields = C.scan();
        const t1 = performance.now();
        const profile = globalThis.HasanifyEngine.getProfile();
        const seen = {};
        const rows = fields.map((f) => {
          const w = C.describe(f);
          const p = Q.plan({ ...w, sectionIndex: null }, { profile, company: 'Acme', now: new Date(), job: {}, index: (k) => (seen[k] = (seen[k] ?? -1) + 1) });
          const what = p.status === 'answer' ? `→ ${p.key} = ${(p.answer.text ?? '').slice(0, 40) || p.answer.type}` : p.status === 'leave' ? `✋ ${p.reason}${p.topic ? ` (${p.topic})` : ''}` : p.status === 'no-value' ? `∅ ${p.key}` : '?';
          const now = C.read(f);
          return `${f.kind.padEnd(14)} ${(w.required ? '*' : ' ')} ${JSON.stringify(w.label.slice(0, 90))}${w.section ? ` §${w.section}${w.ordinal ?? ''}` : ''}${w.options ? ` {${w.options.slice(0, 5).map((o) => o.slice(0, 24)).join(' | ')}${w.options.length > 5 ? ` … ${w.options.length}` : ''}}` : ''}${now ? ` [${now.slice(0, 40)}]` : ''}  ${what}`
            + (all ? `\n        above=${JSON.stringify(w.above.slice(0, 200))} attrs=${w.attrs.slice(0, 80)} placeholder=${w.placeholder} aria=${w.aria}` : '');
        });
        return { rows, ms: [Math.round(t1 - t0), Math.round(performance.now() - t1)] };
      }, wide);
      for (const p of parts) if (p.rows.length || parts.length === 1) { console.log(`  (${p.rows.length} fields, scan ${p.ms[0]} ms, read ${p.ms[1]} ms)`); p.rows.forEach((r) => console.log(`  ${r}`)); }
      if (tab.errors.length) console.log('  errors:', tab.errors.map((e) => e.split('\n')[0]));
      await tab.close();
    }
  }
} finally {
  await chrome.close();
}
process.exit(0);
