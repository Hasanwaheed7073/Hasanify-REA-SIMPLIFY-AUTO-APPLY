/**
 * Building blocks for Teamtailor application pages: Rails + Stimulus markup and
 * controllers (tags, classes, ids, names and the logic of the public scripts:
 * phone-input, forms--inputs--upload with Dropzone 5, forms--inputs--choice,
 * forms--inputs--location, careersite--form). The controllers are rewritten
 * here in short form; the order of events is the one of the real site.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const star = '<sup data-asterisk="true" class="ml-4 font-normal opacity-75" aria-hidden="true">*</sup><span class="sr-only">Required</span>';
const FIELD = 'rounded-md px-16 w-full sm:px-24 border-2 border-white text-gray-700 text-md shadow-form element-to-focus h-70';
const LABEL = 'font-medium sm:w-auto block leading-light mb-12 text-xl';
const describe = (t) => (t ? `<div class="mt-8 opacity-90 text-base font-normal prose company-links">${t}</div>` : '');
const suggestion = '<div class="mt-8 flex hidden flex-wrap items-center" data-forms--inputs--text-target="suggestionElementContainer"><span class="ml-4"> Did you mean <button type="button" class="underline"></button> </span></div>';
let uid = 5204880;
const hidden = (n) => `<input type="hidden" value="${1004900 + n}" name="candidate[answers_attributes][${n}][question_id]" id="candidate_answers_attributes_${n}_question_id"><input type="hidden" value="${73256600 + n}" name="candidate[answers_attributes][${n}][picked_question_id]" id="candidate_answers_attributes_${n}_picked_question_id">`;
const question = (n, inner) => `<div class=""><div class="question mb-48" data-question-mandatory="true">${hidden(n)}${inner}</div></div>`;
const legend = (label, desc, required, id) => `<legend class="${LABEL}"${id ? ` id="${id}"` : ''}> <span class="block">${label}${required ? star : ''}</span> ${describe(desc)}</legend>`;

/** Yes/No question. `qualifying` ones sit outside and unlock the rest of the form. */
export function yesNo(n, label, { desc, required = true, qualifying = false } = {}) {
  const id = (uid += 8);
  const radio = (v, t) => `<div class="choice-input-wrapper focus-within:ring-2"><input class="choice-input-wrapper__input form-radio text-current" id="boolean-${id}-${v}" type="radio" value="${v}" name="candidate[answers_attributes][${n}][boolean]"> <label for="boolean-${id}-${v}" class="choice-input-wrapper__label text-gray-700"> ${t} </label></div>`;
  const field = `<fieldset id="id_${id}">${legend(label, desc, required)}<div class="flex text-gray-700" data-controller="forms--inputs--boolean">${radio('true', 'Yes')}${radio('false', 'No')}</div></fieldset>`;
  return qualifying ? `<div data-careersite--form-target="qualifyingAnswers">${hidden(n)}${field}</div>` : question(n, field);
}

/** Text, textarea or number question. */
export function answer(n, label, { kind = 'text', desc, required = true } = {}) {
  const id = `candidate_answers_attributes_${n}_${kind === 'number' ? 'number' : 'text'}`;
  const name = `candidate[answers_attributes][${n}][${kind === 'number' ? 'number' : 'text'}]`;
  const box = kind === 'textarea' ? `<textarea class="${FIELD} resize-y" rows="3" name="${name}" id="${id}"></textarea>`
    : kind === 'number' ? `<input pattern="[0-9]*" class="${FIELD}" inputmode="numeric" type="number" name="${name}" id="${id}">`
      : `<input class="${FIELD}" rows="1" type="text" name="${name}" id="${id}">`;
  return question(n, `<div class="group flex flex-col justify-between grow w-full" id="id_${(uid += 8)}" data-controller="forms--inputs--text tooltip"><label class="${LABEL}" for="${id}">${label}${required ? star : ''}</label>${desc ? `<div class="my-8 opacity-90 text-base font-normal prose">${desc}</div>` : ''}${box}${suggestion}</div>`);
}

const choiceInputs = (n, options, multi, name) => options.map((t, i) => `<div class="choice-input-wrapper max-w-full mb-8"><input class="choice-input-wrapper__input form-${multi ? 'checkbox' : 'radio'} text-current" data-forms--inputs--choice-target="${multi ? 'checkbox' : 'radio'}" type="${multi ? 'checkbox' : 'radio'}" value="${i + 1}" name="${name ?? `candidate[answers_attributes][${n}][${multi ? 'choices][]' : 'choice]'}`}" id="candidate_answers_attributes_${n}_${multi ? 'choices' : 'choice'}_${i + 1}"><label class="choice-input-wrapper__label text-gray-700" data-forms--inputs--choice-target="optionLabel" for="candidate_answers_attributes_${n}_${multi ? 'choices' : 'choice'}_${i + 1}">${t}</label></div>`).join('');

/** Single or multiple choice shown as buttons. */
export const choice = (n, label, options, { multi = false, required = true, name } = {}) =>
  question(n, `<fieldset id="id_${(uid += 8)}" class="group min-w-0">${legend(label, '', required)}<div class="flex flex-wrap mt-4 text-gray-700 -mb-8 flex-col" data-controller="forms--inputs--choice"><div class="flex flex-wrap">${choiceInputs(n, options, multi, name)}</div></div></fieldset>`);

/** The same question once it has many options: a menu button, with the real checkboxes in a hidden block. */
export function dropdown(n, label, options, { required = false } = {}) {
  const id = `id_${(uid += 8)}`, dd = `dropdown-08a5ee7${n}`;
  return question(n, `<fieldset id="${id}" class="group min-w-0">${legend(label, '', required, `${id}_label`)}
    <div class="flex flex-wrap mt-4 text-gray-700 -mb-8" data-controller="forms--inputs--choice" data-forms--inputs--choice-show-as-dropdown-value="true" data-forms--inputs--choice-multiple-value="true"><div class="w-full relative">
      <button type="button" role="button" id="trigger-${dd}" aria-required="false" aria-label="Select one or more options" aria-haspopup="menu" aria-expanded="false" aria-controls="${dd}" aria-labelledby="${id}_label ${id}_selected" class="mb-8 mr-8 select-none w-full"><span class="sr-only">Select one or more options</span>
        <div class="flex w-full items-center justify-between"><div class="min-w-0"><div id="${id}_selected" class="truncate"></div><span class="js-ph text-md text-gray-500 opacity-60"> Select one or more options </span></div></div></button>
      <div id="${dd}" role="menu" aria-labelledby="trigger-${dd}" class="absolute flex-col hidden bg-white rounded shadow-form z-dropdown">${options.map((t, i) => `<button type="button" role="menuitemcheckbox" class="block px-12 py-12 text-gray-700" aria-checked="false" data-value="${i + 1}"><div class="text-md flex w-full items-center py-4"><span>${t}</span></div></button>`).join('')}</div>
    </div><div class="flex flex-wrap hidden">${choiceInputs(n, options, true)}</div></div></fieldset>`);
}

const own = (key, label, auto, { type = 'text', required = true } = {}) => `<div class="group flex flex-col justify-between grow w-full mb-24" id="id_${(uid += 8)}" data-controller="forms--inputs--text tooltip"><label class="${LABEL}" for="candidate_${key}">${label}${required ? star : ''}</label><input autocomplete="${auto}" class="${FIELD}" maxlength="${type === 'email' ? 200 : 50}" type="${type}" name="candidate[${key}]" id="candidate_${key}">${suggestion}</div>`;

/** Name, e-mail and phone. `country` is the company's country: the phone widget starts there. */
export const personal = ({ country = 'us', address = false } = {}) => `<h2 class="lined-background my-24 text-center text-3xl"><span class="lined-background__text"> Personal information </span></h2>
  <div class="flex flex-col sm:flex-row">${own('first_name', 'First name', 'given-name')}${own('last_name', 'Last name', 'family-name')}</div>
  <div class="flex flex-col sm:flex-row">${own('email', 'Email', 'email', { type: 'email' })}
    <div id="id_${(uid += 8)}" class="flex flex-col justify-between grow w-full mb-24"><label class="${LABEL}" for="candidate_phone">Phone${star}</label><input autocomplete="tel" aria-label="Phone number with country code" class="${FIELD}" data-controller="phone-input" data-phone-input-country-value="${country}" type="tel" name="candidate[phone]" id="candidate_phone"></div></div>
  ${address ? `<div class="mb-24"><div class="group flex flex-col justify-between grow w-full" id="id_74432344" data-controller="forms--inputs--location"><label class="${LABEL}" for="candidate_location">Address</label><div class="relative w-full"><div>
    <input name="candidate[location][query]" autocomplete="street-address" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="id_74432344-location-listbox" aria-haspopup="listbox" aria-invalid="false" class="truncate ${FIELD}" value="" maxlength="200" data-1p-ignore="true" data-lpignore="true" data-form-type="other" placeholder="Start typing your address" type="text" id="candidate_location">
    ${['place_id', 'address', 'city', 'state', 'zip', 'country'].map((k) => `<input name="candidate[location][${k}]" type="hidden" id="candidate_${k}">`).join('')}</div>
    <div class="js-suggestions shadow-form z-dropdown absolute mt-4 hidden w-full rounded-md bg-white"><div class="p-8"><div class="flex flex-col" role="listbox" id="id_74432344-location-listbox" aria-hidden="true"></div><div class="js-none text-md hidden" role="status" aria-live="polite"> No results found </div></div></div></div></div></div>` : ''}`;

/** Dropzone field. `max` files; `name` is the text input that ends up holding the uploaded file's address. */
export const upload = (label, name, { max = 1, required = false, accept = '' } = {}) => `<div class="mb-24"><div data-controller="forms--inputs--upload" data-max="${max}" data-required="${required}" data-accept="${accept}" id="${name === 'resume_remote_url' ? 'upload_resume_field' : `id_${(uid += 8)}`}" class="flex flex-col justify-between grow w-full"><label class="${LABEL}" for="candidate_${name}">${label}${required ? star : ''}</label>
  <div class="relative w-full p-8 overflow-hidden bg-white border-2 rounded-md cursor-pointer h-70 group connect-input" data-forms--inputs--upload-target="trigger"><div class="flex items-center justify-center h-full p-12 border-dashed"><span class="dz-message"><span class="dz-message-inactive"><span data-forms--inputs--upload-target="desktopText"> Drop your file or <u>upload</u> </span></span></span></div></div>
  <div data-forms--inputs--upload-target="previewsContainer" class="w-full"></div><p class="mt-12 hidden items-center" data-forms--inputs--upload-target="errorContainer"><span data-forms--inputs--upload-target="errorMsg"></span></p></div></div>`;

export const coverLetter = `<div class="group flex flex-col justify-between grow w-full mb-24" id="id_5205016" data-controller="forms--inputs--text tooltip"><label class="${LABEL}" for="candidate_job_applications_attributes_0_cover_letter">Cover letter</label><textarea class="${FIELD} resize-y" rows="3" name="candidate[job_applications_attributes][0][cover_letter]" id="candidate_job_applications_attributes_0_cover_letter"></textarea>${suggestion}</div>`;

const consent = (key, text) => `<div class="mb-12"><div><div class="flex grow gap-x-16"><input name="candidate[${key}]" type="hidden" value="0"><input class="size-20 cursor-pointer" type="checkbox" value="1" name="candidate[${key}]" id="candidate_${key}"> <label class="cursor-pointer" for="candidate_${key}">${text}</label></div></div></div>`;
const consents = `<div class="ls-underline mt-48">${consent('consent_given', `<span class="sr-only">Required.</span>By submitting this application, I agree that I have read the <a class="privacy-policy" href="/privacy-policy">Privacy Policy</a> and confirm that Acme store my personal details to be able to process my job application.<sup data-asterisk="true" aria-hidden="true">*</sup>`)}${consent('consent_given_future_jobs', 'Yes, Acme can contact me directly about specific future job opportunities.')}</div>`;

const CSS = `.hidden{display:none!important}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.flex{display:flex}.relative{position:relative}.absolute{position:absolute}.pointer-events-none{pointer-events:none}.opacity-50{opacity:.5}
  form{max-width:650px;margin:auto}.h-70{height:70px;width:100%}textarea{height:90px!important}.z-dropdown{z-index:9;background:#fff}.iti__hide{display:none}.iti{display:flex}.iti__country-list{max-height:200px;overflow:auto}[role=menuitemcheckbox]{display:block}`;

const page = (body, script, title) => htmlPage(`
  <dialog id="cookies"><h2>This website uses cookies</h2><input type="checkbox" id="strictly_necessary" checked><label for="strictly_necessary">Strictly necessary</label><input type="checkbox" id="analytics"><label for="analytics">Analytics</label></dialog>
  <header class="header"><button type="button" id="trigger-dropdown-7c23" aria-label="Share page" aria-haspopup="menu" aria-expanded="false" aria-controls="dropdown-7c23"><span class="sr-only">Share page</span>…</button><div id="dropdown-7c23" role="menu" class="hidden"><button type="button" role="menuitem">LinkedIn</button></div></header>
  <main><h1>Senior Data Analyst</h1><turbo-frame id="application_form"><form id="job-application-form" class="mx-auto max-w-650" data-controller="careersite--form" novalidate action="/applications" method="post">
    <input type="hidden" name="candidate[referrer]" id="candidate_referrer"><input type="hidden" name="candidate[linkedin_url]" id="candidate_linkedin_url">${body}
    <input type="submit" name="commit" value="Submit application" class="block mx-auto py-16 px-40"></form></turbo-frame></main><script>(${script})()</script>`,
{ title: `${title} - Acme`, head: `<meta property="og:site_name" content="Acme"><style>${CSS}</style>` });

/** The whole page. `gate`: the qualifying questions; the rest stays disabled until all of them are "Yes". */
export const teamtailor = ({ gate = '', questions = '', rest, title = 'Senior Data Analyst' }) => page(
  `${gate ? `<div class="bg-gradient-qualyfing-questions -mx-32 rounded-[15px] px-32 py-24" id="gate"><div class="mb-48 space-y-24">${gate}</div><div class="js-unqualified hidden" aria-hidden="true"><p>You have to meet these requirements to be able to apply</p></div></div>` : ''}
   <div data-careersite--form-target="formContentWrapper"><div data-careersite--form-target="formContent">${questions}<div class="flex flex-col justify-center">${rest}${consents}</div></div></div>`, controllers, title);

/* Runs in the page. */
function controllers() {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#job-application-form'), notes = (window.__notes = {});

  // careersite--form: qualifying questions
  const gate = $('#gate'), wrap = $('[data-careersite--form-target=formContentWrapper]');
  const check = () => {
    const ok = $$('[data-careersite--form-target=qualifyingAnswers]').every((q) => $('input[value=true]', q).checked);
    wrap.classList.toggle('opacity-50', !ok); wrap.firstElementChild.classList.toggle('pointer-events-none', !ok);
    if (ok) wrap.removeAttribute('aria-disabled'); else wrap.setAttribute('aria-disabled', 'true');
    $$('a[href], button, input, textarea', wrap).forEach((e) => (ok ? e.removeAttribute('tabindex') : e.setAttribute('tabindex', '-1')));
  };
  if (gate) { gate.addEventListener('change', check); check(); }

  // phone-input: intl-tel-input 25, nationalMode off
  const LAND = [['af', 'Afghanistan', '93'], ['be', 'Belgium', '32'], ['ca', 'Canada', '1'], ['fr', 'France', '33'], ['de', 'Germany', '49'], ['lt', 'Lithuania', '370'], ['pe', 'Peru', '51'], ['se', 'Sweden', '46'], ['ch', 'Switzerland', '41'], ['gb', 'United Kingdom', '44'], ['us', 'United States', '1']];
  const VALID = { us: /^1[2-9]\d\d[2-9]\d{6}$/, ca: /^1[2-9]\d\d[2-9]\d{6}$/, pe: /^51(9\d{8}|[14-8]\d{7})$/, ch: /^41[1-9]\d{8}$/, lt: /^370[3-9]\d{7}$/, se: /^46[1-9]\d{6,9}$/, fr: /^33[1-9]\d{8}$/, de: /^49[1-9]\d{6,11}$/, be: /^32[1-9]\d{7,8}$/, gb: /^44[1-9]\d{9}$/, af: /^93[2-7]\d{8}$/ };
  const tel = $('#candidate_phone');
  let land = tel.dataset.phoneInputCountryValue.toLowerCase();
  const iti = document.createElement('div'); iti.className = 'iti iti--allow-dropdown iti--show-flags iti--inline-dropdown w-full';
  tel.replaceWith(iti);
  iti.innerHTML = `<div class="iti__country-container"><button type="button" class="iti__selected-country" aria-expanded="false" aria-haspopup="dialog" aria-controls="iti-0__dropdown-content"><div class="iti__flag"></div></button><div id="iti-0__dropdown-content" class="iti__dropdown-content iti__hide" role="dialog" aria-modal="true"><div class="iti__search-input-wrapper"><input id="iti-0__search-input" type="search" class="iti__search-input" placeholder="Search" role="combobox" aria-expanded="true" aria-label="Search" aria-controls="iti-0__country-listbox" aria-autocomplete="list" autocomplete="off"></div><ul class="iti__country-list" id="iti-0__country-listbox" role="listbox" aria-label="List of countries">${LAND.map(([c, n, d]) => `<li id="iti-0__item-${c}" class="iti__country" tabindex="-1" role="option" aria-selected="false"><div class="iti__flag iti__${c}"></div><span class="iti__country-name">${n}</span><span class="iti__dial-code">+${d}</span></li>`).join('')}</ul></div></div>`;
  iti.append(tel);
  const flag = $('.iti__selected-country', iti), list = $('.iti__dropdown-content', iti);
  const show = () => { const [, n, d] = LAND.find(([c]) => c === land); flag.setAttribute('aria-label', `Change country, selected ${n} (+${d})`); tel.placeholder = land === 'us' ? '+1 201-555-0123' : `+${d} 78 123 45 67`; };
  const digits = (s) => s.replace(/\D/g, '');
  const valid = (e164) => LAND.some(([c, , d]) => digits(e164).startsWith(d) && VALID[c].test(digits(e164)));
  const format = (e164) => (land === 'us' && VALID.us.test(digits(e164)) ? digits(e164).replace(/^1(\d{3})(\d{3})(\d{4})$/, '+1 $1-$2-$3') : e164);
  tel.addEventListener('input', () => {
    const v = tel.value.trim(), dial = LAND.find(([c]) => c === land)[2];
    if (v.startsWith('+')) { const hit = LAND.filter(([, , d]) => digits(v).startsWith(d)).sort((a, b) => b[2].length - a[2].length || (b[0] === 'us') - (a[0] === 'us'))[0]; if (hit) land = hit[0]; }
    let number = v.startsWith('+') ? `+${digits(v)}` : VALID[land].test(dial + digits(v)) ? `+${dial}${digits(v)}` : v;
    if (!v.startsWith('+') && !valid(number) && LAND.some(([, , d]) => v.startsWith(d)) && valid(`+${v}`)) number = `+${v}`;
    tel.value = number.startsWith('+') && valid(number) ? format(number) : number;
    tel.setAttribute('aria-invalid', String(!!number && !(number.startsWith('+') && valid(number)))); show();
  }, true);
  flag.addEventListener('click', () => list.classList.toggle('iti__hide'));
  $$('.iti__country', iti).forEach((li, i) => li.addEventListener('click', () => { land = LAND[i][0]; tel.value = `+${LAND[i][2]}`; list.classList.add('iti__hide'); show(); tel.focus(); }));
  show(); tel.setAttribute('aria-invalid', 'false');

  // forms--inputs--choice shown as a dropdown
  $$('[data-forms--inputs--choice-show-as-dropdown-value=true]').forEach((c) => {
    const btn = $('[aria-haspopup=menu]', c), menu = $('[role=menu]', c), out = $('.truncate', c);
    btn.addEventListener('click', () => { menu.classList.toggle('hidden'); btn.setAttribute('aria-expanded', String(!menu.classList.contains('hidden'))); });
    document.addEventListener('click', (e) => { if (!c.contains(e.target)) { menu.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); } });
    $$('[role=menuitemcheckbox]', c).forEach((item) => item.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const box = $(`input[type=checkbox][value="${item.dataset.value}"]`, c); box.checked = !box.checked; box.dispatchEvent(new Event('change', { bubbles: true }));
      const on = $$('input[type=checkbox]:checked', c); item.setAttribute('aria-checked', String(box.checked));
      out.textContent = on.map((b) => $(`label[for="${b.id}"]`).textContent.trim()).join(', '); $('.js-ph', c).classList.toggle('hidden', on.length > 0);
    }));
  });

  // forms--inputs--location: 3 characters, 500 ms pause, POST, then a list of buttons
  const loc = $('#candidate_location');
  if (loc) {
    const box = $('.js-suggestions'), ul = $('[role=listbox]', box), hid = (k, v) => { $(`#candidate_${k}`).value = v ?? ''; };
    const post = (u, b) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json());
    const open = (on) => { box.classList.toggle('hidden', !on); ul.setAttribute('aria-hidden', String(!on)); loc.setAttribute('aria-expanded', String(on)); };
    let timer = 0, seq = 0;
    loc.addEventListener('input', () => {
      clearTimeout(timer); ['place_id', 'address', 'city', 'state', 'zip', 'country'].forEach((k) => hid(k, ''));
      const q = loc.value.trim(); if (q.length < 3) return open(false);
      timer = setTimeout(async () => {
        const mine = ++seq, { predictions } = await post('/location_suggestions/autocomplete', { input: q }); if (mine !== seq) return;
        $('.js-none').classList.toggle('hidden', predictions.length > 0);
        ul.replaceChildren(...predictions.map((p, i) => { const b = document.createElement('button'); Object.assign(b, { type: 'button', id: `${ul.id}-option-${i}`, tabIndex: -1, className: 'flex items-center min-h-48 w-full' }); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false'); b.innerHTML = `<span class="whitespace-normal">${p.description}</span>`;
          b.addEventListener('click', async (e) => { e.preventDefault(); hid('place_id', p.place_id); open(false); const d = await post('/location_suggestions/place_details', { place_id: p.place_id }); for (const k of ['address', 'city', 'state', 'zip', 'country']) hid(k, d[k]); loc.value = p.description; loc.dispatchEvent(new Event('change', { bubbles: true })); }); return b; }));
        open(true);
      }, 500);
    });
    loc.addEventListener('blur', () => setTimeout(() => { if (!loc.closest('[data-controller]').contains(document.activeElement)) open(false); }, 200));
  }

  // forms--inputs--upload + Dropzone 5: the file input is thrown away and re-created after every change
  $$('[data-controller="forms--inputs--upload"]').forEach((root) => {
    const T = (n) => $(`[data-forms--inputs--upload-target=${n}]`, root), max = +root.dataset.max, required = root.dataset.required === 'true', label = $('label', root);
    const key = label.htmlFor.replace('candidate_', ''), files = []; let input; notes[key] = { attempts: 0, error: '' };
    const has = () => files.length > 0;
    const accessible = () => { input.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer'; input.id = label.htmlFor; input.setAttribute('aria-label', `Drop your file or upload, ${label.firstChild.textContent.trim()}`); };
    const toggle = () => { if (required) { input.required = true; input.disabled = has(); } T('trigger').classList.toggle('hidden', has()); };
    const remove = (f) => { files.splice(files.indexOf(f), 1); f.row.remove(); toggle(); setTimeout(accessible); };
    const fail = (f, msg) => { remove(f); notes[key].error = msg; T('errorMsg').textContent = msg; T('errorContainer').classList.remove('hidden'); accessible(); };
    const setup = () => {
      input?.remove(); input = document.createElement('input'); input.type = 'file'; input.className = 'dz-hidden-input'; if (root.dataset.accept) input.accept = root.dataset.accept;
      input.style.cssText = 'visibility:hidden;position:absolute;top:0;left:0;height:0;width:0'; T('trigger').append(input);
      // The real page never stops. Here the seventh file is ignored, so that a run which keeps re-attaching ends and can be compared.
      input.addEventListener('change', () => { if (notes[key].attempts < 7) for (const file of input.files) add(file); if (notes[key].attempts < 7) setup(); });
    };
    const add = async (file) => {
      const f = { file, row: document.createElement('div') }; notes[key].attempts++; files.push(f);
      f.row.innerHTML = `<div class="flex items-center w-full p-16 mb-8"><span class="js-name">${file.name}</span> <span class="js-state">Uploading…</span> <button type="button" title="Clear file selection">×</button><input value="" class="hidden" type="text" name="candidate[${key}]" disabled></div>`;
      $('button', f.row).onclick = () => remove(f); T('previewsContainer').append(f.row); T('errorContainer').classList.add('hidden'); notes[key].error = ''; toggle();
      if (files.length > max) return fail(f, 'You can not upload any more files.');
      try {
        const signed = await fetch('/uploads/presigned_data', { method: 'POST', body: JSON.stringify({ filename: file.name, contentType: file.type }) }).then((r) => { if (!r.ok) throw new Error('Server responded with ' + r.status + ' code.'); return r.json(); });
        const data = new FormData(); data.append('key', signed.fields.key); data.append('file', file);
        const res = await fetch(signed.url, { method: 'POST', body: data }); if (!files.includes(f)) return;
        Object.assign($('input', f.row), { value: res.headers.get('Location'), disabled: false }); $('.js-state', f.row).textContent = ''; accessible();
      } catch (e) { fail(f, e.message); }
    };
    setup(); accessible(); toggle();
  });

  window.__answers = () => {
    const out = {};
    for (const [name, value] of new FormData(form)) {
      const k = name.replace(/^candidate\[answers_attributes\]\[(\d+)\].*/, 'q$1').replace(/^candidate\[job_applications_attributes\]\[0\]/, '').replace(/^candidate/, '').replace(/^\[(\w+)\]\[(\w+)\]$/, '$1_$2').replace(/[[\]]/g, '');
      if (/_question_id|question_id\]|referrer|linkedin/.test(name) || (value instanceof File)) continue;
      if (/^consent/.test(k)) { out[k] = value === '1' ? 'agreed' : out[k] ?? ''; continue; }
      const label = /\[choices?\]/.test(name) || name.endsWith('_ids][]') ? $(`label[for="${$$(`[name="${name}"]`).find((e) => e.value === value).id}"]`).textContent.trim() : value;
      out[k] = k in out ? [].concat(out[k], label) : label;
    }
    for (const [k, n] of Object.entries(notes)) { out[`${k}_attempts`] = n.attempts; out[`${k}_error`] = n.error; }
    out.phone_invalid = tel.getAttribute('aria-invalid') === 'true' ? tel.value : '';
    return out;
  };
}

/** Answers to the page's own requests. */
export const uploads = {
  '/uploads/presigned_data': (req) => ({ type: 'application/json', delay: 120, body: JSON.stringify({ url: 'https://acme-uploads.s3.eu-west-1.amazonaws.com/', fields: { key: `uploads/${JSON.parse(req.postData()).filename.toLowerCase()}` } }) }),
  'https://acme-uploads.s3.eu-west-1.amazonaws.com/': (req) => ({ status: 201, type: 'application/xml', delay: 200, headers: { 'access-control-expose-headers': 'Location', Location: `https://acme-uploads.s3.eu-west-1.amazonaws.com/uploads%2F${/name="key"\r\n\r\nuploads\/([^\r]+)/.exec(req.postData() ?? '')?.[1] ?? 'jordan_testwell_resume.pdf'}` }, body: '<PostResponse/>' }),
};

/** For human(): choose the resume in the real file dialog opened by clicking `selector`. */
export async function chooseResume(page, selector) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(selector)]);
  await dialog.accept([file]);
}
