/**
 * Try one simulated page by hand:
 *   node harness/cli.mjs fixtures/greenhouse/job-boards.mjs [--diag] [--shot out.png] [--answers]
 *   node harness/cli.mjs fixtures/greenhouse/job-boards.mjs --human     (the page's own fairness check, extension not used)
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { runFixture } from './check.mjs';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? null : args[i + 1]; };
const files = args.filter((a, i) => /\.mjs(#\d+)?$/.test(a) && args[i - 1] !== '--shot');
if (!files.length) { console.error('usage: node harness/cli.mjs <fixture.mjs …> [--diag] [--answers] [--human] [--shot out.png]'); process.exit(2); }

const chrome = await launch();
let bad = 0;
try {
  for (const file of files) {
    const [name, nr] = file.split('#'); // "file.mjs#2": only its third page
    const mod = await import(pathToFileURL(path.resolve(name)).href);
    for (const fx of [].concat(mod.default).filter((_, i) => nr == null || i === Number(nr))) {
      const { problems, tab, answers } = await runFixture(chrome, fx, { keepOpen: true, human: args.includes('--human') });
      console.log(`${problems.length ? '✖' : '✔'} ${fx.name}`);
      problems.forEach((p) => console.log(`    ${p}`));
      if (problems.length) bad++;
      if (args.includes('--answers')) console.log(answers);
      if (args.includes('--diag')) console.log(await tab.diagnostics().catch(String));
      if (opt('--shot')) await tab.page.screenshot({ path: opt('--shot'), fullPage: true });
      await tab.close();
    }
  }
} finally {
  await chrome.close();
}
process.exit(bad ? 1 : 0);
