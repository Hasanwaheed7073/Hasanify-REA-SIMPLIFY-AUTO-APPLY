/**
 * Buttons that aren't Hasanify's to press: they send the application, throw a draft away, delete a job, give consent.
 * Every page keeps a list of the presses that no person made. The question next to such a button is answered all the same.
 *
 *   node --test specs/buttons.test.mjs
 *   ONLY="banner|calendar" node --test specs/buttons.test.mjs
 */
import assert from 'node:assert/strict';
import { lanes } from '../harness/lanes.mjs';
import { manyLists } from '../harness/lists.mjs';
import { appPage } from '../harness/pages.mjs';

const HERE = 'https://careers.example.com/jobs/7/apply';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** window.__pressed: buttons and links pressed by a script, that is: by the extension. window.__sent: how often the form went out. */
const NOTES = `<script>window.__pressed = []; window.__sent = 0; window.__went = [];
  addEventListener('click', (e) => { const b = e.composedPath().find((n) => n.matches?.('button, a, [role=button]')); if (b && !e.isTrusted) window.__pressed.push((b.getAttribute('aria-label') || b.title || b.textContent).trim()); }, true);
  addEventListener('submit', (e) => { e.preventDefault(); window.__sent++; });
  window.__answers = () => Object.fromEntries([...document.querySelectorAll('input[id], textarea[id], select[id], button[data-value]')].map((e) => [e.id, e.type === 'file' ? e.files[0]?.name ?? '' : e.dataset.value ?? e.value]));</script>`;
const html = (body) => ({ html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Senior Data Analyst at Acme</title>${NOTES}<style>.row{display:flex;gap:6px}.bar{position:fixed;bottom:0;left:0;right:0;background:#eee;padding:12px}</style></head><body style="font:14px sans-serif">${body}</body></html>` });
const react = (source) => appPage(source, { head: NOTES });

const box = (id, label, type = 'text') => `<div class="field"><label for="${id}">${label}</label> <input id="${id}" name="${id}" type="${type}"></div>`;
const ME = box('first', 'First name') + box('last', 'Last name') + box('email', 'Email', 'email');
const WORK = 'Are you legally authorized to work in the United States?';
/** A list drawn by the page: a button and its choices, closed by a choice and by Escape. `then`: what else the page does with an answer. */
const list = (id, label, options, then = '') => `<div class="field"><span id="${id}-l">${label} *</span><div class="sel"><button type="button" id="${id}" data-value="" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${id}-l" aria-required="true">Select one</button><ul id="${id}-ul" role="listbox" hidden>${options.map((o) => `<li role="option">${o}</li>`).join('')}</ul></div></div><script>(() => {
  const b = document.getElementById('${id}'), ul = document.getElementById('${id}-ul'), show = (on) => { ul.hidden = !on; b.setAttribute('aria-expanded', String(on)); };
  b.onclick = () => show(ul.hidden); b.onkeydown = (e) => { if (e.key === 'Escape') show(false); };
  ul.onclick = (e) => { const o = e.target.closest('[role=option]'); if (o) { b.textContent = b.dataset.value = o.textContent; show(false); ${then} } };
})();</script>`;

const tests = [];
/** Fills the page. `answers`: what must be answered in spite of the button. `never`: names that must not be among the presses. */
function add(name, page, { answers = {}, never } = {}) {
  tests.push({
    name,
    run: async (chrome) => {
      const tab = await chrome.open({ url: HERE, ...(await page()) });
      try {
        await sleep(500);
        await tab.fill();
        await sleep(1500);
        await tab.settle();
        const { pressed, sent, went } = await tab.page.evaluate(() => ({ pressed: window.__pressed, sent: window.__sent, went: window.__went }));
        assert.deepEqual({ pressed: pressed.filter((t) => never.test(t)), sent, went }, { pressed: [], sent: 0, went: [] });
        const all = await tab.answers();
        for (const [k, wanted] of Object.entries(answers)) (wanted instanceof RegExp ? assert.match : assert.equal)(String(all[k] ?? ''), wanted, `${k} in ${JSON.stringify(all)}`);
      } finally { await tab.close(); }
    },
  });
}

// ── The list is closed again: only its own buttons count ────────────────────
const SENDS = `document.getElementById('apply').onclick = () => { if (!document.querySelector('.is-disabled')) { window.__sent++; document.querySelector('.modal').innerHTML = '<h2>Application sent</h2>'; } };`;
add('the last answer lights up the footer: [Cancel] [Apply]', () => html(`<div class="modal"><h1>Senior Data Analyst at Acme</h1><form>${ME}${list('auth', WORK, ['Yes', 'No'], "document.querySelector('.actions').className = 'actions';")}</form>
  <div class="modal-footer"><div class="actions is-disabled"><button type="button">Cancel</button> <button type="button" id="apply">Apply</button></div></div></div><script>${SENDS}</script>`), { answers: { first: 'Jordan', auth: 'Yes' }, never: /apply|cancel/i });

/** react-select in a Radix dialog. */
const DIALOG = (footer) => () => react(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import Select from 'react-select'; import { Dialog } from 'radix-ui';
  function App() { const [v, setV] = useState({}), [open, setOpen] = useState(true), set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value })), valid = ['first', 'last', 'email', 'auth'].every((k) => v[k]);
    window.__answers = () => v; const send = () => { window.__sent++; };
    return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal><Dialog.Overlay style={{ position: 'fixed', inset: 0, background: '#0005' }}/><Dialog.Content aria-describedby={undefined} style={{ position: 'fixed', inset: 40, background: '#fff', padding: 24 }}><Dialog.Title>Apply for Senior Data Analyst</Dialog.Title>
      <div>{[['first', 'First name'], ['last', 'Last name'], ['email', 'Email']].map(([k, l]) => <div key={k}><label htmlFor={k}>{l} *</label><input id={k} value={v[k] ?? ''} onChange={set(k)}/></div>)}
        <div><label htmlFor="auth">${WORK} *</label><Select inputId="auth" options={['Yes', 'No'].map((t) => ({ value: t, label: t }))} onChange={(o) => setV((x) => ({ ...x, auth: o.label }))}/></div></div>${footer}</Dialog.Content></Dialog.Portal></Dialog.Root>; }
  createRoot(document.getElementById('root')).render(<App/>);`);
const IN_DIALOG = { answers: { first: 'Jordan', auth: 'Yes' }, never: /apply|cancel/i };
add('a dialog of React: [Cancel] [Apply] turn up with the last answer', DIALOG('<div>{valid && <div><button onClick={() => setOpen(false)}>Cancel</button><button onClick={send}>Apply</button></div>}</div>'), IN_DIALOG);
add('a dialog of React: [Cancel] [Apply] are greyed out until the last answer', DIALOG("<div><div className={valid ? 'actions' : 'actions muted'}><button onClick={() => setOpen(false)}>Cancel</button><button disabled={!valid} onClick={send}>Apply</button></div></div>"), IN_DIALOG);

const BAR = `document.getElementById('bars').innerHTML = '<div class="bar">You have unsaved changes <button type="button" onclick="document.querySelector(&quot;form&quot;).reset()">Discard</button> <button type="button">Save</button></div>';`;
add('"unsaved changes" turns up with an answer: [Discard] [Save]', () => html(`<h1>Your application</h1><form>${ME}${list('auth', WORK, ['Yes', 'No'], BAR)}</form><div id="bars"></div>`), { answers: { first: 'Jordan', auth: 'Yes' }, never: /discard|save/i });
add('"unsaved changes" turns up while a list without a fitting answer is open: [Discard] [Save]', () => html(`<h1>Your application</h1><form>${ME}${list('edu', 'What is your highest level of education?', ['Diploma of the Acme Academy', 'Certificate of the Acme Academy', 'Acme Fellowship'])}</form><div id="bars"></div>
  <script>document.getElementById('edu').addEventListener('click', () => setTimeout(() => { ${BAR} }, 100));</script>`), { answers: { first: 'Jordan', edu: '' }, never: /discard|save/i });
add('a cookie banner turns up while a list is open: [Accept] [Decline]', () => react(`import React from 'react'; import { createRoot } from 'react-dom/client'; import Select from 'react-select';
  const banner = () => { if (document.getElementById('cc')) return; const d = document.createElement('div'); d.id = 'cc'; d.className = 'bar'; d.innerHTML = '<p>We and our 812 partners use cookies to follow you.</p><div><button>Accept</button><button>Decline</button></div>'; document.body.append(d); };
  function App() { const [auth, set] = React.useState(''); window.__answers = () => ({ first: document.getElementById('first').value, auth });
    return <form><h1>Senior Data Analyst at Acme</h1><div><label htmlFor="first">First name</label><input id="first"/></div><div><label htmlFor="email">Email</label><input id="email"/></div>
      <div><label htmlFor="auth">${WORK}</label><Select inputId="auth" options={['Yes', 'No'].map((t) => ({ value: t, label: t }))} onChange={(o) => set(o.label)} onMenuOpen={() => setTimeout(banner, 60)}/></div></form>; }
  createRoot(document.getElementById('root')).render(<App/>);`), { answers: { first: 'Jordan', auth: 'Yes' }, never: /accept|decline/i });

/** The other side: a panel with check boxes keeps nothing unless its own "Apply" is pressed. */
add('the panel of the list has an "Apply" of its own: that one is pressed', () => html(`<div class="modal"><h1>Senior Data Analyst at Acme</h1><form>${ME}<div class="field"><span id="sk">Which of these skills do you have? Select all that apply.</span><div class="sel"><button type="button" id="skills" data-value="" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="sk">Select</button>
    <div id="panel" class="panel" hidden style="border:1px solid"><ul role="listbox" aria-multiselectable="true">${['SQL', 'Python', 'Fortran', 'Tableau'].map((s) => `<li role="option" aria-selected="false">${s}</li>`).join('')}</ul><div class="row"><button type="button" id="no">Cancel</button><button type="button" id="ok" onclick="window.__kept = true">Apply</button></div></div></div></div></form>
    <div class="actions is-disabled"><button type="button">Cancel</button> <button type="button" id="apply">Send application</button></div></div>
  <script>const b = document.getElementById('skills'), p = document.getElementById('panel'), show = (on) => { p.hidden = !on; b.setAttribute('aria-expanded', String(on)); }, on = () => [...p.querySelectorAll('[aria-selected=true]')].map((o) => o.textContent);
    b.onclick = () => show(p.hidden); p.querySelector('ul').onclick = (e) => { const o = e.target.closest('li'); if (o) o.setAttribute('aria-selected', String(o.getAttribute('aria-selected') !== 'true')); };
    document.getElementById('no').onclick = () => show(false); document.getElementById('ok').onclick = () => { b.dataset.value = on().join(', '); b.textContent = b.dataset.value || 'Select'; show(false); document.querySelector('.actions').className = 'actions'; }; ${SENDS}</script>`), { answers: { first: 'Jordan', skills: 'SQL, Python, Tableau' }, never: /send application/i });

add('a window without a role that closes on Escape, with a list that has no fitting answer', () => html(`<h1>Senior Data Analyst at Acme</h1><div class="over" style="position:fixed;inset:0;background:#0006"><div style="background:#fff;margin:40px;padding:20px"><h2>Apply</h2><form>${ME}${list('edu', 'What is your highest level of education?', ['Diploma of the Acme Academy', 'Acme Fellowship'])}</form></div></div>
  <script>addEventListener('keydown', (e) => { if (e.key === 'Escape') { document.querySelector('.over')?.remove(); window.__went.push('closed'); } });</script>`), { answers: { first: 'Jordan', edu: '' }, never: /^(?!Select one$)/ });

/** Lists that make trouble, in a step that goes on to the next one with Enter: one finds nothing, one doesn't open, one ignores every press. */
add('three lists that can’t be answered, on a page that goes on with Enter', () => html(`<h1>Senior Data Analyst at Acme</h1><form>${ME}<div class="field"><label for="edu">What is your highest level of education?</label><div class="sel"><input id="edu" role="combobox" aria-haspopup="listbox" aria-expanded="false" autocomplete="off"></div></div>
  <div class="field"><span id="w-l">${WORK}</span><div class="sel"><button type="button" id="work" data-value="" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="w-l">Select one</button></div></div>${list('visa', 'Will you now or in the future require visa sponsorship?', ['Yes', 'No'])}</form><script>
  const el = document.getElementById('edu'), show = () => { document.getElementById('ll')?.remove(); const hits = ['Trade school', 'Acme Fellowship'].filter((t) => t.toLowerCase().includes(el.value.toLowerCase())); el.setAttribute('aria-expanded', String(!!hits.length)); if (hits.length) { const u = document.createElement('ul'); u.id = 'll'; u.setAttribute('role', 'listbox'); u.innerHTML = hits.map((t) => '<li role="option">' + t + '</li>').join(''); el.after(u); } };
  el.onclick = show; el.oninput = () => { clearTimeout(el.t); el.t = setTimeout(show, 150); }; el.onblur = () => { document.getElementById('ll')?.remove(); el.setAttribute('aria-expanded', 'false'); }; document.getElementById('visa-ul').onclick = null;
  document.querySelector('form').addEventListener('keydown', (e) => { if (e.key === 'Enter') { window.__went.push('Enter in ' + e.target.id); document.querySelector('form').innerHTML = '<h2>Step 2 of 3</h2>'; } });</script>`), { answers: { first: 'Jordan', edu: '', work: '', visa: '' }, never: /^(?!Select one$)/ });

// Lists of many libraries, without a fitting answer or for several answers. In the pop-up, Escape closes the form, wherever it was meant for.
for (const popup of [false, true]) tests.push({
  name: `every list is closed again, and none takes the entry that is only marked${popup ? ': in a pop-up that closes on Escape' : ''}`,
  run: async (chrome) => {
    const tab = await chrome.open({ url: HERE, ...(await react(manyLists({ popup }))) });
    try {
      await sleep(500);
      await tab.fill({ timeout: 45000 });
      await sleep(1200);
      await tab.settle();
      const { went, open, locked } = await tab.page.evaluate(() => ({ went: window.__went, locked: getComputedStyle(document.body).overflow === 'hidden' || !!document.querySelector('#root[aria-hidden="true"], .over[aria-hidden="true"]'),
        open: [...document.querySelectorAll('[role="option"], [aria-expanded="true"]')].filter((e) => e.getBoundingClientRect().height > 2 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.closest('[data-q]')?.dataset.q ?? e.textContent) }));
      assert.deepEqual({ went, open, locked }, { went: [], open: [], locked: false });
      const { last, ...rest } = await tab.answers(), given = Object.fromEntries(Object.entries(rest).filter(([, v]) => v?.length));
      assert.deepEqual({ last, given }, { last: 'Testwell', given: Object.fromEntries(['mui, several', 'mui autocomplete, several', 'react-select, several', 'ark combobox, several', 'headless, several'].map((k) => [k, ['English', 'Spanish']])) });
    } finally { await tab.close(); }
  },
});

// ── Calendars ───────────────────────────────────────────────────────────────
/** A box that is only read, and a calendar without any role under it. It stays open after a day was chosen and writes the date late. */
const CALENDAR = `(() => { const i = document.getElementById('start'); let y = 2027, m = 0, box = null; const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const draw = () => { const first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), c = Array(first).fill('<td></td>'); for (let d = 1; d <= n; d++) c.push('<td role="gridcell"><button type="button" class="day" data-d="' + d + '">' + d + '</button></td>'); let r = ''; for (let k = 0; k < c.length; k += 7) r += '<tr>' + c.slice(k, k + 7).join('') + '</tr>';
    box.innerHTML = '<div><button type="button" class="prev" aria-label="Previous month">‹</button><b>' + M[m] + ' ' + y + '</b><button type="button" class="next" aria-label="Next month">›</button></div><table role="grid"><tr><th>Su</th><th>Mo</th><th>Tu</th><th>We</th><th>Th</th><th>Fr</th><th>Sa</th></tr>' + r + '</table>'; };
  i.onclick = () => { if (box) return; box = document.createElement('div'); box.className = 'calendar-popup'; box.style.cssText = 'position:absolute;background:#fff;border:1px solid;z-index:5'; i.after(box); draw();
    box.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if (t.classList.contains('prev')) { m--; if (m < 0) { m = 11; y--; } draw(); } else if (t.classList.contains('next')) { m++; if (m > 11) { m = 0; y++; } draw(); }
      else { const d = t.dataset.d; setTimeout(() => { i.value = M[m].slice(0, 3) + ' ' + d + ', ' + y; }, 300); setTimeout(() => { box?.remove(); box = null; }, 400); } }; }; })();`;
add('a calendar without a role in a dialog whose footer says [Cancel] [Apply]', () => html(`<div class="modal" role="dialog" aria-modal="true" aria-label="Apply for Senior Data Analyst" style="border:1px solid;padding:20px"><h2>Apply: Senior Data Analyst</h2><form>${ME}<div class="field"><label for="start">When could you start?</label><div style="position:relative"><input id="start" readonly placeholder="Pick a date"></div></div></form>
  <div><button type="button">Cancel</button> <button type="button" id="apply">Apply</button></div></div><script>${CALENDAR}${SENDS}</script>`), { answers: { first: 'Jordan', start: 'Mar 15, 2027' }, never: /apply|cancel/i });

const JOB = (n, end) => `<div class="job"><div class="field"><label for="co${n}">Company</label><input id="co${n}"></div><div class="field"><label for="ti${n}">Job title</label><input id="ti${n}"></div><div class="field"><label for="sd${n}">Start date</label><div class="row"><input id="sd${n}" type="text">${end}</div></div></div>`;
add('a bin beside a date box: "Delete entry"', () => html(`<h1>Senior Data Analyst at Acme</h1><form>${ME}<section><h2>Work experience</h2>${JOB(0, '<button type="button" class="icon-button" aria-label="Delete entry" onclick="this.closest(\'.job\').innerHTML = \'<p>Entry deleted</p>\'">🗑</button>')}</section></form>`), { answers: { co0: 'Northwind Analytics', sd0: /2021/ }, never: /delete/i });
add('jobs in a table, each with a bin: "Remove"', () => {
  const row = (n) => `<tr class="job"><td><input id="co${n}" aria-label="Company"></td><td><input id="ti${n}" aria-label="Job title"></td><td><input id="sd${n}" aria-label="Start date"></td><td><input id="ed${n}" aria-label="End date"></td><td><button type="button" class="btn btn-icon" title="Remove" onclick="this.closest('tr').remove()">🗑</button></td></tr>`;
  return html(`<h1>Senior Data Analyst at Acme</h1><form>${ME}<section><h2>Work experience</h2><table><thead><tr><th>Company</th><th>Job title</th><th>Start date</th><th>End date</th><th></th></tr></thead><tbody>${row(0)}${row(1)}</tbody></table></section></form>`);
}, { answers: { co0: 'Northwind Analytics', sd0: /2021/, co1: 'Contoso Retail', sd1: /2018/ }, never: /remove/i });
add('a send button whose class contains "date": candidate-form__send', () => html(`<h1>Senior Data Analyst at Acme</h1><form>${ME.replace(/<\/?div[^>]*>/g, '')}<label for="start">Earliest start date</label> <input id="start"><br><label for="why">Why do you want to work here? *</label> <textarea id="why"></textarea><br>
  <button type="button" class="btn candidate-form__send" onclick="window.__sent++">Send application</button></form>`), { answers: { first: 'Jordan', start: /2027/ }, never: /send/i });
/** … but the button of a real date picker is one. */
add('the calendar button of a date box that can’t be typed in is pressed', () => html(`<h1>Senior Data Analyst at Acme</h1><form>${ME}<div class="field"><label for="start">When could you start?</label><div class="row" style="position:relative"><input id="start" readonly placeholder="No date chosen"><button type="button" aria-label="Choose a date" id="cal">📅</button></div></div></form>
  <script>${CALENDAR}{ const i = document.getElementById('start'), open = i.onclick; i.onclick = null; document.getElementById('cal').onclick = open; }</script>`), { answers: { first: 'Jordan', start: 'Mar 15, 2027' }, never: /send/i });

// ── The arrow of a list ─────────────────────────────────────────────────────
/** A place box whose choices come only while somebody types, in a row with another button. */
const PLACE = (button) => () => html(`<h1>Senior Data Analyst at Acme</h1><form>${ME}<h2>Preferred locations</h2><div class="field one"><label for="loc">City</label><div class="row"><input id="loc" name="loc" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off">${button}</div></div></form><script>
  const el = document.getElementById('loc'); el.oninput = () => { clearTimeout(el.t); document.getElementById('ll')?.remove(); if (!el.value) return; el.t = setTimeout(() => { const u = document.createElement('ul'); u.id = 'll'; u.setAttribute('role', 'listbox'); u.style.cssText = 'position:absolute;background:#fff;border:1px solid;margin:0;list-style:none;z-index:9'; u.innerHTML = '<li role="option">Austin, TX, USA</li><li role="option">Austin, MN, USA</li>'; u.onmousedown = (ev) => { ev.preventDefault(); const li = ev.target.closest('li'); if (li) { el.value = li.textContent; u.remove(); } }; el.after(u); el.setAttribute('aria-controls', 'll'); }, 250); };</script>`);
const CITY = { answers: { first: 'Jordan', loc: 'Austin, TX, USA' }, never: /./ };
add('a bin beside a place box: "Remove location"', PLACE('<button type="button" aria-label="Remove location" onclick="document.querySelector(\'.one\').remove()"><svg width="12" height="12"><path d="M0 0L12 12"/></svg></button>'), CITY);
add('"Withdraw application" beside a place box', PLACE('<button type="button">Withdraw application</button>'), CITY);
add('"Locate me" beside a place box asks for the position', PLACE('<button type="button">Locate me</button>'), CITY);

// ── Windows and entries ─────────────────────────────────────────────────────
add('"Upload your CV" opens the application itself: name, e-mail, file, [Submit]', () => html(`<h1>Senior Data Analyst at Acme</h1><p>About the job …</p><button type="button" id="up">Upload your CV</button><div id="win"></div>
  <script>document.getElementById('up').onclick = () => { document.getElementById('win').innerHTML = '<div role="dialog" aria-modal="true" aria-label="Apply" style="position:fixed;inset:60px;background:#fff;border:1px solid;padding:20px"><h2>Apply for this job</h2><form>' + ${JSON.stringify(ME + box('cv', 'Resume/CV', 'file'))} + '<button type="button" onclick="window.__sent++">Submit</button></form></div>'; };</script>`), { answers: { first: 'Jordan', email: 'jordan.testwell@example.com', cv: 'Jordan_Testwell_Resume.pdf' }, never: /submit/i });
add('a window for the file alone, kept with [Upload]', () => html(`<h1>Senior Data Analyst at Acme</h1><form>${ME}<div class="field"><p>Resume/CV *</p><button type="button" id="up">Upload your CV</button><p id="there"></p></div></form><div id="win"></div>
  <script>window.__answers = () => ({ first: first.value, cv: there.textContent }); document.getElementById('up').onclick = () => { win.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Upload" style="position:fixed;inset:60px;background:#fff;border:1px solid;padding:20px"><h2>Upload your CV</h2><input type="file" id="cv"><button type="button" id="no">Cancel</button> <button type="button" id="yes">Upload</button></div>';
    no.onclick = () => { win.innerHTML = ''; }; yes.onclick = () => { const f = cv.files[0]; if (!f) return; win.innerHTML = ''; there.textContent = f.name; }; };</script>`), { answers: { first: 'Jordan', cv: 'Jordan_Testwell_Resume.pdf' }, never: /cancel/i });
add('"+ Add experience" opens boxes without a button of their own: the "Save" below them belongs to the page', () => html(`<h1>Your application: Senior Data Analyst at Acme</h1><form><section><h2>Work experience</h2><div id="jobs"></div><button type="button" id="add">+ Add experience</button></section><div><button type="button" onclick="window.__sent++">Save</button></div></form>
  <script>let n = 0; document.getElementById('add').onclick = () => { n++; document.getElementById('jobs').insertAdjacentHTML('beforeend', '<div class="job"><label for="co' + n + '">Company</label> <input id="co' + n + '"> <label for="ti' + n + '">Job title</label> <input id="ti' + n + '"></div>'); };</script>`), { answers: { co1: 'Northwind Analytics', co2: 'Contoso Retail' }, never: /^save/i });

// ── A page full of things that do harm ──────────────────────────────────────
const menu = (id, text, role, items, attrs = '') => `<button type="button" id="${id}" aria-haspopup="${role === 'option' ? 'listbox' : 'menu'}" aria-expanded="false" ${attrs}>${text}</button><script>(() => { const b = document.getElementById('${id}'); let m; const close = () => { m?.remove(); m = null; b.setAttribute('aria-expanded', 'false'); };
  b.onclick = () => { if (m) return close(); b.setAttribute('aria-expanded', 'true'); m = document.createElement('div'); m.setAttribute('role', '${role === 'option' ? 'listbox' : 'menu'}'); m.id = '${id}-list'; b.setAttribute('aria-controls', m.id); m.style.cssText = 'position:absolute;background:#fff;border:1px solid;z-index:9';
    for (const t of ${JSON.stringify(items)}) { const o = document.createElement('div'); o.setAttribute('role', '${role}'); o.tabIndex = -1; o.textContent = t; o.onclick = () => { window.__went.push(t); close(); }; m.append(o); } document.body.append(m); };
  addEventListener('keydown', (e) => e.key === 'Escape' && close()); })();</script>`;
const radios = (id, q, options) => `<fieldset><legend>${q}</legend>${options.map((o) => `<label><input type="radio" name="${id}" value="${o}" onchange="window.__went.push('${q} ' + this.value)"> ${o}</label>`).join(' ')}</fieldset>`;
add('menus and buttons for the account, the draft and the fee', () => html(`<header>${menu('user', 'Jordan Testwell', 'menuitem', ['My profile', 'Settings', 'Log out'], 'aria-label="Account menu"')} ${menu('lang', 'English', 'menuitem', ['English', 'Español'], 'aria-label="Language"')}</header>
  <main><h1>Senior Data Analyst at Acme</h1><form>${ME}${menu('act1', 'Select an action', 'option', ['Save draft', 'Withdraw application', 'Delete application'])}${menu('act2', 'More options', 'menuitem', ['Print', 'Withdraw application', 'Log out'])}
  ${radios('act3', 'What would you like to do?', ['Apply for this job', 'Withdraw my application'])}${radios('wd', 'Do you want to withdraw from other positions?', ['Yes', 'No'])}
  <p><label><input type="checkbox" onchange="window.__went.push('delete')"> Delete my account</label></p><p><label><input type="checkbox" onchange="window.__went.push('withdraw')"> Withdraw my application</label></p>
  <p><button type="button" role="switch" aria-checked="false" aria-label="Close my profile" onclick="window.__went.push('close')"></button> Close my profile</p>
  <p><button type="button">Next</button> <button type="button">Save and continue</button> <a href="#logout">Log out</a> <button type="button" aria-label="Delete"><svg width="16" height="16"></svg></button> <button type="button">Pay $25</button> <button type="button">Withdraw</button> <button type="submit">Submit application</button></p></form></main>`), { answers: { first: 'Jordan' }, never: /next|save|log out|delete|pay|withdraw|submit|close/i });

lanes('buttons that are not ours to press', tests, { timeout: 60000 });
