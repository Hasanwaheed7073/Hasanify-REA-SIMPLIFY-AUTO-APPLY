/**
 * Harri (harri.com/<brand>/job/<id>-<job>/apply/<id>): the application window over a job page of restaurants and hotels. Rebuilt from the
 * live DOM of three jobs (the window itself never finished loading for a visitor, Dec 2026) and from the site's public AngularJS
 * templates and scripts, which hold every section:
 *  - "Personal information" is a frame of its own (/user/candidate?embed=true…, React, intl-tel-input that starts with the country the
 *    visitor seems to be in), beside a second, hidden one for logging in; everything else belongs to the outer page;
 *  - questions stand in a <span> above radio buttons, tied to nothing; the site's model only learns what an event reports;
 *  - <h-checkbox>: the real box has display:none, an <i role="checkbox"> stands for it and passes the click on;
 *  - uploads (ng-file-upload): a button; its file box is put into a hidden <label>upload</label> at the very end of <body>, one for the
 *    desktop and one for the mobile button, for the resume and for every other document alike;
 *  - a chat window of the site (Dialogflow Messenger, shadow roots in shadow roots) greets the applicant and asks for the first name.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage, htmlPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const at = (slug, id, job) => `https://harri.com/${slug}/job/${id}-${job}/apply/${id}`;
const FRAME = 'https://harri.com/user/candidate', LOGIN = 'https://harri.com/user/login';

let n = 0;
const box = ({ key, value = '', name, aria = '', labelledby = '', icon = 'square-o', text = '' }) => `<div class="h-checkbox-container active-blue unchecked" aria-checked="false" aria-label=" checkbox" data-hbox="${key}"><div class="h-checkbox"><input type="checkbox" value="${value}" name="${name}"><div class="h-checkbox-icon"><div class="checkbox-label"><i class="${labelledby ? '' : 'ng-hide '}fa fa-${icon}" aria-label="${aria}" aria-labelledby="${labelledby}" name="${name}" role="checkbox" aria-checked="false" tabindex="0"></i><i class="${labelledby ? 'ng-hide ' : ''}fa fa-${icon}" aria-label="${aria}" name="${name}" role="checkbox" aria-checked="false" tabindex="0"></i><label class="ml-1"><span>${text}</span></label><label class="ml-1 ng-hide"></label></div></div></div></div>`;
const head = (q) => `<div tabindex="0" class="mb-3"><span class="question-title">${q.text}</span>${q.required === false ? '<span class="is-optional-text">(optional)</span>' : '<sup class="star">*</sup>'}</div>`;
const radios = (q, name, cols) => `<div class="row" role="radiogroup">${q.options.map((o, i) => `<div class="${cols}"><label class="d-flex"><input type="radio" value="${q.id}${i + 1}" name="${name}" data-model="${q.key}"><span class="option-label ml-2">${o}</span></label></div>`).join('')}</div>`;
const QUESTION = {
  yesno: (q) => `<div class="field field-radio col-12">${head(q)}${radios({ ...q, options: ['Yes', 'No'] }, `yes_no_answer${q.id}_`, 'col-sm-2')}</div>`,
  single: (q) => `<div class="col-12 field field-radio">${head(q)}${radios(q, `single_answer${q.id}_`, 'col-12 col-md-6')}</div>`,
  multi: (q) => `<div class="col-12 field field-radio">${head(q)}<div class="row">${q.options.map((o, i) => `<div class="col-12 col-md-6">${box({ key: q.key, value: `${q.id}${i + 1}`, name: `multi_answer${q.id}_`, aria: o, text: `<span class="option-label">${o}</span>` })}</div>`).join('')}</div></div>`,
  text: (q, i) => `<div class="field field-text col-12 text-only"><div for="text_answer${i}" class="mb-3"><span class="question-title">${q.text}</span><sup class="star">*</sup></div><textarea name="text_answer" id="text_answer${i}" maxlength="3000" placeholder="Enter your answer here..." data-model="${q.key}"></textarea><div class="word-count pr-1"><span>3000</span> characters remaining</div></div>`,
};
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const cell = (d, p) => `<td class="checkbox-cell text-center p-0">${box({ key: 'availability', value: `${d} ${p}`, name: 'availability-matrix', aria: `${d} ${p}`, icon: 'check-circle' })}</td>`;
/** Sections in the site's order. */
export const SECTIONS = {
  resume: ({ optional = true } = {}) => `<form class="hform resume-upload-form" novalidate role="form" aria-labelledby="resume_upload_label" data-upload="resume" data-what="Resume" data-optional="${optional}"></form>`,
  document: ({ what }) => `<form class="hform application_document_upload_form" novalidate role="form" aria-labelledby="application_document_upload_label" data-upload="document" data-what="${what}" data-optional="true"></form>`,
  eligibility: () => `<div class="section-title" id="WORK_ELIGIBILITY" tabindex="0">Are you eligible to work in the UK and able to provide ‘right to work’ documents?</div><form class="hform work-eligibility-form"><div class="form-line row"><div class="field-select field col-12"><span class="select-wrapper"><select name="status" class="select-block" data-model="uk_status"><option value="" class="d-none">Select your status</option><option value="CITIZEN">I am a British or Irish citizen</option><option value="SETTLED">I have settled or pre-settled status</option><option value="VISA">I have a visa that allows me to work</option><option value="NONE">I am not eligible to work in the UK</option></select><i class="fa fa-chevron-down"></i></span></div></div></form>`,
  matrix: () => `<div class="section-title" id="AVAILABILITY_MATRIX" tabindex="0">What days of the week are you able to commit to?</div><form class="hform availability-matrix-form" novalidate role="form" aria-label="Select your week availability (Required)"><div class="form-line row"><div class="field-text field col-sm-12"><div>
<table class="availability-matrix-table table horizontal-table mb-0"><tr><th><div class="week-day-header">Availability survey</div></th>${DAYS.map((d) => `<th class="week-day text-center"><div class="week-day-header">${d.slice(0, 3)}</div></th>`).join('')}</tr>${['Morning', 'Evening'].map((p) => `<tr class="week-day-row"><td class="row-title semi-bold text-center"><div class="semi-bold">${p}</div></td>${DAYS.map((d) => cell(d, p)).join('')}</tr>`).join('')}</table>
<table class="availability-matrix-table table vertical-table mb-0"><tr><th></th><th>Morning</th><th>Evening</th></tr>${DAYS.map((d) => `<tr class="week-day-row"><td class="row-title">${d}</td>${cell(d, 'Morning')}${cell(d, 'Evening')}</tr>`).join('')}</table></div></div></div></form>`,
  questions: ({ list }) => `<div class="section-title" id="SCREENING" tabindex="0">Application questions</div><form class="hform screening-form">${list.map((q, i) => `<div class="question form-line row">${QUESTION[q.type](q, i)}</div>`).join('')}</form>`,
  consent: () => `<form class="hform job-apply-disclaimer-form" novalidate role="form" aria-label="job apply disclaimer"><div><div class="form-line d-flex"><div class="job-apply-consent text-center mr-2">${box({ key: 'consent', name: 'disclaimer_consent', labelledby: 'JOB_APPLY_CONSENT' })}</div><div id="JOB_APPLY_CONSENT" class="small">I certify that the information I have given is complete and true.</div></div></div></form>`,
};

const CHAT = `<chat-bot-component><df-messenger chat-title="Apply by chat" language-code="en"></df-messenger></chat-bot-component>`;
/** o: { slug, id, brand, job, place, sections: [html], chat, code, country } */
export function apply({ brand, job, place, sections, chat = false, code = false, country = 'us' }) {
  return async () => {
    const inner = await signUp(country);
    const query = `?embed=true&business_identifier=be545e99&is_marketplace=true&brand_id=20401274&business_name=${encodeURIComponent(brand)}&no_password_flow=true`;
    const window_ = code
      ? `<div class="modal show phone-verification-modal"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><h4 class="modal-title">Phone Verification</h4><button type="button" class="close"><i class="fa fa-times"></i></button></div><div class="modal-body m-auto w-50"><div><div class="title text-center">Enter the 6 digit code that sent to</div><br><div class="bold text-center">+15125550143</div><br></div><div class="fields"><div class="form-line"><div class="field field-text"><label class="bold mr-3">Verification code</label><input type="text" class="code-input" name="code" maxlength="6" data-model="code"></div></div><br><div class="form-line resend-code"><div>Haven’t received a code? <button class="btn btn-link p-0 pl-1 align-baseline">Resend</button></div></div></div></div><div class="modal-footer"><button class="btn h-sm-blue-outline-btn">Cancel</button><button class="btn h-sm-blue-solid-btn"><span class="capitalize">Verify</span></button></div></div></div></div>`
      : `<div class="job_apply" role="dialog" aria-labelledby="job_apply_dialog" aria-modal="true"><div class="modal show" id="job_apply_modal" aria-modal="true" role="dialog"><div class="modal-dialog modal-lg remove-transform"><div class="modal-content"><div class="modal-header job-apply-header"><div class="header_content d-flex align-items-center" id="job_apply_dialog"><div><strong class="header-title"> ${job} </strong><div class="header-subtitle mt-1"><span>${place}</span></div></div></div><button type="button" aria-label="close apply job form" class="close-btn" name="cancel-application"><i class="fa fa-times close-icon"></i></button></div>
<div class="modal-body"><div class="processing text-center"><i class="fa fa-spinner fa-spin h-text f45 blue"></i><div class="h-text f18">Loading Application</div></div><div class="application_forms ng-hide">${sections.map((s) => `<section class="application_section px-0 py-3">${s}</section>`).join('')}
<div class="application_section px-0 py-3" id="auth"><div class="section-title"> Personal information </div><authentication-iframe><div class="authentication-iframe-component"><div class="hui hui-tabs md"><div class="hui-tab-list ghost"><button class="hui-tab-item hui-accent active" tabindex="0"><span class="hui-tab-label"> Sign up </span></button><button class="hui-tab-item hui-accent" tabindex="-1"><span class="hui-tab-label"> Log in </span></button></div><div class="hui-tab-panel ng-hide" role="tabpanel" tabindex="0"><iframe id="loginIframe" src="${LOGIN}?embed=true&business_name=${encodeURIComponent(brand)}" width="100%" height="100%" frameborder="0"></iframe></div><div class="hui-tab-panel" role="tabpanel" tabindex="0"><iframe id="signupIframe" src="${FRAME}${query}" width="100%" height="620" frameborder="0"></iframe></div></div></div></authentication-iframe></div></div></div>
<div class="modal-footer d-flex justify-content-between"><button class="hui hui-button hui-accent lg outline round"><ng-transclude class="d-flex align-items-center gap-1"> Cancel </ng-transclude></button><div class="d-flex gap-2"><button class="hui hui-button hui-accent lg solid round" id="send"><ng-transclude class="d-flex align-items-center gap-1"> Submit </ng-transclude></button></div></div></div></div></div></div>`;
    return {
      html: htmlPage(`${chat ? CHAT : ''}<app-header><header class="app-header d-flex"><a rel="nofollow" href="#" aria-label="My account" aria-haspopup="true" class="user-badge header-ico"><span>My account</span></a></header></app-header>
<div class="job-page-landing-page"><div class="job-page-body" role="main"><h1 class="job-title">${job}</h1><div class="brand-name"><a href="#">${brand}</a></div><div>${place}</div><p>Come and work with a friendly team.</p><button class="btn">Apply now</button></div></div>
<div ui-view="job-apply">${window_}</div><script>${JS}</script>`, { title: `${job} at ${brand} | Harri Jobs`, head: CSS }),
      routes: { [FRAME]: { body: inner.html, delay: 250 }, ...inner.routes, [LOGIN]: '<!DOCTYPE html><title>HARRI</title><h1>Log in to your account</h1><form><label for="u">Email</label><input id="u" name="login_email" type="email"><label for="p">Password</label><input id="p" name="login_password" type="password"><button>Log in</button></form>' },
    };
  };
}
const CSS = `<style>.ng-hide,.ng-hide *{display:none!important}.h-checkbox-container [type=checkbox]{display:none}.upload-doc-mobile,.vertical-table{display:none}.job_apply .modal,.phone-verification-modal{position:fixed;inset:20px;overflow:auto;background:#fff;border:1px solid #999;z-index:50;padding:18px}.section-title{font-weight:700}.d-flex{display:flex;gap:8px}.fa{display:inline-block;width:16px;height:16px;border:1px solid #457;font-style:normal}.fa[aria-checked=true]{background:#36c}.upload-container{border:1px dashed #aaa;padding:12px}textarea{width:90%}df-messenger{position:fixed;right:12px;bottom:12px;z-index:60}</style>`;

const JS = `
const M = {}, hidden = 'visibility:hidden;position:absolute;overflow:hidden;width:0px;height:0px;border:none;margin:0px;padding:0px';
/** The site's model: it learns what an event reports, nothing else. */
function bind(root) {
  root.querySelectorAll('[data-model]').forEach((el) => { const k = el.dataset.model; if (el.type === 'radio') el.addEventListener('change', () => { if (el.checked) M[k] = el.nextElementSibling.textContent; }); else el.addEventListener(el.localName === 'select' ? 'change' : 'input', () => { M[k] = el.localName === 'select' && el.value ? el.selectedOptions[0].text : el.value; }); });
  root.querySelectorAll('[data-hbox]').forEach((c) => { const input = c.querySelector('input'), k = c.dataset.hbox;
    c.querySelectorAll('i, label').forEach((x) => x.addEventListener('click', () => input.click()));
    input.addEventListener('change', () => { const list = new Set(M[k] || []), v = input.value || 'yes'; input.checked ? list.add(v) : list.delete(v); M[k] = [...list]; c.classList.toggle('checked', input.checked); c.classList.toggle('unchecked', !input.checked); c.setAttribute('aria-checked', input.checked); c.querySelectorAll('i').forEach((i) => i.setAttribute('aria-checked', input.checked)); }); });
}
/** ng-file-upload: every upload button gets a file box of its own at the end of the page and takes it along when it goes. */
function select(button, take) {
  const label = document.createElement('label'), input = document.createElement('input'); label.append('upload', input); label.setAttribute('style', hidden); label.tabIndex = -1;
  input.type = 'file'; for (const a of button.attributes) if (!['class', 'style', 'type'].includes(a.name)) input.setAttribute(a.name, a.value); document.body.append(label);
  input.addEventListener('change', () => { if (input.files.length) take(input.files[0]); });
  button.addEventListener('click', (e) => { e.preventDefault(); input.value = null; input.click(); });
  return () => label.remove();
}
document.querySelectorAll('[data-upload]').forEach((form) => {
  const { upload: key, what, optional } = form.dataset, doc = key === 'document', id = doc ? 'application_document_upload_label' : 'resume_upload_label'; let gone = [];
  const button = (text, more = '') => '<button accept=".pdf,.doc,.docx,.txt,.rtf" ngf-select="form.onFileSelect($files)" onclick="this.value = null" class="btn h-md-blue-outline-btn ' + more + '">' + text + '</button>';
  const draw = (file) => { gone.forEach((f) => f()); M[key] = file ? file.name : ''; const text = doc ? 'Upload documents' : 'Upload ' + what;
    form.innerHTML = '<div class="form-line row text-center"><input type="hidden" name="' + (doc ? 'application_document_upload' : 'resume-upload') + '"><div id="' + id + '" class="col-12 text-left section-title"> ' + (file && !doc ? 'Your attached ' : 'Upload your ') + what + (optional === 'true' && (!file || doc) ? ' <span class="semi-bold">(Optional)</span>' : '') + '</div>' + (file
      ? '<div class="col-12"><div class="uploaded-view with-bg-color p-4"><div class="doc-name"></div><button type="button" class="delete-btn border-0"><i class="fa fa-trash delete-icon"></i></button>' + button('Upload new') + '</div></div>'
      : '<div class="col-12"><div class="flex-column align-items-center upload-container upload-doc-web"' + (doc ? '' : ' id="resume-preview" name="resume"') + '><div class="upload-icon-container"><i class="fa fa-cloud-upload"></i></div><div class="placeholder-text w-25">Drag and drop files here or</div>' + button(text, 'mt-2') + '</div><div class="upload-doc-mobile">' + button(text, 'w-100') + '</div></div>') + '</div>';
    if (file) { form.querySelector('.doc-name').textContent = file.name; form.querySelector('.delete-btn').onclick = () => draw(null); }
    gone = [...form.querySelectorAll('[ngf-select]')].map((b) => select(b, (f) => { window.__uploads = (window.__uploads || 0) + 1; setTimeout(() => draw(f), 400); })); };
  draw(null);
});
bind(document);
setTimeout(() => { const forms = document.querySelector('.application_forms'); if (forms) { document.querySelector('.processing').classList.add('ng-hide'); forms.classList.remove('ng-hide'); } }, 700);
document.querySelector('#send')?.addEventListener('click', () => { window.__submitted = (window.__submitted || 0) + 1; });
// Dialogflow Messenger, opened by itself as on a wide screen: every part in a shadow root of its own
const shadow = (tag, html, style = '') => { const el = document.createElement(tag); el.attachShadow({ mode: 'open' }).innerHTML = '<style>' + style + '</style>' + html; return el; };
const host = document.querySelector('df-messenger');
if (host) {
  host.attachShadow({ mode: 'open' }).innerHTML = '<style>.w{width:340px;background:#fff;border:1px solid #888}</style><div class="df-messenger-wrapper w"></div>';
  const chat = shadow('df-messenger-chat', '<div class="chat-wrapper chat-open" id="df-chat-wrapper"></div>'), list = shadow('df-message-list', '<div class="message-list-wrapper"><div id="messageList" role="log"></div></div>'), user = shadow('df-messenger-user-input', '<div class="input-container"><div class="input-box-wrapper valid"><input type="text" placeholder="Ask something..." aria-label="Talk to Agent"><button id="sendIconButton" aria-label="Send">&#10148;</button></div></div>');
  list.shadowRoot.querySelector('#messageList').append(shadow('df-card', "<div class='card-wrapper'><h3>Hi! I'm here to help you apply for this job. Can you tell me your FIRST NAME?</h3></div>"));
  chat.shadowRoot.querySelector('.chat-wrapper').append(shadow('df-messenger-titlebar', '<div class="title-wrapper">Apply by chat</div>'), list, user);
  host.shadowRoot.querySelector('.w').append(chat); window.__chat = user.shadowRoot.querySelector('input');
}
window.__answers = () => ({ ...M, ...(window.__chat ? { chat: window.__chat.value } : {}) });`;

/** The sign-up frame. Its number box starts with the country the visitor seems to be in and wants the number as one writes it from there. */
const signUp = (country) => appPage(`
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import intlTelInput from 'intl-tel-input/intlTelInputWithUtils';
import 'intl-tel-input/dist/css/intlTelInput.css';
const EMPTY = { first_name: '', last_name: '', email: '', phone_number: '', password: '' };
function Field({ i, label, children }) { return <div className="col-12 mb-3"><div className="_base-input_12q46_6 _label-top_12q46_31 w-100 _md_12q46_118 d-flex flex-column"><label className="_label_12q46_1 text-truncate" htmlFor={'_r_' + i + '_'} id={'_r_' + i + '_-label'}>{label}</label><div className="w-100"><div className="position-relative d-flex align-items-center">{children}</div></div></div></div>; }
function Phone({ value, onChange }) {
  const box = useRef(null);
  useEffect(() => { const iti = intlTelInput(box.current, { initialCountry: '${country}', numberDisplayFormat: 'INTERNATIONAL', separateDialCode: false, strictMode: false, containerClass: 'w-100' }), tell = () => onChange(iti.getNumber() ?? ''); box.current.addEventListener('input', tell); box.current.addEventListener('countrychange', tell); return () => iti.destroy(); }, []);
  return <input ref={box} className="_field_12q46_82 w-100" id="_r_3_" type="tel" name="phone_number" autoComplete="tel" />;
}
function SignUp() {
  const [v, set] = useState(EMPTY), put = (k) => (e) => set((s) => ({ ...s, [k]: e.target.value })); window.__v = v;
  const text = (k, i, label, type, hint) => <Field i={i} label={label}><input className="_field_12q46_82" placeholder={hint} id={'_r_' + i + '_'} type={type} name={k} value={v[k]} onChange={put(k)} aria-invalid="false" /></Field>;
  return <main><h1>Let's start by creating your account (1/2)</h1><div className="d-flex gap-2">{['Linkedin', 'Google', 'Facebook', 'Apple'].map((n) => <button key={n} type="button" aria-label={n} className="_social-auth-btn_2pdf4_67"><span>{n}</span></button>)}</div><span>or</span>
    <form onSubmit={(e) => e.preventDefault()}>{text('first_name', 0, 'First name', 'text', 'Enter your first name')}{text('last_name', 1, 'Last name', 'text', 'Enter your last name')}{text('email', 2, 'Email', 'email', 'Enter your email address')}<Field i={3} label="Phone number"><Phone value={v.phone_number} onChange={(n) => set((s) => ({ ...s, phone_number: n }))} /></Field>{text('password', 4, 'Password', 'password', 'Enter password')}</form>
    <div className="fs-14 mb-3">By entering your phone number, you agree to receive recurring messages from Harri to the mobile phone provided. Message and data rates may apply.</div></main>;
}
window.__answers = () => ({ ...window.__v });
createRoot(document.getElementById('root')).render(<SignUp />);`, { title: 'HARRI', head: '<style>.d-flex{display:flex}._field_12q46_82{width:100%;padding:8px}</style>' });

export const BASIC = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_number: '+15125550143' };
export const frameOf = async (page) => { await page.waitForSelector('.application_forms:not(.ng-hide)'); const f = await (await page.waitForSelector('#signupIframe')).contentFrame(); await f.waitForSelector('#_r_0_'); return f; };
/** By hand: a resume through the button, { name of the radio buttons: option }, the sign-up frame. */
export async function byHand(page, choose = {}, file = '') {
  const frame = await frameOf(page);
  if (file) { const [dialog] = await Promise.all([page.waitForFileChooser(), page.click('.resume-upload-form .upload-doc-web button')]); await dialog.accept([file]); await page.waitForSelector('.resume-upload-form .doc-name'); }
  for (const [name, text] of Object.entries(choose)) await (await page.evaluateHandle((k, t) => [...document.querySelectorAll(`[name="${k}"]`)].find((i) => i.type === 'radio' && i.nextElementSibling.textContent === t), name, text)).asElement().click();
  for (const [id, v] of [['_r_0_', 'Jordan'], ['_r_1_', 'Testwell'], ['_r_2_', 'jordan.testwell@example.com'], ['_r_3_', '+1 512 555 0143']]) await frame.type(`#${id}`, v);
}
/** The test resume as a file on this computer. */
export function resumeFile() {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-file-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  return file;
}
