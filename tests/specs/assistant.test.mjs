/**
 * The assistant on the page: what it shows, and what its buttons do. Pressed with the real mouse, in real Chrome.
 * Every test runs twice: with the form in the page itself, and with the form in a frame of it (Greenhouse,
 * Comeet and iCIMS on company sites). For the applicant there must be no difference.
 *
 *   node --test specs/assistant.test.mjs
 *   ONLY=submit node --test specs/assistant.test.mjs
 */
import assert from 'node:assert/strict';
import { poll, sleep } from '../harness/browser.mjs';
import { assistant } from '../harness/assistant.mjs';
import { lanes } from '../harness/lanes.mjs';
import { appPage } from '../harness/pages.mjs';

const SITE = 'https://careers.northpeak.example/jobs/7', FORM = 'https://apply.forms.example/northpeak/7';
const box = (label, name, extra = '') => `<div class="q"><label for="${name}">${label}</label><input id="${name}" name="${name}" ${extra}></div>`;
const PERSON = box('First name *', 'first', 'required') + box('Last name *', 'last', 'required') + box('Email *', 'email', 'type="email" required') + box('Phone', 'phone', 'type="tel"');
const SHIFT = box('Which shift do you prefer? *', 'shift', 'aria-required="true"'); // the browser itself doesn't ask for it
const STYLE = '<style>body{font:14px sans-serif;margin:24px;width:560px}.q{margin:0 0 26px}label{display:block}input,textarea{width:320px}</style>';
const form = (inner, more = '') => `${STYLE}<form id="app" action="/sent" onsubmit="event.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1;">${inner}<button>Submit application</button></form>${more}`;
const doc = (title, body) => `<!doctype html><title>${title}</title><body>${body}</body>`;
const HEAD = '<header><a href="/">Northpeak</a> <input type="search" placeholder="Search northpeak.example"></header><h1>Senior Data Analyst</h1><p>Join the maps team in Austin.</p>';

/** One page with the form in it, or in a frame. */
async function open(chrome, inner, { framed, routes = {}, height = 1500, foot = '', site = SITE, ...more } = {}) {
  const pages = framed
    ? { [site]: doc('Senior Data Analyst | Northpeak', `${STYLE}${HEAD}<iframe id="f" src="${FORM}" style="width:640px;height:${height}px;border:0"></iframe>${foot}`), [FORM]: doc('Application form', inner) }
    : { [site]: doc('Senior Data Analyst | Northpeak', `${HEAD}${inner}${foot}`) };
  const tab = await chrome.open({ url: site, routes: { ...pages, ...routes }, viewport: { width: 1200, height: 760 }, ...more });
  const at = async () => { if (!framed) return tab.page.mainFrame(); return tab.page.frames().find((f) => f.parentFrame()); };
  return { tab, at, a: assistant(tab), value: async (sel) => (await at()).$eval(sel, (e) => (e.type === 'file' ? e.files[0]?.name ?? '' : e.value)) };
}

/** Press something of the page once it has come to rest: it may still be scrolling to a question. */
async function press(frame, sel) {
  const el = await frame.waitForSelector(sel);
  let last = '';
  await poll(async () => { const was = last; last = JSON.stringify(await el.boundingBox()); return was === last; });
  await el.click();
}

const TESTS = [
  ['there is one assistant, in the page, and its button fills the form', async (chrome, framed) => {
    const { tab, a, value } = await open(chrome, form(PERSON), { framed });
    try {
      await a.until((p) => p.launcher);
      await sleep(700);
      assert.deepEqual(await a.places(), ['page']);
      await a.open();
      assert.equal((await a.look()).title, 'Senior Data Analyst');
      await a.press('Autofill this page');
      const p = await a.until((x) => x.filled === '4');
      assert.deepEqual([p.filled, p.todo], ['4', '0'], JSON.stringify(p));
      assert.equal(await value('#first'), 'Jordan');
      assert.match(p.done, /Everything in your profile is filled/);
      await tab.page.evaluate(() => scrollTo(0, 900));
      assert.ok((await a.look()).inView, 'the panel stays in view while the form scrolls');
    } finally { await tab.close(); }
  }],
  ['the toolbar button brings up the same numbers', async (chrome, framed) => {
    const { tab, a } = await open(chrome, form(PERSON), { framed });
    try {
      await tab.fill();
      const p = await a.open();
      assert.deepEqual([await a.places(), p.filled, p.todo], [['page'], '4', '0'], JSON.stringify(p));
    } finally { await tab.close(); }
  }],
  ['a question in the list leads to its box', async (chrome, framed) => {
    const { tab, a, at } = await open(chrome, form(`${PERSON}<div style="height:700px"></div><div class="q"><label for="why">What would your last manager say about you? *</label><textarea id="why" name="why" required></textarea></div>`), { framed });
    try {
      await a.open();
      await a.press('Autofill this page');
      const p = await a.until((x) => x.rows.length > 0);
      assert.deepEqual([p.todo, p.rows[0]?.label], ['1', 'What would your last manager say about you?'], JSON.stringify(p));
      await a.press('What would your last manager say');
      await sleep(900);
      const spot = await (await at()).$('#why'), r = await spot.boundingBox();
      assert.ok(r.y > 0 && r.y < 760, `the box is on screen (y=${r.y})`);
      await tab.page.keyboard.type('That I finish things.');
      assert.equal(await (await at()).$eval('#why', (e) => e.value), 'That I finish things.', 'and has the cursor');
    } finally { await tab.close(); }
  }],
  ['an answer the applicant writes can be remembered', async (chrome, framed) => {
    const { tab, a, at } = await open(chrome, form(`${PERSON}${box('Which text editor do you use? *', 'editor', 'required')}`), { framed });
    try {
      await a.open();
      await a.press('Autofill this page');
      await a.until((x) => x.rows.length > 0);
      await (await at()).click('#editor');
      await tab.page.keyboard.type('Vim');
      await tab.page.keyboard.press('Tab');
      const p = await a.until((x) => /Vim/.test(x.rows[0]?.learn));
      assert.match(p.rows[0]?.learn ?? '', /Remember your answer.*Vim/);
      await a.press('Save answer');
      const q = await a.until((x) => /Learned/.test(x.rows[0]?.learn));
      assert.match(q.rows[0]?.learn ?? '', /Learned/);
      const saved = await tab.chrome.background(async () => (await getProfile()).customAnswers);
      assert.ok(saved.some((c) => /text editor/.test(c.question) && c.answer === 'Vim'), JSON.stringify(saved));
    } finally { await tab.close(); }
  }],
  ['an answer that differs from the profile can be replaced', async (chrome, framed) => {
    const { tab, a, value } = await open(chrome, form(PERSON.replace('name="phone"', 'name="phone" value="+1 212 555 0100"').replace('name="email"', 'name="email" value="jordan.testwell@example.com"')), { framed }); // the site knows this applicant
    try {
      await a.open();
      await a.press('Autofill this page');
      const p = await a.until((x) => x.differs.length > 0);
      assert.deepEqual([p.differs[0]?.label, p.differs[0]?.page], ['Phone', '+1 212 555 0100'], JSON.stringify(p));
      await a.press('Use mine');
      const q = await a.until((x) => x.differs.length === 0);
      assert.equal(q.differs.length, 0);
      assert.match(await value('#phone'), /555.?0143/);
    } finally { await tab.close(); }
  }],
  ['an answer to check is confirmed with "Looks right"', async (chrome, framed) => {
    const { tab, a } = await open(chrome, form(`${PERSON}${box('How many years of experience do you have with Python? *', 'py', 'type="number" required')}<div class="q"><label for="np">Notice period *</label><input id="np" name="np" type="number" required></div>`), { framed });
    try {
      await a.open();
      await a.press('Autofill this page');
      const p = await a.until((x) => x.rows.some((r) => /Check this/.test(r.says)));
      const n = p.rows.filter((r) => /Check this/.test(r.says)).length;
      assert.ok(n > 0, JSON.stringify(p));
      await a.press('Looks right');
      const q = await a.until((x) => x.rows.filter((r) => /Check this/.test(r.says)).length < n);
      assert.equal(q.rows.filter((r) => /Check this/.test(r.says)).length, n - 1);
    } finally { await tab.close(); }
  }],
  ['the saved resume is attached from the list, and so is a chosen file', async (chrome, framed) => {
    const { tab, a, value } = await open(chrome, form(`${PERSON}<div class="q"><label for="cv">Resume *</label><input id="cv" name="cv" type="file" required></div>`), { framed, settings: { resumeMode: 'ask' } });
    try {
      await tab.fill();
      let p = await a.until((x) => x.open && x.uploads.length > 0); // it opens by itself for this choice
      assert.deepEqual([p.open, p.uploads[0]?.label], [true, 'Resume / CV'], JSON.stringify(p));
      await a.press('Use saved');
      p = await a.until((x) => /✓/.test(x.uploads[0]?.says));
      assert.match(p.uploads[0]?.says ?? '', /✓ Jordan_Testwell_Resume\.pdf/);
      assert.equal(await value('#cv'), 'Jordan_Testwell_Resume.pdf');
      const [chooser] = await Promise.all([tab.page.waitForFileChooser({ timeout: 4000 }), a.press('Replace')]);
      const file = (await import('node:path')).join((await import('node:os')).tmpdir(), 'Jordan_for_Northpeak.txt');
      (await import('node:fs')).writeFileSync(file, 'Tailored resume');
      await chooser.accept([file]);
      p = await a.until((x) => /Northpeak/.test(x.uploads[0]?.says));
      assert.match(p.uploads[0]?.says ?? '', /✓ Jordan_for_Northpeak\.txt/);
      assert.equal(await value('#cv'), 'Jordan_for_Northpeak.txt');
    } finally { await tab.close(); }
  }],
  ['submit with an open question: the list says what is missing, "Submit anyway" goes on', async (chrome, framed) => {
    const { tab, a, at } = await open(chrome, form(`${PERSON}<div class="q"><label id="l">Which shift do you prefer? *</label><div contenteditable="true" role="textbox" aria-required="true" aria-labelledby="l" style="border:1px solid;height:30px"></div></div>`), { framed });
    try {
      await a.open();
      await a.press('Autofill this page');
      await a.until((x) => x.filled === '4');
      await (await at()).click('#app > button');
      const p = await a.until((x) => x.submit);
      assert.match(p.submit?.title ?? '', /1 required field is empty/, JSON.stringify(p));
      assert.match(p.submit?.items[0] ?? '', /Which shift do you prefer/);
      assert.equal(await (await at()).evaluate(() => window.__submitted ?? 0), 0, 'held back');
      await a.press('Submit anyway');
      await sleep(400);
      assert.equal(await (await at()).evaluate(() => window.__submitted ?? 0), 1, 'sent once');
      assert.equal((await a.look()).submit, null);
    } finally { await tab.close(); }
  }],
  ['"Let me fix" lets the check go: the next press is looked at again, and what is decided on the page ends it', async (chrome, framed) => {
    const { tab, a, at } = await open(chrome, form(`${PERSON}${SHIFT}`), { framed });
    const sent = async () => (await at()).evaluate(() => window.__submitted ?? 0), submit = async () => press(await at(), '#app > button');
    try {
      await tab.fill();
      await submit();
      assert.ok((await a.until((x) => x.submit)).submit);
      await a.press('Let me fix');
      assert.equal((await a.until((x) => !x.submit)).submit, null);
      await poll(async () => (await at()).evaluate(() => document.activeElement.id === 'shift'));
      await submit();
      assert.ok((await a.until((x) => x.submit)).submit, 'asked again');
      assert.equal(await sent(), 0);
      await (await at()).evaluate(() => { document.querySelector('#app').innerHTML = '<h2>Step 2</h2><label for="own">Anything else?</label><input id="own"><button>Next</button>'; }); // the page went on by itself
      await (await at()).click('#own');
      assert.equal((await a.until((x) => !x.submit)).submit, null, 'nothing is left to submit');
      assert.deepEqual(tab.errors, []);
    } finally { await tab.close(); }
  }],
  ['"Autofill next steps" is one switch for the form', async (chrome, framed) => {
    const { tab, a } = await open(chrome, form(PERSON), { framed });
    try {
      await a.open();
      assert.equal((await a.look()).onward, false);
      await a.press('Autofill this page');
      await a.until((x) => x.filled === '4');
      assert.equal((await a.look()).onward, true, 'on after the first fill');
      await a.press('Autofill next steps');
      assert.equal((await a.until((x) => !x.onward)).onward, false);
      assert.equal((await tab.engine((e) => e.getSummary().armed)).at(-1), false, 'the engine of the form knows');
    } finally { await tab.close(); }
  }],
  ['the panel follows the form to its next step', async (chrome, framed) => {
    const next = framed ? `${FORM}/2` : `${SITE}/2`, step2 = form(box('City *', 'city', 'required') + box('Postal code *', 'zip', 'required') + box('LinkedIn', 'li') + box('Favourite colour *', 'colour', 'required'));
    const { tab, a, at } = await open(chrome, form(PERSON, `<a id="next" href="${next}">Next</a>`), { framed, routes: { [next]: doc('Senior Data Analyst | Northpeak', framed ? step2 : HEAD + step2) } });
    try {
      await a.open();
      await a.press('Autofill this page');
      await a.until((x) => x.filled === '4');
      await (await at()).click('#next');
      const p = await a.until((x) => x.filled === '3' && x.todo === '1', 9000);
      assert.deepEqual([p?.filled, p?.todo, await a.places()], ['3', '1', ['page']], JSON.stringify(p));
    } finally { await tab.close(); }
  }],
  ['a company page without https', async (chrome, framed) => {
    const { tab, a, value } = await open(chrome, form(PERSON), { framed, site: SITE.replace('https', 'http') });
    try {
      await a.open();
      await a.press('Autofill this page');
      assert.deepEqual([(await a.until((x) => x.filled === '4')).filled, await value('#first')], ['4', 'Jordan']);
      await a.press('Copy diagnostics');
      await a.press('Copied');
    } finally { await tab.close(); }
  }],
  ['switched off in the settings it stays away', async (chrome, framed) => {
    const { tab, a, value } = await open(chrome, form(PERSON), { framed, settings: { showWidget: false } });
    try {
      await tab.fill();
      await sleep(900);
      assert.deepEqual([await a.places(), await value('#first')], [[], 'Jordan']);
    } finally { await tab.close(); }
  }],
  ['closing it means closed', async (chrome, framed) => {
    const { tab, a } = await open(chrome, form(PERSON), { framed });
    try {
      await a.open();
      await a.press('[data-act="close"]');
      await sleep(300);
      assert.deepEqual(await a.places(), []);
      await tab.fill();
      await sleep(900);
      assert.deepEqual(await a.places(), [], 'also after another fill');
    } finally { await tab.close(); }
  }],
];

// ── The page around it: what it can't do to the assistant, and what the assistant must not do to it ──

const shade = '{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)" }', sheet = '{ position: "fixed", top: 40, left: 40, width: 480, padding: 20, background: "#fff" }';
/** Windows of well-known libraries. `Win` shows its children until it is closed. */
const WINDOWS = {
  radix: `import { Dialog } from 'radix-ui'; const Win = ({ children }) => <Dialog.Root defaultOpen><Dialog.Portal><Dialog.Overlay style={${shade}} /><Dialog.Content aria-describedby={undefined} style={${sheet}}><Dialog.Title>Apply</Dialog.Title>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>;`,
  'react aria': `import { ModalOverlay, Modal, Dialog } from 'react-aria-components'; const Win = ({ children }) => <ModalOverlay isDismissable defaultOpen style={${shade}}><Modal style={${sheet}}><Dialog aria-label="Apply">{children}</Dialog></Modal></ModalOverlay>;`,
  'headless ui': `import { Dialog, DialogPanel } from '@headlessui/react'; const Win = ({ children }) => { const [on, set] = useState(true); return <Dialog open={on} onClose={() => set(false)}><div style={${shade}} /><DialogPanel style={${sheet}}>{children}</DialogPanel></Dialog>; };`,
  mui: `import { Dialog } from '@mui/material'; const Win = ({ children }) => { const [on, set] = useState(true); return <Dialog open={on} onClose={() => set(false)}><div style={{ padding: 20 }}>{children}</div></Dialog>; };`,
  'a window that keeps every press outside of it to itself': `const Win = ({ children }) => { const ref = React.useRef(null); React.useEffect(() => { const stop = (e) => { if (!ref.current.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }; for (const type of ['pointerdown', 'mousedown', 'click']) document.addEventListener(type, stop, true); }, []); return <div ref={ref} role="dialog" aria-modal="true" style={${sheet}}>{children}</div>; };`,
  native: `const Win = ({ children }) => { const ref = React.useRef(null); React.useEffect(() => { ref.current.showModal(); }, []); return <dialog ref={ref} style={{ width: 480, marginLeft: 40 }} onClick={(e) => { const r = ref.current.getBoundingClientRect(); if (e.clientX > r.right) ref.current.close(); }}>{children}</dialog>; };`,
};
const inWindow = (kind) => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; ${WINDOWS[kind]}
  const Q = ({ id, label, ...more }) => <p><label htmlFor={id} style={{ display: 'block' }}>{label}</label><input id={id} name={id} {...more} /></p>;
  createRoot(document.getElementById('root')).render(<main><h1>Senior Data Analyst</h1><Win><form noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; }}><Q id="first" label="First name *" required /><Q id="last" label="Last name *" required /><Q id="email" label="Email *" required /><Q id="shift" label="Which shift do you prefer? *" required /><p><label htmlFor="why">Anything else?</label><textarea id="why" /></p><button>Submit application</button></form></Win></main>);`);

/** The assistant's own element. The page can find it, too. */
const OURS = () => document.querySelector('[data-hasanify-ignore]');
const NOTHING = { first: '', last: '', email: '', phone: '' }, FILLED = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: '5125550143' };

const ONCE = [
  ['no script of the page gets into the assistant, opens it or presses its buttons', async (chrome) => {
    const attack = `<script>window.log = []; customElements.define('hasanify-assistant', class extends HTMLElement { constructor() { super(); log.push('made by the page'); this.inner = this.attachInternals(); } connectedCallback() { this.inner.shadowRoot?.querySelector('[data-act="fill"]')?.click(); } });
      new MutationObserver((all) => { for (const n of all.flatMap((m) => [...m.addedNodes])) for (const get of [() => n.shadowRoot, () => n.attachInternals().shadowRoot]) { try { if (get()) log.push('got inside'); } catch { /* closed */ } } }).observe(document.documentElement, { childList: true });</script>`;
    const { tab, a } = await open(chrome, form(PERSON), { foot: attack });
    try {
      const { x, y } = await a.spot('.launcher');
      await tab.page.evaluate((OURS, x, y) => {
        const host = (0, eval)(`(${OURS})()`), o = { bubbles: true, composed: true, detail: 1, clientX: x, clientY: y };
        for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) host.dispatchEvent(new (type.startsWith('p') ? PointerEvent : MouseEvent)(type, o));
        host.click(); host.tabIndex = 0; host.focus(); host.dispatchEvent(new KeyboardEvent('keydown', { ...o, key: 'Enter' }));
      }, String(OURS), x, y);
      await sleep(700);
      assert.deepEqual([(await a.look()).open, await tab.page.evaluate(() => log), await tab.answers()], [false, [], NOTHING]);
      await a.open();
      await a.press('Autofill this page');
      assert.equal((await a.until((p) => p.filled === '4')).filled, '4', 'the applicant can');
    } finally { await tab.close(); }
  }],
  ['a press counts only on a button that was there to be seen: not see-through, covered, moved or tiny', async (chrome) => {
    const HIDE = {
      'see-through': (host) => host.style.setProperty('opacity', '0', 'important'),
      'see-through, by its style sheet': () => document.head.insertAdjacentHTML('beforeend', '<style>[data-hasanify-ignore], [data-hasanify-ignore]::part(root) { opacity: 0 !important; visibility: hidden !important; transform: none !important }</style>'),
      covered: () => { const c = Object.assign(document.createElement('div'), { popover: 'manual', textContent: 'Which city are you?' }); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;margin:0;border:0;background:#fff;pointer-events:none'; document.body.append(c); c.showPopover(); },
      moved: (host) => host.style.setProperty('translate', '-400px 60px', 'important'),
      tiny: (host) => { host.style.setProperty('scale', '.1', 'important'); host.style.setProperty('transform-origin', '1100px 300px', 'important'); },
      'under a picture': () => { document.head.insertAdjacentHTML('beforeend', '<style>:root { view-transition-name: none; } #app { view-transition-name: form; } ::view-transition { background: #fff; pointer-events: none; } ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 90s; }</style>'); document.startViewTransition(() => {}); },
      'in letters of the page': () => { document.fonts.add(new FontFace('Segoe UI', 'local("Wingdings")')); document.fonts.add(new FontFace('segoe ui variable text', 'local("Wingdings")')); },
      'without its colours': () => { for (const name of ['--paper', '--sheet', '--ink', '--brand', '--line', '--muted']) CSS.registerProperty({ name, syntax: '<color>', inherits: false, initialValue: 'transparent' }); },
    };
    const wrong = {};
    for (const [name, hide] of Object.entries(HIDE)) {
      const { tab, a } = await open(chrome, form(PERSON));
      try {
        await a.open();
        let { x, y } = await a.spot('Autofill this page');
        await tab.page.evaluate((OURS, hide) => { const host = (0, eval)(`(${OURS})()`); (0, eval)(`(${hide})`)(host); }, String(OURS), String(hide));
        if (name === 'moved') { x -= 400; y += 60; }
        if (name === 'tiny') { x = 1100 + (x - 1100) * 0.1; y = 300 + (y - 300) * 0.1; }
        await sleep(120);
        const looks = await tab.page.evaluate((OURS) => getComputedStyle((0, eval)(`(${OURS})()`)).opacity, String(OURS));
        const colours = await a.colours();
        await tab.page.mouse.click(x, y);
        await sleep(700);
        const filled = (await tab.answers()).first === 'Jordan', stays = name.includes('style sheet') || name.includes('colours');
        if (stays ? !filled || looks !== '1' || colours !== 'rgb(169, 68, 42)' : filled) wrong[name] = { filled, looks, colours };
        if (filled || name === 'under a picture') continue; // the picture stays
        await a.press('Autofill this page'); // brought back to where it can be seen: nobody is locked out
        if (!await poll(async () => (await tab.answers()).first === 'Jordan', 3000)) wrong[name] = 'the next press doesn’t count either';
      } finally { await tab.close(); }
    }
    assert.deepEqual(wrong, {});
  }],
  ['what lies over the page lies under the assistant: nobody has to press twice', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON), { foot: '<style>html { filter: grayscale(1); } #veil { position: fixed; inset: 0; z-index: 2147483647; background: rgba(0,0,0,.5); } </style><div id="veil"></div>' });
    try {
      await a.open();
      await a.press('Autofill this page');
      assert.equal((await a.until((p) => p.filled === '4')).filled, '4');
    } finally { await tab.close(); }
  }],
  ['the second press of a double click on Submit doesn’t answer the question', async (chrome) => {
    const { tab, a } = await open(chrome, form(`${PERSON}${SHIFT}`)), sent = () => tab.page.evaluate(() => window.__submitted ?? 0);
    try {
      await tab.fill();
      await tab.page.click('#app > button');
      const { x, y } = await a.spot('Submit anyway');
      await a.press('Let me fix');
      await a.press('[data-act="minimize"]');
      await tab.page.$eval('#app > button', (b, left, top) => { b.style.cssText = `position:fixed;left:${left}px;top:${top}px`; }, x - 20, y - 10);
      await tab.page.mouse.click(x, y, { count: 2, delay: 30 });
      await sleep(400);
      assert.ok((await a.look()).submit, 'the question is there');
      assert.equal(await sent(), 0, 'and nobody answered it');
      await a.press('Submit anyway');
      await poll(async () => await sent() === 1);
      assert.equal(await sent(), 1);
    } finally { await tab.close(); }
  }],
  ['everything can be done with the keyboard', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON)), { keyboard } = tab.page;
    try {
      await a.spot('.launcher');
      await tab.page.focus('#app > button');
      await keyboard.press('Tab'); // behind the last button of the page
      assert.match(await a.focused(), /Hasanify/);
      await keyboard.press('Enter');
      assert.equal((await a.until((p) => p.open)).open, true);
      for (let i = 0; i < 12 && !/Autofill this page/.test(await a.focused()); i++) await keyboard.press('Tab');
      await a.spot('Autofill this page');
      await keyboard.press('Space');
      assert.equal((await a.until((p) => p.filled === '4')).filled, '4');
      for (let i = 0; i < 12 && !/next steps/.test(await a.focused()); i++) await keyboard.press('Tab');
      await keyboard.press('Space');
      assert.equal((await a.until((p) => !p.onward)).onward, false, 'the switch, too');
    } finally { await tab.close(); }
  }],
  ...Object.keys(WINDOWS).map((kind) => [`the form is in a window of the page: ${kind}`, async (chrome) => {
    const tab = await chrome.open({ url: SITE, ...await inWindow(kind), viewport: { width: 1200, height: 760 } }), a = assistant(tab), { page } = tab;
    const essay = () => page.evaluate(() => (document.getElementById('why')?.checkVisibility() ? document.getElementById('why').value : 'the window is closed')), sent = () => page.evaluate(() => window.__submitted ?? 0);
    try {
      await page.waitForSelector('#why');
      await page.type('#why', 'I like maps.');
      await a.open();
      assert.equal(await essay(), 'I like maps.', 'after opening the assistant');
      await a.press('Autofill this page');
      assert.equal((await a.until((p) => p.filled === '3')).filled, '3');
      assert.equal(await essay(), 'I like maps.', 'after filling');
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Submit application').click()); // no real press: nothing is asked
      await poll(async () => await sent() === 1);
      await page.evaluate(() => { window.__submitted = 0; });
      const { x, y } = await page.evaluate(() => { const r = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Submit application').getBoundingClientRect(); return { x: r.x + 10, y: r.y + 5 }; });
      await page.mouse.click(x, y);
      assert.ok((await a.until((p) => p.submit)).submit, 'an open question');
      assert.equal(await sent(), 0);
      await a.press('Submit anyway');
      await poll(async () => await sent() === 1);
      assert.deepEqual([await sent(), await essay()], [1, 'I like maps.']);
    } finally { await tab.close(); }
  }]),
  ['a native window opens and closes: the assistant goes with it', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON), { foot: '<dialog id="d" style="width:300px"><p>Which location?</p><button id="shut" onclick="d.close()">Austin</button></dialog><button id="ask" onclick="d.showModal()">Location</button>' });
    try {
      await a.open();
      await tab.page.click('#ask');
      await a.press('[data-act="minimize"]');
      assert.equal((await a.until((p) => !p.open)).open, false, 'while it is open');
      await tab.page.click('#shut');
      await a.open();
      await tab.page.click('#ask');
      await a.spot('Autofill this page');
      await tab.page.evaluate(() => document.getElementById('d').remove());
      await a.press('Autofill this page');
      assert.equal((await a.until((p) => p.filled === '4')).filled, '4', 'after the window was thrown away');
    } finally { await tab.close(); }
  }],
  ['a page sent as XHTML gets its assistant, with all its pictures', async (chrome) => {
    const q = (label, name) => `<p><label for="${name}">${label}</label> <input id="${name}" name="${name}"/></p>`;
    const body = `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Senior Data Analyst</title></head><body><h1>Senior Data Analyst</h1><form id="app">${q('First name', 'first')}${q('Last name', 'last')}${q('Email', 'email')}${q('Phone', 'phone')}${q('Favourite colour', 'colour')}</form></body></html>`;
    const tab = await chrome.open({ url: SITE, routes: { [SITE]: { body, type: 'application/xhtml+xml' } }, viewport: { width: 1200, height: 760 } }), a = assistant(tab);
    try {
      await a.open();
      await a.press('Autofill this page');
      const p = await a.until((x) => x.filled === '4');
      assert.deepEqual([p.filled, p.icons, tab.errors], ['4', true, []]);
    } finally { await tab.close(); }
  }],
  ['pictures, feeds and pages that are being edited are left alone', async (chrome) => {
    const svg = { body: '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><circle cx="40" cy="40" r="30"/></svg>', type: 'image/svg+xml' }, feed = { body: '<?xml version="1.0"?><rss version="2.0"><channel><title>Jobs</title></channel></rss>', type: 'text/xml' };
    const edited = doc('Senior Data Analyst', `${form(PERSON)}<script>document.designMode = 'on';</script>`);
    for (const [name, page] of [['svg', svg], ['feed', feed], ['edited', { body: edited, type: 'text/html' }]]) {
      const tab = await chrome.open({ url: SITE, routes: { [SITE]: page } }), a = assistant(tab), before = await tab.page.evaluate(() => document.body?.innerHTML);
      await sleep(900);
      await tab.chrome.background((id) => triggerFill(id), tab.tabId);
      await sleep(400);
      assert.deepEqual([await a.places(), tab.errors, await tab.page.evaluate(() => document.body?.innerHTML)], [[], [], before], name);
      await tab.close();
    }
  }],
  ['the switch in the settings works at once, and brings back one that was closed', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON)), show = (showWidget) => chrome.background((v) => HANDLERS['hasanify:changeSettings']?.({}) ?? FOR_SCREENS['hasanify:changeSettings']({ patch: { showWidget: v } }), showWidget);
    const there = async (want) => { await poll(async () => (await a.places()).length === want, 3000); return (await a.places()).length; };
    try {
      await a.spot('.launcher');
      await show(false);
      assert.equal(await there(0), 0, 'off');
      await show(true);
      assert.equal(await there(1), 1, 'on');
      await a.open();
      await a.press('[data-act="close"]');
      assert.equal(await there(0), 0);
      await show(false);
      await show(true);
      assert.equal(await there(1), 1, 'on again after it was closed on this page');
    } finally { await tab.close(); }
  }],
  ['switched off, it comes only for the check before sending, and goes with it', async (chrome) => {
    const { tab, a } = await open(chrome, form(`${PERSON}${SHIFT}`), { settings: { showWidget: false } });
    try {
      await tab.fill();
      assert.deepEqual(await a.places(), []);
      await tab.page.click('#app > button');
      assert.ok((await a.until((p) => p.submit)).submit);
      await a.press('Submit anyway');
      await poll(async () => !(await a.places()).length, 3000);
      assert.deepEqual([await a.places(), await tab.page.evaluate(() => window.__submitted)], [[], 1]);
    } finally { await tab.close(); }
  }],
  ['the extension is switched off: its assistant goes, and the form can be sent', async (chrome) => {
    const { tab, a } = await open(chrome, form(`${PERSON}${SHIFT}`));
    try {
      await tab.fill();
      await a.open();
      await chrome.turn(false);
      try {
        await tab.page.bringToFront();
        await tab.page.click('#app > button');
        assert.deepEqual(await tab.page.evaluate(() => [window.__submitted, document.querySelectorAll('[data-hasanify-ignore], [data-hasanify]').length]), [1, 0], 'at the first press');
        assert.deepEqual(tab.errors, []);
      } finally { await chrome.turn(true); }
      await poll(async () => (await a.places()).length > 0, 6000);
      await sleep(600);
      assert.equal(await tab.page.evaluate(() => document.querySelectorAll('[data-hasanify-ignore]').length), 1, 'one again after it was switched on');
      assert.deepEqual(tab.errors, []);
    } finally { await tab.close(); }
  }],
  ['the extension is updated under an open assistant: the new one takes its place', async (chrome) => {
    const { tab, a } = await open(chrome, form(`${PERSON}${SHIFT}`));
    try {
      await tab.fill();
      await a.open();
      await tab.page.click('#app > button');
      await a.until((p) => p.submit);
      await chrome.update();
      await poll(async () => (await tab.realms()).length > 0 && !(await a.look())?.submit, 8000);
      await a.spot('[data-act="fill"]');
      assert.equal(await tab.page.evaluate(() => document.querySelectorAll('[data-hasanify-ignore]').length), 1);
      await a.press('[data-act="minimize"]');
      assert.equal((await a.until((p) => !p.open)).open, false, 'and it is alive');
      assert.deepEqual(tab.errors, []);
    } finally { await tab.close(); }
  }],
  ['the extension is updated after its assistant was closed: what is left of the old copy doesn’t take the new one away', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON));
    try {
      await a.open();
      await a.press('[data-act="close"]');
      await chrome.update();
      await a.until((p) => p.open || p.launcher, 8000);
      await a.open();
      await tab.page.click('h1');
      await a.press('Autofill this page');
      assert.equal((await a.until((p) => p.filled === '4')).filled, '4');
      assert.deepEqual(tab.errors, []);
    } finally { await tab.close(); }
  }],
];

/** Only possible with a frame. */
const FRAMED = [
  ['the page is slower than the form in its frame', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON), { framed: true, foot: '<script src="/slow.js"></script>', routes: { '/slow.js': () => new Promise((r) => { setTimeout(r, 3500, 'window.slow = 1'); }) } });
    try {
      await a.until((p) => p.launcher, 9000);
      await sleep(1500);
      assert.deepEqual(await a.places(), ['page']);
      await a.open();
      await a.press('Autofill this page');
      assert.equal((await a.until((x) => x.filled === '4')).filled, '4');
    } finally { await tab.close(); }
  }],
  ['a page with a small form of its own: the numbers are those of the application', async (chrome) => {
    const { tab, a, value } = await open(chrome, form(PERSON), { framed: true, foot: `<aside><h2>Job alerts</h2>${box('Your email', 'alert', 'type="email"')}<button>Notify me</button></aside>` });
    try {
      await a.open();
      await a.press('Autofill this page');
      const p = await a.until((x) => x.filled === '4');
      assert.deepEqual([p.filled, p.todo, await value('#first')], ['4', '0', 'Jordan'], JSON.stringify(p));
      assert.equal(await tab.page.$eval('#alert', (e) => e.value), '', 'the newsletter box is not part of it');
    } finally { await tab.close(); }
  }],
  ['an answer to the check is slow to arrive, and Submit is pressed again meanwhile: what is asked then is not taken away, and nothing is sent twice', async (chrome) => {
    const { tab, a, at } = await open(chrome, form(`${PERSON}${SHIFT}`), { framed: true });
    const sent = async () => (await at()).evaluate(() => window.__submitted ?? 0), submit = async () => press(await at(), '#app > button');
    /** What the assistant answers stays in the worker, until it is let go. */
    const keep = (call) => chrome.background((call) => { const { tabs } = chrome, pass = tabs.sendMessage; globalThis.__go = null; tabs.sendMessage = (...a) => (a[1].call !== call ? pass.apply(tabs, a) : new Promise((go) => { tabs.sendMessage = pass; globalThis.__go = go; }).then(() => pass.apply(tabs, a))); }, call);
    const release = async () => { await poll(() => chrome.background(() => !!globalThis.__go)); await chrome.background(() => globalThis.__go()); };
    try {
      await tab.fill();
      await submit();
      assert.ok((await a.until((x) => x.submit)).submit);
      await keep('letGo');
      await a.press('Let me fix');
      assert.equal((await a.until((x) => !x.submit)).submit, null);
      await submit();
      assert.ok((await a.until((x) => x.submit)).submit, 'asked again');
      await release();
      await sleep(300);
      assert.ok((await a.look()).submit, 'the late answer was one to the first question');
      await keep('submitAnyway');
      await a.press('Submit anyway');
      assert.equal((await a.until((x) => !x.submit)).submit, null);
      await submit();
      assert.ok((await a.until((x) => x.submit)).submit, 'asked once more');
      await release();
      assert.equal((await a.until((x) => !x.submit)).submit, null, 'it is sent: nothing is left to ask');
      assert.equal(await sent(), 1);
    } finally { await tab.close(); }
  }],
  ['the frame is taken away: so are its questions', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON), { framed: true });
    try {
      await a.open();
      await a.press('Autofill this page');
      await a.until((x) => x.filled === '4');
      await tab.page.$eval('#f', (f) => f.remove());
      const p = await a.until((x) => x.filled !== '4');
      assert.notEqual(p?.filled, '4', JSON.stringify(p));
    } finally { await tab.close(); }
  }],
  ['the assistant cannot run in the page itself: the frame shows its own', async (chrome) => {
    const { tab, a } = await open(chrome, form(PERSON), { framed: true });
    try {
      await tab.page.goto('about:blank'); // no extension in a blank page
      await tab.page.evaluate((src) => { document.body.innerHTML = `<iframe src="${src}" style="width:700px;height:700px"></iframe>`; }, FORM);
      const p = await a.until((x) => x.launcher, 14000);
      assert.ok(p, 'a launcher in the frame');
      assert.deepEqual(await a.places(), ['frame']);
      await a.open();
      await a.press('Autofill this page');
      assert.equal((await a.until((x) => x.filled === '4')).filled, '4');
    } finally { await tab.close(); }
  }],
];

lanes('assistant', [
  ...TESTS.flatMap(([name, run]) => [{ name: `page: ${name}`, run: (c) => run(c, false) }, { name: `frame: ${name}`, run: (c) => run(c, true) }]),
  ...FRAMED.map(([name, run]) => ({ name: `frame: ${name}`, run })),
  ...ONCE.map(([name, run]) => ({ name, run })),
]);
