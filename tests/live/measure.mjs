/**
 * Put collected questions (live/questions.mjs) in front of the real extension
 * and write down what it answers.
 *
 *   node live/measure.mjs questions.json answers.json
 */
import fs from 'node:fs';
import { launch } from '../harness/browser.mjs';
import { htmlPage } from '../harness/pages.mjs';

const [src, out] = process.argv.slice(2);
const list = JSON.parse(fs.readFileSync(src, 'utf8')).map((q, id) => ({ id, ...q }));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const MULTI = /multi_select|multivalue|multiple-select|^multiple$/i;
const LONG = /textarea|longtext|paragraph/i;
const FILE = /file/i;
const YESNO = /^boolean$/i;

function control(q) {
  const id = `q${q.id}`;
  const label = `<label for="${id}">${esc(q.q)}${q.required ? ' *' : ''}</label>`;
  const req = q.required ? ' required' : '';
  if (FILE.test(q.type)) return `<div class="field">${label}<input type="file" id="${id}"${req}></div>`;
  if (MULTI.test(q.type) && q.options.length) {
    return `<fieldset id="${id}"><legend>${esc(q.q)}${q.required ? ' *' : ''}</legend>${q.options.map((o, i) => `<label><input type="checkbox" name="${id}" value="${esc(o)}">${esc(o)}</label>`).join('')}</fieldset>`;
  }
  const options = q.options.length ? q.options : YESNO.test(q.type) ? ['Yes', 'No'] : null;
  if (options) return `<div class="field">${label}<select id="${id}"${req}><option value="">Select...</option>${options.map((o) => `<option>${esc(o)}</option>`).join('')}</select></div>`;
  if (LONG.test(q.type)) return `<div class="field">${label}<textarea id="${id}"${req}></textarea></div>`;
  const type = /email/i.test(q.type) ? 'email' : /phone/i.test(q.type) ? 'tel' : /^date$/i.test(q.type) ? 'date' : /^number$/i.test(q.type) ? 'number' : 'text';
  return `<div class="field">${label}<input type="${type}" id="${id}"${req}></div>`;
}

const HOST = { greenhouse: 'job-boards.greenhouse.io', lever: 'jobs.lever.co', ashby: 'jobs.ashbyhq.com', workable: 'apply.workable.com' };
const pages = new Map();
for (const q of list) {
  const k = `${q.src}/${q.company}`;
  if (!pages.has(k)) pages.set(k, []);
  pages.get(k).push(q);
}
const queue = [...pages.entries()];
const results = [];
await Promise.all(Array.from({ length: 3 }, async () => {
  const chrome = await launch();
  while (queue.length) {
    const [key, qs] = queue.shift();
    const [board, company] = key.split('/');
    const html = htmlPage(`<h1>${esc(qs[0].title)}</h1><form>${qs.map(control).join('\n')}</form>`, { title: `${esc(qs[0].title)} at ${company}` });
    const tab = await chrome.open({ url: `https://${HOST[board]}/${company}/jobs/1`, html });
    try {
      await tab.fill({ timeout: 60000 });
      const got = await tab.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[id^=q]')].map((el) => [el.id, el.matches('fieldset') ? [...el.querySelectorAll('input:checked')].map((x) => x.value).join(' | ')
        : el.matches('select') ? (el.value ? el.options[el.selectedIndex].text : '') : el.type === 'file' ? (el.files[0]?.name ?? '') : el.value])));
      // Which rule answered: read from the support diagnostics (one line per control).
      const diag = await tab.diagnostics();
      const keys = {};
      for (const line of diag.split('\n')) {
        const id = /(?:^|\s)(?:id|name)=(q\d+)\b/.exec(line)?.[1];
        if (id) keys[id] ??= { key: /→ (.+?)(?:\s\s|$)/.exec(line)?.[1] ?? '', status: /status=(\S+)/.exec(line)?.[1] ?? '' };
      }
      const s = await tab.summary();
      const review = new Set(s.report.filter((r) => r.review).map((r) => r.label));
      for (const q of qs) results.push({ ...q, answer: got[`q${q.id}`] ?? '', ...(keys[`q${q.id}`] ?? {}), review: review.has(q.q) });
    } catch (err) {
      console.log(key, err.message);
    }
    await tab.close();
  }
  await chrome.close();
}));
results.sort((a, b) => a.id - b.id);
fs.writeFileSync(out, JSON.stringify(results, null, 1));
const by = {};
for (const r of results) by[r.status || 'none'] = (by[r.status || 'none'] ?? 0) + 1;
console.log(`${results.length} questions measured`, by);
