/**
 * After the last click: what the tracker takes for "applied".
 *
 *   node --test specs/sending.test.mjs
 *
 * "Submit" is not always the end. Some sites call the button of every step that, and any
 * site may refuse the form. Then nothing was sent, and the tracker must not say so.
 */
import assert from 'node:assert/strict';
import { assistant } from '../harness/assistant.mjs';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';

const box = (id, label, type = 'text') => `<div class="field"><label for="${id}">${label} *</label><input id="${id}" name="${id}" type="${type}" required></div>`;
const ME = box('firstName', 'First name') + box('lastName', 'Last name') + box('email', 'Email', 'email') + box('phone', 'Phone', 'tel');
const choice = (id, q) => `<fieldset><legend>${q} *</legend><label><input type="radio" name="${id}" value="Yes" required> Yes</label><label><input type="radio" name="${id}" value="No"> No</label></fieldset>`;
const MORE = choice('auth', 'Are you legally authorized to work in the United States?') + choice('visa', 'Will you now or in the future require sponsorship for a visa?');
const WHY = '<div class="field"><label for="why">Why do you want to work here? *</label><textarea id="why" name="why" required></textarea></div>';
/** A town that is looked up while it is typed; the suggestions take `delay` ms. */
const TOWN = (delay) => `<div class="field" style="position:relative"><label for="city">City</label><input id="city" name="city" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off"></div><script>{
  const el = document.getElementById('city'); let timer = 0;
  el.addEventListener('input', () => { clearTimeout(timer); document.getElementById('towns')?.remove(); el.setAttribute('aria-expanded', 'false'); const q = el.value.toLowerCase(); if (!q) return; window.asked = true;
    timer = setTimeout(() => { const ul = document.createElement('ul'); ul.id = 'towns'; ul.setAttribute('role', 'listbox'); ul.style.cssText = 'position:absolute;top:100%;left:0;margin:0;padding:4px;list-style:none;background:#fff;border:1px solid #888';
      ul.innerHTML = ['Austin, TX, USA', 'Austin, MN, USA', 'Dallas, TX, USA'].filter((t) => t.toLowerCase().startsWith(q.split(',')[0])).map((t) => '<li role="option">' + t + '</li>').join('');
      ul.onmousedown = (e) => { e.preventDefault(); const li = e.target.closest('li'); if (li) { el.value = li.textContent; ul.remove(); el.setAttribute('aria-expanded', 'false'); } };
      el.after(ul); el.setAttribute('aria-expanded', 'true'); el.setAttribute('aria-controls', 'towns'); }, ${delay}); });
}</script>`;
const THANKS = '<h1>Thank you for applying</h1><p>We have received your application and will be in touch.</p>';
/** A form that is sent by a script; `reply(n)` is what the page does after the n-th "Submit application". `more`: what the page does besides. */
const page = (title, reply, fields = ME, more = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title} - Acme Outdoor</title></head><body><main><h1>${title}</h1>
  <form id="f" novalidate>${fields}<button id="send" type="submit">Submit application</button></form></main>
  <script>const $ = (s) => document.querySelector(s); let n = 0; ${more}
  const thanks = () => { $('main').innerHTML = ${JSON.stringify(THANKS)}; };
  $('#f').addEventListener('submit', async (e) => { e.preventDefault(); n++; await new Promise((r) => setTimeout(r, 300)); (${reply})(n); });</script></body></html>`;

/** Keeps a draft: the form is sent by the page itself whenever something was changed. */
const DRAFTS = `let drafts = 0; $('#f').addEventListener('change', (e) => { if (e.isTrusted) $('#f').requestSubmit(); });
  $('#f').addEventListener('submit', (e) => { if (e.submitter) return; e.preventDefault(); e.stopImmediatePropagation(); drafts++; });`;

const HOST = 'https://jobs.example.com';
/** What a test works with. */
const kit = (chrome) => {
  const entries = async (path) => ((await chrome.storage('hasanify.applications'))['hasanify.applications'] ?? []).filter((a) => a.url.includes(path));
  const applied = async (path) => (await entries(path)).filter((a) => a.status === 'applied').length;
  return {
    chrome, entries, applied, // the tracker's entries for this job
    open: (path, html, routes = {}) => chrome.open({ url: HOST + path, html, routes, keep: true }),
    press: (tab, what = '#send') => tab.page.click(what),
    sent: (tab) => tab.page.evaluate(() => n), // how often the site got the form
    /** Autofill was pressed, and has come to the town: its suggestions are on their way. */
    async lookingUp(tab) {
      await tab.settle();
      chrome.background((id) => triggerFill(id), tab.tabId).catch(() => {});
      assert.ok(await poll(() => tab.page.evaluate(() => window.asked === true), 15000, 20), 'the town is typed');
      await sleep(250);
    },
    async becomes(path, count, ms = 9000) { await poll(async () => (await applied(path)) === count, ms); assert.equal(await applied(path), count); },
  };
};
const TESTS = [];
const it = (name, fn) => TESTS.push({ name, fn });

it('a form that was sent is recorded, once', async ({ open, press, becomes, applied, entries }) => {
  const tab = await open('/acme/101-analyst/apply', page('Data Analyst', '() => thanks()'));
  await tab.fill();
  await press(tab);
  await becomes('/101-', 1, 3000);
  await sleep(7000);
  assert.equal(await applied('/101-'), 1);
  assert.equal((await entries('/101-'))[0].title, 'Data Analyst');
});

it('a form the site refuses is taken back, and recorded when it is really sent', async ({ open, press, becomes, applied, entries }) => {
  const refuse = `(n) => { if (n > 1) return thanks(); $('#phone').setAttribute('aria-invalid', 'true'); $('#phone').insertAdjacentHTML('afterend', '<p class="field-error">Please enter a valid phone number</p>'); }`;
  const tab = await open('/acme/102-analyst/apply', page('Reporting Analyst', refuse));
  await tab.fill();
  await press(tab);
  await becomes('/102-', 1, 2000);
  await becomes('/102-', 0);
  assert.equal((await entries('/102-')).length, 0, 'an entry that only came from this click goes away');
  await press(tab);
  await becomes('/102-', 1, 3000);
  await sleep(6500);
  assert.equal(await applied('/102-'), 1);
});

/** "Apply" stands above the job and stays there while the page scrolls. `does`: what a press does. */
const above = (title, button, does, fields = ME, below = '<button id="send" type="submit">Submit application</button>') => page(title, '() => thanks()', fields).replace(`<h1>${title}</h1>`, `<h1>${title}</h1><header style="position:sticky;top:0;background:#fff">${button}</header><p style="height:900px">What you will do</p>`)
  .replace('<button id="send" type="submit">Submit application</button>', below).replace('</script></body>', `window.presses = 0; $('#top').addEventListener('click', () => { presses++; ${does} });</script></body>`);
it('"Apply to Job" above the form only leads down to it: nothing is recorded', async ({ open, press, applied, becomes }) => {
  const tab = await open('/acme/131-analyst/apply', above('Lead Analyst', '<button id="top" type="button">Apply to Job</button>', `$('#f').scrollIntoView();`));
  await tab.fill();
  await press(tab, '#top');
  await sleep(2500);
  assert.equal(await applied('/131-'), 0);
  await press(tab);
  await becomes('/131-', 1, 3000);
});
it('"Apply to Job" above the form is not held back while a question is still open; "Submit application" is', async ({ open, press, sent }) => {
  const tab = await open('/acme/132-analyst/apply', above('Senior Lead Analyst', '<a id="top" role="button" href="#f">Apply for this position</a>', '', ME + WHY));
  await tab.fill();
  await press(tab, '#top');
  await sleep(600);
  assert.equal(await tab.page.evaluate(() => `${presses} ${location.hash}`), '1 #f', 'the press arrives');
  await press(tab);
  await sleep(600);
  assert.equal(await sent(tab), 0, 'held back');
});
it('"Apply now" above the questions that sends them is recorded: it is the only button, or belongs to the form', async ({ open, press, becomes }) => {
  for (const [path, button, below] of [['/acme/133-analyst/apply', '<button id="top" type="button">Apply now</button>', ''], ['/acme/134-analyst/apply', '<button id="top" type="submit" form="f">Apply now</button>', undefined]]) {
    const tab = await open(path, above('Principal Analyst', button, below === '' ? `$('#f').requestSubmit();` : '', ME, below));
    await tab.fill();
    await press(tab, '#top');
    await becomes(path, 1, 3000);
  }
});

it('a "Submit" that ends a step is taken back, in the same page', async ({ open, press, becomes, applied }) => {
  const step = `(n) => { if (n > 1) return thanks(); $('#f').querySelectorAll('.field').forEach((f) => f.remove()); $('#send').insertAdjacentHTML('beforebegin', ${JSON.stringify(MORE)}); }`;
  const tab = await open('/acme/103-analyst/apply', page('Pricing Analyst', step));
  await tab.fill();
  await press(tab);
  await becomes('/103-', 1, 3000);
  await becomes('/103-', 0);
  await poll(() => tab.page.evaluate(() => document.querySelectorAll('input:checked').length === 2), 8000);
  await tab.settle();
  await press(tab);
  await becomes('/103-', 1, 3000);
  await sleep(6500);
  assert.equal(await applied('/103-'), 1);
});

it('a page the server sends back with corrections is taken back', async ({ open, press, becomes, applied }) => {
  const form = (note) => `<!doctype html><html lang="en"><head><title>Risk Analyst - Acme Outdoor</title></head><body><main><h1>Risk Analyst</h1>${note}<form method="post" action="/acme/104-analyst/apply?try=2" novalidate>${ME}<button id="send" type="submit">Submit application</button></form></main></body></html>`;
  let posts = 0;
  const tab = await open('/acme/104-analyst/apply', undefined, { '/acme/104-analyst/apply': (req) => ({ body: req.method() !== 'POST' ? form('') : ++posts > 1 ? `<title>Acme Outdoor</title>${THANKS}` : form('<div class="alert">Please correct the fields below.</div>'), type: 'text/html; charset=utf-8' }) });
  await tab.fill();
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await becomes('/104-', 0);
  await tab.settle();
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await sleep(6500);
  assert.equal(await applied('/104-'), 1);
});

it('a question after the thank-you page does not take it back', async ({ open, press, becomes, applied }) => {
  const survey = `() => { thanks(); $('main').insertAdjacentHTML('beforeend', '<h2>Tell us about yourself</h2><form>${ME.replace(/\n/g, '')}<button type="submit">Submit</button></form>'); }`;
  const tab = await open('/acme/105-analyst/apply', page('Fraud Analyst', survey));
  await tab.fill();
  await press(tab);
  await becomes('/105-', 1, 3000);
  await sleep(8000);
  assert.equal(await applied('/105-'), 1);
});

it('a job that was only saved is "saved" again when the site refuses the form', async ({ chrome, open, press, becomes, entries }) => {
  const saved = { id: 'mine', url: `${HOST}/acme/106-analyst`, title: 'Credit Analyst', company: 'Acme Outdoor', status: 'saved', savedAt: 1, notes: 'ask Sam', history: [{ status: 'saved', at: 1 }] };
  await chrome.background(async (entry) => inTurn('applications', async () => {
    const { 'hasanify.applications': apps = [] } = await chrome.storage.local.get('hasanify.applications');
    await chrome.storage.local.set({ 'hasanify.applications': [...apps, entry] });
  }), saved);
  const tab = await open('/acme/106-analyst/apply', page('Credit Analyst', `() => { $('#email').setAttribute('aria-invalid', 'true'); }`));
  await tab.fill();
  await press(tab);
  await becomes('/106-', 1, 2000);
  await becomes('/106-', 0);
  assert.deepEqual(await entries('/106-'), [saved]);
});

it('another job opened afterwards leaves the first one alone', async ({ open, press, becomes, applied }) => {
  const second = page('Treasury Analyst', '() => thanks()');
  const tab = await open('/acme/107-analyst/apply', page('Budget Analyst', `() => { location.href = '/acme/108-analyst/apply'; }`), { '/acme/108-analyst/apply': second });
  await tab.fill();
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await becomes('/107-', 1, 3000);
  await sleep(8000);
  assert.equal(await applied('/107-'), 1);
  assert.equal(await applied('/108-'), 0);
});

it('coming back to the form after the thank-you page does not take it back', async ({ open, press, applied }) => {
  const tab = await open('/acme/109-analyst/apply', page('Growth Analyst', `() => { location.href = '/acme/109-analyst/thanks'; }`), { '/acme/109-analyst/thanks': `<title>Acme Outdoor</title><h1>See you soon</h1>` });
  await tab.fill();
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await sleep(500);
  await tab.page.goto(`${HOST}/acme/109-analyst/apply`);
  await sleep(8000);
  assert.equal(await applied('/109-'), 1);
});

it('the page said thank you and is loaded again, with the empty form: what was sent stays sent', async ({ chrome, open, press, becomes, entries }) => {
  await chrome.send({ type: 'hasanify:saveApplication', app: { url: `${HOST}/acme/151-analyst/apply`, title: 'Insights Analyst', company: 'Acme Outdoor' }, status: 'saved' });
  const tab = await open('/acme/151-analyst/apply', page('Insights Analyst', '() => thanks()'));
  await tab.fill();
  await press(tab);
  await becomes('/151-', 1, 3000);
  await sleep(3000);
  await tab.page.reload();
  await tab.waitForEngine();
  await sleep(8000);
  assert.deepEqual((await entries('/151-')).map((a) => [a.title, a.status]), [['Insights Analyst', 'applied']]);
});

it('two jobs whose addresses differ only behind the question mark are two applications', async ({ open, press, applied, entries }) => {
  for (const [id, title] of [[201, 'Loan Analyst'], [202, 'Claims Analyst']]) {
    const tab = await open(`/careersection/2/jobapply.ftl?lang=en&job=${id}`, page(title, '() => thanks()'));
    await tab.fill();
    await press(tab);
    await sleep(1500);
  }
  assert.equal(await applied('/careersection/'), 2);
  assert.deepEqual((await entries('/careersection/')).map((a) => a.title), ['Loan Analyst', 'Claims Analyst']);
});

it('the same job reached through two advertisements is one application', async ({ open, press, applied }) => {
  for (const from of ['utm_source=newsletter&jobSource=a', 'gh_src=abc123&jobSource=b&lang=en']) {
    const tab = await open(`/acme/111-analyst/apply?${from}`, page('Supply Analyst', '() => thanks()').replace(' - Acme Outdoor', from.includes('gh_src') ? '' : ' - Acme Outdoor'));
    await tab.fill();
    await press(tab);
    await sleep(1500);
  }
  assert.equal(await applied('/111-'), 1);
});

it('pressed while a town is still being looked up, a required question is open: the assistant asks first', async ({ open, press, sent, lookingUp, becomes, applied }) => {
  const tab = await open('/acme/112-analyst/apply', page('Pension Analyst', '() => thanks()', ME + WHY + TOWN(2500))), a = assistant(tab);
  await lookingUp(tab);
  await press(tab);
  assert.match((await a.until((p) => p.submit)).submit?.title ?? '', /1 required field is empty/);
  assert.equal(await sent(tab), 0);
  await tab.settle();
  assert.match((await a.look()).submit?.items[0] ?? '', /Why do you want to work here/, 'the question is still there when the filling has ended');
  assert.equal(await applied('/112-'), 0);
  await a.press('Submit anyway');
  await becomes('/112-', 1, 3000);
  assert.equal(await sent(tab), 1);
});

it('pressed while a town is still being looked up, everything required is answered: sent, and recorded', async ({ open, press, sent, lookingUp, becomes }) => {
  const tab = await open('/acme/113-analyst/apply', page('Audit Analyst', '() => {}', ME + TOWN(4000)));
  await lookingUp(tab);
  await press(tab);
  await becomes('/113-', 1, 3000);
  assert.equal(await sent(tab), 1);
  await tab.page.evaluate(() => { window.asked = false; });
  await sleep(6000);
  assert.equal(await tab.page.evaluate(() => window.asked), false, 'nothing is typed into a form that was sent');
});

it('pressed before the required questions are filled: they are filled, and the assistant asks whether to send it now', async ({ open, press, sent, lookingUp, becomes, applied }) => {
  const tab = await open('/acme/114-analyst/apply', page('Branch Analyst', '() => thanks()', TOWN(2500) + ME + choice('auth', 'Are you legally authorized to work in the United States?'))), a = assistant(tab);
  await lookingUp(tab);
  await press(tab);
  assert.match((await a.until((p) => p.submit)).submit?.title ?? '', /required fields? (?:is|are) empty/);
  await tab.settle();
  assert.match((await a.until((p) => p.submit && !p.submit.items.length)).submit?.title ?? '', /everything is answered/i);
  assert.equal(await sent(tab), 0, 'never sent by itself');
  assert.equal(await applied('/114-'), 0);
  await a.press('Submit now');
  await becomes('/114-', 1, 3000);
  assert.equal(await sent(tab), 1);
  assert.equal((await a.look()).submit, null);
});

it('"Submit anyway" when the page has drawn its button anew in the meantime', async ({ open, press, sent, becomes }) => {
  const again = `<script>addEventListener('focusout', () => setTimeout(() => { const f = document.getElementById('f'), had = [...f.elements].map((x) => x.value); f.innerHTML = f.innerHTML; [...f.elements].forEach((x, i) => { if (x.localName !== 'button') x.value = had[i]; }); }, 50));</script>`;
  const tab = await open('/acme/115-analyst/apply', page('Energy Analyst', '() => thanks()', ME + WHY).replace('</body>', `${again}</body>`)), a = assistant(tab);
  await tab.fill();
  await press(tab);
  assert.match((await a.until((p) => p.submit)).submit?.title ?? '', /1 required field is empty/);
  await sleep(500);
  await a.press('Submit anyway');
  await becomes('/115-', 1, 3000);
  assert.equal(await sent(tab), 1);
});

it('the notice follows what they do: answered by hand it asks whether to send it now, and goes when they send it', async ({ open, press, sent, becomes }) => {
  const tab = await open('/acme/116-analyst/apply', page('Climate Analyst', '() => thanks()', ME + WHY)), a = assistant(tab);
  await tab.fill();
  await press(tab);
  assert.match((await a.until((p) => p.submit)).submit?.title ?? '', /1 required field is empty/);
  await tab.page.click('#why');
  await tab.page.keyboard.type('I like your work on rivers.', { delay: 30 });
  assert.match((await a.until((p) => p.submit && !p.submit.items.length)).submit?.title ?? '', /everything is answered/i);
  assert.equal(await tab.page.evaluate(() => document.activeElement.id), 'why', 'their cursor stays where it is');
  await press(tab);
  await becomes('/116-', 1, 3000);
  assert.equal(await sent(tab), 1);
  assert.equal((await a.until((p) => !p.submit)).submit, null);
});

it('a site that saves a draft by itself is left alone, and only what they send is an application', async ({ open, press, sent, becomes, applied }) => {
  const tab = await open('/acme/119-analyst/apply', page('Harvest Analyst', '() => thanks()', ME + WHY + box('tool', 'Which tool do you like most?'), DRAFTS)), a = assistant(tab);
  const drafts = (count) => poll(async () => (await tab.page.evaluate(() => drafts)) === count, 3000, 50);
  await tab.fill();
  await tab.page.click('#why');
  await tab.page.keyboard.type('I like your work on rivers.');
  await tab.page.keyboard.press('Tab');
  assert.ok(await drafts(1), 'the draft is saved, although a required question is still open');
  await sleep(600);
  assert.equal((await a.look()).submit, null, 'and nobody is asked about it');
  await tab.page.click('#tool');
  await tab.page.keyboard.type('A pencil');
  await tab.page.click('h1');
  assert.ok(await drafts(2));
  await sleep(1500);
  assert.equal(await applied('/119-'), 0, 'nothing was sent yet');
  await press(tab);
  await becomes('/119-', 1, 3000);
  assert.equal(await sent(tab), 1);
});

const BY_SCRIPT = { 'the button is pressed': `$('#send').click()`, 'the form is sent': `$('#f').requestSubmit()`, 'the form is sent with its button': `$('#f').requestSubmit($('#send'))` };
it('what a script of the page sends is no application', async ({ open, sent, applied }) => {
  for (const [i, [how, js]] of Object.entries(BY_SCRIPT).entries()) {
    const tab = await open(`/acme/12${i}-analyst/apply`, page('Orchard Analyst', '() => {}'));
    await tab.fill();
    await tab.page.click('#phone');
    await tab.page.keyboard.press('End');
    await tab.page.evaluate(js);
    await poll(async () => (await sent(tab)) === 1, 3000, 50);
    await sleep(900);
    assert.equal(await applied(`/12${i}-`), 0, how);
  }
});

it('a button the page has drawn itself, which presses the real one or sends the form, is a button like any other', async ({ open, press, becomes, sent }) => {
  const drawn = { 'which presses the real one': `$('#send').click()`, 'which sends the form': `$('#f').requestSubmit()` };
  for (const [i, [how, js]] of Object.entries(drawn).entries()) {
    const own = `<div class="btn" id="own" style="cursor:pointer" onclick="this.textContent = 'One moment'; ${js.replaceAll("'", '&#39;')}"><span>Submit application</span></div>`;
    const tab = await open(`/acme/13${i}-analyst/apply`, page('Orchard Analyst', '() => thanks()').replace('<button id="send"', `${own}<button id="send" style="display:none"`));
    await tab.fill();
    await press(tab, '#own');
    await becomes(`/13${i}-`, 1, 3000).catch((err) => { throw Object.assign(err, { message: `${how}: ${err.message}` }); });
    assert.equal(await sent(tab), 1);
  }
});

/** Applications of several pages. The last one often has no question, and only the first one says which job it is. */
const leaf = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title ? `${title} - ` : ''}Acme Outdoor</title></head><body><main>${title ? `<h1>${title}</h1>` : ''}${body}</main></body></html>`;
const leads = (to, words, fields = '') => `<form action="${to}" method="post" enctype="multipart/form-data">${fields}<button id="send">${words}</button></form>`;
const CV = '<div class="field"><label for="cv">Resume</label><input id="cv" name="cv" type="file"></div>', REVIEW = '<h2>Review your application</h2><dl><dt>Name</dt><dd>Jordan Testwell</dd></dl>';
/** Presses the button that leads on, when what the next page has to wait for is there. */
const goOn = async (tab, press, until = () => true) => {
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await tab.waitForEngine();
  assert.ok(await poll(() => tab.page.evaluate(until), 9000), 'the next page is filled');
  await tab.settle();
};
const bothChosen = () => document.querySelectorAll('input:checked').length === 2;

it('the last page only sums the application up: its button sends it', async ({ open, press, becomes, entries }) => {
  const at = '/acme/140-analyst', tab = await open(`${at}/apply/1`, leaf('Harvest Analyst', leads(`${at}/apply/2`, 'Continue', ME + CV)), {
    [`${at}/apply/2`]: leaf('', `<h2>Additional questions</h2>${leads(`${at}/apply/3`, 'Continue', MORE)}`), [`${at}/apply/3`]: leaf('', REVIEW + leads(`${at}/done`, 'Submit application')), [`${at}/done`]: leaf('', THANKS),
  });
  await tab.fill();
  await goOn(tab, press, bothChosen);
  await goOn(tab, press);
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await becomes('/140-', 1, 3000);
  await sleep(3000);
  assert.deepEqual((await entries('/140-')).map((a) => [a.title, a.company, a.status, a.resume, !!a.followUpAt]), [['Harvest Analyst', 'Acme Outdoor', 'applied', 'Jordan_Testwell_Resume.pdf', true]]);
});

/** Indeed: every step has its own address, no address says which job it is, and neither does the page. */
const INDEED = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Indeed Apply</title></head><body><main id="m"></main><script>
  const steps = [['contact-info', 'Add your contact information', ${JSON.stringify(ME)}, 'Continue'], ['review-module', 'Please review your application', '', 'Submit your application'], ['post-apply', 'Your application has been submitted!', '', '']];
  const go = (i) => { history.pushState(null, '', '/beta/indeedapply/form/' + steps[i][0]); m.innerHTML = '<h1>' + steps[i][1] + '</h1>' + steps[i][2] + (steps[i][3] ? '<button type="button" id="send">' + steps[i][3] + '</button>' : ''); const b = document.getElementById('send'); if (b) b.onclick = () => go(i + 1); };
  go(0);</script></body></html>`;
it('the same in one page, and at a board where no address names the job: two applications are two', async ({ chrome, press, becomes }) => {
  for (const count of [1, 2]) {
    const tab = await chrome.open({ url: 'https://smartapply.indeed.com/beta/indeedapply/form/contact-info', html: INDEED, keep: true });
    await tab.fill();
    await press(tab);
    await sleep(count === 1 ? 2500 : 0); // the second one is in a hurry: the summary wasn't looked at yet
    await press(tab);
    await becomes('/indeedapply/', count, 3000);
    await sleep(2500);
  }
  await becomes('/indeedapply/', 2, 100);
});

it('the site asks for more after the page that sums it up: taken back, and recorded under its name when it is really sent', async ({ open, press, becomes, entries }) => {
  const at = '/acme/141-analyst/apply', tab = await open(`${at}/1`, leaf('Orchard Analyst', leads(`${at}/review`, 'Continue', ME)), {
    [`${at}/review`]: leaf('', REVIEW + leads(`${at}/more`, 'Submit')), [`${at}/more`]: leaf('', `<h2>Additional questions</h2>${leads(`${at}/done`, 'Submit', MORE)}`), [`${at}/done`]: leaf('', THANKS),
  });
  await tab.fill();
  await goOn(tab, press);
  await goOn(tab, press, bothChosen);
  await becomes('/141-', 0);
  await Promise.all([tab.page.waitForNavigation(), press(tab)]);
  await sleep(2500);
  assert.deepEqual((await entries('/141-')).map((a) => [a.title, a.company, a.status]), [['Orchard Analyst', 'Acme Outdoor', 'applied']]);
});

const LAST = '<h1>Vielen Dank für Ihre Bewerbung!</h1><p>Sie erhalten in Kürze eine Bestätigung per E-Mail.</p>';
it('the last button only says "Speichern": the thank-you shows that it was sent, in the page or on the next one', async ({ open, press, becomes, entries }) => {
  const own = await open('/acme/142-analyst/apply', page('Harbour Analyst', '() => {}').replace('Submit application', 'Speichern').replace("const thanks", `addEventListener('submit', () => setTimeout(() => { $('main').innerHTML = ${JSON.stringify(LAST)}; }, 400)); const thanks`));
  await own.fill();
  await press(own);
  await becomes('/142-', 1, 6000);
  const next = await open('/acme/143-analyst/apply', leaf('Harbour Analyst', leads('/acme/danke', 'Speichern', ME)), { '/acme/danke': leaf('', LAST) });
  await next.fill();
  await Promise.all([next.page.waitForNavigation(), press(next)]);
  await becomes('/143-', 1, 6000);
  await next.page.goto(`${HOST}/acme/143-analyst/apply`);
  await next.waitForEngine();
  await sleep(6000);
  assert.deepEqual((await entries('/143-')).map((a) => [a.title, a.company, a.status]), [['Harbour Analyst', 'Acme Outdoor', 'applied']], 'it has arrived: coming back to the form changes nothing');
});

it('what only looks like the end isn’t recorded', async ({ open, press, entries }) => {
  const form = (at) => page('Meadow Analyst', `() => { location.href = '${at}'; }`).replace('Submit application', 'Save'), list = leaf('', '<h2>My applications</h2><ul><li>Data Analyst <span>Application received</span></li><li>Nurse <b>You applied to this job on Dec 3</b></li><li>Clerk <i>Application submitted: 12/03/2026</i></li></ul>');
  const after = {
    'a list of earlier applications': ['/acme/144-analyst/apply', '/acme/mine', list],
    'the page of the job, with a button that begins it': ['/acme/145-analyst/apply', '/acme/145-analyst', leaf('Meadow Analyst', '<p>Water the meadow.</p><button id="send" type="button">Apply now</button>')],
    'another job, applied for some time ago': ['/acme/146-analyst/apply', '/acme/147-analyst/apply', leaf('Baker', THANKS)],
    'a mail about another application, read in the same tab': ['/acme/150-analyst/apply', 'https://mail.example.org/inbox', '<!doctype html><title>Inbox</title><h1>Your application</h1><p>Hello Jordan, thank you for applying to Globex. We have received your application.</p>'],
    'the next step, which begins with a thank-you': ['/acme/148-analyst/apply', '/acme/148-analyst/more', leaf('', `<p>Thank you for applying to Acme Outdoor. Please answer a few more questions.</p>${leads('/acme/148-analyst/end', 'Next', MORE)}`)],
  };
  const paths = ['/149-', '/acme/mine', 'mail.example'];
  for (const [what, [url, next, html]] of Object.entries(after)) {
    const tab = await open(url, form(next), { [next]: html });
    await tab.fill();
    await Promise.all([tab.page.waitForNavigation(), press(tab)]);
    await tab.waitForEngine();
    if (what.includes('begins it')) { await sleep(1000); await press(tab); }
    paths.push(...[url, next].map((x) => /\/1\d\d-/.exec(x)?.[0]).filter(Boolean));
  }
  await open('/acme/149-analyst/thanks', leaf('Meadow Analyst', THANKS)); // nothing was filled in this tab
  await sleep(6500);
  assert.deepEqual((await Promise.all(paths.map(entries))).flat().map((a) => [a.url, a.title]), []);
});

it('"Apply" above the questions only leads down to them, below them it sends', async ({ open, press, applied, becomes }) => {
  const down = '<button type="button" id="down" onclick="this.dataset.went = 1">Apply to Job</button>';
  const tab = await open('/acme/165-analyst/apply', page('Ferry Analyst', '() => thanks()', ME + WHY).replace('<form id="f"', `${down}<form id="f"`).replace('Submit application', 'Apply to Job')), a = assistant(tab);
  await tab.fill();
  await press(tab, '#down');
  await sleep(800);
  assert.deepEqual([await tab.page.$eval('#down', (b) => b.dataset.went), await applied('/165-'), (await a.look()).submit], ['1', 0, null], 'a required question is still open, and nobody has to hear about that yet');
  await tab.page.click('#why');
  await tab.page.keyboard.type('I like ferries.');
  await press(tab);
  await becomes('/165-', 1, 3000);
});

/** Names of employers that were remembered with earlier applications. Not all of them ever were one. */
const EARLIER = ['Initech', 'GLOBEX INDUSTRIES', 'ServiceNow', 'Machine Learning', 'Data Science', 'Customer Service', 'and', 'I am', 'Tableau', 'Austin', 'Jordan'];
const TEXTS = [
  ['I have used machine learning for four years. Machine Learning and Data Science are what I want to do.', ''],
  ['I like customer service, and I am good with people. My reports in Tableau are read all over Austin.', ''],
  ['I have always wanted to work for Initech.', 'Initech'], ['Globex Industries makes the tools I use every day.', 'GLOBEX INDUSTRIES'], ['My friends at ServiceNow told me about you.', 'ServiceNow'],
];
it('a text is held back when it names another employer, not for words that somebody once took for one', async ({ chrome, open, press, sent }) => {
  const remember = (names) => chrome.background((list) => chrome.storage.local.set({ 'hasanify.companies': list }), names);
  await remember(EARLIER);
  const tab = await open('/acme/160-analyst/apply', page('Forest Analyst', '() => {}', ME + CV + WHY)), a = assistant(tab);
  await tab.fill();
  for (const [text, other] of TEXTS) {
    await tab.page.click('#why', { count: 3 });
    await tab.page.keyboard.type(text);
    const before = await sent(tab);
    await press(tab);
    const { submit } = await a.until((p) => p.submit?.items.length || !other, 3000);
    assert.deepEqual([await sent(tab) - before, submit?.items.filter((i) => i.includes(`Mentions ${other}`)).length ?? 0], other ? [0, 1] : [1, 0], `${text} ${JSON.stringify(submit)}`);
  }
  await remember([]);
});

const CHAT = {
  'named for screen readers': '<textarea id="talk"></textarea><button type="button" id="say" aria-label="Send message">Send</button>',
  'beside its box': '<div><div><textarea id="talk" placeholder="Write a reply..."></textarea></div><button type="button" id="say">Send</button></div>',
};
it('a message sent in a chat is no application', async ({ open, press, applied, becomes }) => {
  for (const [i, [how, html]] of Object.entries(CHAT).entries()) {
    const tab = await open(`/acme/16${i + 1}-analyst/apply`, page('Lagoon Analyst', '() => thanks()', ME + WHY).replace('</main>', `</main><aside>${html}</aside>`)), a = assistant(tab);
    await tab.fill();
    await tab.page.click('#talk');
    await tab.page.keyboard.type('Is the job still open?');
    await press(tab, '#say');
    await sleep(800);
    assert.deepEqual([await applied(`/16${i + 1}-`), (await a.look()).submit], [0, null], how);
    await tab.page.click('#why');
    await tab.page.keyboard.type('I like lagoons.');
    await press(tab);
    await becomes(`/16${i + 1}-`, 1, 3000);
  }
  // Two boxes and a file are a form, however short it is.
  const short = await open('/acme/163-analyst/apply', page('Lagoon Analyst', '() => {}', `${box('email', 'Email', 'email')}<div><textarea id="why" placeholder="Your message"></textarea></div>${CV}`).replace('Submit application', 'Send'));
  await short.fill();
  await press(short);
  await becomes('/163-', 1, 3000);
});

const EMPTIED = {
  'the site says thank you': `$('#f').insertAdjacentHTML('beforebegin', '<p role="status">Thank you for applying. We have received your application.</p>'); $('#f').reset();`,
  'without a word': `$('#f').reset();`,
};
for (const [how, js] of Object.entries(EMPTIED)) {
  it(`a form that was sent and emptied stays empty: ${how}`, async ({ open, press, sent, becomes, applied }) => {
    const at = how.includes('thank') ? 117 : 118, tab = await open(`/acme/${at}-analyst/apply`, page('Harbour Analyst', `() => { ${js} }`));
    await tab.fill();
    await press(tab);
    await becomes(`/${at}-`, 1, 3000);
    await sleep(11000);
    assert.deepEqual(await tab.page.evaluate(() => [...document.querySelectorAll('input')].map((x) => x.value).filter(Boolean)), []);
    assert.equal(await sent(tab), 1);
    assert.equal(await applied(`/${at}-`), 1);
    await tab.fill();
    assert.equal((await tab.answers()).firstName, 'Jordan', 'pressed again, it is filled again');
  });
}

lanes('what counts as applied', TESTS.map(({ name, fn }) => ({ name, run: (chrome) => fn(kit(chrome)) })));
