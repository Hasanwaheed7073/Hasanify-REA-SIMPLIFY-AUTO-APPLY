/**
 * Pages are full of frames: advertisements, videos, chats. Only a frame with something to fill in gets the engine; the others
 * a small watcher (shared/starter.js) that calls for it when a form turns up.
 *
 *   node --test specs/frames.test.mjs
 */
import assert from 'node:assert/strict';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';

const SITE = 'https://careers.acme.example/jobs/1042/apply', WANT = { first: 'Jordan', site: 'https://jordan.example.com', country: 'United States' };
const doc = (body, title = 'Senior Data Analyst | Acme Outdoor') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;
const FIELDS = (country = '') => `<form><p><label for="first">First name</label> <input id="first"></p><p><label for="email">Email</label> <input id="email" type="email"></p><p><label for="site">Website</label> <input id="site"></p>
  <p><label for="country">Country</label> <select id="country"><option value="">Select…</option>${['Canada', 'United Kingdom', 'United States'].map((c) => `<option${c === country ? ' selected' : ''}>${c}</option>`).join('')}</select></p></form>`;
const ANSWERS = `window.__answers = () => { const at = window.__root ?? document; return Object.fromEntries(['first', 'site', 'country'].map((id) => [id, at.getElementById(id)?.value ?? ''])); };`;
const ad = (i) => `<iframe src="/ad${i}" width="200" height="60"></iframe>`, ADS = Object.fromEntries([1, 2, 3].map((i) => [`/ad${i}`, doc('<a href="#">Buy now</a><img alt="">', 'Ad')]));
const quoted = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** Where does an engine run? */
const engines = async (tab) => (await tab.realms()).map(({ frame }) => (/^about:/.test(frame.url()) ? frame.url() : new URL(frame.url()).pathname)).sort();
const inFrame = async (tab) => { const { first, site, country } = await tab.answers(); return { first, site, country }; };

const TESTS = [];
const it = (name, run) => TESTS.push({ name, run });

it('a frame without a form gets nothing, also when Autofill is pressed', async (chrome) => {
  const tab = await chrome.open({ url: SITE, html: doc(`<h1>Senior Data Analyst</h1>${FIELDS()}${ad(1)}${ad(2)}${ad(3)}<iframe srcdoc="<p>Hello</p>"></iframe><script>${ANSWERS}</script>`), routes: ADS });
  await sleep(2500);
  assert.deepEqual(await engines(tab), ['/jobs/1042/apply']);
  await tab.fill();
  assert.deepEqual(await engines(tab), ['/jobs/1042/apply']);
  assert.deepEqual(await inFrame(tab), WANT);
  await tab.close();
});

const LATER = (html, ms) => doc(`<main></main><script>${ANSWERS} setTimeout(() => { document.querySelector('main').innerHTML = ${JSON.stringify(html)}; }, ${ms});</script>`);
const SHADOW = (mode) => doc(`<apply-form></apply-form><script>${ANSWERS} setTimeout(() => customElements.define('apply-form', class extends HTMLElement { connectedCallback() { const root = this.attachShadow({ mode: '${mode}' }); root.innerHTML = ${JSON.stringify(FIELDS())}; window.__root = root; } }), 1500);</script>`);
const PLAIN = doc(`${FIELDS()}<script>${ANSWERS}</script>`);
const FORMS = {
  'there from the start': { frame: '<iframe src="/form" width="700" height="600"></iframe>', form: PLAIN },
  'drawn after two seconds': { frame: '<iframe src="/form" width="700" height="600"></iframe>', form: LATER(FIELDS(), 2000) },
  'drawn after five seconds, with a country the site chose': { frame: '<iframe src="/form" width="700" height="600"></iframe>', form: LATER(FIELDS('Canada'), 5000) },
  'in a shadow root of its own': { frame: '<iframe src="/form" width="700" height="600"></iframe>', form: SHADOW('open') },
  'in a closed shadow root': { frame: '<iframe src="/form" width="700" height="600"></iframe>', form: SHADOW('closed') },
  'in a frame without an address': { frame: `<iframe srcdoc="${quoted(PLAIN)}" width="700" height="600"></iframe>` },
  'written into an empty frame by the page': { frame: `<iframe id="f" width="700" height="600"></iframe><script>setTimeout(() => { const d = document.getElementById('f').contentDocument; d.open(); d.write(${JSON.stringify(PLAIN).replace(/<\//g, '<\\/')}); d.close(); }, 800);</script>` },
  'in a frame that comes later itself': { frame: `<div id="slot"></div><script>setTimeout(() => { document.getElementById('slot').innerHTML = '<iframe src="/form" width="700" height="600"></iframe>'; }, 2500);</script>`, form: PLAIN },
};
for (const [how, { frame, form }] of Object.entries(FORMS)) {
  it(`a form in a frame, ${how}: Autofill is pressed as soon as the page is there`, async (chrome) => {
    const tab = await chrome.open({ url: SITE, html: doc(`<h1>Senior Data Analyst</h1>${ad(1)}${frame}`), routes: { ...ADS, ...(form && { '/form': form }) } });
    await chrome.background((id) => triggerFill(id), tab.tabId);
    await poll(async () => JSON.stringify(await inFrame(tab)) === JSON.stringify(WANT), 14000, 200);
    assert.deepEqual(await inFrame(tab), WANT);
    assert.ok(!(await engines(tab)).includes('/ad1'), 'the advertisement got an engine');
    await tab.close();
  });
}

it('a form from another site that says nothing about jobs in its address: it belongs to the page Autofill was pressed on', async (chrome) => {
  const tab = await chrome.open({ url: SITE, html: doc(`<h1>Senior Data Analyst</h1>${ad(1)}<iframe src="https://forms.example.net/f/81723" width="700" height="600"></iframe>`), routes: { ...ADS, 'https://forms.example.net/f/81723': LATER(FIELDS(), 2000).replace(/<title>.*?<\/title>/, '') } });
  await chrome.background((id) => triggerFill(id), tab.tabId);
  await poll(async () => (await inFrame(tab)).country === WANT.country, 14000, 200);
  assert.deepEqual(await inFrame(tab), WANT);
  await tab.close();
});

it('a newsletter and a sign-in in frames beside the form stay empty', async (chrome) => {
  const letter = '<h2>Job alerts</h2><form><label for="mail">Email</label> <input id="mail" type="email"><button>Subscribe</button></form>', login = '<h2>Sign in</h2><form><label for="user">Email</label> <input id="user" type="email"><label for="pw">Password</label> <input id="pw" type="password"><button>Sign in</button></form>';
  const mine = 'window.__answers = () => Object.fromEntries([...document.querySelectorAll("input")].map((i) => [i.id, i.value]));';
  const frames = { '/letter': doc(`${letter}<script>${mine}</script>`, 'Newsletter'), '/late': doc(`<main></main><script>${mine} setTimeout(() => { document.querySelector('main').innerHTML = ${JSON.stringify(letter.replace('"mail"', '"mail2"').replace('id="mail"', 'id="mail2"'))}; }, 2000);</script>`, 'Newsletter'), '/login': doc(`${login}<script>${mine}</script>`, 'Sign in') };
  const tab = await chrome.open({ url: SITE, html: doc(`<h1>Senior Data Analyst</h1>${FIELDS()}${Object.keys(frames).map((f) => `<iframe src="${f}" width="400" height="200"></iframe>`).join('')}<script>${ANSWERS}</script>`), routes: frames });
  await tab.fill();
  await sleep(6000);
  await tab.settle();
  const { mail, mail2, user, pw, ...form } = await tab.answers();
  assert.deepEqual([mail, mail2, user, pw], ['', '', '', '']);
  assert.equal(form.first, 'Jordan');
  await tab.close();
});

it('a known job board in a frame is filled by itself', async (chrome) => {
  const tab = await chrome.open({ url: 'https://www.acme.example/careers', settings: { autoFillOnKnownATS: true }, html: doc(`<h1>Senior Data Analyst</h1>${ad(1)}<iframe src="https://boards.greenhouse.io/embed/job_app?for=acme&token=1" width="700" height="600"></iframe>`),
    routes: { ...ADS, 'https://boards.greenhouse.io/embed/job_app': PLAIN } });
  await poll(async () => (await inFrame(tab)).country === WANT.country, 14000, 200);
  assert.deepEqual(await inFrame(tab), WANT);
  await tab.close();
});

it('the extension is updated while pages with frames are open', async (chrome) => {
  const tab = await chrome.open({ url: SITE, html: doc(`<h1>Senior Data Analyst</h1>${ad(1)}${ad(2)}<iframe src="/form" width="700" height="600"></iframe>`), routes: { ...ADS, '/form': PLAIN } });
  await poll(async () => (await engines(tab)).includes('/form'));
  await chrome.update();
  const alive = () => tab.engine(() => globalThis.__hasanifyAlive?.());
  await poll(async () => { const all = await alive(); return all.length === 2 && all.every(Boolean); }, 10000, 200);
  assert.deepEqual(await alive(), [true, true]);
  assert.deepEqual(await engines(tab), ['/form', '/jobs/1042/apply']);
  await tab.fill();
  assert.deepEqual(await inFrame(tab), WANT);
  await tab.close();
});

lanes('forms in frames, and frames without one', TESTS);
