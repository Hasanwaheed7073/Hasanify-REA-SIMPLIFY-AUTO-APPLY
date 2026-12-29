/**
 * What the applicant changed is theirs. It stays, whatever kind of list it is, whatever the page does
 * with its fields, and also when they change it while the form is still being filled.
 *
 * Pages with real widget libraries, used with a real mouse and keyboard. ONLY=text runs the tests whose name contains it.
 *
 *   node --test specs/edits.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lanes } from '../harness/lanes.mjs';
import { formOf, LISTS, person, QUESTIONS, RIGHT, sleep, YES, NO } from '../harness/lists.mjs';
import { appPage, htmlPage, libPage } from '../harness/pages.mjs';

const HERE = 'https://careers.example.com/apply';
const tests = [];
const add = (name, run) => tests.push({
  name,
  run: async (chrome) => {
    const tabs = [];
    const open = async (page, more = {}) => { const tab = await chrome.open({ url: HERE, ...page, ...more }); tabs.push(tab); return tab; };
    try { await run(open, chrome); } finally { for (const t of tabs) await t.close(); }
  },
});
const some = (all, keys) => Object.fromEntries(keys.map((k) => [k, all[k] || null]));
const right = (keys) => Object.fromEntries(keys.map((k) => [k, RIGHT[k]]));
/** This is what the site knows now, some seconds later, and after Autofill was pressed again. */
async function stays(tab, theirs, { ms = 4600, again = true } = {}) {
  const keys = Object.keys(theirs), now = async () => some(await tab.answers(), keys);
  assert.deepEqual(await now(), theirs, 'the person in this test did not manage to change it');
  await sleep(ms);
  await tab.settle();
  assert.deepEqual(await now(), theirs, `changed back within ${ms} ms`);
  if (!again) return;
  await tab.fill();
  assert.deepEqual(await now(), theirs, 'changed back when Autofill was pressed again');
}

// ── A list, changed after it was filled ─────────────────────────────────────
for (const lib of LISTS) {
  add(`changed later: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['sponsor', 'source', 'degree'])), me = person(tab.page, lib);
    await tab.fill();
    assert.deepEqual(some(await tab.answers(), ['sponsor', 'source', 'degree']), right(['sponsor', 'source', 'degree']), 'the first fill');
    await me.pick('sponsor', YES);
    await sleep(500);
    await me.pick('source', 'Indeed');
    await stays(tab, { sponsor: YES, source: 'Indeed', degree: RIGHT.degree });
  });
}
/** The question only stands above its list, nothing links the two: that is how most hand-made forms use these libraries. */
const unlink = (page) => page.$$eval('[data-q] label', (all) => all.forEach((l) => ['for', 'id'].forEach((a) => l.removeAttribute(a))));
for (const lib of ['react-select', 'antd', 'tom select']) {
  add(`changed later, the question is not linked to its list: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['sponsor', 'source'])), me = person(tab.page, lib);
    await unlink(tab.page);
    await tab.fill();
    assert.deepEqual(some(await tab.answers(), ['sponsor', 'source']), right(['sponsor', 'source']), 'the first fill');
    await me.pick('sponsor', YES);
    await stays(tab, { sponsor: YES, source: RIGHT.source });
  });
}
add('changed later, the question is not linked to its list: a list nobody knows', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><p><label for="fn">First name</label><input id="fn"></p><div><p>${QUESTIONS.sponsor[0]}</p><div style="border:1px solid;width:300px"><span id="says"></span><input id="box" role="combobox" aria-haspopup="listbox" aria-expanded="false" autocomplete="off" readonly style="width:200px"></div><ul id="list" role="listbox" hidden><li role="option">${YES}</li><li role="option">${NO}</li></ul></div></form>
    <script>const show = (on) => { list.hidden = !on; box.setAttribute('aria-expanded', on); };
      box.onclick = () => show(list.hidden); list.onmousedown = (e) => e.preventDefault(); list.onclick = (e) => { says.textContent = e.target.textContent; show(false); };
      window.__answers = () => ({ sponsor: says.textContent });</script>`) });
  await tab.fill();
  assert.deepEqual(await tab.answers(), { sponsor: NO }, 'the first fill');
  await tab.page.click('#box'); await tab.page.click('#list li');
  await stays(tab, { sponsor: YES });
  assert.deepEqual((await tab.summary()).report.filter((r) => /^(?:Yes|No)/.test(r.label)), [], 'the answer is no question');
});
for (const lib of ['react-select', 'antd', 'mui autocomplete', 'select2', 'chosen', 'tom select']) {
  add(`emptied with its x: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['source', 'degree'])), me = person(tab.page, lib);
    await tab.fill();
    await me.clear('source');
    await tab.page.mouse.click(900, 700); // some open the list then
    await stays(tab, { source: null, degree: RIGHT.degree });
  });
}
/** The question stands in the empty list itself. Once there is an answer, nothing on the page says what was asked. */
const NAMELESS = {
  'react-select': `import Select from 'react-select'; const Sel = ({ text, list, v, set }) => <Select placeholder={text} isClearable options={list.map((t) => ({ value: t, label: t }))} value={v ? { value: v, label: v } : null} onChange={(o) => set(o?.value ?? null)} />;`,
  antd: `import { Select } from 'antd'; const Sel = ({ text, list, v, set }) => <Select placeholder={text} allowClear showSearch style={{ width: 340 }} options={list.map((t) => ({ value: t, label: t }))} value={v ?? undefined} onChange={(x) => set(x ?? null)} />;`,
  radix: `import { Select as RS } from 'radix-ui'; const Sel = ({ text, list, v, set }) => <><RS.Root value={v ?? ''} onValueChange={set}><RS.Trigger style={{ width: 300 }}><RS.Value placeholder={text} /></RS.Trigger><RS.Portal><RS.Content position="popper" style={{ background: '#fff', border: '1px solid #999' }}><RS.Viewport>{list.map((t) => <RS.Item key={t} value={t}><RS.ItemText>{t}</RS.ItemText></RS.Item>)}</RS.Viewport></RS.Content></RS.Portal></RS.Root>{v && <button type="button" className="empty" aria-label="Clear" onClick={() => set(null)}>×</button>}</>;`,
  mui: `import { Select, MenuItem } from '@mui/material'; const Sel = ({ text, list, v, set }) => <><Select displayEmpty style={{ width: 300 }} value={v ?? ''} renderValue={(x) => x || <span style={{ color: '#777' }}>{text}</span>} onChange={(e) => set(e.target.value)}>{list.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}</Select>{v && <button type="button" className="empty" aria-label="Clear" onClick={() => set(null)}>×</button>}</>;`,
};
const nameless = (lib, { anew = false, draft = {} } = {}) => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; ${NAMELESS[lib]}
  const LISTS = { country: ['Country', ['Canada', 'Mexico', 'United States']], source: ['How did you hear about us?', ['Indeed', 'LinkedIn', 'Other']], degree: ['Highest level of education', ["Bachelor's Degree", "Master's Degree", 'Other']] };
  function App() { const [a, setA] = useState({ first: '', ...${JSON.stringify(draft)} }), [n, setN] = useState(0); window.__answers = () => a;
    return <main><h1>Senior Data Analyst</h1><form><p data-q="first"><label>First name <input name="first" value={a.first} onChange={(e) => setA((s) => ({ ...s, first: e.target.value }))} /></label></p>
      {Object.entries(LISTS).map(([q, [text, list]]) => <div key={q + (${anew} ? n : '')} data-q={q} style={{ width: 340, margin: 12 }}><Sel text={text} list={list} v={a[q]} set={(x) => { setA((s) => ({ ...s, [q]: x })); setN((x) => x + 1); }} /></div>)}</form></main>; }
  createRoot(document.getElementById('root')).render(<App />);`);
const emptied = (me, lib, q) => (['radix', 'mui'].includes(lib) ? me.click('.empty', { q }) : me.clear(q));
for (const lib of Object.keys(NAMELESS)) for (const anew of [false, true]) {
  add(`lists that only have a placeholder, changed and emptied${anew ? ', on a page that draws them anew with every answer' : ''}: ${lib}`, async (open) => {
    const tab = await open(await nameless(lib, { anew })), me = person(tab.page, lib);
    await tab.fill();
    assert.deepEqual(some(await tab.answers(), ['country', 'source', 'degree']), { country: 'United States', source: 'LinkedIn', degree: "Master's Degree" }, 'the first fill');
    await emptied(me, lib, 'country');
    await sleep(500);
    await me.pick('source', 'Indeed');
    await stays(tab, { country: null, source: 'Indeed', degree: "Master's Degree", first: 'Jordan' });
  });
}
for (const lib of ['react-select', 'mui']) add(`lists that only have a placeholder, answered in a draft and emptied: ${lib}`, async (open) => {
  const tab = await open(await nameless(lib, { draft: { country: 'United States', source: 'Indeed' } })), me = person(tab.page, lib);
  await tab.fill();
  await emptied(me, lib, 'country');
  await stays(tab, { country: null, source: 'Indeed', degree: "Master's Degree", first: 'Jordan' });
});
for (const lib of ['popover with a search', 'mui with a search', 'choices.js', 'radix']) {
  add(`they read the choices of a list for a while: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['sponsor', 'source', 'degree'])), me = person(tab.page, lib);
    await tab.fill();
    for (const [q, text] of [['sponsor', YES], ['degree', "Bachelor's Degree"]]) { await me.open(q, text); await sleep(4000); await me.take(text); await sleep(600); }
    await stays(tab, { sponsor: YES, source: RIGHT.source, degree: "Bachelor's Degree" });
  });
}
for (const lib of ['native', 'react-select', 'radix', 'mui']) {
  add(`every answer draws all fields anew: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['sponsor', 'source', 'relocate'], { anew: 'answer' })), me = person(tab.page, lib);
    await tab.fill();
    await sleep(1200);
    await me.pick('sponsor', YES);
    await sleep(900);
    await me.pick('relocate', 'Yes');
    await stays(tab, { sponsor: YES, source: RIGHT.source, relocate: 'Yes' });
  });
}

// ── While the form is still being filled ────────────────────────────────────
for (const lib of ['react-select', 'antd', 'radix', 'mui', 'select2']) {
  add(`changed while the lists below are being filled: ${lib}`, async (open) => {
    const keys = ['sponsor', 'source', 'degree', 'gender', 'notice', 'veteran', 'salary', 'relocate'];
    const tab = await open(await formOf(lib, keys)), me = person(tab.page, lib);
    const running = tab.fill({ timeout: 50000 });
    await tab.page.waitForFunction((no) => window.__answers().sponsor === no, { timeout: 20000 }, NO);
    await me.pick('sponsor', YES);
    await running;
    await stays(tab, { ...right(keys), sponsor: YES }, { again: false });
  });
}
/** The next question has to wait for them meanwhile. A press in the list they have open is still about theirs. */
for (const lib of ['react-select', 'antd', 'radix', 'mui', 'headless', 'react aria', 'select2', 'chosen', 'tom select']) {
  add(`they read a list for some seconds while the others are being filled: ${lib}`, async (open) => {
    const keys = ['source', 'degree', 'notice', 'gender', 'salary'];
    const tab = await open(await formOf(lib, keys)), me = person(tab.page, lib);
    const running = tab.fill({ timeout: 60000 });
    await tab.page.waitForFunction(() => !!window.__answers().source, { timeout: 20000 });
    await me.open('gender', 'Non-binary');
    await sleep(4000);
    await me.take('Non-binary');
    await running;
    await stays(tab, { ...right(keys), gender: 'Non-binary' }, { again: false });
  });
}
/** They aim at the next question, and the list Hasanify opens lies under their mouse. Nobody chooses that fast: it was no choice. */
for (const lib of ['react-select', 'mui', 'radix', 'headless', 'react aria', 'tom select']) {
  add(`a list opens under their mouse just as they press: ${lib}`, async (open) => {
    const keys = ['degree', 'gender', 'notice'], tab = await open(await formOf(lib, keys)), me = person(tab.page, lib), at = await me.where('gender');
    const pressed = new Promise((done) => { tab.page.exposeFunction('pressNow', () => tab.page.mouse.click(at.x, at.y).then(() => done())); });
    await sleep(200);
    await tab.page.evaluate((row) => new MutationObserver((_, o) => {
      if ([...document.querySelectorAll(row)].filter((r) => r.getBoundingClientRect().height > 5).length > 3) { o.disconnect(); globalThis.pressNow(); }
    }).observe(document.body, { subtree: true, childList: true, attributes: true }), me.ROW);
    const running = tab.fill({ timeout: 50000 });
    await pressed;
    await sleep(900); // "what was that?"
    await me.pick('gender', 'Non-binary');
    await running;
    await stays(tab, { ...right(keys), gender: 'Non-binary' }, { again: false });
  });
}
/** Tab takes their cursor to the next box, whether they want to write there or not. */
for (const [does, theirs, after] of [['they leave it at that', '', 0], ['they write there', '5125550777', 2500]]) {
  add(`the Tab key takes their cursor into a box that is still empty: ${does}`, async (open) => {
    const tab = await open({ html: htmlPage(`<form><p><label>First name <input name="first"></label></p><p><label>Fax <input name="fax" id="fax"></label></p><p id="more"></p><button>Send</button></form>
      <script>document.getElementById('fax').onkeydown = (e) => { if (e.key === 'Tab') document.getElementById('more').innerHTML ||= '<label>Mobile phone <input name="mobile" id="mobile"></label>'; };</script>`) });
    const value = () => tab.page.$eval('#mobile', (b) => b.value);
    await tab.fill();
    await tab.page.click('#fax');
    await tab.page.keyboard.type('5125550199', { delay: 60 });
    await tab.page.keyboard.press('Tab');
    assert.equal(await tab.page.evaluate(() => document.activeElement.id), 'mobile');
    await sleep(after);
    assert.equal(await value(), '', 'nothing is written where their cursor stands');
    if (theirs) await tab.page.keyboard.type(theirs, { delay: 60 });
    await sleep(7000);
    if (theirs) assert.equal(await value(), theirs); else assert.match(await value(), /512\D*555\D*0143$/);
  });
}
add('choices drawn as buttons, changed while the lists below are being filled', async (open) => {
  const lists = ['source', 'degree', 'gender', 'notice', 'veteran', 'salary'];
  const tab = await open(await choices(lists)), me = person(tab.page, 'radix');
  const running = tab.fill({ timeout: 50000 });
  await tab.page.waitForFunction(() => !!window.__answers().source, { timeout: 20000 });
  assert.deepEqual(some(await tab.answers(), ['auth', 'adult', 'right', 'visa']), { auth: 'Yes', adult: 'Yes', right: 'Yes', visa: 'No' }, 'the first fill');
  // While one of the lists is open, a press anywhere only closes it. Then they press again.
  const say = async (css, q, text) => { for (let i = 0; i < 5 && (await tab.answers())[q] !== text; i++) { await me.click(css, { q, text }); await sleep(600); } };
  await say('label', 'auth', 'No');
  await say('button', 'adult', 'No');
  await say('[role=radio]', 'right', 'No');
  await say('button', 'visa', 'Yes');
  await running;
  await stays(tab, { auth: 'No', adult: 'No', right: 'No', visa: 'Yes', ...right(lists) }, { again: false });
});
for (const first of [true, false]) add(`a list, chips and toggle buttons that are always open, answered ${first ? 'before Autofill' : 'after it'}`, async (open) => {
  const tab = await open(await openChoices()), me = person(tab.page), mine = { degree: 'Doctorate', source: 'Indeed', langs: ['English', 'French'] };
  const press = (q, text) => me.click('[role=option], button, [role=button]', { q, text });
  if (!first) { await tab.fill(); assert.deepEqual(await tab.answers(), { degree: "Master's Degree", source: 'LinkedIn', langs: ['English', 'Spanish'] }, 'the first fill'); await press('langs', 'Spanish'); } else { await sleep(1200); await press('langs', 'English'); }
  await press('degree', 'Doctorate'); await press('source', 'Indeed'); await press('langs', 'French');
  await sleep(500);
  await stays(tab, mine);
});
add('a press on the page while their languages are being chosen: the others follow', async (open) => {
  const tab = await open(await appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import Select from 'react-select';
    function App() { const [v, set] = useState([]); window.__answers = () => ({ langs: v.map((x) => x.value) });
      return <form><label htmlFor="l">Which languages do you speak?</label><Select inputId="l" isMulti value={v} onChange={set} options={['Dutch', 'English', 'French', 'German', 'Spanish'].map((t) => ({ value: t, label: t }))} /></form>; }
    createRoot(document.getElementById('root')).render(<App />);`));
  const running = tab.fill();
  await tab.page.waitForFunction(() => window.__answers().langs.length === 1, { polling: 5 });
  await tab.page.mouse.click(600, 420);
  await running;
  await tab.settle({ quiet: 2500 });
  assert.deepEqual((await tab.answers()).langs, RIGHT.langs);
});
/** Lists scroll the page when they open, and when they give the focus back. The applicant reads the job above them, or scrolls on. */
for (const lib of ['react-select', 'mui', 'radix', 'headless', 'react aria', 'select2']) {
  add(`the page stays where they read while it is filled: ${lib}`, async (open) => {
    const keys = ['sponsor', 'source', 'degree', 'gender', 'notice', 'veteran', 'salary', 'relocate'], page = { ...(await formOf(lib, keys, { also: '<div style="height:900px" />'.replace(...(lib === 'select2' ? ['" />', '"></div>'] : ['="height:900px"', '={{ height: 900 }}'])) })), viewport: { width: 900, height: 420 } };
    for (const scrolls of ['react-select', 'select2'].includes(lib) ? [0, 300] : [0]) { // the others let nobody scroll while they are open
      const tab = await open(page), running = tab.fill({ timeout: 50000 });
      if (scrolls) {
        await tab.page.waitForFunction(() => !!window.__answers().source, { timeout: 20000 });
        await tab.page.mouse.move(700, 200);
        await tab.page.mouse.wheel({ deltaY: scrolls });
      }
      await running;
      await tab.settle();
      assert.deepEqual(some(await tab.answers(), keys), right(keys));
      const off = Math.abs(await tab.page.evaluate(() => scrollY) - scrolls);
      assert.ok(off <= (scrolls ? 100 : 0), `${off} px away`); // their wheel starts from wherever the open list had rolled the page to
      await tab.close();
    }
  });
}
/** Their province list belongs to the country: it is filled again by itself, but not into the hands of the applicant. */
for (const lib of ['react-select', 'antd', 'mui', 'radix', 'react aria']) {
  add(`the country is corrected, and they go on at once: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['country', 'state', 'sponsor', 'source'])), me = person(tab.page, lib);
    await tab.fill({ timeout: 40000 });
    assert.deepEqual(some(await tab.answers(), ['country', 'state', 'sponsor']), right(['country', 'state', 'sponsor']), 'the first fill');
    await me.pick('country', 'Canada');
    await sleep(500);
    await me.open('sponsor', YES);
    await sleep(700); // reading the choices
    await me.take(YES);
    await stays(tab, { country: 'Canada', state: null, sponsor: YES, source: RIGHT.source }, { ms: 6000 });
  });
}
add('a wrong country is corrected: the state is filled then', async (open) => {
  const tab = await open(await formOf('radix', ['country', 'state', 'source']), { profile: { personal: { address: { country: 'Canada' } } } }), me = person(tab.page, 'radix');
  await tab.fill();
  assert.equal((await tab.answers()).country, 'Canada');
  await me.pick('country', 'United States');
  await sleep(5000);
  await tab.settle();
  assert.deepEqual(some(await tab.answers(), ['country', 'state']), { country: 'United States', state: 'Texas' });
});

// ── Emptied by a button of the page ─────────────────────────────────────────
for (const lib of ['native', 'react-select', 'radix', 'select2']) {
  add(`"Clear form": ${lib}`, async (open) => {
    const keys = ['sponsor', 'source', 'degree'], tab = await open(await formOf(lib, keys, { clear: true })), me = person(tab.page, lib);
    await tab.fill();
    await sleep(600);
    await me.click('#clear');
    await stays(tab, { first: null, sponsor: null, source: null, degree: null }, { ms: 5000, again: false });
    await tab.fill(); // now they want it
    assert.deepEqual(some(await tab.answers(), ['first', ...keys]), { first: 'Jordan', ...right(keys) }, 'filled again when the button is pressed');
  });
}
add('"Clear selection" below a question', async (open) => {
  const tab = await open(await clearable()), me = person(tab.page);
  await tab.fill();
  assert.equal((await tab.answers()).relocate, 'No');
  await me.click('.clear', { q: 'relocate' });
  await sleep(300);
  await me.click('.clear', { q: 'source' });
  await stays(tab, { relocate: null, source: null, gender: RIGHT.gender });
});
add('"Clear all" above check boxes', async (open) => {
  const tab = await open({
    html: htmlPage(`<h1>Senior Data Analyst</h1><form><fieldset><legend>Which languages do you speak?</legend>${['Dutch', 'English', 'French', 'German', 'Spanish'].map((t) => `<label><input type="checkbox" name="langs" value="${t}"> ${t}</label> `).join('')}</fieldset>
      <p><button type="button" id="none">Clear all</button></p><p><label>First name <input name="first"></label></p></form>
      <script>none.onclick = () => document.querySelectorAll('[name=langs]').forEach((b) => { b.checked = false; }); window.__answers = () => ({ first: document.forms[0].first.value, langs: [...document.querySelectorAll('[name=langs]:checked')].map((b) => b.value).join() });</script>`),
  }), me = person(tab.page);
  await tab.fill();
  assert.equal((await tab.answers()).langs, 'English,Spanish');
  await me.click('#none');
  await stays(tab, { langs: null, first: 'Jordan' }, { again: false });
});

// ── Before Hasanify looked at the page ──────────────────────────────────────
for (const lib of ['native', 'react-select', 'radix']) {
  add(`answered by hand on a page that never rests: ${lib}`, async (open) => {
    const tab = await open(await formOf(lib, ['sponsor', 'source'], { moving: true })), me = person(tab.page, lib);
    await sleep(1200);
    await me.pick('sponsor', YES);
    await me.pick('source', 'Indeed');
    await stays(tab, { sponsor: YES, source: 'Indeed' }, { ms: 1200 });
    assert.equal((await tab.answers()).first, 'Jordan', 'the rest is filled');
  });
}
add('a preset the applicant confirmed', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><p><label>First name <input name="first"></label></p>
    <fieldset><legend>Are you willing to relocate?</legend><label><input type="radio" name="relocate" value="Yes" checked> Yes</label> <label><input type="radio" name="relocate" value="No"> No</label></fieldset>
    <fieldset><legend>Do you require visa sponsorship to work in the United States?</legend><label><input type="radio" name="visa" value="Yes" checked> Yes</label> <label><input type="radio" name="visa" value="No"> No</label></fieldset></form>`) }), me = person(tab.page);
  await sleep(1500);
  await me.click('input[name="relocate"][value="Yes"]');
  await tab.fill();
  assert.deepEqual(some(await tab.answers(), ['first', 'relocate', 'visa']), { first: 'Jordan', relocate: 'Yes', visa: 'No' });
});
for (const lib of ['mui autocomplete', 'react-select', 'radix']) add(`a preset the applicant confirmed in its list: ${lib}`, async (open) => {
  const tab = await open(await formOf(lib, ['source', 'notice'], { preset: { source: 'Indeed', notice: '1 month' } })), me = person(tab.page, lib);
  await sleep(1500);
  await me.pick('source', 'Indeed');
  await tab.fill();
  await stays(tab, { source: 'Indeed', notice: RIGHT.notice });
});

/** Small employers' form builders tick the first choice of every question. */
const CHOSEN = htmlPage(`<h1>Application for employment</h1><form id="f"><p><label>First name <input name="first"></label></p>
  <fieldset><legend>Do you have any criminal felony history?</legend><label><input type="radio" name="felony" value="Yes" checked> Yes</label> <label><input type="radio" name="felony" value="No"> No</label></fieldset>
  <p><label for="claim">Have you filed a workers' compensation claim in the last five years?</label> <select id="claim" name="claim"><option>Yes</option><option>No</option></select></p>
  <p><label><input type="checkbox" name="texts" value="on" checked> I agree to receive text messages about jobs</label></p>
  <p><label for="pos">Position applied for</label> <select id="pos" name="position"><option>General Application</option><option>Driver</option></select></p>
  <fieldset><legend>Preferred contact method</legend><label><input type="radio" name="contact" value="Email" checked> Email</label> <label><input type="radio" name="contact" value="Phone"> Phone</label></fieldset>
  <button type="submit">Submit application</button></form><script>document.getElementById('f').addEventListener('submit', (e) => e.preventDefault());</script>`);
const FELONY = 'Do you have any criminal felony history?', CLAIM = 'Have you filed a workers\' compensation claim in the last five years?', TEXTS = 'I agree to receive text messages about jobs', CHOSE = 'The site chose this answer';
add('what the site chose in advance: named where it weighs something, never changed', async (open) => {
  const tab = await open({ html: CHOSEN }), me = person(tab.page), was = { first: 'Jordan', felony: 'Yes', claim: 'Yes', texts: 'on', position: 'General Application', contact: 'Email' };
  const listed = async () => (await tab.summary()).report.filter((r) => r.review).map((r) => [r.label, r.reason, r.value]);
  await tab.fill();
  await stays(tab, was, { ms: 1500 });
  assert.deepEqual(await listed(), [FELONY, CLAIM, TEXTS].map((q) => [q, CHOSE, 'Yes']));
  await me.click('input[name="felony"][value="Yes"]'); // that is how it is
  await me.click('input[name="texts"]');
  await sleep(1200);
  assert.deepEqual(await listed(), [[CLAIM, CHOSE, 'Yes']]);
  await tab.engine((e) => e.confirmReview(e.getSummary().report.find((r) => r.review).rid)); // "Looks right"
  assert.deepEqual(await listed(), []);
  await stays(tab, { ...was, texts: null }, { ms: 500 });
  assert.deepEqual(await listed(), [], 'after Autofill was pressed again');
});
add('what the site chose in advance: said again before the form is sent', async (open) => {
  const tab = await open({ html: CHOSEN });
  await tab.fill();
  await tab.engine((e) => { window.asked = null; e.setPresubmitUI(true); e.events.addEventListener('presubmit', ({ detail }) => { window.asked = detail.issues.map((i) => [i.kind, i.label, i.detail]); }); });
  await tab.page.click('[type="submit"]');
  await sleep(300);
  assert.deepEqual((await tab.engine(() => window.asked)).flat(), [FELONY, CLAIM, TEXTS].map((q) => ['review', q, `${CHOSE}: “Yes”`]));
});

// ── Yes and No whose colour is all that shows the choice ────────────────────
const COLOURS = (preset = '', name = '') => ({ html: htmlPage(`<h1>Senior Data Analyst</h1><form id="f"><p><label>First name <input name="first" value="${name}"></label></p><p><label>Email <input name="email" type="email" value="${name && 'jordan.testwell@example.com'}"></label></p>
  <div class="field"><p>Will you now or in the future require visa sponsorship? *</p><div id="pair"></div></div><button type="submit">Submit application</button></form>
  <style>.on{background:#0f172a;color:#fff}.off{background:#fff;color:#0f172a;border:1px solid #ccc}</style>
  <script>{ let v = sessionStorage.visa ?? '${preset}'; window.presses = []; const pair = document.getElementById('pair'), draw = () => { for (const b of pair.children) b.className = b.dataset.o === v ? 'c1 on' : 'c1 off'; };
    for (const o of ['Yes', 'No']) { const b = document.createElement('button'); b.type = 'button'; b.dataset.o = o; b.textContent = o; b.onclick = (e) => { window.presses.push((e.isTrusted ? 'they ' : 'we ') + o); sessionStorage.visa = v = v === o ? '' : o; draw(); }; pair.append(b); } draw();
    window.sent = 0; document.getElementById('f').addEventListener('submit', (e) => { e.preventDefault(); window.sent++; }); window.__answers = () => ({ first: document.querySelector('[name=first]').value, visa: v }); }</script>`) });
add('only a colour shows the choice: answered before Autofill, or changed after it, and sent', async (open) => {
  for (const first of [true, false]) {
    const tab = await open(COLOURS()), press = (css) => tab.page.click(css);
    await sleep(1200);
    if (!first) { await tab.fill(); assert.equal((await tab.answers()).visa, 'No'); }
    await press('[data-o="Yes"]');
    await sleep(500);
    await stays(tab, { visa: 'Yes' });
    assert.deepEqual(await tab.page.evaluate(() => window.presses), first ? ['they Yes'] : ['we No', 'they Yes']);
    assert.deepEqual((await tab.summary()).attention?.map((r) => r.label) ?? [], [], 'it is answered');
    await press('[type="submit"]');
    await sleep(300);
    assert.equal(await tab.page.evaluate(() => window.sent), 1, 'and may be sent');
  }
});
add('only a colour shows the choice: in the applicant’s own draft it is left alone, and listed', async (open) => {
  const tab = await open(COLOURS('Yes', 'Jordan'));
  await sleep(1200);
  await tab.fill();
  await stays(tab, { visa: 'Yes' });
  assert.deepEqual(await tab.page.evaluate(() => window.presses), []);
  const s = await tab.summary();
  assert.match(JSON.stringify(s.report), /visa sponsorship.*check/i);
});
add('only a colour shows the choice: changed after the fill, and the page is loaded again', async (open) => {
  const tab = await open(COLOURS());
  await tab.fill();
  assert.equal((await tab.answers()).visa, 'No');
  await sleep(1200);
  await tab.page.click('[data-o="Yes"]');
  await sleep(500);
  await tab.page.reload({ waitUntil: 'load' });
  await tab.waitForEngine();
  await sleep(1200);
  await stays(tab, { visa: 'Yes' });
  assert.deepEqual(await tab.page.evaluate(() => window.presses), []);
  assert.deepEqual((await tab.summary()).attention?.map((r) => r.label) ?? [], [], 'it is answered');
});

// ── The page is loaded again ────────────────────────────────────────────────
const TYPED = { sponsor: YES, relocate: 'Yes', source: 'Indeed', salary: '95000' };
for (const widget of ['native', 'select2']) for (const how of ['the server asks for a correction', 'the site’s own Back link', 'a reload of the saved draft']) {
  add(`${how}: ${widget}`, async (open) => {
    const site = server(widget, { goesOn: /Back/.test(how) }), tab = await open(site), { page } = tab, me = person(page, widget);
    await tab.fill();
    assert.deepEqual(some(await tab.answers(), Object.keys(TYPED)), { sponsor: NO, relocate: 'No', source: 'LinkedIn', salary: '110000' }, 'the first fill');
    await sleep(600);
    await me.pick('sponsor', YES);
    await me.pick('source', 'Indeed');
    await me.click('label', { q: 'relocate', text: 'Yes' });
    await me.write('#salary', '95000');
    const go = (css, text) => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), me.click(css, { text })]);
    if (/reload/.test(how)) { site.saved(await tab.answers()); await page.reload({ waitUntil: 'load' }); } else await go('button', 'Continue');
    if (/Back/.test(how)) { await tab.waitForEngine(); await go('a', 'Back'); }
    await tab.waitForEngine();
    await stays(tab, TYPED, { ms: 6000 });
  });
}
add('choosing a country loads the page again', async (open) => {
  const site = postback(), tab = await open(site), { page } = tab;
  await tab.chrome.background((id) => triggerFill(id), tab.tabId);
  const answers = async () => { for (let i = 0; i < 40; i++) { try { return await tab.answers(); } catch { await sleep(150); } } return {}; };
  for (let i = 0; i < 40 && (await answers()).salary !== '110000'; i++) await sleep(400);
  assert.deepEqual(some(await answers(), ['country', 'state', 'sponsor', 'salary']), { country: 'United States', state: 'Texas', sponsor: NO, salary: '110000' }, 'the first fill');
  await sleep(2500);
  await page.focus('#country'); await page.keyboard.type('Can');
  await sleep(7000);
  assert.equal((await answers()).country, 'Canada', 'their country');
  await page.focus('#sponsor'); await page.keyboard.type('Yes');
  await sleep(300);
  await page.focus('#state'); await page.keyboard.type('Ont');
  await sleep(7000);
  assert.deepEqual(some(await answers(), ['country', 'state', 'sponsor', 'salary']), { country: 'Canada', state: 'Ontario', sponsor: YES, salary: '110000' });
});

for (const [when, event, stands] of [['before the date is there', 'focus', '04/01/2027'], ['a moment after it', 'input', 'March 15, 202704/01/2027']]) {
  add(`they write into a date box while it is being filled: ${when}`, async (open) => {
    const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><p><label for="first">First name</label> <input id="first"></p><p><label for="start">Earliest start date</label> <input id="start"></p><p><label for="site">Website</label> <input id="site"></p></form>
      <script>start.addEventListener('${event}', () => { window.__now = true; }, { once: true }); window.__answers = () => ({ first: first.value, start: start.value, site: site.value });</script>`) }), { page } = tab;
    const run = tab.fill();
    await page.waitForFunction(() => window.__now, { polling: 5 });
    await page.click('#start');
    await page.keyboard.press('End');
    await page.keyboard.type('04/01/2027', { delay: 60 }); // every letter lands where they put it
    await run;
    await stays(tab, { first: 'Jordan', start: stands, site: 'https://jordan.example.com' }, { ms: 2500 });
  });
}
// ── Another address, without a page load ────────────────────────────────────
const FIRST_JOB = { url: 'https://jobs.example.com/jobs/1042/apply' }, ALL = { site: 'https://jordan.example.com', salary: '110000', relocate: 'No', cv: 'Jordan_Testwell_Resume.pdf' };
/** What the assistant wants from the applicant. */
const wants = ({ report, uploads }) => [...report.filter((r) => r.action), ...uploads.filter((u) => u.pending)].map((r) => r.label);
/** The first job is filled, and the applicant changes three answers. → what was to be done before they did */
async function changed(tab, me) {
  await tab.fill();
  const before = wants(await tab.summary());
  assert.deepEqual(some(await tab.answers(), Object.keys(ALL)), ALL, 'the first fill');
  await me.write('#site', '');
  await me.write('#salary', '95000');
  await me.click('label', { q: 'relocate', text: 'Yes' });
  await sleep(900);
  return before;
}
/** The engine lets a new page come to rest first: only what happens after that is a run that has ended. */
const goTo = async (tab, address) => { await tab.page.evaluate((a) => window.__go(a), address); await sleep(2600); await tab.settle({ quiet: 1500 }); };
for (const [how, o] of [['every job has its own form', {}], ['one form stays, and is emptied', { stays: true }]]) {
  add(`the next job on a single-page board: ${how}`, async (open) => {
    const tab = await open(board(o), FIRST_JOB), me = person(tab.page);
    const before = await changed(tab, me);
    await goTo(tab, '/jobs/1043/apply');
    assert.deepEqual(some(await tab.answers(), Object.keys(ALL)), ALL, 'the second job');
    assert.deepEqual(wants(await tab.summary()), before, 'nothing is left over from the first job');
  });
}
for (const [how, o] of [['the site kept the answers', {}], ['the site lost them', { forgets: true }]]) {
  add(`back to the first step on a single-page board: ${how}`, async (open) => {
    const tab = await open(board(o), FIRST_JOB), me = person(tab.page);
    await changed(tab, me);
    await goTo(tab, '/jobs/1042/questions');
    assert.equal((await tab.answers()).source, 'LinkedIn', 'the second step is filled');
    await goTo(tab, '/jobs/1042/apply');
    await stays(tab, { first: 'Jordan', site: null, salary: o.forgets ? null : '95000', relocate: o.forgets ? null : 'Yes' }, { again: !o.forgets });
    if (o.forgets) assert.match((await tab.summary()).report.map((r) => r.label).join(), /salary/i, 'what they have to answer again is listed');
  });
}
add('the extension is updated in the middle of the application', async (open, chrome) => {
  const tab = await open(board({}), FIRST_JOB), me = person(tab.page);
  await changed(tab, me);
  await chrome.update();
  await sleep(1500);
  assert.deepEqual(await tab.page.$$eval('div[data-hasanify-ignore]', (all) => all.length), 1, 'one assistant');
  await stays(tab, { first: 'Jordan', site: null, salary: '95000', relocate: 'Yes' }, { ms: 1500 });
});
add('a contact form behind another "#" address is left alone', async (open) => {
  const tab = await open({ html: htmlPage(`<main id="app"></main><script>
      const box = (id, label) => '<p><label for="' + id + '">' + label + '</label> <input id="' + id + '" name="' + id + '"></p>';
      function draw() { app.innerHTML = location.hash === '#/contact' ? '<h1>Contact us</h1><form>' + box('name', 'Your name') + box('mail', 'Email') + '<p><label for="msg">Message</label> <textarea id="msg"></textarea></p><button>Send message</button></form>'
        : '<h1>Senior Data Analyst</h1><form>' + box('first', 'First name') + box('last', 'Last name') + box('email', 'Email') + '<button>Submit application</button></form>'; }
      addEventListener('hashchange', draw); draw(); window.__answers = () => Object.fromEntries([...document.querySelectorAll('input, textarea')].map((e) => [e.id, e.value]));</script>`) }, { url: 'https://jobs.example.com/#/jobs/1042' });
  await tab.fill();
  assert.equal((await tab.answers()).first, 'Jordan');
  await tab.page.evaluate(() => { location.hash = '#/contact'; });
  await sleep(3500);
  await tab.settle();
  assert.deepEqual(await tab.answers(), { name: '', mail: '', msg: '' });
});

// ── Their own file ──────────────────────────────────────────────────────────
const THEIRS = 'Jordan_CV_for_Acme.pdf';
const file = () => { const at = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), THEIRS); fs.writeFileSync(at, '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'); return at; };
for (const when of ['before', 'after']) {
  add(`a tailored resume dropped ${when} Autofill: react-dropzone`, async (open) => {
    const tab = await open(await dropzone()), me = person(tab.page);
    if (when === 'after') { await tab.fill(); assert.deepEqual((await tab.answers()).files, ['Jordan_Testwell_Resume.pdf']); } else await sleep(1500);
    await me.drop('#dz', file());
    await sleep(500);
    assert.deepEqual((await tab.answers()).files, [THEIRS]);
    await tab.fill();
    await sleep(3000);
    assert.deepEqual((await tab.answers()).files, [THEIRS]);
    assert.deepEqual((await tab.summary()).uploads.map((u) => [u.fileName, u.done]), [[THEIRS, true]], 'the assistant names their file');
  });
}
add('a resume they took out again isn’t replaced: react-dropzone', async (open) => {
  const tab = await open(await dropzone()), me = person(tab.page);
  await tab.fill();
  await me.click('#dz button');
  await sleep(10500);
  assert.deepEqual((await tab.answers()).files, []);
  await tab.fill();
  assert.deepEqual((await tab.answers()).files, []);
  assert.equal((await tab.summary()).uploads[0].done, false, 'and the assistant knows that none is attached');
});
add('a resume chosen before Hasanify looked, on a page that empties the box', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><p><label>First name <input name="first"></label></p><div class="field"><label for="cv">Resume/CV *</label> <input id="cv" type="file"><div id="shown"></div></div></form>
    <script>let files = []; cv.addEventListener('change', () => { if (!cv.files[0]) return; files = [cv.files[0].name]; shown.textContent = cv.files[0].name; cv.value = ''; }); window.__answers = () => ({ files });</script>`) });
  await (await tab.page.$('#cv')).uploadFile(file());
  await sleep(500);
  await tab.fill();
  assert.deepEqual((await tab.answers()).files, [THEIRS]);
});

// ── Where events don't come out ─────────────────────────────────────────────
add('corrected in a closed shadow root', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><x-form></x-form><script>customElements.define('x-form', class extends HTMLElement { connectedCallback() { const r = this.attachShadow({ mode: 'closed' });
    r.innerHTML = '<form><p><label for="first">First name</label> <input id="first"></p><p><label for="city">City</label> <input id="city"></p><p><label for="salary">Desired annual salary (USD)</label> <input id="salary"></p></form>';
    window.__answers = () => Object.fromEntries([...r.querySelectorAll('input')].map((e) => [e.id, e.value])); window.__at = (id) => { const b = r.getElementById(id).getBoundingClientRect(); return { x: b.x + 20, y: b.y + b.height / 2 }; }; } });</script>`) }), { page } = tab;
  await tab.fill();
  assert.deepEqual(await tab.answers(), { first: 'Jordan', city: 'Austin', salary: '110000' });
  for (const [id, text] of [['city', 'Denver'], ['salary', '95000']]) {
    const at = await page.evaluate((id) => window.__at(id), id);
    await page.mouse.click(at.x, at.y, { count: 3 });
    await page.keyboard.type(text);
  }
  await stays(tab, { first: 'Jordan', city: 'Denver', salary: '95000' });
});
add('corrected in a frame that a script writes later', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><iframe id="fr" style="width:700px;height:300px"></iframe><script>setTimeout(() => { const d = fr.contentDocument; d.open(); d.write('<!doctype html><title>Apply</title><form><p><label for="first">First name</label> <input id="first"></p><p><label for="last">Last name</label> <input id="last"></p><p><label for="site">Website</label> <input id="site"></p><p><label for="salary">Desired annual salary (USD)</label> <input id="salary"></p></form>'); d.close(); }, 800);
    window.__answers = () => Object.fromEntries([...fr.contentDocument.querySelectorAll('input')].map((e) => [e.id, e.value]));</script>`) }), { page } = tab;
  await page.waitForFunction(() => document.getElementById('fr').contentDocument.getElementById('site'));
  await sleep(1200);
  await tab.fill();
  assert.deepEqual(await tab.answers(), { first: 'Jordan', last: 'Testwell', site: 'https://jordan.example.com', salary: '110000' });
  const frame = page.frames().find((f) => f !== page.mainFrame()), me = person(frame);
  await me.write('#site', '');
  await me.write('#salary', '95000');
  await stays(tab, { first: 'Jordan', site: null, salary: '95000' }, { ms: 9000 });
});

// ── Saved on the site earlier ───────────────────────────────────────────────
for (const ms of [2500, 5000]) {
  add(`answers they saved there arrive ${ms / 1000} s after the page: they stay, and are listed as different`, async (open) => {
    const saved = { email: 'jordan@old.example', salary: '95000', sponsor: YES, letter: 'My own letter for Acme.' };
    const tab = await open({ html: htmlPage(`<title>Job Application for Senior Data Analyst at Acme</title><h1>Senior Data Analyst</h1><form><p><label for="first">First name</label> <input id="first"></p><p><label for="last">Last name</label> <input id="last"></p><p><label for="email">Email</label> <input id="email"></p>
      <p><label for="salary">Desired annual salary (USD)</label> <input id="salary"></p><p><label for="sponsor">${QUESTIONS.sponsor[0]}</label> <select id="sponsor"><option value=""></option><option>${YES}</option><option>${NO}</option></select></p><p><label for="letter">Cover letter</label> <textarea id="letter"></textarea></p>
      <fieldset><legend>Are you legally authorized to work in the United States?</legend><label><input type="radio" name="auth" value="Yes"> Yes</label> <label><input type="radio" name="auth" value="No"> No</label></fieldset></form>
      <script>setTimeout(() => { for (const [k, v] of Object.entries(${JSON.stringify(saved)})) document.getElementById(k).value = v; document.querySelector('[name=auth][value=No]').checked = true; window.__came = true; }, ${ms});
        window.__answers = () => ({ ...Object.fromEntries([...document.querySelectorAll('input:not([type=radio]), select, textarea')].map((e) => [e.id, e.value])), auth: document.querySelector('[name=auth]:checked')?.value ?? '' });</script>`) },
    { url: 'https://job-boards.greenhouse.io/acme/jobs/4012345', settings: { autoFillOnKnownATS: true }, profile: { documents: { coverLetterText: 'Dear team, I would love to join.' } } });
    await tab.page.waitForFunction(() => window.__came);
    await sleep(9000);
    await tab.settle({ quiet: 2500 });
    assert.deepEqual(some(await tab.answers(), ['email', 'salary', 'sponsor', 'letter', 'auth']), { ...saved, auth: 'No' });
    assert.ok((await tab.summary()).mismatches.length >= 4, 'listed as different from the profile');
  });
}

// ── Text and dates that change without typing ───────────────────────────────
add('a date changed in the calendar of jQuery UI', async (open) => {
  const tab = await open(libPage({ css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'], js: "jQuery('#st').datepicker({ dateFormat: 'mm/dd/yy' });",
    body: '<h1>Senior Data Analyst</h1><form><p><label>First name <input name="first"></label></p><p><label for="st">When can you start?</label> <input id="st" name="start"></p></form>' })), me = person(tab.page);
  await tab.fill();
  assert.equal((await tab.answers()).start, '03/15/2027');
  await me.click('#st');
  await me.click('.ui-datepicker-next');
  await me.click('.ui-datepicker-calendar a', { text: '20' });
  await stays(tab, { start: '04/20/2027', first: 'Jordan' });
});
add('an address they picked fills in the city: it stays', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><p><label for="street">Street address</label> <input id="street" name="street" autocomplete="off"><div id="menu" style="position:absolute;background:#fff;border:1px solid;display:none"><div class="hit">500 Main Street, Dallas, TX 75202</div></div></p>
    <p><label for="city">City</label> <input id="city" name="city"></p><p><label for="zip">ZIP code</label> <input id="zip" name="zip"></p><p><label for="first">First name</label> <input id="first" name="first"></p></form>
    <script>const box = document.getElementById('menu'); street.addEventListener('input', (e) => { box.style.display = /^500 M/.test(street.value) ? 'block' : 'none'; });
      box.addEventListener('mousedown', () => { box.style.display = 'none'; street.value = '500 Main Street'; setTimeout(() => { city.value = 'Dallas'; zip.value = '75202'; }, 450); });</script>`) }), me = person(tab.page);
  await tab.fill();
  assert.deepEqual(some(await tab.answers(), ['city', 'zip']), { city: 'Austin', zip: '78704' });
  await me.write('#street', '500 Main');
  await me.click('.hit');
  await sleep(700);
  await stays(tab, { street: '500 Main Street', city: 'Dallas', zip: '75202', first: 'Jordan' });
});
/** One address, not half of theirs and half of the profile's. The site looks up the city for a postal code, or empties it. */
const ADDRESS = (does) => htmlPage(`<h1>Senior Data Analyst</h1><form>${[['street', 'Street address'], ['zip', 'ZIP code'], ['city', 'City'], ['county', 'County'], ['first', 'First name']].map(([id, label]) => `<p><label for="${id}">${label}</label> <input id="${id}" name="${id}"></p>`).join('')}
    <p><label for="country">Country</label> <select id="country" name="country"><option value="">Select</option><option>Canada</option><option>United States</option></select></p></form>
  <script>const known = { 78704: 'Austin', 78664: 'Round Rock' }; zip.addEventListener('input', () => { if (/^\\d{5}$/.test(zip.value)) setTimeout(() => { ${does} }, 450); });</script>`);
const HOME = { street: '1200 Barton Springs Rd, Apt 4B', zip: '78704', city: 'Austin', country: 'United States', first: 'Jordan' };
add('they write another postal code, and the site looks up its city', async (open) => {
  const tab = await open({ html: ADDRESS("city.value = known[zip.value] ?? ''") }), me = person(tab.page), keys = Object.keys(HOME);
  await tab.fill();
  assert.deepEqual(some(await tab.answers(), keys), HOME);
  await me.write('#zip', '78664');
  await sleep(700);
  await stays(tab, { ...HOME, zip: '78664', city: 'Round Rock' }, { ms: 7000 });
});
add('they write another postal code, and the site empties the city', async (open) => {
  const tab = await open({ html: ADDRESS("if (city.value !== known[zip.value]) city.value = ''") }), me = person(tab.page), keys = Object.keys(HOME);
  await tab.fill();
  await me.write('#zip', '78664');
  await sleep(700);
  await stays(tab, { ...HOME, zip: '78664', city: null }, { ms: 7000 });
  assert.match(JSON.stringify((await tab.summary()).report.find((r) => r.label === 'City') ?? null), /address/i, 'and they are told why');
  await me.write('#zip', '78704');
  await sleep(3000);
  assert.deepEqual(some(await tab.answers(), keys), HOME, 'their own postal code after all: the city is filled in again');
});
add('they have begun with another address before Autofill', async (open) => {
  const tab = await open({ html: ADDRESS('') }), me = person(tab.page), keys = Object.keys(HOME);
  await me.write('#zip', '10001');
  await tab.fill();
  await tab.settle({ quiet: 1500 });
  assert.deepEqual(some(await tab.answers(), keys), { street: null, zip: '10001', city: null, country: 'United States', first: 'Jordan' });
});
/** The frame of their box changes with the focus, and at that moment a list opens that can't be searched and has no fitting answer. */
for (const late of [false, true]) add(`their text stays while a list is tried: ${late ? 'its question turned up while they were writing' : 'they press Autofill with the cursor in their box'}`, async (open) => {
  const race = `<div class="field"><span id="race-l">Race / Ethnicity</span> <button type="button" id="race" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="race-l">Select one</button><ul id="list" role="listbox" tabindex="-1" hidden>${['East Asian', 'South Asian', 'White', 'Black'].map((t) => `<li role="option">${t}</li>`).join('')}</ul></div>`;
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><div class="field"><label for="first">First name</label> <input id="first" name="first"></div><div class="field"><div class="frame"><label for="ref">Name of the person who referred you</label> <input id="ref" name="ref"></div></div>${late ? '' : race}</form>
    <script>const box = ref.parentElement, seen = []; ref.onfocus = () => { box.className = 'frame focused'; }; ref.onblur = () => { box.className = 'frame'; };
      ref.oninput = () => { seen.push(ref.value); if (ref.value.length === 10 && !document.getElementById('race')) box.parentElement.insertAdjacentHTML('afterend', ${JSON.stringify(race)}); };
      addEventListener('click', (e) => { const list = document.getElementById('list'); if (e.target.id === 'race') { list.hidden = !list.hidden; e.target.setAttribute('aria-expanded', String(!list.hidden)); if (!list.hidden) list.focus(); } });
      window.__answers = () => ({ first: first.value, ref: ref.value, asian: seen.filter((t) => /asian/i.test(t)).join() });</script>`) }), me = person(tab.page);
  await tab.fill();
  await me.click('#ref');
  await tab.page.keyboard.type('Maria Gonzalez, Data team', { delay: 15 });
  await stays(tab, { first: 'Jordan', ref: 'Maria Gonzalez, Data team', asian: null }, { ms: 6500, again: !late });
});
add('own words in an editor that has a page of its own', async (open) => {
  const tab = await open({ html: htmlPage(`<h1>Senior Data Analyst</h1><form><p><label for="first">First name</label> <input id="first" name="first"></p><p><label for="ed">Cover letter</label></p><iframe id="ed" title="Rich text editor" style="width:500px;height:160px"></iframe></form>
    <script>const d = ed.contentDocument; d.open(); d.write('<!doctype html><body contenteditable="true" style="margin:8px"><p><br></p></body>'); d.close(); window.__answers = () => ({ first: first.value, letter: ed.contentDocument.body.textContent.trim() });</script>`) }, { profile: { documents: { coverLetterText: 'Dear team, I would love to join.' } } }), { page } = tab;
  await tab.fill();
  assert.match((await tab.answers()).letter, /love to join/);
  const box = await (await page.$('#ed')).boundingBox();
  await page.mouse.click(box.x + 200, box.y + 20);
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.type('My own words.');
  await stays(tab, { letter: 'My own words.', first: 'Jordan' });
});

// ── The pages ───────────────────────────────────────────────────────────────

/** Choices that are no radio buttons: Radix, Headless UI, buttons with aria-pressed. Lists stand below them. */
async function choices(lists) {
  return appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import { Select as RS, RadioGroup, ToggleGroup } from 'radix-ui'; import { RadioGroup as HR, Radio } from '@headlessui/react';
    const pop = { background: '#fff', border: '1px solid #999' }, on = (v, t) => ({ background: v === t ? '#cdf' : '#fff', padding: 6 }), L = ['Yes', 'No'], LISTS = ${JSON.stringify(lists.map((k) => [k, ...QUESTIONS[k].slice(0, 2)]))};
    function App() { const [a, setA] = useState({}); window.__state = a; const put = (q) => (x) => setA((s) => ({ ...s, [q]: x }));
      return <main><h1>Senior Data Analyst</h1><form>
        <div data-q="auth"><RadioGroup.Root aria-label="Are you legally authorized to work in the United States?" value={a.auth ?? ''} onValueChange={put('auth')}>{L.map((t) => <div key={t} style={{ display: 'flex', gap: 8 }}><RadioGroup.Item id={'auth' + t} value={t} style={{ width: 18, height: 18, borderRadius: 9, border: '1px solid', padding: 0, background: a.auth === t ? '#36c' : '#fff' }} /><label htmlFor={'auth' + t}>{t}</label></div>)}</RadioGroup.Root></div>
        <div data-q="adult"><ToggleGroup.Root type="single" aria-label="Are you at least 18 years old?" value={a.adult ?? ''} onValueChange={put('adult')}>{L.map((t) => <ToggleGroup.Item key={t} value={t} style={on(a.adult, t)}>{t}</ToggleGroup.Item>)}</ToggleGroup.Root></div>
        <div data-q="right"><HR value={a.right ?? null} onChange={put('right')} aria-label="Do you have the legal right to work in the United States?" style={{ display: 'flex', gap: 8 }}>{L.map((t) => <Radio key={t} value={t} style={on(a.right, t)}>{t}</Radio>)}</HR></div>
        <div data-q="visa"><p>Do you require visa sponsorship to work in the United States?</p><div>{L.map((t) => <button type="button" key={t} aria-pressed={a.visa === t} onClick={() => put('visa')(t)} style={on(a.visa, t)}>{t}</button>)}</div></div>
        {LISTS.map(([q, text, list]) => <div key={q} data-q={q} style={{ margin: 14 }}><label htmlFor={q}>{text}</label><RS.Root value={a[q] ?? ''} onValueChange={put(q)}><RS.Trigger id={q} style={{ width: 340, display: 'block' }}><RS.Value placeholder="Select…" /></RS.Trigger><RS.Portal><RS.Content position="popper" style={pop}><RS.Viewport>{list.map((t) => <RS.Item key={t} value={t}><RS.ItemText>{t}</RS.ItemText></RS.Item>)}</RS.Viewport></RS.Content></RS.Portal></RS.Root></div>)}</form></main>; }
    window.__answers = () => ({ ...window.__state }); createRoot(document.getElementById('root')).render(<App />);`);
}

function openChoices() {
  return appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import { ListBox, ListBoxItem } from 'react-aria-components'; import { Chip, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';
    const on = (yes) => ({ background: yes ? '#cdf' : '#fff', padding: 6 });
    function App() { const [a, setA] = useState({ degree: null, source: null, langs: [] }); window.__answers = () => a; const put = (q, x) => setA((s) => ({ ...s, [q]: x }));
      return <main><h1>Senior Data Analyst</h1><form>
        <div data-q="degree"><p id="d">Highest level of education completed</p><ListBox aria-labelledby="d" selectionMode="single" selectedKeys={a.degree ? [a.degree] : []} onSelectionChange={(k) => put('degree', [...k][0] ?? null)}>{["Bachelor's Degree", "Master's Degree", 'Doctorate'].map((t) => <ListBoxItem key={t} id={t} textValue={t} style={on(a.degree === t)}>{t}</ListBoxItem>)}</ListBox></div>
        <div data-q="source"><p id="s">How did you hear about us? *</p><Stack direction="row" role="group" aria-labelledby="s">{['Indeed', 'LinkedIn', 'Other'].map((t) => <Chip key={t} label={t} clickable color={a.source === t ? 'primary' : 'default'} onClick={() => put('source', t)} />)}</Stack></div>
        <div data-q="langs"><p id="l">Which languages do you speak?</p><ToggleButtonGroup aria-labelledby="l" value={a.langs} onChange={(e, x) => put('langs', x)}>{['Dutch', 'English', 'French', 'Spanish'].map((t) => <ToggleButton key={t} value={t}>{t}</ToggleButton>)}</ToggleButtonGroup></div></form></main>; }
    createRoot(document.getElementById('root')).render(<App />);`);
}

/** Google Forms draws "Clear selection" once a question has an answer; other pages put "Clear" beside a list. */
function clearable() {
  return appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import Select from 'react-select';
    function App() { const [a, setA] = useState({}); window.__state = a; const put = (q, x) => setA((s) => ({ ...s, [q]: x }));
      const Group = (q, text, list) => <div role="listitem" data-q={q} style={{ border: '1px solid #ddd', padding: 16, margin: 12 }}><div role="heading" aria-level="3" id={q + 'h'}>{text}</div>
        <div role="radiogroup" aria-labelledby={q + 'h'}>{list.map((t) => <label key={t} style={{ display: 'block' }}><div role="radio" aria-checked={a[q] === t} aria-label={t} tabIndex={0} onClick={() => put(q, t)} style={{ display: 'inline-block', width: 16, height: 16, borderRadius: 8, border: '1px solid', background: a[q] === t ? '#63c' : '#fff' }} /> <span onClick={() => put(q, t)}>{t}</span></label>)}</div>
        {a[q] && <div style={{ textAlign: 'right' }}><div role="button" tabIndex={0} className="clear" onClick={() => put(q, null)}><span>Clear selection</span></div></div>}</div>;
      return <main><h1>Senior Data Analyst</h1><div role="list">{Group('relocate', 'Are you willing to relocate?', ['Yes', 'No'])}{Group('gender', 'Gender', ['Male', 'Female', 'Non-binary'])}
        <div data-q="source" style={{ margin: 16, width: 460 }}><label htmlFor="source">How did you hear about us?</label><div style={{ display: 'flex', gap: 8 }}><div style={{ width: 340 }}><Select inputId="source" options={['Indeed', 'LinkedIn', 'Other'].map((t) => ({ value: t, label: t }))} value={a.source ? { value: a.source, label: a.source } : null} onChange={(o) => put('source', o?.value ?? null)} /></div>{a.source && <button type="button" className="clear" onClick={() => put('source', null)}>Clear</button>}</div></div></div></main>; }
    window.__answers = () => ({ ...window.__state }); createRoot(document.getElementById('root')).render(<App />);`);
}

/**
 * A board that draws everything from its address: /jobs/<number>/apply, then /jobs/<number>/questions.
 *   stays     one form for all jobs: a script only empties it
 *   forgets   who comes back to the first step finds it empty
 */
function board({ stays: one = false, forgets = false } = {}) {
  return { html: htmlPage(`<main id="app"></main><script>
    const JOBS = { 1042: 'Data Analyst', 1043: 'Risk Analyst' }, drafts = {}, first = '<h1></h1><p>Acme</p><form><p><label for="first">First name</label> <input id="first"></p><p><label for="email">Email</label> <input id="email"></p><p><label for="site">Website</label> <input id="site"></p><p><label for="salary">Desired annual salary (USD)</label> <input id="salary"></p>'
      + '<fieldset data-q="relocate"><legend>Are you willing to relocate?</legend><label><input type="radio" name="relocate" value="Yes"> Yes</label> <label><input type="radio" name="relocate" value="No"> No</label></fieldset><p><label for="cv">Resume/CV</label> <input id="cv" type="file"></p><button type="button">Continue</button></form>';
    const second = '<h1></h1><p>Acme</p><form><p><label for="source">How did you hear about us?</label> <select id="source"><option></option><option>Indeed</option><option>LinkedIn</option></select></p><button type="button">Continue</button></form>';
    const boxes = () => [...app.querySelectorAll('input:not([type=file]):not([type=radio]), select')];
    window.__answers = () => ({ ...Object.fromEntries(boxes().map((e) => [e.id, e.value])), relocate: app.querySelector('[name=relocate]:checked')?.value ?? '', cv: app.querySelector('#cv')?.files[0]?.name ?? '' });
    let shown = '';
    const place = () => location.pathname.split('/').slice(2);
    function draw() {
      const [id, step] = place(), draft = drafts[id + step];
      document.title = JOBS[id] + ' at Acme';
      if (${one} && shown && step === 'apply') { app.querySelector('form').reset(); } else app.innerHTML = step === 'apply' ? first : second;
      app.querySelector('h1').textContent = JOBS[id];
      if (draft && !${forgets}) { for (const e of boxes()) e.value = draft[e.id]; const r = draft.relocate && app.querySelector('[name=relocate][value=' + draft.relocate + ']'); if (r) r.checked = true; }
      shown = id + step;
    }
    window.__go = (to) => { drafts[shown] = window.__answers(); history.pushState({}, '', to); ${one ? '' : "app.innerHTML = '<p>Loading…</p>';"} setTimeout(draw, 250); };
    draw();</script>`) };
}
function dropzone() {
  return appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import { useDropzone } from 'react-dropzone';
    function App() { const [f, set] = useState(null); window.__answers = () => ({ files: f ? [f.name] : [] }); const { getRootProps, getInputProps } = useDropzone({ multiple: false, onDrop: (l) => l[0] && set(l[0]) });
      return <form><h1>Senior Data Analyst</h1><div><label htmlFor="first">First name</label><input id="first" /></div><div><label htmlFor="email">Email</label><input id="email" /></div>
        <div className="field"><h3>Resume/CV *</h3><div {...getRootProps({ id: 'dz', style: { border: '2px dashed', padding: 30 } })}><input {...getInputProps()} />{f ? <p>{f.name} <button type="button" onClick={(e) => { e.stopPropagation(); set(null); }}>Remove</button></p> : <p>Drag and drop your resume here, or click to browse</p>}</div></div></form>; }
    createRoot(document.getElementById('root')).render(<App />);`);
}

const HTML = 'text/html; charset=utf-8';
/** One page load per step: what was sent comes back selected. The page doesn't show a name, so nothing says whose answers these are. */
function server(widget, { goesOn = false } = {}) {
  const lib = widget === 'select2' ? { css: ['select2/dist/css/select2.css'], scripts: ['jquery/dist/jquery.js', 'select2/dist/js/select2.js'], js: "jQuery('select').select2({ width: '340px' });" } : {};
  let saved = {}, refused = false;
  const select = (q, label, list) => `<div data-q="${q}" style="margin:16px 0"><label for="${q}" style="display:block">${label}</label><select id="${q}" name="${q}" style="width:340px"><option value="">Please select</option>${list.map((t) => `<option${saved[q] === t ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  const radio = (q, label, list) => `<fieldset data-q="${q}"><legend>${label}</legend>${list.map((t) => `<label><input type="radio" name="${q}" value="${t}"${saved[q] === t ? ' checked' : ''}> ${t}</label> `).join('')}</fieldset>`;
  const text = (q, label) => `<p data-q="${q}"><label for="${q}">${label}</label> <input id="${q}" name="${q}" value="${saved[q] ?? ''}"></p>`;
  const form = () => libPage({ ...lib, body: `<h1>Senior Data Analyst</h1><form method="post" action="/apply">${refused ? '<p style="color:red">Please enter your employee reference number, or “none”.</p>' : ''}
    ${select('sponsor', 'Will you now or in the future require sponsorship for a work visa?', [YES, NO])}${radio('relocate', 'Are you willing to relocate?', ['Yes', 'No'])}${select('source', 'How did you hear about us?', ['Employee referral', 'Indeed', 'LinkedIn'])}
    ${text('salary', 'Desired annual salary (USD)')}${text('ref', 'Employee reference number')}<button name="go" value="1">Continue</button></form>` });
  const second = `<!doctype html><title>Senior Data Analyst at Acme</title><h1>Senior Data Analyst</h1><form><h2>Step 2</h2><p><label for="m">Middle name</label> <input id="m" name="m"></p><a href="${HERE}">Back</a></form>`;
  return {
    saved: (all) => { saved = { ...all }; },
    routes: {
      ...form().routes,
      [HERE]: (req) => {
        if (req.method() === 'POST') { saved = Object.fromEntries(new URLSearchParams(req.postData() ?? '')); if (goesOn) return { status: 303, headers: { location: `${HERE}/2` } }; refused = true; }
        return { body: form().html, type: HTML };
      },
      [`${HERE}/2`]: { body: second, type: HTML },
    },
  };
}
/** ASP.NET: the choice of a country is sent, and the page comes back with the states of that country. */
function postback() {
  const STATES = { 'United States': ['California', 'New York', 'Texas', 'Utah'], Canada: ['Alberta', 'British Columbia', 'Ontario', 'Quebec'] };
  let saved = {};
  const select = (q, label, list, auto) => `<p data-q="${q}"><label for="${q}">${label}</label> <select id="${q}" name="${q}"${auto ? " onchange=\"setTimeout(function(){__doPostBack('x','')},0)\"" : ''}><option value="">Please select</option>${list.map((t) => `<option${saved[q] === t ? ' selected' : ''}>${t}</option>`).join('')}</select></p>`;
  const form = () => `<!doctype html><title>Senior Data Analyst at Acme</title><h1>Application for Senior Data Analyst</h1><form method="post" action="/apply" id="f"><input type="hidden" name="__EVENTTARGET" id="t">
    ${select('country', 'Country', Object.keys(STATES), true)}${select('state', 'State / Province', STATES[saved.country] ?? [], true)}${select('sponsor', 'Will you now or in the future require sponsorship for a work visa?', [YES, NO])}
    <p><label for="salary">Desired annual salary (USD)</label> <input id="salary" name="salary" value="${saved.salary ?? ''}"></p><button name="go" value="1">Continue</button></form><script>window.__doPostBack = function (t) { f.t.value = t; f.submit(); };</script>`;
  return { routes: { [HERE]: (req) => { if (req.method() === 'POST') { const b = Object.fromEntries(new URLSearchParams(req.postData() ?? '')); if (!(STATES[b.country] ?? []).includes(b.state)) b.state = ''; saved = b; } return { body: form(), type: HTML }; } } };
}

lanes('the applicant’s own answers', tests, { timeout: 90000 });
