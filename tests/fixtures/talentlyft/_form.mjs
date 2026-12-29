/**
 * TalentLyft: https://<company>.talentlyft.com/jobs/<job>-<code>/new (plain HTML and jQuery; "Apply for this job" on the
 * posting only shows the form and adds /new to the address).
 *
 * From the real pages and the site's own public scripts (job.js, the page's inline script, its style sheet, its public API
 * description, and archived copies of forms with work history): every tag, class, name and label; the stars and "(required)" that
 * the style sheet hides, so that a person only sees "(Optional)" on the others; yes/no as two boxes with a tick and a cross and
 * no word at all, their question behind them in the page but above them on the screen; the file box that is replaced by a
 * Dropzone while the site still listens to both; flatpickr with a second box on top of the real one; entries copied from a
 * <template>, "+ Add" as a button inside a link; the hidden thank-you text. Shortened: the list of languages.
 *
 *   talentlyft({ company, title, place, personal: [q], entries: ['Experiences','Educations'], professional: [q], questions: [q], consent })
 *   q = { key, name?, type: text|email|phone|url|textarea|decimal|address|date|select|radio|checkbox|yesno|file, label, required, options }
 */
import { libPage } from '../../harness/pages.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const label = (q, own) => `<label class="control-label"> ${q.required ? '<abbr title="Required">*</abbr>' : ''} <span> ${esc(q.label)} </span> ${own && q.required ? '<span class="required">(required)</span>' : ''} </label>
  ${q.required ? '' : '<label class="control-label-optional"> <span>(Optional)</span> </label>'}`;
const error = (name) => `<small class="fv-error help-block" data-fv-error="${name}"></small>`;
const must = (q) => (q.required ? ' data-fv-not-empty="true" data-fv-not-empty___message="The field is required"' : '');
const HTML_TYPE = { email: 'email', phone: 'tel', url: 'url' };

function control(q, name, hint) {
  const box = (type, extra = '') => `<input class="form-control input-sm" type="${type}" name="${name}" placeholder="${esc(hint)}"${extra}${must(q)}>`;
  switch (q.type) {
    case 'textarea': return `<textarea rows="5" class="form-control input-sm" name="${name}" placeholder=""${must(q)}></textarea>`;
    case 'file': return `<input class="form-control input-file" type="file" name="${name}"${must(q)}>`;
    case 'decimal': return box('text', ' data-fv-numeric="true"');
    case 'phone': return box('tel', ' id="phone"');
    case 'address': return `<div class="autocomplete"><input class="form-control input-sm gaddress" type="text" id="address-${q.key}" name="${name}" placeholder="${esc(hint)}" autocomplete="none"${must(q)}></div>`;
    case 'date': return `<div class="input-group date datepicker"> <input class="form-control input-sm" readonly="readonly" name="${name}" placeholder="" type="text"${must(q)}> <span class="input-group-addon"> <span class="fa-calendar"></span> </span> </div>`;
    case 'select': return `<select class="form-control input-sm${q.required ? ' mandatory-field' : ''}" name="${name}"><option value="">Please choose</option>${q.options.map((o, i) => `<option value="${9000 + i}">${esc(o)}</option>`).join('')}</select>`;
    case 'radio': return q.options.map((o, i) => `<div class="radio"><label class="container-radio"><input type="radio" value="${9000 + i}" name="${name}"${q.required ? ' data-fv-choice="true" data-fv-choice___min="1"' : ''}><span class="checkmark"></span><span class="container-radio-label">${esc(o)}</span></label></div>`).join('\n');
    case 'checkbox': return q.options.map((o, i) => `<div class="checkbox"><label class="container-checkbox"><p>${esc(o)}</p><input type="checkbox" value="${9000 + i}" name="${name}"><span class="checkmark"></span></label></div>`).join('\n');
    default: return box(HTML_TYPE[q.type] ?? 'text');
  }
}

/** One question. "Answers[3].Body" for words, "Answers[3].Choices" for anything to choose from. */
function question(q, i, list) {
  const name = q.name ?? `${list}[${i}].${['radio', 'checkbox', 'select', 'yesno'].includes(q.type) ? 'Choices' : 'Body'}`;
  const ids = q.name ? '' : `<input type="hidden" value="${282000 + i}" name="${list}[${i}].Id"> <input type="hidden" name="${list}.Index" value="${i}">`;
  if (q.type === 'yesno') return `<div class="form-group yesno-type" data-key="${q.key}"> <div class="row"> <div class="col-md-1"> <div>
    <label class="lblYesno"> <input class="radioYesno" type="radio" value="331" name="${name}"> <span class="fa fa-check fa-fw"></span> </label>
    <label class="lblYesno"> <input class="radioYesno" type="radio" value="332" name="${name}"> <span class="fa fa-times fa-fw"></span> </label> </div> </div>
    <div class="col-md-11 yesno-title"> <label class="control-label p-l-10 m-t-2"> ${q.required ? '<abbr title="Required">*</abbr>' : ''} <span>${esc(q.label)}</span> </label> ${error(name)} </div> </div> ${ids} </div>`;
  return `<div class="form-group ${q.type}-type" data-key="${q.key}"> ${label(q, !!q.name)} ${control(q, name, q.name ? `${q.label}${q.required ? ' (required)' : ''}` : '')} ${error(name)} ${ids} </div>`;
}

const ENTRY = {
  Educations: { title: 'Education', now: 'Currently attending', fields: [['Institution', 'School'], ['Degree', 'Degree'], ['Description', 'Summary']] },
  Experiences: { title: 'Experience', now: 'I am currently working there', fields: [['Title', 'Title'], ['Company', 'Company'], ['Description', 'Summary']] },
  Languages: { title: 'Languages' },
};
const LANGUAGES = [['ab', 'Abkhazian'], ['ar', 'Arabic'], ['zh', 'Chinese'], ['hr', 'Croatian'], ['en', 'English'], ['fr', 'French'], ['de', 'German'], ['hi', 'Hindi'], ['es', 'Spanish'], ['zu', 'Zulu']];
const LEVELS = [['83', 'Elementary'], ['84', 'Limited working'], ['85', 'Professional working'], ['86', 'Full professional'], ['87', 'Native']];
/** Every new entry is a copy of a <template> in the form; the months have no label, only "From" and "To" inside. */
const entries = (key) => {
  const e = ENTRY[key], n = (f) => `${key}[{index}].${f}`, list = (f, text, all) => `<div class="form-group select-type"> ${label({ label: text }, true)} <select class="form-control" name="${n(f)}">${all.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select> </div>`;
  const month = (f) => `<div class="form-group date datepicker-date"> <input class="form-control input-sm" readonly="readonly" name="${n(f)}" placeholder="${f}" type="text"> ${error(n(f))} </div>`;
  const inner = e.fields ? `${e.fields.map(([f, text]) => `<div class="form-group ${f === 'Description' ? 'textarea' : 'text'}-type"> ${label({ label: text, required: f !== 'Description' }, true)}
    ${f === 'Description' ? `<textarea rows="5" class="form-control input-sm" name="${n(f)}" placeholder="${text}"></textarea>` : `<input class="form-control input-sm" type="text" name="${n(f)}" placeholder="${text} (required)">`} ${error(n(f))} </div>`).join('\n')}
    ${month('From')} <span class="separator">-</span> ${month('To')} <label class="chbx"> <input type="checkbox" name="${n('Current')}"> <span>${e.now}</span> </label>`
    : `${list('LanguageISO', 'Language', LANGUAGES)} ${list('LanguageProficiency', 'Proficiency', [['', 'Select option'], ...LEVELS])}`;
  return `<div class="form-group complex-type" data-entries="${key}"> <label class="control-label"> <span>${e.title}</span> </label> <div class="form-group validator-only"> <input type="hidden" disabled name="${key}"> ${error(key)} </div>
  <div class="form-group add-application-entry"> <a href="javascript:;" data-template-id="${key}-item-template" data-key="${key}"> <i class="fa-plus"></i> Add </a> </div>
  <template id="${key}-item-template" style="display:none"> <div class="application-entry template"> <input type="hidden" name="${key}.Index" value="{index}"> <div class="form-group text-right delete-application-entry"> <a href="javascript:;"><i class="fa-trash-alt"></i> Remove</a> </div> <div class="form-group"> ${inner} </div> </div> </template> </div>`;
};

const CSS = `body{margin:0} .content{width:730px;margin:20px auto} .content.job-applied,.fv-error,.control-label abbr,.container-checkbox abbr,.control-label .required,.dz-drag-hover__message{display:none} .form-group{margin:0 0 26px;position:relative} fieldset{border:0;padding:0}
  .form-control{width:100%;height:44px;box-sizing:border-box;background:#f9f9f9;border:1px solid #d1d1d1} .control-label{display:inline} .control-label-optional{color:#7c7c7c} .yesno-type .row{display:flex;flex-direction:column-reverse} .lblYesno{display:inline-block;width:52px;height:52px;border:1px solid #d1d1d1;vertical-align:middle}
  .radioYesno{display:none} .fa{display:block;width:100%;height:100%;line-height:50px;text-align:center} .fa-check::before{content:"\\2714"} .fa-times::before{content:"\\2716"} input:checked~.fa{background:#36c;color:#fff} .container-radio,.container-checkbox{display:block;position:relative;padding-left:28px;margin-bottom:12px}
  .container-radio input,.container-checkbox input{position:absolute;opacity:0} .checkmark{position:absolute;top:3px;left:0;width:16px;height:16px;border:2px solid #b3b3b3} input:checked~.checkmark{background:#36c} .container-checkbox p{margin:0} .dropzone{min-height:150px;border:1px dashed #979797;text-align:center} .dropzone-previews:empty{display:none}
  .application-entry{border:1px solid #d1d1d1;padding:20px;margin-bottom:20px} .datepicker-date.disabled{pointer-events:none;opacity:.5} .autocomplete{position:relative} .autocomplete-items{position:absolute;z-index:9;background:#fff;border:1px solid #ccc;left:0;right:0} .autocomplete-items div{padding:8px;cursor:pointer}`;

/** Runs in the page; the steps are those of job.js and of the theme's own script. */
function site(cfg) {
  const $ = (s, root = document) => [...root.querySelectorAll(s)], form = document.getElementById('jobForm');
  window.formFiles = {};
  const convert = (name, file) => { if (!file) { delete formFiles[name]; return; } const r = new FileReader(); r.onload = () => { formFiles[name] = file.name; document.querySelector(`[name="${name}"]`).setAttribute('data-file-conversion-success', 'true'); }; r.readAsDataURL(file); };
  for (const input of $('input[type=file]')) input.addEventListener('change', () => convert(input.name, input.files[0]));
  Dropzone.autoDiscover = false;
  for (const input of $('.input-file')) {
    const wrap = document.createElement('div'); wrap.className = 'dropzone-wrap';
    wrap.innerHTML = '<div class="dropzone-wrap__box"><div class="dropzone-previews"></div><div class="dropzone dz-clickable"><div class="dz-default dz-message"><div class="dz-message__box"><p>Drop your files here</p><button type="button" class="button-white trigger"><span class="cs-attachment"></span>Choose files</button></div><div class="dz-drag-hover__message"><p>Drop your files here</p></div></div></div></div>';
    input.style.display = 'none'; input.parentNode.insertBefore(wrap, input);
    const zone = new Dropzone(wrap.querySelector('.dropzone'), { url: '#', autoProcessQueue: false, maxFiles: 1, addRemoveLinks: true, previewsContainer: wrap.querySelector('.dropzone-previews'), dictRemoveFile: 'Remove file' });
    zone.on('addedfile', (f) => { if (zone.files[1]) zone.removeFile(zone.files[0]); convert(input.name, f); });
    zone.on('removedfile', () => { delete formFiles[input.name]; });
  }
  for (const input of $('.datepicker input')) flatpickr(input, { altInput: true, altFormat: 'Y/m/d', dateFormat: 'Z', static: true });
  for (const a of $('.add-application-entry a')) {
    a.innerHTML = `<button type="button" class="button-white">+ ${a.textContent.trim()}</button>`;
    a.addEventListener('click', () => {
      const group = a.parentElement.parentElement, at = $('.application-entry:not(.template) input[name$=".Index"]', group).map((i) => +i.value), next = at.length ? Math.max(...at) + 1 : 0;
      const holder = document.createElement('div'); holder.innerHTML = document.getElementById(a.dataset.templateId).innerHTML.trim().replaceAll('{index}', next);
      const entry = holder.firstElementChild; entry.classList.remove('template');
      group.insertBefore(entry, a.parentElement);
      for (const input of $('.datepicker-date input', entry)) flatpickr(input, { maxDate: new Date(), disableMobile: 'true', altInput: true, static: true, plugins: [new monthSelectPlugin({ shorthand: true, dateFormat: 'Z', altFormat: 'F Y' })] });
      const chbx = entry.querySelector('.chbx'), tick = chbx?.querySelector('input');
      if (chbx) {
        const words = chbx.querySelector('span').innerHTML;
        chbx.innerHTML = `<label class="container-checkbox"><p>${words}</p><span class="checkmark"></span></label>`; chbx.classList.add('chbx-transformed'); chbx.querySelector('.checkmark').before(tick);
        tick.addEventListener('change', () => { const to = $('.datepicker-date', entry)[1], real = to.querySelector('.flatpickr-input'); to.classList.toggle('disabled', tick.checked); real.toggleAttribute('disabled', tick.checked); });
      }
      const bin = entry.querySelector('.delete-application-entry a');
      bin.innerHTML = '<span class="remove"><button type="button" class="button-white"><span class="cs-remove"></span>Remove</button></span>';
      bin.addEventListener('click', () => entry.remove());
    });
  }
  for (const inp of $('.gaddress')) {
    let timer; const close = () => $('.autocomplete-items').forEach((x) => x.remove());
    inp.addEventListener('input', () => { close(); clearTimeout(timer); if (inp.value.trim().length >= 3) timer = setTimeout(async () => {
      const { items } = await (await fetch(`/addressautocompletelist?encodedInput=${encodeURIComponent(inp.value)}`)).json(); close();
      const list = document.createElement('div'); list.className = 'autocomplete-items'; list.id = `${inp.id}autocomplete-list`; inp.parentNode.append(list);
      for (const text of items) { const d = document.createElement('div'); d.textContent = text; d.addEventListener('click', () => { inp.value = text; close(); }); list.append(d); }
    }, 700); });
    document.addEventListener('click', close);
  }
  document.getElementById('btnSubmit').addEventListener('click', () => { window.__submitted = (window.__submitted ?? 0) + 1; });
  const day = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  window.__answers = () => {
    const sent = new FormData(form), out = {};
    for (const [key, q] of Object.entries(cfg.keys)) {
      const got = sent.getAll(q.name).filter((v) => typeof v === 'string' && v !== '');
      out[key] = q.type === 'file' ? formFiles[q.name] ?? '' : q.type === 'yesno' ? got.map((v) => ({ 331: 'Yes', 332: 'No' })[v]).join() : q.options ? got.map((v) => q.options[v - 9000]) : q.type === 'date' ? day(got[0]) : got[0] ?? '';
      if (q.options && q.type !== 'checkbox') out[key] = out[key].join();
    }
    for (const list of cfg.entries) out[list] = $(`[data-entries=${list}] .application-entry:not(.template)`).map((e) => {
      const v = (n) => sent.get(`${list}[${e.querySelector('[name$=".Index"]').value}].${n}`) ?? '';
      if (list === 'Languages') return `${v('LanguageISO')} ${v('LanguageProficiency')}`;
      return [v('Title') || v('Institution'), v('Company') || v('Degree'), `${day(v('From')).slice(0, 7)} -> ${v('Current') ? 'now' : day(v('To')).slice(0, 7)}`].join(' | ');
    });
    out.privacy = sent.get('PrivacyPolicyConsent') ?? ''; out.retention = sent.get('RetentionConsent') ?? '';
    return out;
  };
}

export function talentlyft({ company, title, place, personal = [], entries: lists = [], professional = [], questions = [], consent = true }) {
  const base = [{ key: 'first', name: 'FirstName', type: 'text', label: 'First name', required: true }, { key: 'last', name: 'LastName', type: 'text', label: 'Last name', required: true }, { key: 'email', name: 'Email', type: 'email', label: 'Your email', required: true }];
  const resume = { key: 'resume', name: 'Resume', type: 'file', label: 'CV / Resume (please provide your CV in pdf, word or rtf document format)', required: true };
  const own = [...personal, resume], keys = {};
  const add = (list, group) => list.map((q, i) => { keys[q.key] = { type: q.type, options: q.options, name: q.name ?? `${group}[${i}].${['radio', 'checkbox', 'select', 'yesno'].includes(q.type) ? 'Choices' : 'Body'}` }; return question(q, i, group); }).join('\n');
  const [first, last, mail] = add(base, '').split(/\n(?=<div class="form-group)/);
  const legend = (icon, text) => `<legend><i class="fa-${icon}"></i> <b>${text}</b></legend>`;
  const body = `<div id="cookie" role="dialog" aria-label="cookieconsent" class="cc-window"><span>Our website uses cookies to enhance your user experience. <a href="/privacy">Learn more</a></span> <a role="button" tabindex="0" class="cc-btn cc-deny">Only required cookies</a> <a role="button" tabindex="0" class="cc-btn cc-allow">Accept all</a></div>
  <section class="wrapper JA-description-step-1"><div class="back__wrap"><a id="btnBackToDescription" class="back"><span class="back__description">Job description</span></a></div> <div class="content content__wrap"><div class="head__wrapp__text"><a href="/" class="topnav__logo" id="topnavLogo">${company}</a>
    <h2 class="wrapper__header__main">${esc(title)}</h2> <p id="JA-description-step-1--subheader" class="wrapper__header__text">${place}</p></div></div></section>
  <div class="content container application-form-container"> <form id="jobForm" enctype="multipart/form-data" method="post" novalidate> <input id="JobId" name="JobId" type="hidden" value="715"> <input id="JobApplicationLocationId" name="JobApplicationLocationId" type="hidden" value="892006">
    <div id="application-form" class="application-form col-md-8 content__wrap">
      <fieldset> ${legend('user', 'Personal information')} <div class="row name-data"> <div class="col-md-6">${first}</div> <div class="col-md-6">${last}</div> </div> <div class="personal-data"> ${mail} ${add(own, '')} </div> </fieldset>
      ${lists.length || professional.length ? `<fieldset class="m-t-20 profile-data"> ${legend('university', 'Professional data')} <div> ${lists.map(entries).join('\n')} ${add(professional, 'CustomFieldAnswers')} </div> </fieldset>` : ''}
      ${questions.length ? `<fieldset class="m-t-20 questions"> ${legend('question-circle', 'Details')} <div class="m-t-20"> ${add(questions, 'Answers')} </div> </fieldset>` : ''}
      <fieldset class="m-t-20"> ${consent ? `<div> <div id="chbPPConsent" class="checkbox form-group require-privacy-policy-wrapper"> <label class="container-checkbox"> <input type="checkbox" name="PrivacyPolicyConsent"><span class="checkmark"></span> <span> I have read, understood and agree with the <a href="/privacy" target="_blank" id="btnPrivacyPolicy">privacy and data processing policy</a>. <abbr title="Required">*</abbr> </span> </label> ${error('PrivacyPolicyConsent')} </div>
        <div id="chbRetentionConsent" class="checkbox m-t-20 retention-consent"> <label class="container-checkbox"> <input type="checkbox" name="RetentionConsent"><span class="checkmark"></span> <span>I would like <span>${company}</span> to store my data for <span>18</span> month(s) and contact me about future job opportunities.</span> </label> </div> </div>` : ''}
        <input type="hidden" name="invalidSource" value="false"> <button type="button" id="btnSubmit" class="btn btn-primary btn-lg"> <span class="spinner"></span> <span class="text-element">Submit your application</span> </button> </fieldset>
    </div> </form> </div>
  <div class="content job-applied"><section class="wrapper thankYou thankYou2"><div class="back__wrap"><a href="." class="back"><span class="back__description">Job description</span></a></div> <div class="content__wrap"><h2 class="wrapper__header__main">Thank you!</h2> <p> All done! <br> Your application for the ${esc(title)} position has been submitted successfully. </p> <a href="/" class="button-primary return">Return to career site</a></div></section></div>`;
  return libPage({ title: `${title} - ${company}`, css: ['flatpickr/dist/flatpickr.css', 'flatpickr/dist/plugins/monthSelect/style.css'], scripts: ['flatpickr/dist/flatpickr.js', 'flatpickr/dist/plugins/monthSelect/index.js', 'dropzone/dist/dropzone-min.js'], head: `<style>${CSS}</style>`, body, js: `(${site})(${JSON.stringify({ keys, entries: lists })})` });
}

export const ADDRESSES = { '/addressautocompletelist': (req, url) => ({ delay: 120, type: 'application/json', body: JSON.stringify({ items: ['1200 Barton Springs Road, Austin 78704, United States', '1200 Barton Hills Drive, Austin 78704, United States'].filter((t) => t.slice(0, 11) === (url.searchParams.get('encodedInput') ?? '').slice(0, 11)) }) }) };

/** What a person does (fairness checks). */
export const by = {
  type: async (p, name, text) => { await p.click(`[name="${name}"]`); await p.keyboard.type(text); },
  choose: async (p, key, text) => { const el = (await p.evaluateHandle((k, t) => [...document.querySelectorAll(`[data-key="${k}"] .container-radio, [data-key="${k}"] .container-checkbox`)].find((x) => x.textContent.trim() === t), key, text)).asElement(); await el.click(); },
  yesNo: (p, key, yes) => p.click(`[data-key="${key}"] .fa-${yes ? 'check' : 'times'}`),
  file: async (p, path) => { const [chooser] = await Promise.all([p.waitForFileChooser(), p.click('.dropzone .trigger')]); await chooser.accept([path]); },
  /** A month from flatpickr's month grid: click the box, step through the years, click the month. */
  month: async (p, box, ym) => {
    const [y, m] = ym.split('-').map(Number); await box.click();
    const cal = '.flatpickr-calendar.open';
    await p.waitForSelector(cal);
    for (let i = 0; i < 40; i++) { const at = await p.$eval(`${cal} .cur-year`, (e) => +e.value); if (at === y) break; await p.click(`${cal} .flatpickr-${at > y ? 'prev' : 'next'}-month`); }
    await (await p.$$(`${cal} .flatpickr-monthSelect-month`))[m - 1].click();
  },
};
