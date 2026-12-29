/**
 * JobAdder: clientapps.jobadder.com/<number>/<agency>/<job number>/<job>/apply, the form in an iframe on apply.jobadder.com.
 *
 * Tags, names and behaviour of the form as on two live forms and in the board's public script: jQuery 3.4 with Select2 v3
 * (not installed here, so its markup and its events are rebuilt below: it opens on mousedown, its list hangs at the end of the
 * body, a row is taken on mouseup) and libphonenumber. The page asks /country-code where the visitor is and sets the flag of
 * both numbers. Leaving a number box turns the text into the number that is sent: a "+" at the front decides the country,
 * otherwise the flag does. The page around the frame is shortened.
 */
import fs from 'node:fs';
import path from 'node:path';
import { getCountries, getCountryCallingCode } from 'libphonenumber-js';
import { htmlPage } from '../../harness/pages.mjs';

export const AT = 'https://clientapps.jobadder.com/10999/larkfield-search-group/654321/senior-data-analyst/apply';
const FORM = 'https://apply.jobadder.com/us2/1999/654321/qmzkfhwtrbnyxcjdlpsv2g8ahe';

const names = new Intl.DisplayNames(['en'], { type: 'region' }), says = (c) => ({ id: c, text: `${names.of(c)} (+${getCountryCallingCode(c)})` });
const COUNTRIES = [...['AU', 'HK', 'IN', 'NZ', 'SG', 'GB', 'US'].map(says), ...getCountries().map(says).sort((a, b) => a.text.localeCompare(b.text))];

function SITE() {
  const $ = (s, from = document) => from.querySelector(s), make = (html) => Object.assign(document.createElement('template'), { innerHTML: html }).content.firstElementChild;
  const data = [...document.querySelectorAll('.phone-number-country-list li')].map((li) => JSON.parse(li.textContent));
  let ids = 0;

  /** Select2 v3, one value: a link that opens the list, a small box for the keyboard, a list that moves to the end of the page. */
  function select2(input) {
    const nr = ++ids * 2, box = make(`<div class="select2-container country-list mr-2" id="s2id_autogen${nr - 1}"><a href="javascript:void(0)" class="select2-choice select2-default" tabindex="-1">   <span class="select2-chosen" id="select2-chosen-${nr}">...</span><abbr class="select2-search-choice-close"></abbr>   <span class="select2-arrow" role="presentation"><b role="presentation"></b></span></a><label for="s2id_autogen${nr}" class="select2-offscreen"></label><input class="select2-focusser select2-offscreen" type="text" aria-haspopup="true" role="button" aria-labelledby="select2-chosen-${nr}" id="s2id_autogen${nr}"></div>`);
    const drop = make(`<div class="select2-drop select2-display-none select2-with-searchbox">   <div class="select2-search">       <label for="s2id_autogen${nr}_search" class="select2-offscreen"></label>       <input type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" class="select2-input" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-owns="select2-results-${nr}" id="s2id_autogen${nr}_search" placeholder="">   </div>   <ul class="select2-results" role="listbox" id="select2-results-${nr}">   </ul></div>`);
    const choice = $('.select2-choice', box), focusser = $('.select2-focusser', box), search = $('.select2-input', drop), results = $('.select2-results', drop);
    box.append(drop); input.before(box); input.style.display = 'none'; input.tabIndex = -1;
    const isOpen = () => box.classList.contains('select2-dropdown-open'), rows = () => [...results.querySelectorAll('.select2-result-selectable')];
    const mark = (row) => { rows().forEach((r) => r.classList.toggle('select2-highlighted', r === row)); };
    const list = () => {
      const t = search.value.toUpperCase(), fits = data.filter((c) => c.text.toUpperCase().includes(t));
      results.innerHTML = fits.length ? fits.map((c) => `<li class="select2-results-dept-0 select2-result select2-result-selectable" role="presentation" data-id="${c.id}"><div class="select2-result-label" id="select2-result-label-${++ids + 100}" role="option"><span class="select2-match"></span><span class="flag flag-${c.id.toLowerCase()}"></span><span class="flag-text"> ${c.text}</span></div></li>`).join('') : '<li class="select2-no-results">No matches found</li>';
      mark(rows().find((r) => r.dataset.id === input.value) ?? rows()[0]);
    };
    const close = (focus) => { if (!isOpen()) return; $('#select2-drop-mask')?.remove(); drop.removeAttribute('id'); drop.style.display = 'none'; box.classList.remove('select2-dropdown-open', 'select2-container-active'); results.innerHTML = ''; search.value = ''; if (focus) focusser.focus(); };
    const open = () => {
      if (isOpen()) return;
      box.classList.add('select2-dropdown-open', 'select2-container-active');
      const mask = make('<div id="select2-drop-mask" class="select2-drop-mask"></div>'), at = box.getBoundingClientRect();
      mask.addEventListener('mousedown', (e) => { e.preventDefault(); close(true); });
      document.body.append(mask, drop); drop.id = 'select2-drop';
      Object.assign(drop.style, { display: 'block', left: `${at.left + scrollX}px`, top: `${at.bottom + scrollY}px` });
      search.value = focusser.value; focusser.value = ''; list(); search.focus();
    };
    const take = (row) => { if (!row) return; input.value = row.dataset.id; close(true); input.dispatchEvent(new Event('change', { bubbles: true })); };
    choice.addEventListener('mousedown', (e) => { e.preventDefault(); if (isOpen()) close(true); else open(); });
    focusser.addEventListener('input', open);
    focusser.addEventListener('keydown', (e) => { if (['ArrowDown', 'Enter'].includes(e.key)) { e.preventDefault(); open(); } });
    search.addEventListener('input', list);
    search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); take($('.select2-highlighted', results)); } else if (e.key === 'Escape') close(true); else if (e.key === 'Tab') { take($('.select2-highlighted', results)); } });
    results.addEventListener('mousemove', (e) => mark(e.target.closest('.select2-result-selectable')));
    results.addEventListener('mouseup', (e) => { const row = e.target.closest('.select2-result-selectable'); if (row) { mark(row); take(row); } });
    return { flag: $('.select2-chosen', box) };
  }

  /** One phone number: flag, box, and the two hidden values that are sent. */
  function phone(box) {
    const part = (end) => $(`input[name$="${end}"]`, box), input = part('FormattedNumber'), number = part('NormalizedNumber'), code = part('CountryCode'), list = $('input.country-list', box), warning = $('.phone-number-validation', box);
    const { flag } = select2(list);
    let as = new libphonenumber.AsYouType(), formatting = true;
    const country = (c) => { code.value = list.value = c; flag.innerHTML = `<span class="flag flag-${c.toLowerCase()}"></span>`; };
    const pretty = () => {
      const seen = new libphonenumber.AsYouType(); seen.input(input.value);
      const said = seen.getCountry(); // only a number with a "+" says its country
      if (said && said !== code.value) { as = new libphonenumber.AsYouType(said); country(said); }
      as.reset(); input.value = as.input(input.value);
    };
    const read = () => {
      if (!input.value) return;
      try { const p = libphonenumber.parsePhoneNumber(input.value, code.value); number.value = p.isValid() ? p.number : ''; } catch { number.value = ''; }
      pretty();
      warning.style.display = number.value ? 'none' : 'block';
    };
    const atEnd = () => input.selectionStart === input.value.length;
    input.addEventListener('focus', () => { warning.style.display = 'none'; });
    input.addEventListener('keyup', (e) => { if (e.keyCode === 8 || !atEnd()) formatting = false; else { formatting = true; pretty(); } });
    for (const what of ['paste', 'mouseup']) input.addEventListener(what, () => { if (!atEnd()) formatting = false; if (formatting && input.value) pretty(); });
    input.addEventListener('blur', () => { number.value = ''; formatting = true; read(); });
    list.addEventListener('change', () => { country(list.value); as = new libphonenumber.AsYouType(code.value); read(); });
    return (c) => { if (c) { as = new libphonenumber.AsYouType(c); country(c); } };
  }
  const numbers = [...document.querySelectorAll('#form .phone-number')].map(phone);
  fetch('/country-code').then((r) => r.json()).then(({ CountryCode }) => numbers.forEach((set) => set(CountryCode)));

  for (const file of document.querySelectorAll('.btn-file input')) file.addEventListener('change', () => { const name = file.parentElement.parentElement.querySelector('.selected-file-name'); name.textContent = file.value.replace(/\\/g, '/').replace(/.*\//, ''); name.style.display = 'block'; });
  const letter = $('#CandidateCoverLetter').parentElement, note = $('#CandidateCoverNote').parentElement;
  $('#coverNoteType0').addEventListener('click', () => { letter.classList.remove('hide'); note.classList.add('hide'); });
  $('#coverNoteType1').addEventListener('click', () => { letter.classList.add('hide'); note.classList.remove('hide'); });
  $('#btnSubmit').addEventListener('click', () => { window.__submitted = (window.__submitted ?? 0) + 1; });
  window.__answers = () => Object.fromEntries([...new FormData($('#form'))].map(([k, v]) => [k, v instanceof File ? v.name : v]));
}

const number = (name, label, required) => `<label for="${name}">${label}</label><div class="form-field"><div class="phone-number"><div class="flex-row"><input class="country-list mr-2" type="text"><input class="formatted-number form-control" data-val="true" data-val-phone="Please enter a valid phone number" id="${name}_FormattedNumber" maxlength="50" name="${name}.FormattedNumber" ${required ? 'required="required"' : ''} type="text" value="">
<input id="${name}_NormalizedNumber" name="${name}.NormalizedNumber" type="hidden" value=""><input id="${name}_CountryCode" name="${name}.CountryCode" type="hidden" value=""></div><div><p class="phone-number-validation" style="display:none"><span class="warning">⚠</span> Please enter a valid phone number </p></div></div></div>`;
const text = (name, label) => `<label for="${name}">${label}</label><input class="form-control" data-val="true" data-val-required="Please enter your ${label.toLowerCase()}" id="${name}" maxlength="50" name="${name}" placeholder="${label}" type="text" value=""><span class="field-validation-valid" data-valmsg-for="${name}" data-valmsg-replace="true"></span>`;
const CSS = `<style>body{font:15px sans-serif;margin:0}#form-wrapper{max-width:600px;padding:16px}.two-cols,.flex-row{display:flex;gap:12px}.form-control{height:34px;width:270px}label{display:block}.check-inline label{display:inline-block;margin-right:16px}.hide,.select2-display-none{display:none}.btn-file{position:relative;display:block;overflow:hidden;padding:12px;background:#ddd;text-align:center}.btn-file input{position:absolute;inset:0;opacity:0;cursor:pointer;min-width:100%;min-height:100%}
.select2-container{position:relative;width:64px}.select2-choice{display:block;height:34px;border:1px solid #aaa}.flag{display:inline-block;width:20px;height:14px;background:#69c}.select2-offscreen{clip:rect(0 0 0 0)!important;width:1px!important;height:1px!important;border:0;margin:0;padding:0;overflow:hidden;position:absolute!important;outline:0;left:0;top:0}
.select2-drop-mask{position:fixed;inset:0;z-index:9998}.select2-drop{position:absolute;z-index:9999;width:320px;background:#fff;border:1px solid #aaa}.select2-results{max-height:200px;overflow-y:auto;margin:4px;padding:0;list-style:none}.select2-results li{padding:3px 7px}.select2-highlighted{background:#3875d7;color:#fff}.modal{display:none}</style>`;

/** visitor: the country the board finds for the visitor's address on the internet. */
export function jobadder({ job = 'Senior Data Analyst', agency = 'Larkfield Search Group', visitor = 'US' } = {}) {
  const form = htmlPage(`<div id="form-wrapper"><form action="/us2/1999/654321/qmzkfhwtrbnyxcjdlpsv2g8ahe" autocomplete="off" enctype="multipart/form-data" id="form" method="post" novalidate="novalidate"><div id="logo"></div><h1>${job}</h1><p>Please complete the form below to apply for this position</p>
<div id="apply-method"><div id="apply-resume"><span class="btn btn-primary btn-file full-width"> Upload your resume <input id="CandidateResume" name="CandidateResume" type="file"></span><div class="selected-file-name" style="display:none"></div></div><div id="apply-or"><span>or</span></div><div id="apply-later"><button type="button" id="btnApplyLater" name="btnApplyLater" class="btn full-width" title="Apply Later"> Apply Later </button></div></div>
<div class="form-field two-cols"><div class="col">${text('CandidateFirstName', 'First name')}</div><div class="col">${text('CandidateLastName', 'Last name')}</div></div><div class="form-field">${text('CandidateEmail', 'Email')}</div>
<div class="form-field"><ul class="phone-number-country-list" style="display:none">${COUNTRIES.map((c) => `<li>${JSON.stringify(c)}</li>`).join('')}</ul>${number('CandidatePhone', 'Phone')}${number('CandidateMobile', 'Mobile', true)}<span class="field-validation-valid" data-valmsg-for="CandidateMobile.FormattedNumber" data-valmsg-replace="true"></span></div>
<div class="form-field"><div class="form-field no-margin"><label class="visible-mobile">Cover note</label><span class="check-inline"><label for="coverNoteType0"><input type="radio" value="Attach" name="coverNoteType" id="coverNoteType0" checked> Attach </label><label for="coverNoteType1"><input type="radio" value="Write now" name="coverNoteType" id="coverNoteType1"> Write now </label></span></div>
<div class="form-field"><input type="file" name="CandidateCoverLetter" id="CandidateCoverLetter"></div><div class="hide form-field"><textarea class="form-control" cols="20" id="CandidateCoverNote" maxlength="1000" name="CandidateCoverNote" placeholder="Cover note" rows="2"></textarea></div></div>
<div id="apply-button"><input type="button" id="btnSubmit" name="btnSubmit" class="btn btn-primary" value="Apply Now" title="Apply Now"></div><input id="RmsInstance" name="RmsInstance" type="hidden" value="us2"><input id="StepstoneSource" name="StepstoneSource" type="hidden" value=""></form>
<div class="modal" id="modalApplyLater" data-backdrop="static" tabindex="-1" role="dialog"><form id="formApplyLater" action="/apply-later" novalidate><h1>Want to apply later?</h1><p>Enter your email address below to receive a reminder to apply.</p><input class="form-control" id="ApplyLaterEmail" name="Email" placeholder="Enter your email address" type="email" value=""><button type="submit" disabled>Send Reminder</button><button type="button">Cancel</button></form></div></div>
<div id="powered-by-jobAdder"><a title="JobAdder.com" href="//jobadder.com" target="_blank">JobAdder.com</a></div><script src="/scripts/default/form"></script><script>(${SITE})()</script>`, { title: '', head: CSS });
  const page = htmlPage(`<header class="main_header_area"><nav class="navbar"><ul class="nav navbar-nav"><li><a href="/10999/larkfield-search-group">Back To Jobs</a></li><li class="active"><a href="#home">Back To Top</a></li></ul></nav></header><section class="domain_search_area"><div class="main_title"><h2>${job}</h2></div></section>
<section class="pricing-area-two"><h4>Apply Today</h4><p>Please fill out as much information as possible.</p><iframe src="${FORM}" width="760" height="900" frameborder="0"></iframe></section><footer><p class="company_footer"><a href="https://larkfield.example/">Return to ${agency}</a></p><p class="copyright">All rights reserved | Powered by <a href="https://jobadder.com">JobAdder</a></p></footer>`, { title: `${job} | Jobs at ${agency}` });
  const lib = fs.readFileSync(path.join(import.meta.dirname, '../../node_modules/libphonenumber-js/bundle/libphonenumber-max.js'), 'utf8');
  return { html: page, routes: { [FORM]: form, 'https://apply.jobadder.com/scripts/default/form': { body: lib, type: 'text/javascript' }, 'https://apply.jobadder.com/country-code': { body: JSON.stringify({ CountryCode: visitor }), type: 'application/json', delay: 150 } } };
}

/** The form inside its frame, once the country is known, and a pair of hands in there. */
export async function inside(page) {
  const frame = await page.waitForFrame((f) => f.url().startsWith('https://apply.jobadder.com/'));
  await frame.waitForFunction(() => document.querySelector('#CandidateMobile_CountryCode')?.value);
  // The helpers for a page, at work inside the frame: what a frame doesn't have (the keyboard) comes from the page.
  const hands = new Proxy(frame, { get: (f, k) => { const from = k in f ? f : page; return typeof from[k] === 'function' ? from[k].bind(from) : from[k]; } });
  return { frame, hands };
}
