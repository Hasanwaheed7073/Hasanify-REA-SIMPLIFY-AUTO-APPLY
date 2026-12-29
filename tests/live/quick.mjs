/**
 * The same measurement as measure.mjs without a browser: every collected
 * question goes straight to the engine's question reader. Seconds instead of
 * minutes, for working on the wording rules.
 *
 *   node live/quick.mjs questions.json answers.json
 */
import fs from 'node:fs';
import { ask } from '../harness/ask.mjs';

const [src, out] = process.argv.slice(2);
const now = new Date(2026, 11, 29);

function control(q) {
  const t = String(q.type).toLowerCase();
  if (/file/.test(t)) return 'file';
  if (/multi_select|multivalue|multiple-select|^multiple$/.test(t) && q.options.length) return { multi: q.options };
  if (q.options.length) return q.options;
  if (t === 'boolean') return 'yesno';
  if (/textarea|longtext|paragraph/.test(t)) return 'textarea';
  return /email/.test(t) ? 'email' : /phone/.test(t) ? 'tel' : t === 'date' ? 'date' : t === 'number' ? 'number' : 'text';
}

const started = Date.now();
const results = JSON.parse(fs.readFileSync(src, 'utf8')).map((q, i) => {
  const id = q.id ?? i;
  const company = q.company.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const r = ask(q.q, control(q), { company, now, job: { title: q.title } });
  return { ...q, id, answer: r.text, key: r.key || r.reason, status: r.status, review: !!r.review, note: r.review || r.why };
});
fs.writeFileSync(out, JSON.stringify(results, null, 1));
const by = {};
for (const r of results) by[r.status] = (by[r.status] ?? 0) + 1;
console.log(`${results.length} questions in ${Date.now() - started} ms`, by);
