/**
 * Building blocks of a Jobvite application page (jobs.jobvite.com/<company>/job/<id>/apply).
 *
 * The real page is an AngularJS app that renders every question from one public template. Nesting, classes, ids, names
 * and ARIA attributes follow that template and two rendered pages (December 2026). The behaviour re-implements, in plain
 * JavaScript, what Jobvite's own public script does:
 *  - radio buttons and checkboxes are invisible inputs next to drawn icons; text reacts to `input`, the rest to `change`;
 *  - "Add Resume" opens a menu that hangs at the end of <body>, outside the form, and stays there on every step. Its file
 *    input is labelled just "File". The cover-letter button has an identical menu of its own;
 *  - "Next" takes the whole step off the page and builds the next one. Outside the first step a question's id is only its
 *    position (f0, f1, date2…), so two steps can hold different questions with the same id and name;
 *  - "Next" with something missing hides what is complete and shows only what is missing.
 * Not seen on a rendered page: steps after the first. Step 2 and 3 come from the template and the questions in the page's
 * public data; the wrapper of the equal-opportunity step is assumed to look like step 1.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const url = 'https://jobs.jobvite.com/brightharbor/job/oZq41fwK/apply';

/**
 * A question: [key, type, wording, options, { required, id, autocomplete }]
 * type = Jobvite's own names: Name (one line) | Email | Phone | Number | Amount | Date | DropDown | Radio | CheckBox |
 *        Text (several lines) | Heading | P | Divider.   Options: 'text' or [stored key, text].
 */
const std = (key, type, wording, autocomplete, more = {}) => [key, type, wording, undefined, { autocomplete, length: 100, ...more }];
export const STANDARD = [std('firstName', 'Name', 'First Name', 'given-name'), std('lastName', 'Name', 'Last Name', 'family-name'), std('email', 'Email', 'Email', 'email'), std('phone', 'Phone', 'Phone', 'tel', { required: false })];
const STATES = { AK: 'Alaska', AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', CA: 'California', CO: 'Colorado', KS: 'Kansas', LA: 'Louisiana', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', OK: 'Oklahoma', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia' };
export const ADDRESS = [
  std('address', 'Name', 'Address', 'address-line1'), std('address2', 'Name', 'Address2', 'address-line2', { required: false }), std('city', 'Name', 'City', 'address-level2'),
  ['state', 'DropDown', 'State', ['Not Applicable', ...Object.entries(STATES)], { autocomplete: 'address-level1' }], std('postalCode', 'Name', 'Postal Code', 'postal-code'),
  ['country', 'DropDown', 'Country', ['United States', 'Canada', 'United Kingdom', 'Aland Islands', 'Afghanistan', 'American Samoa', 'Australia', 'Germany', 'India', 'Mexico', 'United States Minor Outlying Islands'], { autocomplete: 'country-name' }],
];

const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36).padStart(7, '0'); };
const define = ([key, type, label = '', options, more = {}], id) => ({ key, type, label, id: more.id ?? id, required: key != null && more.required !== false, options: options?.map((o) => (Array.isArray(o) ? o : [o, o])), autocomplete: more.autocomplete, length: more.length });
const positional = (list, offset = 0) => list.map((q, i) => define(q, (q[1] === 'Date' ? 'date' : 'f') + (i + offset)));

/**
 * The page. main = questions of the first step (after resume). eeo / ofccp / prescreen = optional later steps, in Jobvite's
 * order. ofccp and prescreen: { name, sections: [{ name, fields }] }.
 */
export function jobvitePage({ main = STANDARD, eeo, ofccp, prescreen }) {
  const steps = [{ kind: 'main', sections: [{ fields: main.map((q, i) => { const h = hash(q[0] ?? `none${i}`); return define(q, `y${h.slice(-6, -3)}4Zfw${h.slice(-1)}`); }) }] }];
  if (eeo) steps.push({ kind: 'eeo', name: 'Equal Employment Opportunity', sections: [{ fields: eeo.map((q) => define(q, q[0])) }] });
  for (const [kind, form] of [['ofccp', ofccp], ['prescreen', prescreen]]) {
    let offset = 0;
    if (form) steps.push({ kind, name: form.name, sections: form.sections.map((s) => { const fields = positional(s.fields, offset); offset += fields.length; return { name: s.name, fields }; }) });
  }
  return htmlPage(`<div class="jv-page-container"><div class="jv-page"><div class="jv-page-content"><header class="jv-page-header" role="banner"><div class="jv-wrapper"><h1 class="jv-logo"><a href="/brightharbor/jobs">Bright Harbor Careers</a></h1></div></header>
<article class="jv-page-body" role="main"><div class="jv-wrapper"><h2 class="jv-header">Senior Data Analyst</h2><p class="jv-apply-meta">Analytics<span class="jv-inline-separator"></span> Austin, Texas</p><p>Thank you for considering a career at Bright Harbor.</p><hr>
<div class="jv-content-loader ng-hide"><span class="jv-spinner"></span></div><div class="jv-form jv-apply-form"><form name="scopeData.applyForm" novalidate aria-live="polite"><div class="jv-apply-form-actions">
<div class="jv-message ng-hide"></div><div class="jv-apply-error ng-hide"><p role="alert"><strong>The above information is required.</strong> To complete this application, you must provide the minimum required information.</p><p><a href=""><strong>View Full Application Form</strong></a></p></div>
<button class="jv-button jv-button-primary jv-button-large" type="button" aria-controls="applyForm" aria-label="Next">Next &rarr;</button><button class="jv-button jv-button-primary jv-button-large ng-hide" type="submit" tabindex="0" aria-label="Send Application"><span>Send Application</span></button>
<div class="jv-current-openings"><a href="/brightharbor/jobs">&larr; Back to Current Openings</a></div></div><div id="captcha"></div></form></div></div></article></div></div></div>
<script>${BEHAVIOUR.replace('__STEPS__', () => JSON.stringify(steps).replaceAll('<', '\\u003c'))}</script>`, { title: 'Bright Harbor Careers - Apply for Senior Data Analyst', head: CSS });
}

const CSS = `<style>body{font:14px sans-serif;margin:0 auto;width:780px;color:#444}.ng-hide{display:none!important}.jv-apply-step{outline:0}.jv-form-field{margin:12px 0;overflow:hidden}.jv-form-field-label,.jv-form-field-legend{float:left;width:200px;padding-right:4px}.jv-form-field-control{display:inline-block;width:304px;vertical-align:top}
.jv-form-field-radio .jv-form-field-control,.jv-form-field-checkbox .jv-form-field-control{width:508px}fieldset{border:0;padding:0;margin:0}.jv-input-group-row{display:block;position:relative;margin-left:204px;border:1px solid #ccc;padding:8px;cursor:pointer}.jv-input-group-row input{position:absolute;opacity:0;width:1px;height:1px;left:-1px}
.icon{display:inline-block;width:13px;height:13px;border:1px solid #555}.jv-input-group-row .icon{float:right}.icon-radio-empty,.icon-radio-checked{border-radius:50%}.icon-radio-checked,.icon-checkbox-checked{background:#444}.jv-select-group{position:relative}.jv-select-icon{position:absolute;right:8px;top:4px;pointer-events:none}
.jv-form input:not([type=radio]):not([type=checkbox]):not([type=file]),.jv-form select,.jv-form textarea{width:290px}.jv-add-attachment{position:absolute;z-index:5;background:#fff;border:1px solid #888;width:240px;padding:8px}.jv-text-block{display:block;padding:6px;cursor:pointer}.jv-form-error{color:#b00;display:block;margin-left:204px}
.jv-visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style>`;

const BEHAVIOUR = String.raw`(() => {
  const STEPS = __STEPS__, model = new Map(), one = (s, root = document) => root.querySelector(s), all = (s, root = document) => [...root.querySelectorAll(s)];
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  const KIND = { Name: ['input', 'text'], Email: ['input', 'text'], Phone: ['input', 'tel'], Number: ['input', 'number'], Amount: ['input', 'number'], Date: ['input', 'date'], DropDown: ['select'], Radio: ['radio'], CheckBox: ['checkbox'], Text: ['textarea'], Heading: ['heading'], P: ['p'], Divider: ['hr'] };
  for (const s of STEPS) s.fields = s.sections.flatMap((x) => x.fields);
  let current = 0, showAll = false, resume = null, letter = null;

  // ---- one question, as the public template renders it ---------------------------------------------------------------
  function draw(f, main) {
    const [kind, type] = KIND[f.type], id = 'jv-field-' + f.id, label = esc(f.label), star = f.required ? '<span class="jv-required-label">*</span>' : '';
    const req = ' aria-required="' + f.required + '"' + (f.required ? ' required="required"' : ''), auto = ' autocomplete="' + (f.autocomplete ?? (main ? 'on' : '')) + '"', hint = f.label.length > 29 ? '' : label + (f.required ? '*' : '');
    const row = (role, [k, text], i) => '<label class="jv-input-group-row"' + (role === 'radio' ? ' for="' + id + '-' + i + '"' : '') + ' tabindex="-1"><i class="icon icon-' + role + (role === 'radio' ? '-empty" tabindex="0" role="radio" aria-selected="false"' : '-blank" tabindex="0" role="checkbox" aria-checked=""') + '></i> <input id="' + id + '-' + i + '" name="' + f.id + '" type="' + role + '"' + (role === 'radio' ? req + ' value="' + esc(k) + '"' : '') + '> ' + esc(text) + ' </label>';
    const control = {
      input: () => '<input id="' + id + '" name="input-' + f.id + '"' + auto + req + ' type="' + type + '" maxlength="' + (f.length ?? '') + '"' + (type === 'date' ? ' max="9999-12-31"' : '') + '>',
      textarea: () => '<textarea id="' + id + '" name="input-' + f.id + '"' + req + ' placeholder="' + hint + '"></textarea>',
      select: () => '<div class="jv-select-group"><i class="jv-select-icon icon icon-arrow-down"></i><select id="' + id + '" name="input-' + f.id + '"' + auto + req + ' class="jv-empty-select"><option value="" selected="selected">Select an option...</option>' + f.options.map(([k, text]) => '<option label="' + esc(text) + '" value="string:' + esc(k) + '">' + esc(text) + '</option>').join('') + '</select></div>',
      radio: () => '<fieldset class="jv-input-group"><legend class="jv-form-field-legend">' + label + star + '</legend>' + f.options.map((o, i) => row('radio', o, i)).join('') + '</fieldset>',
      checkbox: () => '<fieldset class="jv-input-group"><legend class="jv-form-field-legend">' + label + star + '</legend>' + f.options.map((o, i) => row('checkbox', o, i)).join('') + '</fieldset>',
      heading: () => '<h4>' + label + '</h4>', p: () => '<p><span>' + label + '</span></p>', hr: () => '<hr>',
    }[kind]();
    const node = f.node = make('<div class="jv-form-field"><div class="jv-form-field-' + kind + ' JVA_' + f.type.toUpperCase() + '">' + (/input|select|textarea/.test(kind) ? '<label for="' + id + '" class="jv-form-field-label">' + label + star + '</label>' : '')
      + '<div class="jv-form-field-control' + (kind === 'select' ? ' jv-form-field-appearance' : '') + '">' + control + '</div><span class="jv-form-error ng-hide" id="jv-error-' + f.id + '">Please provide this information.</span></div></div>');
    const boxes = all('input[type=radio], input[type=checkbox]', node), el = one('input, select, textarea', node);
    const set = (v) => { model.set(f, v); paint(); if (ok(f)) one('.jv-form-error', node).classList.add('ng-hide'); };
    const paint = () => boxes.forEach((b, i) => { // the drawn icons follow the site's own state, not the input
      const on = [].concat(model.get(f) ?? []).includes(f.options[i][1]), icon = b.previousElementSibling;
      b.checked = on; b.parentElement.classList.toggle('jv-input-group-row-active', on); icon.setAttribute(kind === 'radio' ? 'aria-selected' : 'aria-checked', String(on));
      icon.className = 'icon icon-' + kind + (on ? '-checked' : kind === 'radio' ? '-empty' : '-blank');
    });
    if (kind === 'input' || kind === 'textarea') for (const e of ['input', 'change']) el.addEventListener(e, () => { const v = el.value.trim(); set(f.type === 'Email' && !/^[^@\s]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v) ? '' : v); });
    if (kind === 'select') el.addEventListener('change', () => set(el.value ? el.selectedOptions[0].label : ''));
    boxes.forEach((b, i) => {
      b.addEventListener('change', () => { if (kind === 'radio') { if (b.checked) set(f.options[i][1]); } else set(f.options.filter((o, j) => boxes[j].checked).map((o) => o[1])); });
      b.previousElementSibling.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); set(kind === 'radio' ? f.options[i][1] : f.options.filter((o, j) => boxes[j].checked !== (j === i)).map((o) => o[1])); } });
    });
    return node;
  }
  const ok = (f) => !f.required || [].concat(model.get(f) ?? []).filter(Boolean).length > 0;

  // ---- attachments -----------------------------------------------------------------------------------------------------
  let guid = 0;
  function menu(button, label, picked) {
    const n = guid++, box = make('<div class="jv-add-attachment ng-hide" id="attachmentDropdown" aria-hidden="true" tabindex="-1" role="dialog" aria-label="Attachment Options"><div class="jv-add-attachment-item"><span class="jv-text-block jv-text-link" tabindex="0" role="button"><i class="jv-attachment-icon icon icon-dropbox-onecolor"></i> Dropbox </span></div><hr>'
      + '<div class="jv-add-attachment-item"><label class="jv-text-block jv-text-link" for="file-input-' + n + '"><i class="jv-attachment-icon icon needsclick icon-upload-bottom"></i> <span class="needsclick" tabindex="0" role="button">File</span></label><input id="file-input-' + n + '" type="file" style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); border: 0;" onchange="__jvPicked(this)"></div>'
      + '<div><hr></div><div class="jv-add-attachment-item"><span class="jv-text-block jv-text-link needsclick" tabindex="0" role="button"><i class="jv-attachment-icon icon icon-paste needsclick"></i> Type or Paste ' + label + ' </span></div><a class="jv-close" href="" tabindex="0"><i class="icon icon-close"><span>Close</span></i></a>'
      + '<div class="jv-add-attachment-paste ng-hide" aria-hidden="true"><form class="jv-form"><label for="jv-paste-resume-textarea' + n + '" class="jv-visually-hidden">Type or paste your ' + label + ' here</label><textarea id="jv-paste-resume-textarea' + n + '" class="needsclick" placeholder="Type or paste your ' + label + ' here"></textarea><div class="jv-add-attachment-paste-buttons"><button class="jv-button" type="button">Cancel</button><button class="jv-button jv-button-primary" type="submit" disabled>Save</button></div></form></div></div>');
    const show = (on) => {
      box.classList.toggle('ng-hide', !on); box.setAttribute('aria-hidden', String(!on)); button.setAttribute('aria-expanded', String(on));
      if (!on) return one('.jv-page-container').removeEventListener('click', hide);
      const r = button.getBoundingClientRect(); box.style.left = r.left + scrollX + 'px'; box.style.top = r.bottom + scrollY + 5 + 'px';
      setTimeout(() => { box.focus(); one('.jv-page-container').addEventListener('click', hide, { once: true }); }, 50);
    };
    const hide = () => setTimeout(() => { show(false); button.focus(); });
    const input = one('input[type=file]', box);
    button.addEventListener('click', () => { if (box.classList.contains('ng-hide')) { all('.jv-add-attachment[role=dialog]').forEach((x) => x.classList.add('ng-hide')); show(true); } else show(false); });
    one('label[for^=file-input]', box).addEventListener('click', () => { input.value = null; });
    one('.jv-close', box).addEventListener('click', (e) => { e.preventDefault(); hide(); });
    box.addEventListener('keyup', (e) => { if (e.key === 'Escape') hide(); });
    input.picked = (file) => { hide(); picked(file); };
    document.body.append(box); // never taken away again, not even when its button is gone
  }
  window.__jvPicked = (input) => { if (input.files[0]) input.picked(input.files[0]); };
  async function send(kind, file, list, button, done) {
    const li = make('<li><div class="jv-file"><span class="jv-spinner"></span><span tabindex="0">' + esc(file.name) + '</span> <a href="" class="jv-text-link jv-text-action">remove</a></div></li>'), away = () => { li.remove(); button.parentElement.classList.remove('ng-hide'); done(null); };
    one('a', li).addEventListener('click', (e) => { e.preventDefault(); away(); });
    list.replaceChildren(li); button.parentElement.classList.add('ng-hide');
    const body = new FormData(); body.append('file', file);
    const res = await fetch('/careers/resource/' + kind, { method: 'POST', body }).then((r) => r.json()).catch(() => null);
    one('.jv-spinner', li).remove();
    if (res?.msgInfo === 200) done({ name: file.name }); else { away(); list.after(make('<p class="jv-error">There was an error uploading your file.</p>')); }
  }

  // ---- steps -------------------------------------------------------------------------------------------------------------
  function render() {
    const s = STEPS[current], main = s.kind === 'main';
    const step = make('<div class="jv-apply-step"' + (main ? '' : ' tabindex="-1"') + '></div>');
    if (main) {
      step.append(make('<div class="jv-resume"><h3 class="jv-step-header" id="jv-resume-header"> Add Resume* </h3><div class="jv-apply-with jv-apply-section" id="attachResume"><div><button class="jv-button" type="button" aria-haspopup="true" aria-labelledby="jv-resume-header" aria-expanded="false" aria-required="true"> Select <i class="icon icon-arrow-down jv-text-icon"></i></button></div>'
        + '<div><div class="jv-add-attachment jv-add-attachment-paste jv-paste-visible jv-tooltip-top ng-hide" aria-hidden="true"><label for="jv-edit-resume-textarea0" class="jv-visually-hidden">Type or paste your Resume here</label><textarea id="jv-edit-resume-textarea0" class="needsclick"></textarea><div class="jv-add-attachment-paste-buttons"><button class="jv-button" type="button">Cancel</button><button class="jv-button jv-button-primary" type="button" disabled>Save</button></div></div></div><ul class="jv-file-list"></ul></div></div>'));
    }
    const part = make('<div class="jv-apply-section"><h3 class="jv-step-header" id="">' + (main ? 'Personal Information' : esc(s.name)) + '</h3></div>');
    for (const x of s.sections) {
      const home = /ofccp|prescreen/.test(s.kind) ? make('<div class="jv-' + s.kind + '-section">' + (s.kind === 'prescreen' ? '<h4 class="jv-prescreen-section-header">' + esc(x.name ?? '') + '</h4>' : '') + '</div>') : part;
      for (const f of x.fields) if (home === part) part.append(draw(f, main)); else { const e = make('<div class="jv-prescreen-element jv-prescreen-element-' + { Radio: 'radiobuttons', DropDown: 'pulldownmenu', Date: 'date', Text: 'scrollingtextarea', CheckBox: 'checkboxes', Heading: 'sectiontitle', P: 'fullwidthtext' }[f.type] + '"></div>'); e.append(draw(f)); home.append(e); }
      if (home !== part) part.append(home);
    }
    step.append(part);
    if (main) step.append(make('<div class="jv-apply-section" id="socialProfile"><h3 class="jv-step-header" id="">Social Profile (optional)</h3><div class="jv-apply-section-content"><p>Use this option if you want to share your full LinkedIn profile in addition to your resume.</p></div></div>'),
      make('<div class="jv-additional-files jv-apply-section"><h3 class="jv-step-header" id="">Additional Files (optional)</h3><span><button class="jv-button" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Add Cover Letter"> Add Cover Letter </button></span><ul class="jv-file-list"></ul></div>'));
    one('.jv-apply-step')?.remove(); one('.jv-apply-form-actions').before(step);
    if (main) for (const [root, kind, label] of [['.jv-resume', 'resume', 'Resume'], ['.jv-additional-files', 'coverletter', 'Cover Letter']]) {
      const button = one(root + ' button', step), list = one(root + ' .jv-file-list', step);
      menu(button, label, (file) => send(kind, file, list, button, (r) => { if (kind === 'resume') resume = r; else letter = r; }));
    } else setTimeout(() => step.focus());
    const last = current === STEPS.length - 1;
    one('[aria-label=Next]').classList.toggle('ng-hide', last); one('[aria-label="Send Application"]').classList.toggle('ng-hide', !last); one('.jv-apply-error').classList.add('ng-hide');
  }
  const reveal = () => { const s = STEPS[current]; one('.jv-resume')?.classList.toggle('ng-hide', !showAll && !!resume); all('#socialProfile, .jv-additional-files').forEach((n) => n.classList.toggle('ng-hide', !showAll)); for (const f of s.fields) { f.node.classList.toggle('ng-hide', !showAll && ok(f)); one('.jv-form-error', f.node).classList.toggle('ng-hide', ok(f)); } };
  function complete() {
    const good = STEPS[current].fields.every(ok) && (current > 0 || !!resume);
    showAll = STEPS[current].kind === 'ofccp'; one('.jv-apply-error').classList.toggle('ng-hide', good); if (!good) reveal();
    scrollTo(0, 0); return good;
  }
  one('.jv-apply-error a').addEventListener('click', (e) => { e.preventDefault(); showAll = true; reveal(); });
  one('[aria-label=Next]').addEventListener('click', () => { if (complete()) { current++; render(); } });
  one('.jv-apply-form form').addEventListener('submit', complete);
  render();
  window.__field = (key) => STEPS[current].fields.find((f) => f.key === key)?.node;
  window.__answers = () => { const out = { resume: resume?.name ?? '', coverLetter: letter?.name ?? '', step: STEPS[current].kind }; for (const s of STEPS) for (const f of s.fields) if (f.key) out[f.key] = model.get(f) ?? ''; return out; };
})();`;

/** Jobvite's upload address; `delay` = how long reading the file takes. */
export const UPLOADS = Object.fromEntries(['resume', 'coverletter'].map((kind) => [`/careers/resource/${kind}`, { body: JSON.stringify({ msgInfo: 200, resourceInfo: { fileKey: 'k1' } }), type: 'application/json', delay: 400 }]));

// ---- a person filling the page (real mouse and keyboard), for human() and for the steps the extension leaves ------------
export const person = (page) => {
  const part = async (key, what) => (await page.waitForFunction((k, s) => window.__field(k)?.querySelector(s), {}, key, what)).asElement();
  const me = {
    async type(key, value) { await (await part(key, 'input, textarea')).click(); await page.keyboard.type(value); },
    /** Typed digit by digit, in the order this computer's date boxes use. */
    async date(key, iso) {
      const digits = await page.evaluate((d) => new Intl.DateTimeFormat(navigator.language, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(`${d}T12:00`)).filter((x) => x.type !== 'literal').map((x) => x.value).join(''), iso);
      await (await part(key, 'input')).focus(); await page.keyboard.type(digits);
    },
    async choose(key, option) { const s = await part(key, 'select'); await s.select(await s.evaluate((n, t) => [...n.options].find((o) => o.label === t).value, option)); },
    async pick(key, ...options) { for (const o of options) await (await page.waitForFunction((k, t) => [...window.__field(k).querySelectorAll('label.jv-input-group-row')].find((n) => n.textContent.trim() === t), {}, key, o)).asElement().click(); },
    /** Through the menu, like a visitor: button, "File", the computer's file dialog. */
    async attach(button = '[aria-labelledby=jv-resume-header]') {
      const file = path.join(os.tmpdir(), 'hasanify-person', RESUME.fileName);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      await page.click(button);
      const item = (await page.waitForFunction(() => [...document.querySelectorAll('.jv-add-attachment:not(.ng-hide) label[for^=file-input] span')][0])).asElement();
      const [dialog] = await Promise.all([page.waitForFileChooser(), item.click()]);
      await dialog.accept([file]);
      await page.waitForFunction(() => window.__answers().resume);
    },
    async next() { const from = (await page.evaluate(() => window.__answers())).step; await page.click('[aria-label=Next]'); await page.waitForFunction((s) => window.__answers().step !== s, { timeout: 5000 }, from); },
    async standard() { await me.attach(); await me.type('firstName', 'Jordan'); await me.type('lastName', 'Testwell'); await me.type('email', 'jordan.testwell@example.com'); await me.type('phone', '512-555-0143'); },
  };
  return me;
};
