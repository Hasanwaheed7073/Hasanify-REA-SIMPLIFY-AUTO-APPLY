/**
 * SmartRecruiters' application form ("oneclick-ui", what "I'm interested" opens).
 *
 * The live form refuses automated browsers (DataDome: "Access is temporarily
 * restricted"), so nothing here was seen on a visit of our own. Tags, ids,
 * data-test hooks and the nesting of shadow roots come from recordings and
 * field tables published by open-source job tools (November and December 2026).
 *  - Read on live forms by at least one of them: every control sits in open
 *    shadow roots, host and inner input share an id, City only takes one of its
 *    suggestions (3 letters or more), the phone's country is preset from where
 *    the visitor is, the drop zone empties its input, questions are slotted
 *    (slot="label-content") into the control, radios are <spl-radio role=radio>.
 *  - Read in the public script only: the experience / education editors.
 *  - Ours: suggestion lists and their order, delays, wording of the questions,
 *    that the drop zone treats a dropped file like a chosen one, what "Submit" checks.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const applyUrl = (step = '') => `https://jobs.smartrecruiters.com/oneclick-ui/company/AcmeOutdoor/publication/5f0c7f6e-2b1d-4a53-9c3e-7d1f0a6b4c21${step}?dcr_ci=AcmeOutdoor`;

/** `phone`: country the phone box starts with. `questions`: show the second page. `radio: 'input'`: the older radio with an input inside. `single`: no second page, "Submit" is on the first. */
export const oneclick = (cfg = {}) => htmlPage(
  `<oc-app-root class="oc-content"><spl-wrapper><oc-oneclick-form-root><main id="app"></main></oc-oneclick-form-root></spl-wrapper></oc-app-root><script>(${client})(${JSON.stringify({ phone: 'US', ...cfg })})</script>`,
  { title: 'Easy apply - Senior Data Analyst - Acme Outdoor', head: '<style>oc-input,oc-textarea,spl-input,spl-textarea,spl-autocomplete,spl-dropzone,spl-radio,spl-checkbox,spl-date-field,spl-select-option,.form-section,oc-button{display:block;margin:6px 0}</style>' });

/* eslint-disable no-undef -- everything below runs in the page */
function client(cfg) {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const site = { resume: [], easy: 0, experience: [], education: [] };
  let n = 20;
  const uid = (p = 'spl-form-element_') => p + ++n;
  const at = (el, name) => el.getAttribute(name) ?? '';
  const has = (el, name) => (el.hasAttribute(name) ? ' ' + name : '');
  const tell = (el, type, detail) => el.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
  const define = (tag, draw) => customElements.define(tag, class extends HTMLElement {
    connectedCallback() { if (!this.shadowRoot) draw(this, this.attachShadow({ mode: 'open' })); }
  });
  const label = (id, text, req) => `<label slot="label" class="c-spl-form-field-label" for="${id}" id="${id}-label"><span class="c-spl-form-field-label-wrapper"><slot name="label-content"></slot>${esc(text)}${req ? '<span class="c-spl-form-field-required-mark" aria-hidden="true">*</span>' : ''}</span></label>`;
  const slotted = '<slot name="label-content" slot="label-content"></slot>'; // hands the question on to the next component

  // ---- text ---------------------------------------------------------------
  define('spl-internal-form-field', (host, root) => { root.innerHTML = '<div class="c-spl-form-field"><slot name="label"></slot><slot class="c-spl-form-field-slot"></slot></div>'; });
  const textual = (draw) => (host, root) => {
    const id = host.id || (host.id = uid()), menu = at(host, 'menu'), named = at(host, 'aria-label');
    root.innerHTML = `<spl-internal-form-field>${named ? '' : label(id, at(host, 'label'), host.hasAttribute('required'))}${draw(`id="${id}" aria-required="${host.hasAttribute('required')}"${named ? ` aria-label="${esc(named)}"` : ''}${menu ? ` role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="${menu}"` : ''}`, at(host, 'type') || 'text')}</spl-internal-form-field>`;
    host.input = root.querySelector('input, textarea');
    host.value = '';
    host.input.addEventListener('input', () => { host.value = host.input.value; tell(host, 'spl-input', host.value); });
  };
  define('spl-input', textual((attrs, type) => `<div class="c-spl-input-grid"><div class="c-spl-input-wrapper"><input class="c-spl-input" type="${type}" autocomplete="off" ${attrs}></div></div>`));
  define('spl-textarea', textual((attrs) => `<div class="c-spl-textarea-wrapper"><textarea rows="4" class="c-spl-textarea" ${attrs}></textarea></div>`));
  define('spl-number-field', (host, root) => {
    root.innerHTML = `<spl-input id="${host.id}" type="number"${has(host, 'required')}>${slotted}</spl-input>`;
    host.value = '';
    host.addEventListener('spl-input', (e) => { host.value = e.detail; });
  });

  // ---- lists: the options are drawn two shadow roots below the menu ---------
  define('spl-dropdown-item', (host, root) => { root.innerHTML = '<div class="c-spl-dropdown-item" role="option" aria-selected="false" aria-disabled="false"><slot></slot></div>'; });
  define('spl-select-option', (host, root) => { root.innerHTML = '<spl-dropdown-item><slot></slot></spl-dropdown-item>'; });
  define('spl-dropdown', (host, root) => {
    root.innerHTML = '<div class="c-spl-dropdown c-spl-dropdown--close"><span class="c-spl-dropdown-trigger"><slot name="trigger"></slot></span><div class="c-spl-dropdown-menu-wrapper" style="display:none"><div class="c-spl-dropdown-menu"><slot name="menu"></slot></div></div></div>';
    host.show = (on) => { root.firstChild.classList.toggle('c-spl-dropdown--close', !on); root.firstChild.lastChild.style.display = on ? '' : 'none'; };
  });
  const MANUAL = 'Cannot find your city? Click here to fill in manually';
  const LISTS = {
    places: ['Austin, AR, US', 'Austin, MN, US', 'Austin, TX, US', 'Austintown, OH, US', 'Dallas, TX, US', 'San Marcos, TX, US', 'London, England, GB'],
    titles: ['Senior Data Engineer', 'Data Analyst', 'Data Analytics Manager'], companies: ['Northwind Traders', 'Contoso Ltd'],
    schools: ['University of Texas at Austin', 'University of Texas at Dallas', 'Texas State University'],
  };
  define('spl-autocomplete', (host, root) => {
    const id = host.id || (host.id = uid()), min = +at(host, 'min-query-length'), free = host.hasAttribute('allow-custom-values');
    root.innerHTML = `<div><spl-internal-form-field><spl-dropdown class="c-spl-autocomplete-dropdown"><div slot="trigger" class="c-spl-autocomplete-trigger"><spl-input id="${id}" menu="menu-${id}" label="${esc(at(host, 'label'))}"${has(host, 'required')}>${slotted}</spl-input></div><div slot="menu" id="menu-${id}" role="listbox"></div></spl-dropdown></spl-internal-form-field></div>`;
    const input = root.querySelector('spl-input').input, menu = root.getElementById('menu-' + id), drop = root.querySelector('spl-dropdown');
    const show = (on) => { drop.show(on); input.setAttribute('aria-expanded', String(on)); };
    const pick = (text) => { host.value = input.value = text; show(false); tell(host, 'spl-change', text); };
    const search = () => {
      const q = input.value.trim().toLowerCase().split(',')[0];
      if (q.length < min) return show(false);
      const list = LISTS[at(host, 'source')] ?? JSON.parse(at(host, 'options') || '[]');
      const hits = list.filter((t) => !q || host.value || t.toLowerCase().includes(q));
      if (at(host, 'source') === 'places') hits.push(MANUAL);
      menu.replaceChildren(...hits.map((t) => {
        const o = document.createElement('spl-select-option');
        o.label = t;
        o.innerHTML = `<div class="c-spl-autocomplete-option-content">${esc(t)}</div>`;
        o.addEventListener('click', () => pick(t));
        return o;
      }));
      show(hits.length > 0);
    };
    let timer;
    host.value = '';
    input.addEventListener('click', search);
    input.addEventListener('input', () => { host.value = ''; clearTimeout(timer); timer = setTimeout(search, 300); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
    // Leaving: a name may be kept as typed, a city or a listed answer may not.
    input.addEventListener('blur', () => setTimeout(() => { if (root.activeElement) return; show(false); if (free) host.value = input.value.trim(); else if (input.value !== host.value) input.value = ''; }, 180));
  });

  // ---- phone: the country's list, then the number ---------------------------
  const COUNTRIES = [['AU', 'Australia', 61], ['CA', 'Canada', 1], ['DE', 'Germany', 49], ['IN', 'India', 91], ['MX', 'Mexico', 52], ['PK', 'Pakistan', 92], ['PR', 'Puerto Rico', 1], ['GB', 'United Kingdom', 44], ['US', 'United States', 1]];
  define('spl-dropdown-search', (host, root) => {
    root.innerHTML = '<div class="c-spl-dropdown-search"><input autocomplete="off" class="c-spl-dropdown-search__input" type="text" placeholder="Search by country/region or code" aria-label="Search by country/region or code" role="combobox"></div>';
    root.querySelector('input').addEventListener('input', (e) => tell(host, 'spl-search', e.target.value));
  });
  define('spl-select', (host, root) => {
    root.innerHTML = `<div class="c-spl-select c-spl-select--close"><button type="button" class="c-spl-select-field" role="combobox" aria-haspopup="listbox" aria-label="Country code" id="${host.id}" aria-expanded="false" aria-controls="${host.id}-menu" style="min-width:60px;min-height:30px"><div class="c-spl-select-content"><slot name="triggerPrefix"></slot></div></button><div class="c-spl-dropdown-menu-wrapper" style="display:none"><div id="${host.id}-menu" role="listbox"><slot name="search"></slot><slot></slot></div></div></div>`;
    const button = root.querySelector('button'), menu = root.querySelector('.c-spl-dropdown-menu-wrapper');
    const show = (on) => { menu.style.display = on ? '' : 'none'; button.setAttribute('aria-expanded', String(on)); };
    button.addEventListener('click', () => show(menu.style.display === 'none'));
    button.addEventListener('keydown', (e) => { if (e.key === 'Escape') show(false); });
    const options = [...host.querySelectorAll('spl-select-option')];
    host.addEventListener('spl-search', (e) => options.forEach((o) => { o.style.display = o.textContent.toLowerCase().includes(e.detail.trim().toLowerCase()) ? '' : 'none'; }));
    options.forEach((o) => o.addEventListener('click', () => { host.value = at(o, 'value'); host.querySelector('[slot=triggerPrefix] span').textContent = o.querySelector('[class$=code]').textContent; show(false); }));
  });
  define('spl-phone-field', (host, root) => {
    const options = COUNTRIES.map(([iso, name, code]) => `<spl-select-option class="c-spl-phone-field-select-option" value="${iso}" label="${name}"><div class="c-spl-phone-field-select-option-container"><span class="c-spl-phone-field-select-option-container-country">${name}</span> <span class="c-spl-phone-field-select-option-container-code">+${code}</span></div></spl-select-option>`).join('');
    const code = () => COUNTRIES.find(([iso]) => iso === select.value)[2];
    root.innerHTML = `<div class="c-spl-phone-field"><spl-internal-form-field>${label(host.id, at(host, 'label'), true)}<div class="c-spl-phone-field-content" role="group" aria-labelledby="${host.id}-label"><spl-tooltip><spl-select class="c-spl-phone-field-select" id="spl-form-element_12"><div slot="triggerPrefix" class="c-spl-phone-field-selected"><span dir="ltr">+${COUNTRIES.find(([iso]) => iso === cfg.phone)[2]}</span></div><spl-dropdown-search slot="search"></spl-dropdown-search>${options}</spl-select></spl-tooltip><spl-tooltip><spl-input class="c-spl-phone-field-input" id="${host.id}" type="tel" aria-label="Phone number" required></spl-input></spl-tooltip></div></spl-internal-form-field></div>`;
    const select = root.querySelector('spl-select'), input = root.querySelector('spl-input');
    select.value = cfg.phone;
    host.number = () => { const v = input.value.trim(); return !v ? '' : (v.startsWith('+') ? '+' : `+${code()}`) + v.replace(/\D/g, ''); };
  });

  // ---- files, buttons, ticks, choices, months -------------------------------
  define('spl-dropzone', (host, root) => {
    const id = uid('spl-dropzone-file-input-');
    root.innerHTML = `<div class="c-spl-dropzone-wrapper c-spl-dropzone"><label for="${id}"><span class="c-spl-dropzone-label c-spl-dropzone-label-browse">Choose a file</span><span class="c-spl-dropzone-label"> or drop it here</span></label><input type="file" id="${id}" accept=".pdf,.doc,.docx,.rtf,.txt" style="position:absolute;width:1px;height:1px;opacity:0"><span class="c-spl-dropzone-label c-spl-dropzone-label-restriction">10MB size limit</span></div><ul class="c-spl-file-list"></ul>`;
    const input = root.querySelector('input'), zone = root.firstChild, list = root.querySelector('ul');
    const take = (file) => {
      if (!file) return;
      if (host.hasAttribute('hidefilelist')) { site.easy++; return; } // "Easy Apply": reads the resume to prefill the form
      site.resume.push(file.name);
      list.innerHTML = site.resume.map((name) => `<li class="c-spl-file-item"><span class="c-spl-file-list-item-name">${esc(name)}</span><button type="button" aria-label="Delete file ${esc(name)}">x</button></li>`).join('');
      list.querySelectorAll('button').forEach((b) => { b.onclick = () => { site.resume = []; list.innerHTML = ''; }; });
    };
    input.addEventListener('change', () => { const file = input.files[0]; input.value = ''; take(file); }); // taken: from here only the list shows it
    zone.addEventListener('dragover', (e) => e.preventDefault());
    zone.addEventListener('drop', (e) => { e.preventDefault(); take(e.dataTransfer.files[0]); });
  });
  define('spl-button', (host, root) => { root.innerHTML = '<button class="c-spl-button-wrapper c-spl-button" type="button" aria-expanded="false"><div class="c-spl-button__content"><slot></slot></div></button>'; }); // its words and its name stay outside
  define('spl-checkbox', (host, root) => {
    const id = uid('spl-checkbox-');
    root.innerHTML = `<div class="c-spl-checkbox"><input type="checkbox" class="c-spl-checkbox-input" id="${id}" aria-required="${host.hasAttribute('required')}"><label for="${id}" class="c-spl-checkbox-label"><slot name="label-content"></slot>${esc(at(host, 'label'))}${host.hasAttribute('required') ? '<span aria-hidden="true">*</span>' : ''}</label></div>`;
    root.querySelector('input').addEventListener('change', (e) => { host.checked = e.target.checked; tell(host, 'spl-change', host.checked); });
  });
  define('spl-radio-group', (host, root) => {
    const id = uid();
    root.innerHTML = `<spl-internal-form-field><label slot="label" class="c-spl-form-field-label" id="${id}-label"><slot name="label-content"></slot>${host.hasAttribute('required') ? '<span aria-hidden="true">*</span>' : ''}</label><fieldset class="c-spl-radio-group c-spl-radio-group--vertical" role="radiogroup" aria-labelledby="${id}-label"><slot></slot></fieldset></spl-internal-form-field>`;
    host.value = '';
    host.addEventListener('spl-radio-picked', (e) => { host.value = e.detail; host.querySelectorAll('spl-radio').forEach((r) => r.mark(at(r, 'label') === host.value)); });
  });
  define('spl-radio', (host, root) => {
    const id = uid('spl-radio-'), text = at(host, 'label'), pick = () => tell(host, 'spl-radio-picked', text);
    if (cfg.radio === 'input') {
      root.innerHTML = `<span class="c-spl-radio"><input type="radio" id="${id}" value="${esc(text)}"><label for="${id}">${esc(text)}</label></span>`;
      host.mark = (on) => { root.querySelector('input').checked = on; };
      root.querySelector('input').addEventListener('change', pick);
      return;
    }
    root.innerHTML = `<div class="c-spl-radio"><div class="c-spl-radio__ring" style="display:inline-block;width:12px;height:12px;border:1px solid"></div><label>${esc(text)}</label></div>`;
    host.setAttribute('role', 'radio');
    host.tabIndex = 0;
    host.mark = (on) => host.setAttribute('aria-checked', String(on));
    host.mark(false);
    host.addEventListener('click', pick);
  });
  // flatpickr reading typed text as "Y-m-d": a year anywhere, then month and day right behind it.
  const typedMonth = (s) => { const m = /(\d{4}).(\d\d|\d)/.exec(s) ?? /(\d{4})/.exec(s); return m ? `${m[1]}-${(m[2] ?? '1').padStart(2, '0')}` : ''; };
  define('spl-date-picker', (host, root) => {
    root.innerHTML = `<div class="c-spl-input-wrapper"><input type="text" class="c-spl-date-picker-input c-spl-input" aria-haspopup="grid" aria-label="${esc(at(host, 'name'))}" placeholder="Pick a date"></div>`;
    const input = root.querySelector('input'), field = host.getRootNode().host;
    const read = () => { field.value = typedMonth(input.value); input.value = field.value && `${field.value}-01`; };
    input.addEventListener('blur', read);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') read(); });
  });
  define('spl-date-field', (host, root) => { host.value = ''; root.innerHTML = `<spl-internal-form-field>${label(uid(), at(host, 'label'), host.hasAttribute('required'))}<spl-date-picker name="${esc(at(host, 'label'))}"></spl-date-picker></spl-internal-form-field>`; });

  // ---- the form itself: plain elements with data-test hooks ------------------
  const app = document.getElementById('app'), $ = (s, el = app) => el.querySelector(s), byId = (id) => document.getElementById(id);
  const title = (t, req) => `<spl-typography-title data-test="section-title"><b>${t}</b>${req ? ' <span data-test="section-required-mark">*</span>' : ''}</spl-typography-title>`;
  const input = (id, text, extra = '') => `<oc-input><spl-input id="${id}" label="${text}" type="text" ${extra}></spl-input></oc-input>`;
  const button = (test, text, name) => `<oc-button data-test="${test}"><spl-button${name ? ` aria-label="${name}"` : ''}><span>${text}</span></spl-button></oc-button>`;
  const place = (text, extra = '') => `<oc-location-autocomplete><spl-autocomplete data-test="location-autocomplete" min-query-length="3" source="places" label="${text}" ${extra}></spl-autocomplete></oc-location-autocomplete>`;
  const search = (test, source, text) => `<spl-autocomplete data-test="${test}" id="${uid('entry-')}" label="${text}" min-query-length="3" source="${source}" allow-custom-values></spl-autocomplete>`;
  const dates = (kind) => ['From', 'To'].map((d) => `<oc-datepicker data-test="${kind}-date-${d.toLowerCase()}"><spl-date-field type="month-year" label="${d}" required></spl-date-field></oc-datepicker>`).join('');
  const words = (kind) => `<oc-textarea data-test="${kind}-description"><spl-textarea label="Description"></spl-textarea></oc-textarea>`;
  const EDITOR = {
    experience: () => `<oc-job-title-autocomplete>${search('job-title-autocomplete', 'titles', 'Title')}</oc-job-title-autocomplete><oc-company-autocomplete>${search('company-autocomplete', 'companies', 'Company')}</oc-company-autocomplete>${place('Office location')}${words('experience')}${dates('experience')}<oc-checkbox data-test="experience-current"><spl-checkbox label="I currently work here"></spl-checkbox></oc-checkbox>`,
    education: () => `<oc-institution-autocomplete>${search('institution-autocomplete', 'schools', 'Institution')}</oc-institution-autocomplete><oc-input data-test="education-major"><spl-input label="Major"></spl-input></oc-input><oc-input data-test="education-degree"><spl-input label="Degree"></spl-input></oc-input>${place('School location')}${words('education')}${dates('education')}<oc-checkbox data-test="education-current"><spl-checkbox label="I currently attend"></spl-checkbox></oc-checkbox>`,
  };
  const draft = (kind) => {
    const box = $(`[data-test=${kind}-edit-form]`);
    if (!box) return {};
    const v = (test) => $(`[data-test=${test}]`, box)?.value ?? '', inner = (test) => $(`[data-test=${test}] > *`, box)?.value ?? '';
    return { name: v(kind === 'experience' ? 'job-title-autocomplete' : 'institution-autocomplete'), company: v('company-autocomplete'), location: v('location-autocomplete'), major: inner('education-major'), degree: inner('education-degree'), description: inner(`${kind}-description`), from: inner(`${kind}-date-from`), to: inner(`${kind}-date-to`), current: !!$(`[data-test=${kind}-current] > *`, box)?.checked };
  };
  const section = (kind, text) => `<oc-${kind}><div class="form-section" data-test="${kind}"><div>${title(text)}${button(`add-${kind}`, 'Add', `Add ${kind} entry`)}</div><p role="alert"></p><div class="entries"></div></div></oc-${kind}>`;
  const add = (kind) => { // one editor at a time; only Save keeps it
    if ($(`[data-test=${kind}-edit-form]`)) return;
    const entry = document.createElement(`oc-${kind}-entry`);
    $(`[data-test=${kind}] .entries`).append(entry);
    entry.innerHTML = `<oc-${kind}-edit-form><div data-test="${kind}-edit-form" class="${kind}-edit-form spl-flex"><div class="edit-form-panel"><p>Fields marked with * are required.</p>${EDITOR[kind]()}${button(`${kind}-cancel`, 'Cancel')}${button(`${kind}-save`, 'Save', `Save ${kind} entry`)}</div></div></oc-${kind}-edit-form>`;
    $(`[data-test=${kind}-cancel]`, entry).addEventListener('click', () => entry.remove());
    $(`[data-test=${kind}-save]`, entry).addEventListener('click', () => {
      const d = draft(kind), missing = [!d.name && 'name', !d.from && 'From', !d.to && !d.current && 'To'].filter(Boolean);
      $(`[data-test=${kind}] [role=alert]`).textContent = missing.length ? `Please provide ${missing.join(', ')}` : '';
      if (missing.length) return;
      site[kind].push([d.name, kind === 'experience' ? d.company : `${d.degree}, ${d.major}`, d.from, d.current ? 'present' : d.to].join(' / '));
      entry.innerHTML = `<div data-test="${kind}-entry"><p>${esc(site[kind].at(-1))}</p></div>`;
    });
  };
  const first = () => {
    app.innerHTML = `<oc-oneclick-form><div>
      <oc-easy-apply><div class="form-section" data-test="easy-apply-container">${title('Easy Apply')}<p>Choose an option to autocomplete your application. You can still fill your profile manually.</p><oc-apply-with-resume><spl-form-field><spl-dropzone data-test="apply-with-resume-container" hidefilelist></spl-dropzone></spl-form-field></oc-apply-with-resume></div></oc-easy-apply>
      <oc-personal-information><div class="form-section" data-test="personal-information">${title('Personal information')}<p>Fields marked with * are required.</p>${input('first-name-input', 'First name', 'required')}${input('last-name-input', 'Last name', 'required')}${input('email-input', 'Email', 'required').replace('type="text"', 'type="email"')}${input('confirm-email-input', 'Confirm your email', 'required').replace('type="text"', 'type="email"')}<div data-test="personal-info-location">${place('City', 'id="spl-form-element_10" required')}</div><oc-phone-number><spl-phone-field id="spl-form-element_5" label="Phone number" required></spl-phone-field></oc-phone-number></div></oc-personal-information>
      ${section('experience', 'Experience')}${section('education', 'Education')}
      <oc-web><div class="form-section" data-test="web">${title('Your Profiles')}${input('linkedin-input', 'LinkedIn')}${input('facebook-input', 'Facebook')}${input('twitter-input', 'X (fka Twitter)')}${input('website-input', 'Website')}</div></oc-web>
      <oc-resume-upload><div class="form-section" data-test="resume-upload-container">${title('Resume', true)}<spl-form-field><spl-dropzone data-test="resume-upload" enablefiledeletions></spl-dropzone></spl-form-field></div></oc-resume-upload>
      <oc-hiring-manager-message><div class="form-section" data-test="hiring-manager-message-container">${title('Message to the Hiring Team')}<oc-textarea data-test="hiring-manager-message-text"><spl-textarea id="hiring-manager-message-input" label="Let the company know about your interest working there"></spl-textarea></oc-textarea></div></oc-hiring-manager-message>
      <oc-nav-first-page><footer data-test="footer">${cfg.single ? button('footer-submit', 'Submit') : button('footer-next', 'Next')}</footer></oc-nav-first-page></div></oc-oneclick-form>`;
    for (const kind of ['experience', 'education']) $(`[data-test=add-${kind}]`).addEventListener('click', () => add(kind));
  };
  const screening = () => {
    app.innerHTML = `<oc-screening-questions><div class="form-section"><h2>Preliminary questions</h2><oc-screening-questions-form><sr-screening-questions-form></sr-screening-questions-form></oc-screening-questions-form>
      <oc-consent-decisions><div data-test="consent">${cfg.consents.map((c) => `<spl-checkbox data-test="consent-box" data-fixture="${c.key}"${c.required ? ' required' : ''}><span slot="label-content">${esc(c.label)}</span></spl-checkbox>`).join('')}</div></oc-consent-decisions>
      <footer data-test="footer">${button('footer-back', 'Back')}${button('footer-submit', 'Submit')}</footer></div></oc-screening-questions>`;
  };
  define('sr-screening-questions-form', (host, root) => {
    // Ids are random on the real page: only data-fixture (ours) says which question is which.
    root.innerHTML = `<div>${cfg.questions.map((q) => `<div data-test="question-container" data-fixture="${q.key}"><sr-question-field-${q.kind}></sr-question-field-${q.kind}></div>`).join('')}</div>`;
    cfg.questions.forEach((q, i) => {
      const ask = `<span slot="label-content">${esc(q.label)}</span>`, attrs = `id="question_8f2e41c${i}-77aa-4d0e-9c1b-2f6a5be0c3d${i}"${q.required === false ? '' : ' required'}`;
      const box = root.querySelector(`[data-fixture=${q.key}] > *`).attachShadow({ mode: 'open' });
      box.innerHTML = { text: `<spl-input ${attrs}>${ask}</spl-input>`, number: `<spl-number-field ${attrs}>${ask}</spl-number-field>`, textarea: `<spl-textarea ${attrs}>${ask}</spl-textarea>`, checkbox: `<spl-checkbox ${attrs}>${ask}</spl-checkbox>`,
        select: `<spl-autocomplete ${attrs} aria-label="${esc(q.label)}" options="${esc(JSON.stringify(q.options))}">${ask}</spl-autocomplete>`,
        radio: `<spl-radio-group ${attrs}>${ask}${(q.options ?? ['Yes', 'No']).map((o) => `<spl-radio label="${esc(o)}"></spl-radio>`).join('')}</spl-radio-group>` }[q.kind];
      site[q.key] = () => { const c = box.firstElementChild; return q.kind === 'checkbox' ? c.checked || '' : c.value; };
    });
    for (const c of cfg.consents) site[c.key] = () => app.querySelector(`[data-fixture=${c.key}]`).checked || '';
  });
  if (cfg.questions) screening(); else first();
  $('[data-test=footer-submit]')?.addEventListener('click', () => { // the site sends only what is complete, then thanks
    const a = window.__answers(), need = cfg.questions ? [...cfg.questions, ...cfg.consents].filter((q) => q.required !== false && (q.kind || q.required)).map((q) => q.key) : ['first', 'last', 'email', 'confirm', 'city', 'phone', 'resume'];
    if (need.some((k) => !String(a[k] ?? ''))) return;
    window.__submitted = (window.__submitted || 0) + 1;
    app.firstElementChild.hidden = true;
    app.insertAdjacentHTML('beforeend', '<oc-success-page-content><h2 data-test="success-page-confirmation">Thank you for applying</h2></oc-success-page-content>');
  });

  window.__answers = () => {
    if (cfg.questions) return Object.fromEntries([...cfg.questions, ...cfg.consents].map((q) => [q.key, site[q.key]()]));
    const v = (id) => byId(id).value, job = draft('experience');
    return { first: v('first-name-input'), last: v('last-name-input'), email: v('email-input'), confirm: v('confirm-email-input'), city: v('spl-form-element_10'), phone: byId('spl-form-element_5').number(), linkedin: v('linkedin-input'), facebook: v('facebook-input'), twitter: v('twitter-input'), website: v('website-input'), message: v('hiring-manager-message-input'),
      resume: site.resume, easy_apply: site.easy || '', experience: site.experience, education: site.education, job_title: job.name, job_company: job.company, job_from: job.from, job_to: job.to, job_current: job.current || '', job_description: job.description };
  };
}
/* eslint-enable no-undef */

// ---- a person at the keyboard ------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function type(page, selector, text) {
  const el = await page.waitForSelector(selector);
  await el.click();
  await page.keyboard.type(text, { delay: 4 });
}
/** Type into a search box and click the suggestion with exactly this text. */
export async function choose(page, host, query, option) {
  if (query) await type(page, `${host} >>> input`, query); else await (await page.waitForSelector(`${host} >>> input`)).click();
  for (let i = 0; i < 40; i++, await sleep(100)) {
    for (const o of await page.$$(`${host} >>> spl-select-option`)) {
      if ((await o.evaluate((e) => (e.checkVisibility() ? e.textContent.trim() : ''))) === option) { await o.click(); return sleep(250); }
    }
  }
  throw new Error(`no "${option}" offered by ${host}`);
}
/** Mouse click in the middle of a button whose text is slotted into it. */
export async function press(page, test) {
  const button = await page.waitForSelector(`[data-test="${test}"] >>> button`);
  await button.scrollIntoView();
  const r = await button.boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}
export async function person(page) {
  for (const [id, text] of [['first-name', 'Jordan'], ['last-name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['confirm-email', 'jordan.testwell@example.com'], ['linkedin', 'https://www.linkedin.com/in/jordan-testwell-example'], ['twitter', 'https://x.com/jordan_testwell_ex'], ['website', 'https://jordan.example.com']]) await type(page, `spl-input#${id}-input >>> input`, text);
  await choose(page, '[data-test="personal-info-location"] spl-autocomplete', 'Austin', 'Austin, TX, US');
  await (await page.$('spl-phone-field >>> spl-select >>> button')).click();
  await type(page, 'spl-phone-field >>> spl-dropdown-search >>> input', 'United States');
  await (await page.$('spl-phone-field >>> spl-select-option[value="US"]')).click();
  await type(page, 'spl-phone-field >>> input[type="tel"]', '5125550143');
  await resume(page);
}
export async function resume(page) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await (await page.$('spl-dropzone[data-test="resume-upload"] >>> input')).uploadFile(file);
  await sleep(300);
}
