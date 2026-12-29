/**
 * What Hasanify sees: small pieces of real forms, read in real Chrome with the
 * extension's own code. Nothing is filled here.
 *
 *   node --test specs/controls.test.mjs
 *   ONLY=workday node --test specs/controls.test.mjs
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from '../harness/browser.mjs';
import { PROFILE } from '../harness/profile.mjs';
import { SNIPPETS } from './controls.data.mjs';

const only = process.env.ONLY && new RegExp(process.env.ONLY, 'i');
const rows = SNIPPETS.filter((s) => !only || only.test(s.name));
let chrome, seen, editor;

/** Runs in the extension's world: puts one snippet on the page and describes what is there. */
async function look(list) {
  const { HasanifyControls: C, HasanifyQuestions: Q, HasanifySchema: S } = globalThis;
  const profile = S.mergeWithDefaults(S.DEFAULT_PROFILE, list.profile);
  const out = [];
  const run = (js) => new Function(`return (async () => { ${js} })()`)();
  for (const { html, js, then } of list.rows) {
    document.body.innerHTML = html;
    if (js) await run(js).catch((e) => out.push({ error: String(e) }));
    try {
      const fields = C.scan(), said = (list) => list.map((f) => `${f.kind} “${C.describe(f).label}”`).join(', ');
      // What the look before knew of the page must make no difference: it is read again after every change.
      const once = said(fields), twice = said(C.scan());
      if (once !== twice) { out.push({ error: `the second look sees something else\n    first: ${once}\n    then:  ${twice}` }); continue; }
      out.push(fields.map((f) => {
        const w = C.describe(f);
        f.words = w;
        const p = Q.plan({ ...w, kind: w.kind === 'date' || w.kind === 'calendar' ? 'text' : w.kind, sectionIndex: w.section ? 0 : null }, { profile, company: 'Acme', now: new Date(), job: {}, index: () => 0 });
        return {
          kind: f.kind, label: w.label, section: w.section, ordinal: w.ordinal, options: w.options, required: w.required, value: C.read(f), above: w.above, attrs: w.attrs, context: w.context, complaint: C.complaintOf?.(f), dial: C.flagOf(f).dial,
          key: p.status === 'answer' || p.status === 'no-value' ? p.key : '', plan: p.status === 'leave' ? `leave: ${p.reason}` : p.status,
        };
      }));
      if (then) { await run(then); C.scan(); out.at(-1).forEach((f, i) => { f.later = C.read(fields[i]); }); }
    } catch (err) { out.push({ error: err.stack }); }
  }
  document.body.innerHTML = '';
  return out;
}

before(async () => {
  chrome = await launch();
  const tab = await chrome.open({ url: 'https://careers.example.com/apply', html: '<!doctype html><title>Apply</title><body></body>' });
  const [{ realm }] = await tab.realms();
  seen = await realm.evaluate(look, { rows: rows.map(({ html, js, then }) => ({ html, js, then })), profile: PROFILE });
  await tab.close();

  const page = await chrome.open({ url: 'https://careers.example.com/letter', html: `<!doctype html><title>Apply</title><label for="ed">Why do you want to work here?</label>
<div><textarea id="ed" style="display:none"></textarea><div class="tox"><iframe title="Rich Text Area" style="width:400px;height:120px" srcdoc="<!doctype html><body contenteditable='true'><p><br></p></body>"></iframe></div></div>` });
  editor = [];
  for (const { frame, realm: r } of await page.realms()) editor.push({ top: !frame.parentFrame(), found: await r.evaluate(() => HasanifyControls.scan().map((f) => ({ kind: f.kind, rich: !!f.rich, label: HasanifyControls.describe(f).label }))) });
  await page.close();
});
after(() => chrome?.close());

test('a rich text editor is one question, asked by the page around it', { skip: !!only && !only.test('editor') }, () => {
  assert.deepEqual(editor.find((r) => r.top)?.found, [{ kind: 'textarea', rich: true, label: 'Why do you want to work here?' }]);
  assert.deepEqual(editor.filter((r) => !r.top).map((r) => r.found), [[]], 'the editor inside its own frame must report nothing');
});

for (const [i, { name, see }] of rows.entries()) {
  test(name, () => {
    const got = seen[i];
    assert.ok(Array.isArray(got), got?.error);
    const shown = got.map((f) => `\n    ${f.kind} ${JSON.stringify(f.label)} §${f.section} [${f.value}] ${f.key || f.plan}${f.options ? ` {${f.options.join(' | ')}}` : ''}`).join('');
    if (typeof see === 'function') return assert.ok(see(got), `found: ${shown}`);
    const problems = [];
    if (got.length !== see.length) problems.push(`${got.length} questions found instead of ${see.length}`);
    for (const [n, want] of see.entries()) {
      for (const [k, v] of Object.entries(want)) {
        const has = got[n]?.[k];
        if (v instanceof RegExp ? !v.test(has ?? '') : JSON.stringify(has) !== JSON.stringify(v)) problems.push(`question ${n + 1}: ${k} is ${JSON.stringify(has)}, expected ${v instanceof RegExp ? v : JSON.stringify(v)}`);
      }
    }
    assert.equal(problems.length, 0, `${problems.join('; ')}\n  found:${shown}`);
    return undefined;
  });
}
