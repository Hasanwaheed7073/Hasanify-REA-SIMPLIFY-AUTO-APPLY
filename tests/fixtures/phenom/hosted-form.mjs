/**
 * Phenom's newer hosted form (…/hvhapply, ids starting with "phff-"): one page,
 * lists that are <span role=combobox> and draw their menu at the end of <body>
 * when they are clicked. Markup, ids, names, options and timings follow a real page.
 * Traps: the "County" box is named regionSubdivision1; the only file input is a
 * bare one at the very end of <body>, far from the "Upload Resume" area; the site
 * itself answers "No" to "I have a preferred name" as soon as the names are in;
 * after "Yes" a second "First Name" and "Last Name" ask for the preferred one;
 * five consents belong to the applicant alone.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';
import { act } from '../taleo/_act.mjs';

const text = (key, label, o = {}) => ({ key, label, kind: 'text', group: 'cntryFields', ...o });
const list = (key, label, options, o = {}) => ({ key, label, kind: 'list', group: 'cntryFields', options, ...o });
const TITLES = ['Miss', 'Mr.', 'Mrs.', 'Ms.'], SUFFIXES = ['II', 'III', 'IV', 'Jr', 'Sr', 'V'], must = { required: true }, alone = { required: true, group: '' };
const FORM = {
  country: list('country', 'Country / Region', ['Canada', 'Mexico', 'United Kingdom', 'United States of America', 'Uruguay'], { ...alone, value: 'United States of America' }),
  group: [
    list('nameTitle', 'Prefix', TITLES), text('firstName', 'First Name', must), text('middleName', 'Middle Name'), text('lastName', 'Last Name', must), list('nameSocialSuffix', 'Suffix', SUFFIXES), list('preferredName', 'I have a preferred name', ['Yes', 'No']),
    text('addressLine1', 'Address Line 1', must), text('addressLine2', 'Address Line 2'), text('city', 'City', must),
    list('region', 'State', ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Kansas', 'Nevada', 'New Mexico', 'New York', 'Oklahoma', 'Puerto Rico', 'Tennessee', 'Texas', 'Utah', 'Virginia', 'Washington', 'West Virginia', 'Wyoming'], must),
    text('postalCode', 'Postal Code', must), text('regionSubdivision1', 'County')],
  preferred: [list('preferredNameTitle', 'Prefix', TITLES), text('preferredFirstName', 'First Name', must), text('preferredMiddleName', 'Middle Name'), text('preferredLastName', 'Last Name', must), list('preferredSocialSuffix', 'Suffix', SUFFIXES)],
  email: text('email', 'Email', alone),
  phone: [
    list('phoneCountry', 'Country Code', ['American Samoa (+1)', 'Canada (+1)', 'Puerto Rico (+1)', 'United States (+1)', 'Egypt (+20)', 'United Kingdom (+44)', 'Mexico (+52)'], { ...alone, id: 'phoneWidget-country-code', code: true, value: 'United States (+1)' }),
    text('phone', 'Phone Number', { ...alone, id: 'phoneWidget-phone-number', name: 'Phone Number', type: 'tel', placeholder: 'Please Select' })],
  after: [
    list('applicantSource', 'How did you hear about us?', ['Agency / Vendor', 'Career Event', 'Email', 'Employee Referral / Word of Mouth', 'Job Board', 'Organization', 'Print / Newspaper / Magazine', 'Radio', 'Search Engine / Internet', 'Sign / Billboard', 'Social Media', 'Talent Community'], alone),
    list('haveYouEverBeenEmployed', 'Have you ever been employed by Acme or any of its affiliated companies?', ['I am a current employee', 'I am a former employee', 'I am NOT a current or former employee'], alone),
    { key: 'dataRetention', kind: 'agree', label: 'Please check the box to confirm your consent.', required: true },
    { key: 'futureOpportunitiesConsent', kind: 'yesno', label: 'Can we use your personal information in connection with additional job and career opportunities across Acme?', required: true },
    { key: 'emailOptIn', kind: 'yesno', label: 'Would you like to receive company news updates and job opportunities based on your interests via email?', required: true },
    { key: 'consent', kind: 'agree', label: 'Yes, I would like to receive SMS messages regarding my job application, interviews and recruiting events.' },
    { key: 'whatsAppConsent', kind: 'agree', label: 'Yes, I would like to receive messages regarding my job application, interviews and recruiting events via WhatsApp.' }],
};

/** Runs in the page: the site. */
function site(FORM) {
  const state = {}, lists = {};
  window.__answers = () => ({ ...state });
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const star = (f) => (f.required ? '<span class="phff-required-asterisk" aria-hidden="true">*</span>' : '');
  const idOf = (f) => `phff-field-${f.id ?? f.key}${f.group ? `-${f.group}` : ''}`;
  const label = (f) => `<label for="${idOf(f)}" class="phff-form-field-label"><span>${f.label}</span>${star(f)}</label>`;
  const error = (f) => `<div class="phff-error-message"><div id="${idOf(f)}-error"></div></div>`;
  let named, menus = 0, extra = [];

  /** Every answer the site takes passes here. */
  function take(key, value) {
    state[key] = value;
    if (key === 'firstName' || key === 'lastName') { // measured: "No" appears by itself 0.13 s after the last name
      clearTimeout(named);
      named = setTimeout(() => { if (state.firstName && state.lastName && !state.preferredName) lists.preferredName('No'); }, 130);
    }
    if (key === 'preferredName') {
      extra.forEach(({ node, f }) => { node.remove(); delete state[f.key]; });
      extra = value === 'Yes' ? FORM.preferred.map((f) => ({ f, node: control(f) })) : [];
      document.getElementById('preferredName').parentElement.after(...extra.map(({ node }) => node));
    }
  }

  const KINDS = {
    text(f) {
      const d = el(`<div identifier="${f.key}" class="phff-form-group">${label(f)}<input aria-invalid="false" id="${idOf(f)}" name="${f.name ?? f.key}" type="${f.type ?? 'text'}" placeholder="${f.placeholder ?? ''}" aria-required="${!!f.required}" class="phff-input-text">${error(f)}</div>`);
      d.querySelector('input').addEventListener('input', (e) => take(f.key, e.target.value));
      return d;
    },
    /** The list control (PrimeVue 3 "Dropdown"): one click opens or closes it; keys work by their code. */
    list(f) {
      const pv = `pv_id_${++menus}`;
      const d = el(`<div identifier="${f.key}" class="phff-form-group phff-combobox-box" id="${f.key}" type="dropdown">${label(f)}<div class="p-dropdown p-component p-inputwrapper phff-combobox-field" id="${pv}"><span id="${idOf(f)}" class="p-dropdown-label p-inputtext p-placeholder phff-combobox-input" tabindex="0" role="combobox" aria-label="${f.label}" aria-haspopup="listbox" aria-expanded="false" aria-controls="${pv}_list" aria-disabled="false" aria-required="${!!f.required}">Please select</span><div class="p-dropdown-trigger phff-dropdowntrigger"></div></div>${error(f)}</div>`);
      const root = d.querySelector('.p-dropdown'), span = d.querySelector('[role=combobox]');
      let panel = null, at = -1;
      const items = () => [...panel.querySelectorAll('[role=option]')];
      const draw = (q = '') => {
        const shown = f.options.filter((o) => o.toLowerCase().includes(q.toLowerCase()));
        panel.querySelector('ul').innerHTML = shown.map((o, i) => `<li id="${pv}_${i}" class="p-dropdown-item phff-dropdown-item" role="option" aria-label="${o}" aria-selected="${o === state[f.key]}" aria-disabled="false" aria-setsize="${shown.length}" aria-posinset="${i + 1}"><span class="p-dropdown-item-label">${o}</span></li>`).join('');
        for (const li of items()) li.addEventListener('click', () => { set(li.getAttribute('aria-label')); hide(true); });
      };
      const show = () => {
        span.setAttribute('aria-expanded', 'true');
        const r = root.getBoundingClientRect();
        panel = el(`<div class="p-dropdown-panel p-component phff-dropdown-panel" style="z-index:1001;position:absolute;top:${r.bottom + scrollY}px;left:${r.left + scrollX}px;min-width:${r.width}px"><span role="presentation" aria-hidden="true" class="p-hidden-accessible" tabindex="0"></span>${f.code ? `<div class="p-dropdown-header"><input type="text" class="p-dropdown-filter p-inputtext p-component" role="searchbox" autocomplete="off" aria-owns="${pv}_list"></div>` : ''}<div class="p-dropdown-items-wrapper phff-dropdown-wrapper" style="max-height:200px;overflow:auto"><ul id="${pv}_list" class="p-dropdown-items phff-dropdown-lists" role="listbox" aria-label="Option List"></ul></div></div>`);
        draw();
        document.body.append(panel);
        const q = panel.querySelector('.p-dropdown-filter');
        q?.addEventListener('input', () => draw(q.value));
        (q ?? span).focus();
      };
      const hide = (focus) => setTimeout(() => {
        const p = panel;
        if (!p) return;
        panel = null; at = -1;
        span.setAttribute('aria-expanded', 'false');
        p.classList.add('p-connected-overlay-leave-active');
        setTimeout(() => p.remove(), 100); // the menu fades out
        if (focus) span.focus();
      });
      const set = (o) => {
        span.classList.remove('p-placeholder');
        root.classList.add('p-inputwrapper-filled');
        if (f.code) span.innerHTML = `<div class="flex align-items-center"><span class="selected-phone-code">${o.match(/\+\d+/)[0]}</span></div>`; else span.textContent = o;
        take(f.key, o);
      };
      root.addEventListener('click', () => (panel ? hide(true) : show()));
      document.addEventListener('click', (e) => { if (panel && !root.contains(e.target) && !panel.contains(e.target)) hide(); });
      span.addEventListener('keydown', (e) => {
        if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { if (!panel) show(); at = Math.min(items().length - 1, Math.max(0, at + (e.code === 'ArrowDown' ? 1 : -1))); items().forEach((li, i) => li.classList.toggle('p-focus', i === at)); e.preventDefault(); } else if (e.code === 'Enter' || e.code === 'Space') { if (!panel) show(); else if (at >= 0) { set(items()[at].getAttribute('aria-label')); hide(true); } e.preventDefault(); } else if (e.code === 'Escape' && panel) { hide(true); e.preventDefault(); }
      });
      lists[f.key] = set;
      if (f.value) queueMicrotask(() => set(f.value));
      return d;
    },
    agree(f) {
      const d = el(`<div identifier="${f.key}" class="phff-form-group"><div class="phff-checkbox-option"><div class="phff-checkbox" aria-required="${!!f.required}" aria-invalid="false"><input id="${idOf(f)}" type="checkbox" class="phff-checkbox-input" name="${f.key}" value="true"><div class="phff-checkbox-box"></div></div>${label(f)}</div></div>`);
      d.querySelector('input').addEventListener('change', (e) => take(f.key, e.target.checked ? 'agreed' : ''));
      return d;
    },
    yesno(f) {
      const d = el(`<div identifier="${f.key}" class="phff-form-group" id="${f.key}"><fieldset role="radiogroup" aria-labelledby="${idOf(f)}-legend" aria-required="true" aria-invalid="false"><legend id="${idOf(f)}-legend" class="phff-form-field-label"><label for="${f.key}"><span>${f.label}</span>${star(f)}</label></legend><div class="phff-radio-options">${['Yes', 'No'].map((o, i) => `<div class="phff-radio-option"><div class="phff-radio"><input id="${idOf(f)}_${i}" type="radio" class="phff-radio-input" name="${f.key}" value="${o}"></div><label for="${idOf(f)}_${i}" class="phff-radio-label"><span>${o}</span></label></div>`).join('')}</div></fieldset></div>`);
      d.addEventListener('change', (e) => take(f.key, e.target.value));
      return d;
    },
  };
  const control = (f) => { const d = document.createElement('div'); d.append(KINDS[f.kind](f)); return d; };

  const form = document.querySelector('form'), next = document.querySelector('#next');
  const group = el('<div id="phff-field-cntryFields" identifier="cntryFields" class="object-field-container phff-form-group" role="group" aria-label="cntryFields"></div>');
  group.append(...FORM.group.map(control));
  const phone = el('<div identifier="phoneWidget"><fieldset role="group" class="phff-form-group phff-phone-number-container" aria-labelledby="phff-field-phoneWidget-phone-legend"></fieldset></div>');
  phone.firstElementChild.append(...FORM.phone.map(control));
  for (const node of [control(FORM.country), group, control(FORM.email), phone, ...FORM.after.map(control)]) form.insertBefore(node, next);

  /** Dropzone.js: the file input is a bare one at the end of <body>, made anew after every file. */
  let input;
  (function setup() {
    input?.remove();
    input = el('<input type="file" class="dz-hidden-input" tabindex="-1" style="visibility:hidden;position:absolute;top:0;left:0;height:0;width:0">');
    document.body.append(input);
    input.addEventListener('change', () => {
      const [file] = input.files;
      if (file) setTimeout(() => { state.resume = file.name; document.querySelector('#upload-resume-label').textContent = file.name; }, 600); // uploaded
      setup();
    });
  })();
  document.querySelector('#ph-dropzone').addEventListener('click', () => input.click());
}

const page = htmlPage(`<main class="ph-page"><h1>Data Analyst</h1><div class="phff-container two-col" id="phff-container"><section class="phw-widget phff-panel-2"><div class="phff-form-container"><form class="phff-form-field-group">
<div id="phff-field-cloudWidget" identifier="cloudWidget" class="phff-resume-group" tabindex="-1"><label for="phff-field-cloudWidget" class="phff-ally-form-heading" tabindex="-1"><span>Upload Resume</span><span class="phff-required-asterisk" aria-hidden="true">*</span></label><div class="resume-upload-wrapper"><div class="ph-dropzone-area"><button id="ph-dropzone" type="button" aria-labelledby="upload-resume-label" aria-describedby="upload-resume-description"><div id="upload-resume-label"><span>Upload Resume <a href="javascript:void(0)">RESUME/CV</a></span></div><div id="upload-resume-description"><p>Upload Resume DOC, DOCX, HTML, PDF or TXT file types (3MB max)</p></div></button></div></div></div>
<div name="profileHeading"><div class="phff-form-group"><div role="region" aria-label="Markdown content" tabindex="0"><h2>My Information</h2></div></div></div>
<button id="next" type="button">Next</button></form></div></section></div></main>
<div id="cookie-settings" style="display:none"><button id="filter-btn-handler" aria-label="Filter Cookie List">Filter</button><input id="chkbox-id" type="checkbox"><label for="chkbox-id">checkbox label</label></div>
<svg width="0" height="0"><title>Icon 512/Filter</title><path d="M0 0"/></svg>
<script>(${site})(${JSON.stringify(FORM)})</script>`, { title: 'Data Analyst at Acme', head: '<style>body { font: 15px/1.4 sans-serif } .phff-form-group { margin: 10px 0 } .p-dropdown { display: inline-flex; border: 1px solid #888; width: 420px } .p-dropdown-label { flex: 1; padding: 6px } .p-dropdown-trigger { width: 30px } .p-dropdown-panel { background: #fff; border: 1px solid #888 } .p-dropdown-panel ul { margin: 0; padding: 0; list-style: none } .p-dropdown-item { padding: 5px 8px; cursor: pointer } .p-connected-overlay-leave-active { opacity: 0; transition: opacity .1s linear } .p-hidden-accessible { position: absolute; width: 1px; height: 1px; overflow: hidden } .phff-form-field-label { display: block }</style>' });

const css = (id) => `[id="phff-field-${id}"]`;
/** A person: click the list, then the option in the menu that belongs to it. */
async function choose(p, id, option) {
  await p.click(css(id));
  const li = await p.waitForFunction((s, t) => [...(document.getElementById(document.querySelector(s).getAttribute('aria-controls'))?.querySelectorAll('[role=option]') ?? [])].find((o) => o.textContent.trim() === t), {}, css(id), option);
  await li.asElement().click();
  await p.waitForFunction(() => !document.querySelector('.p-dropdown-panel')); // the menu has faded out
}

export default {
  name: 'Phenom hosted form — "County" named regionSubdivision1, file input at the end of the page, preferred names behind a Yes/No list',
  url: 'https://careers.acme.com/global/en/hvhapply?jobSeqNo=ACMEUS1001EXTERNALENGLOBAL',
  page,
  expect: {
    resume: RESUME.fileName, country: 'United States of America', firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', addressLine1: /^1200 Barton Springs Rd/, addressLine2: /^(Apt 4B)?$/, city: 'Austin', region: 'Texas', postalCode: '78704', email: 'jordan.testwell@example.com', phoneCountry: 'United States (+1)', phone: /512\D*555\D*0143/,
    applicantSource: /^(|Job Board|Social Media)$/, haveYouEverBeenEmployed: /^(|I am NOT a current or former employee)$/,
    preferredFirstName: 'Jo', preferredMiddleName: /^(|Lee)$/, preferredLastName: /^(|Testwell)$/,
  },
  blank: ['nameTitle', 'nameSocialSuffix', 'preferredNameTitle', 'preferredSocialSuffix', 'regionSubdivision1', 'dataRetention', 'futureOpportunitiesConsent', 'emailOptIn', 'consent', 'whatsAppConsent'],
  steps: async (tab) => {
    if ((await tab.answers()).preferredName !== 'Yes') await act(tab, () => choose(tab.page, 'preferredName-cntryFields', 'Yes')); // the person corrects the "No" that the site put there; the site adds the preferred names
  },
  human: async (p) => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-test-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('#ph-dropzone')]);
    await chooser.accept([file]);
    const type = async (values) => { for (const [id, v] of Object.entries(values)) { await p.click(css(id)); await p.keyboard.type(v); } };
    await type({ 'firstName-cntryFields': 'Jordan', 'middleName-cntryFields': 'Lee', 'lastName-cntryFields': 'Testwell' });
    await p.waitForFunction((s) => document.querySelector(s).textContent === 'No', {}, css('preferredName-cntryFields'));
    await choose(p, 'preferredName-cntryFields', 'Yes');
    await type({ 'preferredFirstName-cntryFields': 'Jo', 'preferredLastName-cntryFields': 'Testwell', 'addressLine1-cntryFields': '1200 Barton Springs Rd', 'addressLine2-cntryFields': 'Apt 4B', 'city-cntryFields': 'Austin' });
    await choose(p, 'region-cntryFields', 'Texas');
    await type({ 'postalCode-cntryFields': '78704', email: 'jordan.testwell@example.com', 'phoneWidget-phone-number': '5125550143' });
    await choose(p, 'applicantSource', 'Social Media');
    await choose(p, 'haveYouEverBeenEmployed', 'I am NOT a current or former employee');
  },
};
