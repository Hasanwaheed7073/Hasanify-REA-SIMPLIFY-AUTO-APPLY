/**
 * Every simulated application page in fixtures/, filled by the real extension
 * in real Chrome. A page passes only if the SITE ends up with the right answers.
 *
 *   node --test specs/ats.test.mjs                      all pages
 *   FIXTURES=lever,ashby node --test specs/ats.test.mjs  only paths containing these words
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../harness/browser.mjs';
import { runFixture } from '../harness/check.mjs';
import { filesIn } from '../harness/files.mjs';

const DIR = path.resolve(import.meta.dirname, '..', 'fixtures');
const wanted = (process.env.FIXTURES ?? '').split(',').filter(Boolean);
const files = filesIn(DIR, '.mjs').filter((f) => !path.basename(f).startsWith('_') && (!wanted.length || wanted.some((w) => f.includes(w))));
const fixtures = [];
for (const f of files) for (const fx of [].concat((await import(pathToFileURL(path.join(DIR, f)).href)).default)) fixtures.push({ file: f, ...fx });

const WORKERS = Math.min(Number(process.env.WORKERS) || 3, fixtures.length || 1);
const idle = [];
const waiting = [];
const take = () => (idle.length ? Promise.resolve(idle.pop()) : new Promise((r) => waiting.push(r)));
const give = (c) => (waiting.length ? waiting.shift()(c) : idle.push(c));

describe('application pages', { concurrency: WORKERS }, () => {
  before(async () => { idle.push(...await Promise.all(Array.from({ length: WORKERS }, () => launch()))); });
  after(() => Promise.all(idle.map((c) => c.close())));
  for (const fx of fixtures) {
    it(`${fx.name}  (${fx.file})`, { timeout: 120000 }, async () => {
      const chrome = await take();
      try {
        const { problems } = await runFixture(chrome, fx);
        assert.equal(problems.length, 0, `\n  ${problems.join('\n  ')}`);
      } finally { give(chrome); }
    });
  }
});
