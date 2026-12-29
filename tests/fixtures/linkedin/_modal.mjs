/**
 * LinkedIn Easy Apply, the older dialog (an Ember app; classes "artdeco-…", "fb-dash-…").
 *
 * LinkedIn needs an account and refused the visit, so nothing here was seen live.
 *  From public code, bug reports and one project's notes on the measured markup (shbernal/linkedin-mcp-server,
 *  docs/easy-apply-markup.md): the element tree of the dialog and of its text, select, radio and city questions, the résumé
 *  cards, the buttons and their names, the list of country codes and its order (the account's own country first, then
 *  A to Z), labels that hold their text twice, a city that only counts once it is picked from the list, Escape asking
 *  "Save this application?", and, for jobs whose button is a link, the dialog living in the open shadow root of #interop-outlet.
 *  From memory: which event each box listens to, the texts around the questions, the page behind the dialog (its search
 *  boxes are not marked as hidden here; nobody describes that), and that a scripted Escape counts like a real one.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { poll, sleep } from '../../harness/browser.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const YES_NO = ['Yes', 'No'];
/** Part of LinkedIn's list, in its order. The country of the account is pinned to the top. */
export const countryCodes = (own) => [own, 'Afghanistan (+93)', 'Aland Islands (+358)', 'Albania (+355)', 'Algeria (+213)', 'American Samoa (+1)', 'Andorra (+376)', 'Anguilla (+1)', 'Bahamas (+1)',
  'Canada (+1)', 'France (+33)', 'Germany (+49)', 'India (+91)', 'Mexico (+52)', 'Pakistan (+92)', 'Poland (+48)', 'Puerto Rico (+1)', 'United Kingdom (+44)', 'United States (+1)', 'Vietnam (+84)'];

const CSS = `body{font-family:sans-serif;margin:0}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.global-nav{display:flex;gap:12px;padding:8px;border-bottom:1px solid #ccc}
.artdeco-modal-overlay{position:fixed;inset:0;background:#0009;z-index:9}.artdeco-modal{position:absolute;inset:40px 300px;background:#fff;overflow:auto;padding:16px}.fb-dash-form-element{margin:18px 0}.artdeco-text-input--input,select{width:100%;padding:6px;box-sizing:border-box}
.fb-form-element__checkbox,.jobs-document-upload-redesign-card__toggle-input{position:absolute;opacity:0}.t-14{display:inline-block;padding:4px 0 4px 22px;border-left:14px solid #ccd;cursor:pointer}input:checked+label{border-color:#0a66c2}.jobs-document-upload__input{display:none}
.basic-typeahead__triggered-content{border:1px solid #999;background:#fff}[role=option]{padding:8px;cursor:pointer}.msg-overlay{position:fixed;right:8px;bottom:0;width:260px;border:1px solid #ccc;background:#fff}.msg-form__contenteditable{min-height:40px}`;

/**
 * steps: [{ title, items: [{ key, t: select|text|radio|city|resume, q, req, options, value, numeric, kind }] }], a review step is added.
 * places: what the city box can suggest; slow: how long LinkedIn takes to answer (ms).
 */
export const easyApply = ({ company, job, steps, places = [], slow = 250, shadow = false }) => htmlPage(`<div class="application-outlet"><header id="global-nav" class="global-nav"><a href="#">Home</a>
${shadow ? '<div><input type="text" data-key="navSearch" placeholder="I’m looking for…" autocomplete="off"></div>' : `<div class="jobs-search-box"><div class="jobs-search-box__container"><div class="jobs-search-box__inner"><div class="relative"><label for="jobs-search-box-keyword-id-ember31" class="visually-hidden">Search by title, skill, or company</label>
  <input id="jobs-search-box-keyword-id-ember31" data-key="navSearch" class="jobs-search-box__text-input" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-label="Search by title, skill, or company" role="combobox" type="text"></div>
  <div class="relative"><label for="jobs-search-box-location-id-ember31" class="visually-hidden">City, state, or zip code</label><input id="jobs-search-box-location-id-ember31" data-key="navLocation" class="jobs-search-box__text-input" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-label="City, state, or zip code" role="combobox" type="text">
  <input disabled class="jobs-search-box__text-input visually-hidden" aria-label="City, state, or zip code" type="text"></div><button type="button" class="jobs-search-box__submit-button">Search</button></div></div></div>`}</header>
<main><div class="job-details-jobs-unified-top-card__container--two-pane"><div>${company}</div><h1 class="t-24">${job}</h1><div>Austin, TX (Hybrid)</div>
  <button type="button" class="jobs-apply-button artdeco-button" aria-label="Easy Apply to ${job} at ${company}" data-job-id="4012345678"><span class="artdeco-button__text">Easy Apply</span></button></div></main>
<aside class="msg-overlay"><header>Messaging</header><input type="text" data-key="messageSearch" placeholder="Search messages" aria-label="Search messages"><div class="msg-form__contenteditable" data-key="message" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Write a message…"></div></aside></div>
${shadow ? '<div id="interop-outlet"></div>' : '<div id="artdeco-modal-outlet"></div>'}<script>(${site})(${JSON.stringify({ company, steps, places, slow, shadow, css: CSS })})</script>`, { title: `(1) ${job} | ${company} | LinkedIn`, head: `<style>${CSS}</style>` });

/** Runs in the page. */
function site(cfg) {
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const outlet = document.querySelector('#interop-outlet, #artdeco-modal-outlet');
  const root = cfg.shadow ? outlet.attachShadow({ mode: 'open' }) : outlet;
  const saved = {}; // what LinkedIn has registered
  let at = -1, uploads = 0, follow = true, popup = false, cards = [];
  for (const s of cfg.steps) for (const q of s.items) { if (q.t === 'resume') { cards = [...q.saved]; saved.resume = cards[0]; } else saved[q.key] = q.value ?? ''; }
  window.__step = () => at;
  window.__answers = () => {
    const out = { ...saved, resumeUploads: uploads, follow, popup: popup ? 'Save this application?' : '' };
    for (const el of document.querySelectorAll('[data-key]')) out[el.dataset.key] = el.value ?? el.textContent;
    return out;
  };

  const twice = (t) => `<span aria-hidden="true"><!---->${t}<!----></span><span class="visually-hidden"><!---->${t}<!----></span>`;
  const urn = (q, tail) => `formElement-urn-li-jobs-applyformcommon-easyApplyFormElement-4012345678-${q.id}-${tail}`;
  const title = (q) => `fb-dash-form-element__label${q.req ? ' fb-dash-form-element__label-title--is-required' : ''}`;
  const cardList = () => cards.map((c, i) => `<div class="jobs-document-upload-redesign-card__container${saved.resume === c ? ' jobs-document-upload-redesign-card__container--selected' : ''}"><input type="radio" id="jobsDocumentCardToggle-${i}" name="resume" class="jobs-document-upload-redesign-card__toggle-input" value="${c}"${saved.resume === c ? ' checked' : ''}>
    <label for="jobsDocumentCardToggle-${i}" class="t-14"><span class="visually-hidden">${saved.resume === c ? 'Deselect' : 'Select'} resume </span><h3 class="jobs-document-upload-redesign-card__file-name">${c}</h3></label></div>`).join('');
  const HTML = {
    select: (q, id = `text-entity-list-form-component-${urn(q, 'multipleChoice')}`) => `<div data-test-text-entity-list-form-component><label for="${id}" class="${title(q)}" data-test-text-entity-list-form-title>${twice(q.q)}</label>
      <select id="${id}" aria-describedby="${id}-error" ${q.req ? 'aria-required="true" required' : ''} data-test-text-entity-list-form-select><option value="Select an option">Select an option</option>${q.options.map((o) => `<option value="${o}"${saved[q.key] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></div>`,
    text: (q, id = `single-line-text-form-component-${urn(q, q.tail ?? 'numeric')}`) => `<div class="artdeco-text-input artdeco-text-input--type-text"><div class="artdeco-text-input--container ember-view"><label for="${id}" class="artdeco-text-input--label">${q.q}</label>
      <input class="artdeco-text-input--input" id="${id}" ${q.req ? 'required ' : ''}aria-describedby="${id}-error" dir="auto" type="text" value="${saved[q.key]}"></div></div>`,
    radio: (q, id = `radio-button-form-component-${urn(q, 'multipleChoice')}`, name = `urn:li:fsd_formElement:urn:li:jobs_applyformcommon_easyApplyFormElement:(4012345678,${q.id},multipleChoice)`) => `<fieldset id="${id}" data-test-form-builder-radio-button-form-component="true" aria-describedby="${id}-error"><legend><span class="${title(q)}" data-test-form-builder-radio-button-form-component__title>${twice(q.q)}</span>${q.req ? '<span class="visually-hidden">Required</span>' : ''}</legend>
      ${q.options.map((o, i) => `<div class="fb-text-selectable__option display-flex" data-test-text-selectable-option="${i}"><input id="${name}-${i}" class="fb-form-element__checkbox" type="radio" name="${name}" value="${o}" data-test-text-selectable-option__input="${o}"${saved[q.key] === o ? ' checked' : ''}><label for="${name}-${i}" class="t-14" data-test-text-selectable-option__label="${o}">${o}</label></div>`).join('')}</fieldset>`,
    city: (q, id = `single-typeahead-entity-form-component-${urn(q, 'location-GEO-LOCATION')}`) => `<div data-test-single-typeahead-entity-form-component><label for="${id}" class="${title(q)}">${twice(q.q)}</label><div id="${id}-ta" class="search-basic-typeahead search-vertical-typeahead ember-view">
      <input id="${id}" class="basic-input " dir="auto" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-activedescendant="" ${q.req ? 'required ' : ''}value="${saved[q.key]}"></div></div>`,
    resume: () => `<div><p>Be sure to include an updated resume</p><div class="cards">${cardList()}</div><div class="js-jobs-document-upload__container"><label for="jobs-document-upload-file-input-upload-resume" class="jobs-document-upload__upload-button artdeco-button" role="button" tabindex="0"><span>Upload resume</span></label>
      <input type="file" name="file" id="jobs-document-upload-file-input-upload-resume" class="jobs-document-upload__input" accept="application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf"><p>DOC, DOCX, PDF (5 MB)</p></div></div>`,
  };

  /** A box that only counts once a suggestion is picked. The list is a sibling of the box and exists only while it is open. */
  function typeahead(input, done) {
    let timer, asked = 0, list = null;
    const close = () => { asked++; list?.remove(); list = null; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-owns'); input.removeAttribute('aria-controls'); };
    input.addEventListener('input', () => {
      done('');
      close();
      clearTimeout(timer);
      const mine = asked, text = input.value.trim().toLowerCase();
      if (!text) return;
      timer = setTimeout(async () => {
        await pause(cfg.slow);
        const hits = cfg.places.filter((p) => p.toLowerCase().includes(text));
        if (mine !== asked || !hits.length) return;
        list = document.createElement('div');
        Object.assign(list, { id: `triggered-expanded-ember${400 + asked}`, className: 'basic-typeahead__triggered-content', innerHTML: hits.map((h, i) => `<div class="basic-typeahead__selectable ember-view" role="option" aria-selected="false" id="basic-result-${i}">\n        <span class="search-typeahead-v2__hit-text t-14 t-black">\n          ${h}\n        </span>\n      </div>`).join('') });
        list.setAttribute('role', 'listbox');
        list.addEventListener('mousedown', (e) => e.preventDefault());
        list.addEventListener('click', (e) => { const o = e.target.closest('[role=option]'); if (o) { input.value = o.textContent.trim(); done(input.value); close(); } });
        input.after(list);
        input.setAttribute('aria-expanded', 'true');
        input.setAttribute('aria-owns', list.id);
        input.setAttribute('aria-controls', list.id);
      }, 100);
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && list) { e.stopPropagation(); close(); } });
    input.addEventListener('blur', () => setTimeout(() => list && close(), 200));
  }
  const nav = document.querySelector('[data-key=navLocation]');
  if (nav) typeahead(nav, () => {});

  const WIRE = {
    select: (box, q) => box.querySelector('select').addEventListener('change', (e) => { saved[q.key] = e.target.selectedIndex ? e.target.value : ''; }),
    text: (box, q) => box.querySelector('input').addEventListener('input', (e) => { saved[q.key] = e.target.value; }),
    radio: (box, q) => box.addEventListener('change', (e) => { saved[q.key] = e.target.value; }),
    city: (box, q) => typeahead(box.querySelector('input'), (v) => { saved[q.key] = v; }),
    resume(box) {
      box.addEventListener('change', async (e) => {
        if (e.target.type === 'radio') { saved.resume = e.target.value; return; }
        const file = e.target.files[0];
        if (!file) return;
        uploads++;
        await pause(300);
        cards = [file.name, ...cards.filter((c) => c !== file.name)];
        saved.resume = file.name;
        e.target.value = '';
        box.querySelector('.cards').innerHTML = cardList();
      });
    },
  };

  /** Every step is drawn anew: the boxes of the step before are gone. */
  function draw() {
    const step = cfg.steps[at], last = at === cfg.steps.length;
    const forward = last ? ['Submit application', 'Submit application', 'data-live-test-easy-apply-submit-button'] : at === cfg.steps.length - 1 ? ['Review your application', 'Review', 'data-live-test-easy-apply-review-button'] : ['Continue to next step', 'Next', 'data-easy-apply-next-button'];
    root.innerHTML = `${cfg.shadow ? `<style>${cfg.css}</style>` : ''}<div data-test-modal-container data-test-modal-id="easy-apply-modal" class="artdeco-modal-overlay"><div data-test-modal role="dialog" tabindex="-1" class="artdeco-modal artdeco-modal--layer-default jobs-easy-apply-modal" aria-labelledby="jobs-apply-header">
      <button type="button" aria-label="Dismiss" class="artdeco-modal__dismiss artdeco-button" data-test-modal-close-btn>x</button><div class="artdeco-modal__header"><h2 id="jobs-apply-header">Apply to ${cfg.company}</h2></div>
      <div class="jobs-easy-apply-content"><progress max="100" value="${Math.round((at / cfg.steps.length) * 100)}" aria-valuenow="${Math.round((at / cfg.steps.length) * 100)}"></progress><form><div class="ph5">${last
        ? `<h3 class="t-18">Review your application</h3><p>The employer will also receive a copy of your profile.</p><div class="job-details-easy-apply-footer__section"><input type="checkbox" id="follow-company-checkbox" class="ember-checkbox"${follow ? ' checked' : ''}><label for="follow-company-checkbox" class="t-14">Follow ${cfg.company} to stay up to date with their page.</label></div>`
        : `<h3 class="t-16 t-bold">${step.title}</h3>${step.items.map((q) => `<div class="fb-dash-form-element jobs-easy-apply-form-element" data-test-form-element data-item="${q.key}">${HTML[q.t](q)}<div class="err" role="alert"></div></div>`).join('')}`}</div>
      <footer>${at ? '<button type="button" aria-label="Back to previous step" class="artdeco-button">Back</button>' : ''}<button type="button" aria-label="${forward[0]}" class="artdeco-button artdeco-button--primary" ${forward[2]}><span class="artdeco-button__text">${forward[1]}</span></button></footer></form></div></div></div>`;
    for (const q of step?.items ?? []) WIRE[q.t](root.querySelector(`[data-item="${q.key}"]`), q);
    root.querySelector('#follow-company-checkbox')?.addEventListener('change', (e) => { follow = e.target.checked; });
    root.querySelector('[data-test-modal-close-btn]').onclick = giveUp;
    const back = root.querySelector('[aria-label="Back to previous step"]');
    if (back) back.onclick = () => { at--; draw(); };
    root.querySelector('.artdeco-button--primary').onclick = async () => {
      if (last) { window.__submitted = (window.__submitted ?? 0) + 1; return; }
      const open = step.items.filter((q) => q.req && !String(saved[q.key] ?? '').trim());
      for (const q of step.items) root.querySelector(`[data-item="${q.key}"] .err`).innerHTML = open.includes(q) ? '<span class="artdeco-inline-feedback__message">Please enter a valid answer</span>' : '';
      if (open.length) return;
      await pause(250);
      at++;
      draw();
    };
  }
  function giveUp() {
    popup = true;
    const box = root.appendChild(document.createElement('div'));
    box.className = 'artdeco-modal-overlay';
    box.innerHTML = '<div role="alertdialog" class="artdeco-modal artdeco-modal--layer-confirmation" aria-labelledby="save-q"><button type="button" aria-label="Dismiss" class="artdeco-modal__dismiss" id="popup-dismiss">x</button><h2 id="save-q">Save this application?</h2><p>Save to return to this application later.</p><button type="button" class="artdeco-button">Discard</button><button type="button" class="artdeco-button">Save</button></div>';
    box.querySelector('#popup-dismiss').onclick = () => { popup = false; box.remove(); };
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at >= 0 && !popup) giveUp(); });
  document.querySelector('.jobs-apply-button').onclick = async () => { await pause(200); at = 0; draw(); };
}

/** Open the application, the way the applicant does. */
export async function open(page) {
  await page.click('.jobs-apply-button');
  if (!await poll(() => page.evaluate(() => window.__step() === 0), 3000)) throw new Error('the Easy Apply dialog did not open');
}

/** Answer one question with real mouse and keyboard. */
export async function byHand(page, q, want) {
  const box = await page.waitForSelector(`pierce/[data-item="${q.key}"]`);
  if (q.t === 'radio') await (await box.$(`label[data-test-text-selectable-option__label="${want}"]`)).click();
  else if (q.t === 'select') { await (await box.$('select')).focus(); await page.keyboard.type(want); } else {
    await (await box.$('input')).click();
    await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
    await page.keyboard.type(q.t === 'city' ? want.split(',')[0] : want);
    if (q.t !== 'city') return;
    const hit = await poll(async () => { for (const o of await box.$$('[role=option]')) if (await o.evaluate((e) => e.textContent.trim()) === want) return o; return null; }, 8000);
    if (!hit) throw new Error(`"${want}" was never suggested`);
    await hit.click();
  }
}

/** Press Next (or Review) and wait for the next step. */
export async function next(page) {
  const at = await page.evaluate(() => window.__step());
  await (await page.waitForSelector('pierce/.artdeco-button--primary')).click();
  if (!await poll(() => page.evaluate((n) => window.__step() > n, at), 3000)) throw new Error('the dialog refused to go on: a required question is still open');
  await sleep(150);
}

/** The extension fills, the applicant corrects what is missing or wrong and presses Next, until the review. */
export async function walk(tab, { check, problems }, steps, { expect, blank = [], hand }) {
  for (const [i, step] of steps.entries()) {
    const keys = step.items.map((q) => q.key), want = Object.fromEntries(Object.entries(expect).filter(([k]) => keys.includes(k)));
    const right = (k, a) => (want[k] instanceof RegExp ? want[k].test(a[k] ?? '') : k in want ? String(a[k] ?? '') === String(want[k]) : false);
    await poll(async () => { const a = await tab.answers(); return keys.filter((k) => k in want).every((k) => right(k, a)); }, i ? 7000 : 300);
    await sleep(1200);
    await tab.settle();
    await check({ expect: want, blank: blank.filter((k) => keys.includes(k)) }, `step ${i + 1}: ${step.title}`);
    const have = await tab.answers();
    if (have.popup) { problems.push(`popup: [step ${i + 1}: ${step.title}] LinkedIn now asks "${have.popup}" on top of the form`); await (await tab.page.$('pierce/#popup-dismiss')).click(); }
    for (const q of step.items) if (q.key in hand && !right(q.key, have)) await byHand(tab.page, q, hand[q.key]);
    await next(tab.page);
  }
  await sleep(3000); // time to do something wrong on the review page
  await tab.settle();
}
export { RESUME };
