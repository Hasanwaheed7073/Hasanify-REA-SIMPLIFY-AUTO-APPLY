/**
 * Tests that each need a tab in front, spread over a few browsers so they don't wait for each other.
 *
 *   lanes('uploads', rows.map((r) => ({ name: r.name, run: async (chrome) => { … } })));
 *
 * ONLY=text runs the tests whose name contains it, ONLY="one|other" those with either. LANES=2: with two browsers at most.
 */
import { after, before, describe, test } from 'node:test';
import { launch } from './browser.mjs';

export function lanes(title, tests, { count = Number(process.env.LANES) || 4, timeout = 60000 } = {}) {
  const only = (process.env.ONLY ?? '').toLowerCase().split('|'), chosen = tests.filter((t) => only.some((text) => t.name.toLowerCase().includes(text))), n = Math.min(count, chosen.length);
  describe(title, { concurrency: n || 1 }, () => {
    for (let lane = 0; lane < n; lane++) {
      describe(`browser ${lane + 1}`, { concurrency: false }, () => {
        let chrome;
        before(async () => { chrome = await launch(); await chrome.reset(); });
        after(() => chrome?.close());
        for (const { name, run } of chosen.filter((_, i) => i % n === lane)) test(name, { timeout }, () => run(chrome));
      });
    }
  });
}
