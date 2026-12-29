/**
 * One control on a page, filled by the extension's own filler in real Chrome. Shared by the specs
 * for single controls (filling, calendars, widgets).
 *
 * A row: { name, html | page, js, pick, answer, value, state, want, within, status, again, after }
 *   html, js   the page; `js` has $ (querySelector) and ask(ms)
 *   page       or a function that builds it with a real library (harness/pages.mjs)
 *   pick       which question, by its label (default: the first)
 *   answer     text, true/false, { y, m, d }, a list of skills; left out: what the test applicant's profile says (`profile`: what is different in it)
 *   value      what the control shows afterwards · state/want  what the page itself recorded
 *   why/review what the applicant is told about it: that it stays empty, or that they should look at it
 *   phone      what only the whole form can tell about a phone box ({ there, codeBox, areaBox }); by default the employer is an American one
 *   within     milliseconds it may take · again  status of a second fill · after  an expression that must be true then
 *   reads      { 'words of another question': 'what can be read there afterwards' }
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from './browser.mjs';
import { PROFILE, withOverrides } from './profile.mjs';

/** Runs in the extension's world. */
async function fillOne({ pick, answer, profile, phone, twice }) {
  const { HasanifyControls: C, HasanifyQuestions: Q, HasanifyFiller: F, HasanifyOptions: O, HasanifySchema: S } = globalThis;
  const fields = C.scan();
  for (const f of fields) f.words = C.describe(f);
  const field = fields.find((f) => !pick || new RegExp(pick, 'i').test(f.words.label));
  if (!field) return { error: `no such question; found: ${fields.map((f) => `${f.kind} "${f.words.label}"`).join(', ') || 'none'}` };
  const p = S.mergeWithDefaults(S.DEFAULT_PROFILE, profile), ctx = { profile: p, company: 'Acme', now: new Date(), job: {}, index: () => 0 };
  const own = Array.isArray(answer) ? O.make.text(answer.join(', ')) : { string: O.make.text, boolean: O.make.bool, object: O.make.date }[typeof answer]?.(answer);
  const plan = own ? { status: 'answer', key: Array.isArray(answer) ? 'skills.technical' : '', answer: own } : Q.plan({ ...field.words, kind: /^(?:date|calendar)$/.test(field.kind) ? 'text' : field.kind, sectionIndex: field.words.section ? 0 : null }, ctx);
  const help = { phone: { ...Q.phoneOf(p.personal), there: '1', ...phone } }, start = performance.now();
  const out = plan.status === 'answer' ? await F.fill(field, plan, { ...help, replan: null }) : { status: `${plan.status} ${plan.key ?? plan.reason ?? ''}` };
  const took = Math.round(performance.now() - start);
  await new Promise((r) => setTimeout(r, 350)); // what the page takes back a moment later
  const again = C.scan().map((f) => ({ f, w: C.describe(f) })).find(({ w }) => w.label === field.words.label);
  const second = twice && again ? (await F.fill(Object.assign(again.f, { words: again.w }), plan, help)).status : '';
  const others = C.scan().map((f) => [C.describe(f).label, C.read(f)]);
  return { others, second, status: out.status, review: out.review ?? '', why: out.why ?? '', took, value: again ? C.read(again.f) : null, label: field.words.label, kind: field.kind };
}

/** One test per row. ONLY=text runs the rows whose name matches. */
export function controlTests(list) {
  const only = process.env.ONLY && new RegExp(process.env.ONLY, 'i');
  const rows = list.filter((s) => !only || only.test(s.name));
  let chrome;
  before(async () => { chrome = await launch(); });
  after(() => chrome?.close());

  for (const s of rows) test(s.name, async () => {
    const script = s.js ? `<script>(() => { const $ = (q) => document.querySelector(q), ask = (ms) => new Promise((r) => setTimeout(r, ms)); ${s.js} })()</script>` : '';
    const built = s.page ? await s.page() : { html: `<!doctype html><title>Apply</title><body style="font:14px sans-serif">${s.html}${script}</body>` };
    const tab = await chrome.open({ url: 'https://careers.example.com/apply', ...built });
    try {
      const [{ realm }] = await tab.realms();
      const got = await realm.evaluate(fillOne, { pick: s.pick?.source, answer: s.answer, profile: withOverrides(PROFILE, s.profile ?? {}), phone: s.phone, twice: !!s.again });
      assert.equal(got.error, undefined, got.error);
      const say = JSON.stringify(got);
      assert.equal(got.status, s.status ?? 'filled', say);
      for (const k of ['why', 'review']) if (s[k] instanceof RegExp) assert.match(got[k], s[k], say); else if (s[k] !== undefined) assert.equal(got[k], s[k], say);
      if (s.value instanceof RegExp) assert.match(got.value ?? '', s.value, say); else if (s.value !== undefined) assert.equal(got.value, s.value, say);
      if (s.state) assert.deepEqual(await tab.page.evaluate(s.state), s.want ?? s.value, `the page itself recorded something else; ${say}`);
      if (s.again) assert.equal(got.second, s.again, `filled a second time; ${say}`);
      for (const [words, want] of Object.entries(s.reads ?? {})) assert.equal(got.others.find(([label]) => new RegExp(words, 'i').test(label))?.[1], want, say);
      if (s.after) assert.ok(await tab.page.evaluate(s.after), `afterwards this is not true: ${s.after}; ${say}`);
      if (s.within) assert.ok(got.took <= s.within, `took ${got.took} ms, at most ${s.within}; ${say}`);
    } finally { await tab.close(); }
  });
}
