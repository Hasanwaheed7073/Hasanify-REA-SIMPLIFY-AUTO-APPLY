/**
 * Does the resume arrive, once, and does the assistant say so only when it did?
 *
 *   node --test specs/uploads.test.mjs
 *   ONLY=airtable node --test specs/uploads.test.mjs
 */
import assert from 'node:assert/strict';
import { assistant } from '../harness/assistant.mjs';
import { sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';
import { RESUME, UPLOADS } from './uploads.data.mjs';

const HERE = 'https://careers.example.com/jobs/7/apply';
const page = (rest, { said = '', value = '' } = {}) => `<!doctype html><title>Apply for Data Analyst</title><body><h1>Data Analyst</h1>${said}<form method="post" action="/jobs/7/apply" id="form"><p><label for="n">First name</label> <input id="n" name="n" value="${value}"></p><p><label for="e">Email</label> <input id="e" name="e"></p>${rest}<button>Submit application</button></form></body>`;
const BOX = '<div class="field"><label for="f">Resume/CV *</label> <input id="f" type="file" required></div>';
const attached = (tab) => tab.page.evaluate(() => document.getElementById('f').files[0]?.name ?? '');
const resumeOf = async (tab) => (await tab.summary()).uploads.find((u) => u.kind === 'resume');

/** What becomes of a file after it went in. */
const LATER = {
  async 'the page is loaded again and shows no file: it goes in once more'(open) {
    const tab = await open({ html: page(BOX) });
    await tab.fill();
    assert.equal(await attached(tab), RESUME);
    await sleep(400);
    await tab.page.reload({ waitUntil: 'load' });
    await tab.waitForEngine();
    await tab.fill();
    assert.equal(await attached(tab), RESUME, JSON.stringify(await resumeOf(tab)));
  },
  async 'the server sends the form back without the file: it goes in once more'(open) {
    const tab = await open({ routes: { [HERE]: (req) => ({ type: 'text/html; charset=utf-8', body: req.method() === 'POST' ? page(BOX, { said: '<p role="alert">Badge number is required. Please correct the form and attach your resume again.</p>', value: 'Jordan' }) : page(BOX) }) } });
    await tab.fill();
    await sleep(400);
    await Promise.all([tab.page.waitForNavigation({ waitUntil: 'load' }), tab.page.click('#form button')]);
    await tab.waitForEngine();
    await tab.fill();
    assert.equal(await attached(tab), RESUME, JSON.stringify(await resumeOf(tab)));
  },
  async 'a site that loads the page again after every file and shows nothing: twice at most, then it is listed'(open) {
    let sent = 0;
    const html = page(`${BOX}<script>f.onchange = () => { if (f.files[0]) setTimeout(() => form.submit(), 200); };</script>`);
    const tab = await open({ routes: { [HERE]: (req) => { if (req.method() === 'POST') sent++; return { type: 'text/html; charset=utf-8', body: html }; } } });
    await tab.chrome.background((id) => triggerFill(id), tab.tabId);
    for (const end = Date.now() + 25000; Date.now() < end && (sent < 2 || Date.now() < end - 14000);) await sleep(500);
    await tab.waitForEngine();
    await tab.settle();
    assert.equal(sent, 2);
    const u = await resumeOf(tab);
    assert.equal(u.done, false, JSON.stringify(u));
    assert.equal(u.pending, true, 'it waits for the applicant');
  },
  async 'taken out with the button of the page: the assistant says so, and asks before the form goes out'(open) {
    const tab = await open({ html: page(`<div class="field"><label for="f">Resume/CV *</label> <input id="f" type="file"><div id="list"></div></div>
      <script>window.files = []; const draw = () => { list.innerHTML = files.map((n) => '<span>' + n + '</span> <button type="button" aria-label="Remove file">✕</button>').join(''); list.querySelector('button')?.addEventListener('click', () => { files = []; draw(); }); };
        f.onchange = () => { if (!f.files[0]) return; files = [f.files[0].name]; f.value = ''; draw(); }; form.onsubmit = (e) => { e.preventDefault(); window.sent = (window.sent ?? 0) + 1; };</script>`) });
    const a = assistant(tab);
    await tab.fill();
    assert.equal((await resumeOf(tab)).done, true);
    await a.open();
    await tab.page.click('#list button');
    const p = await a.until((x) => !/✓/.test(x.uploads[0]?.says ?? '✓'));
    assert.doesNotMatch(p.uploads[0].says, /✓/);
    await tab.page.click('#form > button');
    const q = await a.until((x) => x.submit);
    assert.match(q.submit?.items.join() ?? '', /Resume/, 'held back');
    assert.equal(await tab.page.evaluate(() => window.sent ?? 0), 0);
  },
  async 'refused in a corner of the page: not called attached'(open) {
    const tab = await open({ html: page(`${BOX.replace(' required', '')}<script>f.onchange = () => { if (!f.files[0]) return; f.value = ''; setTimeout(() => { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'alert'); t.style = 'position:fixed;right:8px;bottom:8px'; t.textContent = 'File is too large. The maximum size is 100 KB.'; document.body.append(t); }, 900); };</script>`) });
    await tab.fill();
    await sleep(3500);
    const u = await resumeOf(tab);
    assert.equal(u.done, false, JSON.stringify(u));
    assert.match(u.problem, /too large/);
  },
  async 'required and empty, with "PDF or .docx" in the hint: it is missing'(open) {
    const tab = await open({ html: page(`<div class="field"><label for="f">Resume/CV *</label> <input id="f" type="file"><small>Accepted: .pdf, .docx, resume.txt (max 5 MB)</small></div>`), settings: { resumeMode: 'manual' } }), a = assistant(tab);
    await tab.fill();
    assert.equal((await resumeOf(tab)).done, false);
    await tab.page.evaluate(() => { form.onsubmit = (e) => { e.preventDefault(); window.sent = 1; }; });
    await tab.page.click('#form > button');
    assert.match((await a.until((x) => x.submit))?.submit?.items.join() ?? '', /Resume/, 'held back');
    assert.equal(await tab.page.evaluate(() => window.sent ?? 0), 0);
  },
  async 'left to the applicant at first, then "attach my saved resume" in the settings: Autofill attaches it when it is pressed again'(open) {
    for (const resumeMode of ['manual', 'ask']) {
      const tab = await open({ html: page(BOX), settings: { resumeMode } });
      await tab.fill();
      assert.equal(await attached(tab), '', resumeMode);
      await tab.chrome.background(() => FOR_SCREENS['hasanify:changeSettings']({ patch: { resumeMode: 'auto' } }));
      await tab.fill();
      assert.equal(await attached(tab), RESUME, `${resumeMode} ${JSON.stringify(await resumeOf(tab))}`);
      if (resumeMode === 'manual') await tab.close();
    }
  },
  async 'the page names the file only while it uploads it: attached all the same'(open) {
    const tab = await open({ html: page(`<div class="field"><label for="f">Resume/CV *</label> <input id="f" type="file" style="position:absolute;opacity:0;width:1px;height:1px"><button type="button" onclick="f.click()">Choose a file</button><p id="st">No file yet</p></div>
      <script>f.onchange = () => { if (!f.files[0]) return; window.times = (window.times ?? 0) + 1; st.textContent = 'Uploading ' + f.files[0].name + ' …'; f.value = ''; setTimeout(() => { st.textContent = '✓ Resume uploaded'; }, 2500); };</script>`) });
    await tab.fill();
    await sleep(2500);
    await tab.page.click('h1');
    await sleep(1500);
    await tab.fill();
    assert.equal(await tab.page.evaluate(() => window.times), 1, 'sent once');
    const u = await resumeOf(tab);
    assert.equal(u.done, true, JSON.stringify(u));
  },
  async 'Dropzone, two areas: after every file there is a new box at the end of the page, and each place stays what it was'(open) {
    const area = (id, label) => `<div class="field"><label>${label}</label><div class="dropzone" id="${id}"><div class="dz-message"><button type="button">Drop files here or click to upload</button></div></div></div>`;
    const tab = await open({ html: page(`${area('one', 'Resume *')}${area('two', 'Cover letter')}
      <script>window.got = []; const make = (id) => { const f = document.createElement('input'); f.type = 'file'; f.className = 'dz-hidden-input'; f.tabIndex = -1; f.style.cssText = 'visibility:hidden;position:absolute;top:0;left:0;height:0;width:0'; document.body.append(f);
        f.onchange = () => { const { name } = f.files[0]; got.push(id + ' ' + name); document.getElementById(id).insertAdjacentHTML('beforeend', '<div class="dz-preview"><div class="dz-filename"><span>' + name + '</span></div></div>'); f.remove(); make(id); }; }; make('one'); make('two');</script>`) });
    await tab.fill();
    assert.deepEqual(await tab.page.evaluate(() => window.got), [`one ${RESUME}`]);
    await tab.fill();
    assert.deepEqual(await tab.page.evaluate(() => window.got), [`one ${RESUME}`], 'sent once, and nothing to the other place');
    const { uploads } = await tab.summary();
    assert.deepEqual(uploads.map((u) => [u.kind, u.done]).sort(), [['coverLetter', false], ['resume', true]], JSON.stringify(uploads));
  },
  async 'a place that fills in the form from a resume is used once: when the page comes again it is left to the applicant'(open) {
    const tab = await open({ html: page('<section><h3>Autofill from resume</h3><p>Upload your resume here to autofill key application fields.</p><input id="f" type="file" hidden><button type="button">Upload file</button></section>') });
    await tab.fill();
    assert.equal(await attached(tab), RESUME);
    await sleep(400);
    await tab.page.reload({ waitUntil: 'load' });
    await tab.waitForEngine();
    await tab.fill();
    assert.equal(await attached(tab), '');
    assert.equal((await tab.answers()).n, 'Jordan', 'the rest of the form');
  },
  async 'a file the site has kept from earlier stays'(open) {
    const tab = await open({ html: page('<div class="field"><label for="f">Resume/CV *</label><p>Jordan_for_Acme_2026.pdf <button type="button">Remove</button></p> <input id="f" type="file"></div>') });
    await tab.fill();
    assert.equal(await attached(tab), '');
    const u = await resumeOf(tab);
    assert.deepEqual([u.done, u.fileName], [true, 'Jordan_for_Acme_2026.pdf']);
  },
};

lanes('uploads', [...Object.entries(LATER).map(([name, run]) => ({
  name,
  async run(chrome) {
    let tab;
    try { await run(async (o) => (tab = await chrome.open({ url: HERE, ...o }))); } finally { await tab?.close(); }
  },
})), ...UPLOADS.map((row) => ({
  name: row.name,
  async run(chrome) {
    const script = `<script>const $ = (q) => document.querySelector(q), ask = (ms) => new Promise((r) => setTimeout(r, ms)); (() => { ${row.js ?? ''} })()</script>`;
    const tab = await chrome.open({ url: 'https://careers.example.com/jobs/7/apply', html: `<!doctype html><title>Apply for Data Analyst</title><body><form onsubmit="return false">${row.html}<button>Submit application</button></form>${script}</body>`, settings: row.settings });
    try {
      let chooser = 0;
      tab.page.on('filechooser', () => { chooser++; });
      await tab.fill();
      if (row.wait) await sleep(row.wait);
      const { uploads, todo } = await tab.summary(), resume = uploads.find((u) => u.kind === 'resume'), say = JSON.stringify(uploads);
      assert.equal(await tab.page.evaluate(row.state) ?? '', row.want ?? RESUME, `what the page got; the assistant says ${say}`);
      if (row.uploads != null) assert.equal(uploads.length, row.uploads, say);
      for (const [i, want] of (row.listed ?? []).entries()) for (const [k, v] of Object.entries(want)) assert.equal(uploads[i]?.[k], v, `${k}: ${say}`);
      if (row.todo != null) assert.equal(todo, row.todo, `questions that need the applicant; ${say}`);
      for (const [k, v] of Object.entries(row.upload ?? {})) assert.equal(resume?.[k] ?? '', v, `${k}: ${say}`);
      if (!row.alone) assert.equal((await tab.answers()).firstName ?? (await tab.answers()).n, 'Jordan', 'the rest of the form');
    } finally { await tab.close(); }
  },
}))]);
