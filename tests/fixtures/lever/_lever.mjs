/**
 * Building blocks of a Lever application page (jobs.lever.co/<company>/<id>/apply).
 *
 * Nesting, classes, names, ids and data-qa follow public Lever pages (December 2026). BEHAVIOUR re-implements,
 * event by event, what Lever's own public scripts do: parseResume, retrieveLocations, requiredCheckboxGroups and
 * application. Company, job, card ids and the wording of the questions are invented.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const url = 'https://jobs.lever.co/brightharbor/5b1f0c52-6a0e-4c1d-9b0a-7f3f5c1d2e11/apply';

const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const star = (required) => (required ? '<span class="required">✱</span>' : '');
const section = (title, inner, attrs = '') => `<div class="section page-centered application-form"${attrs}><h4>${title}</h4>${inner}</div>`;

/** Name, links…: <li><label><div label><div field><input></label></li> */
export const text = (label, name, { required = false, type = 'text', attrs = '' } = {}) =>
  `<li class="application-question"><label><div class="application-label">${label}${star(required)}</div><div class="application-field"><input type="${type}" name="${name}"${attrs}${required ? ' required' : ''}></div></label></li>`;

export const RESUME_FIELD = `<li class="application-question resume"><label><div class="application-label">Resume/CV ${star(true)}</div><div class="application-field">
  <a href="#" class="postings-btn template-btn-utility visible-resume-upload"><span class="filename"></span><span class="default-label">ATTACH RESUME/CV</span><input class="application-file-input invisible-resume-upload" data-qa="input-resume" id="resume-upload-input" name="resume" tabindex="-1" type="file"></a>
  <span class="resume-upload-failure"><div class="resume-upload-label">Couldn't auto-read resume.</div></span><span class="resume-upload-working"><div class="loading-indicator"></div><div class="resume-upload-label">Analyzing resume...</div></span><span class="resume-upload-success"><div class="resume-upload-label">Success!</div></span>
</div></label><span class="resume-upload-oversize"><p class="error-message">File exceeds the maximum upload size of <b>100MB</b>. Please try a smaller size.</p></span></li>`;

export const LOCATION_FIELD = `<li class="application-question" data-qa="structured-contact-location-question"><label><div class="application-label">Current location </div><div class="application-field"><input class="location-input" data-qa="location-input" id="location-input" type="text" maxlength="100" name="location"><input id="selected-location" type="hidden" name="selectedLocation"><div class="momentum-body flex flex-column items-start width-full height-auto bg-gray-800 text-gray-200 rounded dropdown-container"><div class="dropdown-results width-full cursor-pointer"></div><div class="dropdown-no-results width-full break-word py1 px2 pointer-events-none">No location found. Try entering a different location</div><div class="dropdown-loading-results width-full break-word height-full py1 px2 pointer-events-none"><div class="theme-inverse items-center"><span>Loading</span></div></div></div></div></label></li>`;

const pronoun = (v) => `<li class="column"><label><input type="checkbox" name="pronouns" value="${v}" class="standardPronounsOption"><span class="application-answer-alternative">${v}</span></label></li>`;
export const PRONOUNS = `<li class="application-question"><div class="application-label multiple-select">Pronouns</div><div class="application-field"><ul data-qa="candidatePronounsCheckboxes" id="candidatePronounsCheckboxes"><div class="column-wrapper">
  ${[['He/him', 'She/her', 'They/them'], ['Xe/xem', 'Ze/hir', 'Ey/em'], ['Hir/hir', 'Fae/faer', 'Hu/hu']].map((row) => `<div class="table-row">${row.map(pronoun).join('')}</div>`).join('')}</div><hr>
  <li><label><input type="checkbox" name="pronouns" value="Use name only" id="useNameOnlyPronounsOption"><span class="application-answer-alternative">Use name only</span></label></li><hr>
  <li><label><input type="checkbox" value="Custom" id="customPronounsOption"><span class="application-answer-alternative">Custom</span></label><input class="card-field-input" style="display:none;" id="customPronounsTextField" type="text" maxlength="40" placeholder="Write here..." name="pronouns"></li>
  <p class="description">Let the employer know what pronouns you use so that they can address you correctly.</p></ul></div></li>`;

/** Resume, name, email, phone, location, company and the links: on every Lever form. */
export const STANDARD = section('Submit your application', `<ul>${RESUME_FIELD}${text('Full name', 'name', { required: true, attrs: ' data-qa="name-input"' })}${PRONOUNS}${text('Email', 'email', { required: true, type: 'email', attrs: ' data-qa="email-input"' })}${text('Phone ', 'phone', { required: true, attrs: ' data-qa="phone-input"' })}${LOCATION_FIELD}${text('Current company ', 'org', { attrs: ' data-qa="org-input"' })}</ul>`)
  + section('Links', `<ul>${text('LinkedIn URL', 'urls[LinkedIn]')}${text('Twitter URL', 'urls[Twitter]')}${text('GitHub URL', 'urls[GitHub]')}${text('Portfolio URL', 'urls[Portfolio]')}${text('Other website', 'urls[Other]')}</ul>`);

/** A short form for pages about one card: just what every candidate must give. */
export const SHORT = section('Submit your application', `<ul>${text('Full name', 'name', { required: true })}${text('Email', 'email', { required: true, type: 'email' })}</ul>`);

const names = new Map(); // real field name → the short key used in `expect`
/**
 * A card of custom questions. `n` = two hex digits, different for every card in this folder (it makes the card's id).
 * Each question: [key, kind, wording, options, { required, note }]
 * kind = text | textarea | dropdown | multiple-choice (radio) | multiple-select (checkboxes)
 */
export function card(title, n, questions, { survey = false, intro = '' } = {}) {
  const id = `${n.repeat(4)}-4c1a-4b7e-9d2f-${n.repeat(6)}`;
  const base = survey ? `surveysResponses[${id}]` : `cards[${id}]`;
  const template = { text: title, instructions: '', type: 'posting', fields: questions.map(([, type, q, options = []]) => ({ type, text: q, options: options.map((o) => ({ text: o })) })) };
  const items = questions.map(([key, kind, wording, options = [], { required = true, note = '' } = {}], i) => {
    const name = survey ? `${base}[responses][field${i}]` : `${base}[field${i}]`;
    names.set(name, key);
    const r = required ? ' required' : '';
    const choice = (type) => `<ul data-qa="${type === 'radio' ? 'multiple-choice' : 'checkboxes'}">${options.map((o) => `<li><label><input type="${type}" name="${name}" value="${esc(o)}"${type === 'radio' ? r : ''}><span class="application-answer-alternative">${esc(o)}</span></label></li>`).join('')}</ul>`;
    const control = {
      text: () => `<input class="card-field-input" type="text" placeholder="Type your response" value="" name="${name}"${r}>`,
      textarea: () => `<textarea class="card-field-input" name="${name}"${r}></textarea>`,
      dropdown: () => `<div class="application-dropdown"><select name="${name}"${r}><option value="">Select...</option>${options.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select></div>`,
      'multiple-choice': () => choice('radio'), 'multiple-select': () => choice('checkbox'),
    }[kind]();
    return `<li class="application-question${survey ? '' : ' custom-question'}">${survey ? '' : '<div>'}<div class="application-label full-width ${kind}"><div class="text">${esc(wording)}${star(required)}</div>${note ? `<p class="description">${note}</p>` : ''}</div><div class="application-field full-width${required ? ' required-field' : ''}">${control}</div>${survey ? '' : '</div>'}</li>`;
  }).join('');
  return `<div class="section page-centered application-form" data-qa="additional-cards">${survey ? '<hr>' : ''}<h4 data-qa="card-name">${title}</h4>${intro ? `<p>${intro}</p>` : ''}<input type="hidden" value="${esc(JSON.stringify(template))}" name="${base}[baseTemplate]"><ul>${items}</ul></div>`;
}

export const ADDITIONAL = '<div class="section page-centered application-form"><label for="additional-information"><h4>Additional information</h4></label><div class="application-additional"><textarea placeholder="Add a cover letter or anything else you want to share." name="comments" id="additional-information"></textarea></div></div>';
export const CONSENT = '<div class="section page-centered application-form" data-qa="consent-section"><hr><ul><li class="application-question"><div class="application-field full-width"><ul><li><label><input type="hidden" name="consent[marketing]" value="0"><input type="checkbox" name="consent[marketing]" value="1"><p class="application-answer-alternative">Yes, Bright Harbor can contact me about future job opportunities for up to 2 years<br><a href="#" class="link" data-qa="privacy-link"><small>Privacy policy</small></a></p></label></li></ul></div></li></ul></div>';

const eeoSelect = (label, name, options, attrs = '') => `<div class="application-question"><label><div class="application-label">${label}</div><div class="application-field"><div class="application-dropdown"><select ${attrs}name="${name}"><option value="">Select ...</option>${options.map((o) => `<option value="${o}">${o}</option>`).join('')}</select></div></div></label></div>`;
const RACES = ['Hispanic or Latino', 'White (Not Hispanic or Latino)', 'Black or African American (Not Hispanic or Latino)', 'Native Hawaiian or Other Pacific Islander (Not Hispanic or Latino)', 'Asian (Not Hispanic or Latino)', 'American Indian or Alaska Native (Not Hispanic or Latino)', 'Two or More Races (Not Hispanic or Latino)', 'Decline to self-identify'];
const eeoSection = (title, inner) => `<div class="section eeo-section page-centered application-form" data-qa="eeo-section"><hr><h4>${title} <span class="eeo-light-text">(Completion is voluntary and will not subject you to adverse treatment)</span></h4>${inner}</div>`;
/** Lever's built-in U.S. survey, as most companies show it. */
export const EEO = eeoSection('U.S. Equal Employment Opportunity information', `<p>Our company values diversity.</p>${eeoSelect('Gender', 'eeo[gender]', ['Male', 'Female', 'Decline to self-identify'])}${eeoSelect('Race', 'eeo[race]', RACES)}${eeoSelect('Veteran status', 'eeo[veteran]', ['I am a veteran', 'I am not a veteran', 'Decline to self-identify'])}`);
/** …and the longer version for federal contractors: its own veteran wording plus the signed disability form. */
export const EEO_CONTRACTOR = eeoSection('U.S. Equal Employment Opportunity information', `${eeoSelect('Gender', 'eeo[gender]', ['Male', 'Female', 'Decline to self-identify'])}${eeoSelect('Race', 'eeo[race]', RACES)}`)
  + eeoSection('Self-identification of veteran status', eeoSelect('Veteran status', 'eeo[veteran]', ['I identify as one or more of the classifications of protected veteran listed above', 'I am not a protected veteran', 'I decline to self-identify']))
  + eeoSection('Voluntary self-identification of disability', `${eeoSelect('Disability status', 'eeo[disability]', ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'], 'id="disabilitySelectElement" ')}
    <div id="disabilitySignatureSection"><div class="application-question"><label><div class="application-label">Name</div><div class="application-field"><input type="text" name="eeo[disabilitySignature]" placeholder="Enter your full name"></div></label></div><div class="application-question"><label><div class="application-label">Date</div><div class="application-field"><input type="text" name="eeo[disabilitySignatureDate]" placeholder="MM/DD/YYYY"></div></label></div><p>Note: Name and date are only required if you filled out Disability status.</p></div>`);

const CSS = `<style>body{font:14px sans-serif;margin:0 auto;width:760px}ul{list-style:none;padding:0}.application-question{margin:14px 0}.application-label{width:220px}.full-width{width:auto}.application-field{position:relative}
.dropdown-container{display:none;z-index:1;overflow-y:auto;position:absolute;max-height:200px;background:#333;color:#eee;flex-direction:column}.dropdown-no-results,.dropdown-loading-results{display:none}
.resume-upload-working,.resume-upload-success,.resume-upload-failure,.resume-upload-oversize,.filename{display:none}.visible-resume-upload{display:inline-block;position:relative;width:230px;height:40px;border:1px solid #ccc}
.invisible-resume-upload{position:absolute;top:0;left:0;opacity:0;cursor:pointer}.hidden{display:none}</style>`;

const BEHAVIOUR = String.raw`(() => {
  const one = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], byName = (n) => document.getElementsByName(n)[0];
  const show = (s, on, how = 'flex') => all(s).forEach((n) => { n.style.display = on ? how : 'none'; });

  // ---- resume: shows the file name, sends the file to be read, then fills every box the visitor has not TOUCHED.
  // "Touched" = the box saw a change or paste event and is not empty. Everything else is overwritten, or cleared.
  const cv = one('#resume-upload-input'), touched = new Map();
  for (const n of ['org', 'phone', 'name', 'email', 'location', 'urls[LinkedIn]', 'urls[Twitter]', 'urls[Quora]', 'urls[GitHub]', 'urls[Other]'])
    for (const t of ['change', 'paste']) byName(n)?.addEventListener(t, (e) => touched.set(e.target, true));
  const updateIfUntouched = (n, value) => { const el = byName(n); if (el && !(touched.get(el) && el.value)) { touched.set(el, false); el.value = value || ''; } };
  cv?.addEventListener('change', () => {
    const a = cv.parentElement, file = cv.files[0];
    a.classList.toggle('has-file', !!file); a.querySelector('.filename').textContent = file?.name ?? '';
    a.querySelector('.filename').style.display = file ? 'inline' : 'none'; a.querySelector('.default-label').style.display = file ? 'none' : 'inline';
    for (const s of ['failure', 'success', 'working', 'oversize']) show('.resume-upload-' + s, false);
    if (!file || !file.size) return;
    show('.resume-upload-working', true, 'inline-block');
    const body = new FormData(); body.append('resume', file, file.name); body.append('accountId', byName('accountId').value);
    const req = new XMLHttpRequest();
    req.onload = () => {
      show('.resume-upload-working', false);
      let p = null; try { p = req.status === 200 ? JSON.parse(req.response) : null; } catch { /* unreadable */ }
      if (!p) return show('.resume-upload-failure', true, 'inline-block');
      show('.resume-upload-success', true, 'inline-block');
      updateIfUntouched('org', p.position); updateIfUntouched('phone', p.phone); updateIfUntouched('name', p.name); updateIfUntouched('email', p.email);
      updateIfUntouched('location', p.location?.name); updateIfUntouched('selectedLocation', JSON.stringify(p.location));
      for (const site of ['LinkedIn', 'Twitter', 'Quora', 'GitHub', 'Other']) updateIfUntouched('urls[' + site + ']', p.links?.find((l) => l.domain.toLowerCase().includes(site.toLowerCase()))?.url);
      window.__parsed = true;
    };
    req.onerror = () => { show('.resume-upload-working', false); show('.resume-upload-failure', true, 'inline-block'); };
    req.open('POST', '/parseResume'); req.send(body);
  });

  // ---- location: keys start a delayed search, only a mousedown on a result counts, leaving the open list wipes the box.
  const loc = one('.location-input'); let found, timer;
  const empty = () => { if (loc) one('.dropdown-results').replaceChildren(); show('.dropdown-no-results', false); show('.dropdown-loading-results', false); found = undefined; };
  const search = () => {
    empty(); if (!loc.value) return;
    show('.dropdown-loading-results', true);
    const req = new XMLHttpRequest();
    req.onload = req.onerror = () => {
      show('.dropdown-no-results', false); show('.dropdown-loading-results', false);
      found = req.status === 200 ? JSON.parse(req.response) : undefined;
      found?.forEach((l, i) => one('.dropdown-results').insertAdjacentHTML('beforeend', '<div class="break-word dropdown-location width-full py1 px2" id="location-' + i + '">' + l.name + '</div>'));
      if (!found?.length) show('.dropdown-no-results', true);
    };
    req.open('GET', '/searchLocations?text=' + encodeURIComponent(loc.value)); req.send();
  };
  loc?.addEventListener('input', () => show('.dropdown-container', true));
  const pick = (option) => { show('.dropdown-container', false); loc.value = option.textContent; one('#selected-location').value = JSON.stringify(found[option.id.split('-')[1]]); empty(); };
  loc?.addEventListener('keydown', (e) => {
    if (/^Arrow(Left|Right)$/.test(e.key)) return;
    const list = all('.dropdown-location'), at = list.findIndex((o) => o.classList.contains('dropdown-location-active'));
    if (/^Arrow/.test(e.key)) { e.preventDefault(); list[at]?.classList.remove('dropdown-location-active'); list[(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + list.length) % list.length]?.classList.add('dropdown-location-active'); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (list[at]) pick(list[at]); return; }
    clearTimeout(timer); timer = setTimeout(search, 500);
  });
  loc?.addEventListener('blur', () => { if (getComputedStyle(one('.dropdown-container')).display === 'none') return; show('.dropdown-container', false); empty(); loc.value = ''; one('#selected-location').value = ''; });
  document.addEventListener('mousedown', (e) => { if (e.target.closest?.('.dropdown-location')) pick(e.target); });

  // ---- pronouns: the three kinds of answer exclude each other
  const std = all('.standardPronounsOption'), nameOnly = one('#useNameOnlyPronounsOption'), custom = one('#customPronounsOption'), customText = one('#customPronounsTextField');
  const noCustom = () => { custom.checked = false; customText.style.display = 'none'; customText.value = ''; };
  std.forEach((c) => c.addEventListener('change', () => { if (std.some((x) => x.checked)) { nameOnly.checked = false; noCustom(); } }));
  nameOnly?.addEventListener('change', () => { if (nameOnly.checked) { std.forEach((x) => { x.checked = false; }); noCustom(); } });
  custom?.addEventListener('change', () => { if (custom.checked) { nameOnly.checked = false; std.forEach((x) => { x.checked = false; }); customText.style.display = ''; } else noCustom(); });

  // ---- required checkbox groups: every box is required until one is ticked
  const syncGroup = (name) => { const g = all('.required-field [type=checkbox]').filter((c) => c.name === name); g.forEach((c) => { c.required = !g.some((x) => x.checked); }); };
  all('.required-field [type=checkbox]').forEach((c) => { syncGroup(c.name); c.addEventListener('change', () => syncGroup(c.name)); });

  // ---- disability form: name and date appear (slide open, 0.6 s) and become required once an answer is chosen
  const dis = one('#disabilitySelectElement'), sign = one('#disabilitySignatureSection');
  if (sign) sign.style.display = 'none';
  dis?.addEventListener('change', () => {
    const on = !!dis.value;
    if (on !== (sign.style.display !== 'none')) {
      sign.style.display = ''; sign.style.overflow = 'hidden';
      const h = sign.scrollHeight + 'px', a = sign.animate([{ height: on ? '1px' : h }, { height: on ? h : '1px' }], 600);
      a.onfinish = () => { sign.style.overflow = ''; if (!on) sign.style.display = 'none'; };
    }
    sign.querySelectorAll('input').forEach((i) => { i.required = on; });
  });

  one('#btn-submit').addEventListener('click', () => { window.__submitted = (window.__submitted || 0) + 1; });
  const NAMES = __NAMES__;
  window.__answers = () => {
    const out = {};
    for (const [k, v] of new FormData(one('#application-form'))) if (!/baseTemplate|accountId|resumeStorageId/.test(k)) (out[NAMES[k] ?? k] ??= []).push(v instanceof File ? v.name : v);
    for (const k in out) { const full = out[k].filter(Boolean); out[k] = full.length > 1 ? full : full[0] ?? ''; }
    return out;
  };
})();`;

/** The whole page around the given sections. */
export const leverPage = (...sections) => htmlPage(`<div class="content-wrapper posting-page application-page"><div class="section-wrapper page-full-width"><div class="section page-centered posting-header"><h2>Senior Data Analyst</h2><div class="posting-categories"><div class="posting-category">Austin, TX /</div><div class="posting-category">Data /</div><div class="posting-category">Full-time</div></div></div></div>
<div class="section-wrapper page-full-width"><form id="application-form" enctype="multipart/form-data" method="POST">${sections.join('')}
<input type="hidden" name="accountId" value="b1e2"><input type="hidden" name="resumeStorageId" value=""><button id="hcaptchaSubmitBtn" type="submit" class="hidden"></button>
<div class="section page-centered application-form last-section-apply"><button id="btn-submit" type="button" class="postings-btn template-btn-submit" data-qa="btn-submit">Submit application</button></div></form></div></div>
<script>${BEHAVIOUR.replace('__NAMES__', () => JSON.stringify(Object.fromEntries(names)))}</script>`, { title: 'Bright Harbor - Senior Data Analyst', head: CSS });

// ---- answers to the page's own requests ------------------------------------------------------------------------
const PLACES = ['Austin, TX, USA', 'Austin, MN, USA', 'Austin, IN, USA', 'Austin, AR, USA', 'Dallas, TX, USA', 'Dallas, GA, USA'];
export const place = (name) => ({ name, id: `place-${name.toLowerCase().replace(/[^a-z]+/g, '-')}` });
const STATES = { texas: 'tx', minnesota: 'mn', georgia: 'ga', 'united states': 'usa' };
/** Lever's suggestion service: same-named cities in several states, best known one first; a state narrows it down (both seen live). */
export const searchLocations = (req, { searchParams }) => {
  const [city, ...rest] = (searchParams.get('text') ?? '').toLowerCase().split(/[\s,]*,[\s,]*/).map((w) => w.trim()).filter(Boolean);
  const hits = !city ? [] : PLACES.filter((p) => p.toLowerCase().startsWith(city) && rest.every((w) => p.toLowerCase().split(', ').some((x) => x.startsWith(STATES[w] ?? w)))).map(place);
  return { body: JSON.stringify(hits), type: 'application/json', delay: 150 };
};
/** What Lever read in the resume; null = "Couldn't auto-read resume." */
export const parseResume = (read, delay = 1500) => (read ? { body: JSON.stringify(read), type: 'application/json', delay } : { status: 422, body: 'Unprocessable', delay });

// ---- a person filling the page (real mouse and keyboard), for human() --------------------------------------------
let turn = 0;
export function resumeFile() {
  const dir = path.join(os.tmpdir(), 'hasanify-person', String(turn++ % 2)); // choosing the very same file twice would be no change
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  return file;
}
export const person = (page) => {
  const at = async (key) => { // several pages may use the same key: take the question that is on this one
    for (const [name, k] of names) if (k === key && await page.$(`[name="${name}"]`)) return `[name="${name}"]`;
    return `[name="${key}"]`;
  };
  return {
    type: async (key, value) => { await page.click(await at(key)); await page.keyboard.type(value); },
    tick: async (key, value) => page.click(`${await at(key)}[value="${value.replaceAll('"', '\\"')}"]`),
    choose: async (key, value) => page.select(await at(key), value),
    async attachResume() { await (await page.$('#resume-upload-input')).uploadFile(resumeFile()); },
    async location(typed, pick) {
      await page.click('#location-input'); await page.keyboard.type(typed, { delay: 40 });
      const hit = await page.waitForFunction((t) => [...document.querySelectorAll('.dropdown-location')].find((n) => n.textContent === t), {}, pick);
      await hit.click();
      await page.keyboard.press('Tab');
    },
  };
};
