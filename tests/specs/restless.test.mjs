/**
 * Pages that aren't ready when they look ready: sent by the server and taken over by a script seconds later,
 * or turned to another job before the title and the heading have caught up.
 *
 *   node --test specs/restless.test.mjs
 *   ONLY="server|employer" node --test specs/restless.test.mjs
 *
 * What counts is what the SITE knows (window.__answers()), not what stands in the boxes.
 */
import assert from 'node:assert/strict';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';
import { appPage, htmlPage } from '../harness/pages.mjs';

const HERE = 'https://careers.example.com/jobs/1041/apply';
const tests = [];
const add = (name, page, run, more = {}) => tests.push({
  name,
  run: async (chrome) => {
    const doc = await (typeof page === 'function' ? page() : page), tab = await chrome.open({ url: HERE, ...(typeof doc === 'string' ? { html: doc } : doc), ...more });
    try { await run(tab, chrome); } finally { await tab.close(); }
  },
});
/** The site knows this now, and still does a while later. */
async function knows(tab, wanted, { ms = 9000, stays = 1500 } = {}) {
  const got = async () => { const all = await tab.answers(); return Object.fromEntries(Object.keys(wanted).map((k) => [k, all[k]])); };
  await poll(async () => JSON.stringify(await got()) === JSON.stringify(wanted), ms, 150);
  assert.deepEqual(await got(), wanted);
  await sleep(stays);
  assert.deepEqual(await got(), wanted, `${stays / 1000} s later`);
}
const box = (id, label, attrs = '') => `<p><label for="${id}">${label}</label> <input id="${id}" name="${id}" ${attrs}></p>`;

// ── Sent by the server, brought to life later ───────────────────────────────
//
// React keeps what stands in the boxes when it takes such a page over, but nobody tells the site about it.

/** `window.__wake()`: the script has arrived. `window.__heard`: what each question told the site after that. */
const server = (form, start) => () => appPage(`import React, { useState } from 'react'; import { hydrateRoot } from 'react-dom/client'; import { renderToString } from 'react-dom/server';
  window.__heard = [];
  const START = ${JSON.stringify(start)};
  function App() {
    const [v, setAll] = useState(START);
    const set = (k) => (value) => { window.__heard.push([k, value]); setAll((o) => ({ ...o, [k]: value })); }, on = (k) => (e) => set(k)(e.target.value);
    window.__state = v;
    return <main><h1>Senior Data Analyst at Acme</h1><form>${form}<button type="button">Submit application</button></form></main>;
  }
  const root = document.getElementById('root');
  root.innerHTML = renderToString(<App />);
  window.__answers = () => window.__state;
  window.__wake = () => hydrateRoot(root, <App />);
  window.__watch = (ids) => { const seen = window.__seen = Object.fromEntries(ids.map((id) => [id, []])); (function look() { for (const id of ids) { const { value } = document.getElementById(id); if (seen[id].at(-1) !== value) seen[id].push(value); } requestAnimationFrame(look); })(); };`);
const NAMES = `<p><label htmlFor="first">First name</label><input id="first" name="first" value={v.first} onChange={on('first')} /></p><p><label htmlFor="last">Last name</label><input id="last" name="last" value={v.last} onChange={on('last')} /></p>
  <p><label htmlFor="email">Email</label><input id="email" name="email" type="email" value={v.email} onChange={on('email')} /></p>`;
const ME = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com' }, NOTHING = { first: '', last: '', email: '' };
const wake = (tab) => tab.page.evaluate(() => { window.__heard.length = 0; window.__wake(); });

add('from the server: the site hears of every answer', server(`${NAMES}<p><label htmlFor="skills">Skills</label><textarea id="skills" value={v.skills} onChange={on('skills')} /></p>
  <p><label htmlFor="country">Country</label><select id="country" value={v.country} onChange={on('country')}><option value="">Select</option><option>Canada</option><option>United States</option></select></p>
  <fieldset><legend>Are you legally authorized to work in the United States?</legend>{['Yes', 'No'].map((a) => <label key={a}><input type="radio" name="auth" value={a} checked={v.auth === a} onChange={on('auth')} />{a}</label>)}</fieldset>
  <fieldset><legend>Will you require visa sponsorship?</legend>{['Yes', 'No'].map((a) => <label key={a}><input type="radio" name="visa" value={a} checked={v.visa === a} onChange={(e) => e.target.checked && set('visa')(a)} />{a}</label>)}</fieldset>
  <p><label><input type="checkbox" id="adult" checked={v.adult} onChange={(e) => set('adult')(e.target.checked)} /> I am 18 years of age or older</label></p>
  <p><label><input type="checkbox" id="works" checked={v.works} onChange={() => set('works')(!v.works)} /> I am authorized to work in the United States</label></p>
  <p><label htmlFor="cv">Resume</label><input type="file" id="cv" onChange={(e) => set('cv')(e.target.files[0]?.name ?? '')} /></p>`,
{ ...NOTHING, skills: '', country: '', auth: '', visa: '', adult: false, works: false, cv: '' }), async (tab) => {
  await tab.fill();
  await tab.page.evaluate(() => window.__watch(['first', 'last', 'email', 'skills']));
  await wake(tab);
  await knows(tab, { ...ME, country: 'United States', auth: 'Yes', visa: 'No', adult: true, works: true, cv: 'Jordan_Testwell_Resume.pdf' });
  assert.match((await tab.answers()).skills, /SQL/);
  assert.deepEqual(await tab.page.evaluate(() => Object.values(window.__seen).map((all) => all.length)), [1, 1, 1, 1], 'nobody sees an empty box');
  const heard = (await tab.page.evaluate(() => window.__heard)).filter(([k]) => k !== 'country');
  for (const k of ['first', 'last', 'email', 'skills', 'cv']) assert.equal(heard.filter(([q, value]) => q === k && value).length, 1, `${k}: ${JSON.stringify(heard.filter(([q]) => q === k))}`);
});
add('from the server: what the applicant wrote before is told as well', server(NAMES, NOTHING), async (tab) => {
  await tab.page.type('#last', 'Miller');
  await tab.page.keyboard.press('Tab');
  await tab.fill();
  await tab.page.click('#first', { count: 3 });
  await tab.page.keyboard.type('Jorda');
  await wake(tab);
  await knows(tab, { ...ME, first: 'Jorda', last: 'Miller' });
  await tab.page.keyboard.type('nn'); // the cursor is where they left it
  await knows(tab, { ...ME, first: 'Jordann', last: 'Miller' });
});
add('from the server: a box they are writing in', server(NAMES, NOTHING), async (tab) => {
  await tab.fill();
  await tab.page.click('#first', { count: 3 });
  await wake(tab);
  await tab.page.keyboard.type('Joanna Maria', { delay: 90 });
  await knows(tab, { ...ME, first: 'Joanna Maria' });
});
add('from the server: a site that only listens (no value of its own in the boxes)', server(`<p><label htmlFor="first">First name</label><input id="first" name="first" defaultValue="" onChange={on('first')} /></p>
  <p><label htmlFor="last">Last name</label><input id="last" name="last" defaultValue="" onChange={on('last')} /></p><p><label htmlFor="email">Email</label><input id="email" name="email" defaultValue="" onChange={on('email')} /></p>`, NOTHING), async (tab) => {
  await tab.fill();
  await wake(tab);
  await knows(tab, ME);
});
add('from the server: lists drawn by the page open only now', server(`${NAMES}<div className="field"><span id="hl">How did you hear about this job?</span><button type="button" aria-haspopup="listbox" aria-expanded={!!v.open} aria-labelledby="hl" onClick={() => set('open')(!v.open)}>{v.heard || 'Select…'}</button>
  {v.open && <ul role="listbox" aria-labelledby="hl">{['Indeed', 'LinkedIn', 'Friend'].map((o) => <li key={o} role="option" aria-selected={v.heard === o} onClick={() => { set('heard')(o); set('open')(false); }}>{o}</li>)}</ul>}</div>`, { ...NOTHING, heard: '', open: false }), async (tab) => {
  await tab.fill();
  await wake(tab);
  await knows(tab, { ...ME, heard: 'LinkedIn' });
});
/** Vue, Svelte and others empty the boxes when they take over: also after a slow download. */
add('from the server: a script that arrives after eleven seconds empties the boxes', {
  url: 'https://jobs.lever.co/acme/1a2b/apply',
  html: `<!doctype html><title>Acme - Senior Data Analyst</title><script async src="/late.js"></script><h1>Senior Data Analyst</h1><form>${box('first', 'First name')}${box('last', 'Last name')}${box('email', 'Email')}<button type="button">Submit application</button></form>`,
  routes: { '/late.js': { delay: 11000, body: `const v = { first: '', last: '', email: '' }; for (const el of document.querySelectorAll('input')) { el.value = v[el.id]; el.oninput = () => { v[el.id] = el.value; }; } window.__answers = () => ({ ...v });` } },
}, async (tab) => { await knows(tab, ME); }, { settings: { autoFillOnKnownATS: true } });

// ── A site that saves every change hears of it once ─────────────────────────
const COUNTS = 'const n = {}; addEventListener("input", (e) => { n[e.target.id] = (n[e.target.id] ?? 0) + 1; }); window.__answers = () => ({ ...n });';
add('every answer is told once: a plain page', htmlPage(`<h1>Senior Data Analyst</h1><form>${box('first', 'First name', 'value=""')}${box('last', 'Last name', 'value=""')}${box('email', 'Email', 'value=""')}</form><script>${COUNTS}</script>`), async (tab) => {
  await tab.fill();
  await knows(tab, { first: 1, last: 1, email: 1 }, { stays: 10000 });
});
add('every answer is told once: beside a part that comes alive late', server(NAMES, NOTHING), async (tab) => {
  await tab.page.evaluate((html) => { document.body.insertAdjacentHTML('beforeend', html); window.__n = {}; document.getElementById('plain').addEventListener('input', (e) => { window.__n[e.target.id] = (window.__n[e.target.id] ?? 0) + 1; }); }, `<form id="plain"><h2>Address</h2>${box('city', 'City')}${box('zip', 'Zip code')}</form>`);
  await tab.fill();
  await wake(tab);
  await knows(tab, ME);
  assert.deepEqual(await tab.page.evaluate(() => window.__n), { city: 1, zip: 1 });
});
add('every answer is told once: a page that was alive from the start', server(NAMES, NOTHING), async (tab) => {
  await wake(tab);
  await sleep(1200);
  await tab.fill();
  await knows(tab, ME, { stays: 8000 });
  assert.deepEqual(await tab.page.evaluate(() => window.__heard), Object.entries(ME));
});

// ── Another job on the same page ────────────────────────────────────────────
/** `head`: ms until title and heading follow the form. */
const board = ({ head = 900, title = '{t} at {c}' } = {}) => htmlPage(`<header><b>Startup Jobs</b></header><main id="app"></main><script>
  const JOBS = { 1041: ['Data Analyst', 'Northpeak'], 1042: ['Pricing Analyst', 'Harborline'], 1043: ['Risk Analyst', 'Kestrel'] }, app = document.getElementById('app');
  window.__wrote = [];
  addEventListener('input', (e) => { if (e.target.id === 'why' && e.target.value) window.__wrote.push(e.target.value); });
  function draw(wait) {
    const [t, c] = JOBS[location.pathname.split('/')[2]];
    const name = () => { document.title = ${JSON.stringify(title)}.replace('{t}', t).replace('{c}', c); app.querySelector('header').innerHTML = '<h1>' + t + '</h1><p>' + c + '</p>'; };
    app.innerHTML = '<header></header><form>${box('first', 'First name')}${box('email', 'Email')}<p><label for="why">Why do you want to work here?</label> <textarea id="why" name="why"></textarea></p><button type="button">Submit application</button></form>';
    if (wait) setTimeout(name, wait); else name();
  }
  window.__go = (id) => { window.__wrote.length = 0; history.pushState({}, '', '/jobs/' + id + '/apply'); draw(${head}); };
  draw(0);</script>`, { title: 'Startup Jobs' });
const WHY = { profile: { customAnswers: [{ id: 'c1', question: 'Why do you want to work here?', answer: 'I have followed {company} for years.', source: 'manual' }] } };
const jobs = (name, page, run) => add(name, page, run, WHY);
const go = (tab, id) => tab.page.evaluate((n) => window.__go(n), id);
jobs('the employer in a text: title and heading come after the form', board(), async (tab) => {
  await tab.fill();
  await knows(tab, { why: 'I have followed Northpeak for years.' }, { stays: 0 });
  await go(tab, 1042);
  await knows(tab, { first: 'Jordan', why: 'I have followed Harborline for years.' });
  assert.deepEqual(await tab.page.evaluate(() => window.__wrote), ['I have followed Harborline for years.'], 'the old name was never written');
  await go(tab, 1043);
  await knows(tab, { first: 'Jordan', why: 'I have followed Kestrel for years.' });
});
jobs('the employer in a text: they come after four seconds, and the text is put right', board({ head: 4000 }), async (tab) => {
  await tab.fill();
  await go(tab, 1042);
  await knows(tab, { first: 'Jordan', why: 'I have followed Harborline for years.' }, { ms: 14000, stays: 5000 });
  assert.equal((await tab.page.evaluate(() => window.__wrote)).filter((t) => t.includes('Harborline')).length, 1, 'once');
});
jobs('the employer in a text: they come after four seconds, and the applicant has changed the text', board({ head: 4000 }), async (tab) => {
  await tab.fill();
  await go(tab, 1042);
  assert.ok(await poll(async () => (await tab.answers()).why, 3900), 'nobody waits for ever');
  await tab.page.click('#why');
  await tab.page.keyboard.down('Control');
  await tab.page.keyboard.press('End');
  await tab.page.keyboard.up('Control');
  await tab.page.keyboard.type(' Really.');
  const { why } = await tab.answers();
  await tab.page.keyboard.press('Tab');
  await sleep(9000);
  assert.equal((await tab.answers()).why, why);
});
jobs('the employer in a text: a site that never says its name', board({ title: 'Startup Jobs' }), async (tab) => {
  await tab.fill();
  await go(tab, 1042);
  await knows(tab, { first: 'Jordan', email: ME.email }, { ms: 5000 });
});

lanes('restless', tests, { timeout: 90000 });
