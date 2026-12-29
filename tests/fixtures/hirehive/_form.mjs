/**
 * HireHive: https://<company>.hirehive.com/<job>-<city>-<code>. The form stands on the job page itself, right of the description.
 *
 * From a real page and its public scripts (application.min.js, file-upload-wc.js): every tag, class, name, id and label of the
 * standard boxes, labels whose `for` names an id that doesn't exist, the star that only exists in the style sheet, the country list
 * with the employer's country chosen and a line in the middle, the page's title and its og: data (site name "HireHive.com"), the
 * cookie window at the end. <hh-file-upload> is a web component with its own shadow root: choosing a file sends it to
 * /api/jobs/<id>/form/upload at once, shows a progress bar instead of the box, writes the answer of the server into four hidden
 * boxes and offers "Remove file", which brings an empty box back; the button of the form is locked meanwhile. Nothing about the
 * file travels with the form but those four boxes.
 * Radio buttons and tick boxes: only their classes (.radio-required, .checkbox-required, .form-radio, .form-checkbox) and the
 * script that checks them are public, the tags around them are a guess. Shortened: the country list. Invented: company, job, questions.
 *
 *   hirehive({ company, job, city, country, questions: [{ key, type: area|text|radio|checkbox, label, required, options }] })
 */
import { htmlPage } from '../../harness/pages.mjs';

const COUNTRIES = [[231, 'United States '], [39, 'Canada '], [230, 'United Kingdom '], [105, 'Ireland '], [14, 'Australia '], ['', '-----------'], [81, 'Germany (Deutschland) '], [496, 'Various locations'], [-1, 'Undefined '], [1, 'Afghanistan (افغانستان) '], [101, 'India '], [112, 'Jordan (الأردن) '], [204, 'Spain (España) '],
  [229, 'United Arab Emirates (الإمارات العربيّة المتّحدة) '], [232, 'United States minor outlying islands '], [240, 'Virgin Islands, U.S. '], [495, 'Work Remotely']];
const FILES = '.pdf,.doc,.docx,.odt,.rtf,.png,.jpg,.jpeg,video/mp4,video/x-m4v,video/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,application/rtf';

const words = (text, required) => `<span class="text-gray-700 font-semibold"> ${text} </span>${required ? ' <span class="req-mark"></span>' : ''}`;
const box = (key, text, { required = false, type = 'text', max = 150, apart = false } = {}) => {
  const input = `<input class="form-input${required ? ' required' : ''}" data-val="true" data-val-length="The field ${key} must be a string with a maximum length of ${max}." data-val-length-max="${max}" id="Candidate_${key}" maxlength="${max}" name="Candidate.${key}"${required ? ' required="required"' : ''} type="${type}" value="" />`;
  return `<label class="block" for="${key}"> ${words(text, required)} ${apart ? `</label> ${input}` : `${input} </label>`}`;
};
const question = (q, i) => {
  const name = `Application.Answers[${i}].Answer`, id = `Application_Answers_${i}__Answer`, need = q.required ? ' required="required"' : '';
  const hidden = `<input data-val="true" data-val-required="The QuestionId field is required." id="Application_Answers_${i}__QuestionId" name="Application.Answers[${i}].QuestionId" type="hidden" value="${114473 + i}" />`;
  if (q.type === 'radio' || q.type === 'checkbox') return `${hidden} <div class="options-default mt-4${q.required ? ` ${q.type}-required` : ''}"> <label class="block"> ${words(q.label, q.required)} </label>
    ${q.options.map((o, n) => `<label class="flex items-center mt-2"> <input class="form-${q.type}" type="${q.type}" name="${name}" id="${id}_${n}" value="${o}"${need}> <span class="ml-2">${o}</span> </label>`).join('\n')} </div>`;
  return `${hidden} <div class="options-default mt-4"> <label class="block" }> ${words(q.label, q.required)}
    ${q.type === 'text' ? `<input class="form-input" id="${id}" name="${name}"${need} type="text" value="" />` : `<textarea class="form-textarea resize-y${q.required ? ' required' : ''}" id="${id}" name="${name}"${need} rows="3">\n</textarea>`} </label> </div>`;
};

/** The web component, the way the site's own one behaves. */
const COMPONENT = `customElements.define('hh-file-upload', class extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); this.uid = 'file-upload-' + crypto.randomUUID(); }
  connectedCallback() { this.shadowRoot.innerHTML = '<style>.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0} .drop-container{border:2px dashed #ccc;padding:16px} .drop-container-label{position:relative;cursor:pointer;color:#1a5} .invisible{visibility:hidden} .flex{display:flex}</style><div id="root"></div>'; this.show('EMPTY'); }
  tell(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  show(state, error) {
    const root = this.shadowRoot.getElementById('root'), f = this.file;
    root.innerHTML = '<div class="flex flex-col space-y-2 justify-center p-4 drop-container my-1' + (error ? ' error' : '') + '">' + (state === 'EMPTY'
      ? '<div class="flex justify-center text-sm p-2"><label for="' + this.uid + '" class="relative cursor-pointer rounded-sm font-medium drop-container-label"><input id="' + this.uid + '" name="' + this.uid + '" class="sr-only" type="file" accept="${FILES}"> <span>Upload a file</span></label> <span class="pl-1 text-gray-600">or drag and drop</span></div>'
      : '<div class="flex"><div class="bg-gray-100 p-4 rounded"><p class="text-sm font-semibold">.pdf</p></div> <div class="flex flex-col flex-1 px-2 py-1 justify-between truncate"><div class="flex justify-between w-full"><span class="text-gray-700 text-sm font-semibold truncate mr-2"></span> ' + (state === 'UPLOADING' ? '<span class="text-gray-700 text-sm font-semibold">40%</span>' : '') + '</div> ' + (state === 'UPLOADING' ? '<progress class="h-1 rounded w-full" value="40" max="100"></progress>' : '<p class="text-gray-600 text-xs">' + (f.size / 1024).toFixed(2) + ' KB</p>') + '</div> <button class="bg-transparent cursor-pointer p-0 flex items-center' + (state === 'DONE' ? '' : ' invisible') + '" aria-labelledby="button-label"><span id="button-label" class="sr-only">Remove file</span> <svg aria-hidden="true" class="h-5 w-5" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor"><path d="M19 7l-1 14H6L5 7"></path></svg></button></div>') + '</div>' + (error ? ' <div class="form-error-txt">' + error + '</div>' : '');
    if (state !== 'EMPTY') root.querySelector('.truncate.mr-2').textContent = f.name;
    root.querySelector('input')?.addEventListener('change', (e) => e.target.files[0] && this.send(e.target.files[0]));
    root.querySelector('button')?.addEventListener('click', (e) => { e.preventDefault(); this.file = null; this.show('EMPTY'); this.tell('fileRemoved', { inputName: this.getAttribute('inputname') }); });
  }
  async send(file) {
    if (!/\\.(pdf|docx?|odt|rtf|png|jpe?g)$/i.test(file.name)) return this.show('EMPTY', 'Only pdf, doc, docx, odt, rtf file types are allowed');
    this.tell('disableForm', { disable: true }); this.file = file; this.show('UPLOADING');
    const body = new FormData(); body.append('file', file);
    const answer = await fetch('/api/jobs/' + this.getAttribute('jobid') + '/form/upload', { method: 'POST', body }).then((r) => r.ok && r.json()).catch(() => null);
    if (!answer) { this.file = null; this.show('EMPTY', 'Sorry, something went wrong.'); this.tell('fileRemoved', { inputName: this.getAttribute('inputname') }); this.tell('disableForm', { disable: false }); return; }
    this.show('DONE'); this.tell('fileUploaded', { inputName: this.getAttribute('inputname'), response: { name: file.name, ...answer } });
  }
});`;

const SITE = `const form = document.forms[0], button = document.getElementById('submitBtn'), up = document.querySelector('hh-file-upload');
up.addEventListener('fileRemoved', (e) => { for (const x of document.querySelectorAll("[id^='" + e.detail.inputName + "']")) x.value = null; });
up.addEventListener('fileUploaded', (e) => { for (const [k, v] of Object.entries(e.detail.response)) document.getElementById(e.detail.inputName + '_' + k[0].toUpperCase() + k.slice(1)).value = v; button.disabled = false; });
up.addEventListener('disableForm', (e) => { button.disabled = e.detail.disable; });
form.addEventListener('invalid', (e) => e.preventDefault());
form.addEventListener('submit', (e) => { if (!form.checkValidity()) { e.preventDefault(); form.classList.add('submitted'); } });`;

export function hirehive({ company, job, city, country, code, id = 48213, questions = [] }) {
  const full = `${job} - ${company} - ${city} | HireHive.com`, address = `https://${company.toLowerCase().replace(/\W+/g, '')}.hirehive.com/${`${job}-${city}`.toLowerCase().replace(/\W+/g, '-')}-${code}`;
  const keys = Object.fromEntries(questions.map((q, i) => [`Application.Answers[${i}].Answer`, q.key]));
  const page = htmlPage(`<header class="hh-header"><a href="/" title="${company}"><img class="hh-company-logo" src="data:," alt="${company} Logo"></a> <nav><a href="/" title="Back to jobs" class="hh-back-link">Back to jobs</a></nav></header>
<div class="flex flex-1 ie-no-flex1 max-w-screen-xl"><div class="flex-1 flex flex-wrap max-w-full" id="job-${id}">
<article class="w-full md:w-7/12"><div class="pb-4 border-b-2" role="banner"><h1 class="text-2xl font-semibold hh-job-title">${job}</h1> <div class="mt-1 hh-job-information"><div class="mt-2 hh-job-location"> ${city}, ${country} </div><div class="mt-2 hh-job-type"> Full Time </div></div> <a href="#apply" class="btn-color button"> Apply for position now </a></div>
  <div role="article" class="ql-editor hh-job-description"><p>You keep our numbers honest.</p></div></article>
<div id="apply" class="md:w-5/12-1 p-4"><div class="">
<form method="post" action="/job/${id}/apply" enctype="multipart/form-data" name="ApplicationForm" accept-charset="UTF-8" novalidate class="hh-application-form">
  <input id="CompanyId" name="CompanyId" type="hidden" value="6837" /> <input id="JobId" name="JobId" type="hidden" value="${id}" /> <input id="RenderedAt" name="RenderedAt" type="hidden" value="639341525266594571" />
  <h3 class="font-semibold text-2xl text-center"> Apply for position now </h3>
  <div class="flex justify-center my-6"><a href="https://apply.hirehive.com/${id}/apply/linkedin?returnUrl=${address}" class="button" title="Apply with LinkedIn"><span class="ml-4"> Apply with LinkedIn </span></a></div>
  <fieldset><div class="flex flex-wrap -mx-3 mb-4"><div class="w-full md:w-1/2">${box('FirstName', 'First name', { required: true, max: 100 })}</div> <div class="w-full md:w-1/2">${box('LastName', 'Last name', { required: true, max: 100 })}</div></div>
  <div class="mt-4">${box('Location', 'Address')}</div>
  <div class="mt-4"><label class="block" for="Country"> ${words('Country', true)} <select class="form-select text-gray-700" id="Candidate_CountryId" name="Candidate.CountryId" required="True">${COUNTRIES.map(([v, t]) => `<option${t.trim() === country ? ' selected="selected"' : ''} value="${v}">${t}</option>`).join('')}</select></label></div>
  <div class="mt-4">${box('CurrentCompany', 'Current company', { required: true })}</div> <div class="mt-4">${box('CurrentTitle', 'Current title', { required: true, apart: true })}</div>
  <div class="mt-4">${box('Email', 'Email', { required: true, type: 'email' })}</div> <div class="mt-4">${box('Phone', 'Phone', { max: 100 })}</div>
  <div class="mt-4"><label class="block" for="cvUpload"> ${words('Resume / CV')} </label> ${['Name', 'BlobFolder', 'BlobName', 'ContentType'].map((k) => `<input id="Application_Resume_${k}" name="Application.Resume.${k}" type="hidden" value="" />`).join(' ')}
    <div class="file-input-container"><hh-file-upload class="w-full" inputname="Application_Resume" jobid="${id}" csrf=""></hh-file-upload></div> <span class="text-red-500" style="display:none;" id="icloud-error">iCloud files currently not available</span></div>
  <div class="mt-4"><label class="block" for="CoverLetter"> ${words('Cover letter')} <textarea class="form-textarea resize-y" id="Application_CoverLetter" name="Application.CoverLetter" rows="3">\n</textarea></label></div></fieldset>
  ${questions.map(question).join('\n')}
  <fieldset id="hh-consent" class="mt-4 pt-4 border-t-2"><label class="block text-gray-700 text-lg"><span class="font-semibold hh-consent-heading"> Data Privacy Statement </span></label><div class="options-default checkbox-required"><p><span class="hh-consent-statement">I have read, understand and accept the content of the Privacy Policy.</span> <a class="hh-policy-link" href="/privacy" target="_blank"> View Privacy Policy </a></p></div></fieldset>
  <div class="text-center mt-8"><button id="submitBtn" type="submit" class="btn-color loading-button button"><span class="circle-loader"></span> <span class="apply-button-text button-content"> Apply for position now </span></button></div>
</form></div></div></div></div>
<footer class="hh-footer"><p><span> © ${company} 2026. </span> <span> Powered by </span> <a class="footer-logo* inline-flex" href="https://www.hirehive.com" title="Recruit by HRLocker"></a></p><p><a href="/privacy">${company} Privacy Policy</a></p></footer>
<div id="cookie-disclaimer" class="fixed"><h3>Cookies</h3><button id="acceptCookies" type="button"> Accept cookies </button><button id="rejectCookies" type="button"> Reject all </button><div id="cookies-panel" class="hidden"><form name="cookies-form"><input id="settings-option-2" name="privacy_setting" type="checkbox" value="analytics"><label for="settings-option-2">Statistics cookies</label></form></div></div>
<script>${COMPONENT}\n${SITE}
window.__answers = () => { const out = {}, keys = ${JSON.stringify(keys)}; for (const [k, v] of new FormData(form)) { if (/QuestionId|CompanyId|JobId|RenderedAt|Blob|ContentType/.test(k)) continue; const key = keys[k] ?? k.replace(/^(Candidate|Application)\\./, '').replace('Resume.Name', 'Resume'); const t = k === 'Candidate.CountryId' ? form.elements[k].selectedOptions[0].text.trim() : String(v).trim(); out[key] = key in out ? [out[key], t].flat() : t; } return out; };</script>`,
  { title: `${job} | ${company} | ${city}`, head: `<meta name="description" content="${job} - You keep our numbers honest."><meta property="og:title" content="${full}"><meta property="og:url" content="${address}"><meta property="og:site_name" content="HireHive.com"><meta property="twitter:title" content="${full}">
<style>body{font:14px sans-serif;margin:0} .flex-wrap{display:flex;gap:20px;max-width:1100px;margin:20px auto} article{width:55%} #apply{width:40%} .form-input,.form-textarea,.form-select{display:block;width:95%;padding:6px;border:1px solid #bbb;font:inherit} .form-select{width:98%} fieldset{border:0;padding:0} .mt-4,.mt-8{margin-top:16px} .mb-4{display:block} .req-mark:after{content:"*";color:red} .hidden{display:none} #cookie-disclaimer{position:fixed;right:10px;bottom:10px;background:#fff;border:1px solid #ccc;padding:10px} label.flex{display:block;margin-top:6px}</style>` });
  return { url: address, page, routes: { [`/api/jobs/${id}/form/upload`]: { delay: 700, type: 'application/json', body: JSON.stringify({ blobFolder: '6837/2026', blobName: '5f0c.pdf', contentType: 'application/pdf' }) } } };
}
