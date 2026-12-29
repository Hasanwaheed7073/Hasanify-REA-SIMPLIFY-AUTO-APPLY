/**
 * Paycor Recruiting (recruitingbypaycor.com/career/SubmitResume.action?clientId=…&id=…), formerly Newton.
 * Markup, ids, names, class names, option lists and scripts follow one live application form
 * and the page's own scripts (newtonStore.js):
 *  - built-in fields have <label for>; the employer's questions have a <label> WITHOUT for, a hidden
 *    box holding the question's text, and names like gnewton_section_130_question_90_answer_date;
 *  - the title of a group of questions ("Education History") is bold text in a block of its own
 *    in front of the group, not a heading;
 *  - on load the page empties the boxes, turns text boxes into e-mail and date boxes and brings
 *    back what was typed before (sessionStorage); every change and key press is stored;
 *  - Start Date sets the earliest End Date and the other way round;
 *  - an amount stands in a row of its own whose label is empty: only its title says "Amount".
 * Invented: company, job, ids. Left out: jQuery (plain listeners), the "already applied" popover.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

const ICON = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%228%22 height=%228%22%3E%3Ccircle cx=%224%22 cy=%224%22 r=%223%22 fill=%22red%22/%3E%3C/svg%3E';
const star = (yes) => (yes ? `<span class="gnewtonStar"><img src="${ICON}" alt="*"/></span>` : '');
const CLEAR = '<div style="clear: both"></div>';
const need = (yes, more = '') => ` class="${yes ? 'gnewtonRequired' : ''} ${more}"`;
export const DATA_JOB = { id: '8a7885b50000aaaa0188000000000011', title: 'Data Analyst' };

const STATES = [['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['AA', 'Armed Forces Americas'], ['AE', 'Armed Forces Europe'], ['AP', 'Armed Forces Pacific'], ['CA', 'California'], ['CO', 'Colorado'], ['FL', 'Florida'],
  ['KS', 'Kansas'], ['NM', 'New Mexico'], ['NY', 'New York'], ['OK', 'Oklahoma'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['WA', 'Washington']];

const field = (id, label, control, required) => `<div ns-qa="${label}"><div class="gnewtonFieldLabelClass">${star(required)}<label for="${id}">${label}</label></div><div class="gnewtonFieldInputClass">${control}</div>${CLEAR}</div>`;
const text = (id, label, required, more = '', max = 30) => field(id, label, `<input type="text" id="${id}" name="${id}"${need(required, more)} title="${label}" value="" maxlength="${max}" autocomplete="off"/>`, required);
const file = (id, name, label, required) => field(id, label, `<input type="file" name="${name}" id="${id}"${need(required, 'gnewtonAttachment')} title="${label}"/><label id="${id}Empty" for="${id}" class="emptyFileInput">Choose a file to upload</label><div id="${id}Filled" class="filledFileInput" style="display:none"><span></span> <a href="javascript:void(0);" data-clear="${id}">remove</a></div>`, required);
const section = (id, title, body, extra = '') => `<div id="${id}" class="gnewtonSectionClass"><dl><dt class="gnewtonSectionTitleClass">${title}${extra}</dt><dd>${body}</dd></dl></div>`;

/** One block of the form builder: the employer's questions, or a title, or a line. */
let nr = 30;
const block = (inner) => { nr += 10; return `<div id="gnewton_section_${nr}" class="gnewtonSectionClass"><dl><dd>${inner(`gnewton_section_${nr}`)}</dd></dl></div>`; };
export const line = () => block((id) => `<div class="gnewtonSectionClass"><input type="hidden" id="${id}_question_10_desclaimerText" name="${id}_question_10_desclaimerText" value=""><hr></div>`);
export const heading = (title) => block((id) => `<div><input type="hidden" id="${id}_question_10_desclaimerText" name="${id}_question_10_desclaimerText" value=""><p></p><div><b><div> ${title} </div></b></div><p></p></div>`);

/** A question: { key, label, type: text|date|textarea|checkbox|amount, options, first, required, want, person, title } */
export function questions(names, list) {
  return block((id) => list.map((q, i) => {
    const hidden = `${id}_question_${(i + 1) * 10}`, name = `${hidden}_answer${q.type === 'date' ? '_date' : ''}`;
    if (q.key) names[q.key] = name;
    const control = q.type === 'checkbox' ? q.options.map((o) => `<div><input type="checkbox" value="${o}" name="${name}"${need(q.required)}>${o}</div>`).join('')
      : q.options ? `<select id="${name}" name="${name}"${need(q.required)}${q.title ? ` title="${q.title}"` : ''}>${q.preset ? '' : `<option value="" disabled="disabled" selected="selected">${q.first ?? 'Please Select an Option'}</option>`}${q.options.map((o) => (Array.isArray(o) ? `<option value="${o[0]}">${o[1]}</option>` : `<option>${o}</option>`)).join('')}</select>`
        : q.type === 'textarea' ? `<textarea name="${name}" title="${q.label}" maxlength="15000"></textarea>`
          : q.type === 'amount' ? `<input name="${name}" placeholder="0.00" type="number" step="any" title="Amount"${need(q.required, 'gnewtonFieldInputClass')} value="">`
            : `<input type="text" name="${name}" title="${q.label}"${need(q.required, `gnewtonFieldInputClass${q.type === 'date' ? ` gnewtonDate${/^(Start|End) Date$/.test(q.label) ? ` gnewton${q.label.replace(' ', '')}` : ''}` : ''}`)} value="${q.type === 'date' ? 'mm/dd/yyyy' : ''}" maxlength="200">`;
    return `<div><div class="gnewtonQuestionLabelClass">${q.label ? `${star(q.required)}<label>${q.label}</label>` : ''}</div><div class="gnewtonQuestionInputClass"><input type="hidden" id="${hidden}" name="${hidden}" value="${q.label ?? ''}">${control}</div>${CLEAR}</div>`;
  }).join(''));
}

/** What the page's scripts do, without jQuery. */
const SCRIPT = `
const form = document.getElementById('gnewtonForm'), all = (s) => [...form.querySelectorAll(s)], client = form.querySelector('#clientId').value;
const labels = [...document.querySelectorAll('label')].map((l) => l.textContent).join('');
let hash = 0; for (const c of labels) { hash = ((hash << 5) - hash) + c.charCodeAt(0); hash |= 0; }
const keyOf = (el) => 'store.' + client + (/^gnewton_section/.test(el.name) ? '.' + hash : '');
const load = (k) => JSON.parse(sessionStorage.getItem(k) || '{}');
const select = (el) => el.type === 'radio' || el.type === 'checkbox' ? '[name=' + el.name + ']' : el.id && el.id === el.name ? '#' + el.id : '[name=' + el.name + ']';
const update = (el) => {
  const k = keyOf(el), store = load(k), at = select(el);
  const value = el.type === 'checkbox' ? all(at).filter((x) => x.checked).map((x) => x.value) : el.type === 'radio' ? all(at).find((x) => x.checked)?.value : el.value;
  if (value && value.length) store[at] = value; else delete store[at];
  sessionStorage.setItem(k, JSON.stringify(store));
};
const phone = (raw) => { const d = raw.replace(/\\D/g, '').replace(/^1(?=\\d{10})/, '').slice(0, 10); return d.length < 4 ? d : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + (d.length > 6 ? '-' + d.slice(6) : ''); };
addEventListener('load', () => {
  for (const el of all('input[type=text]')) { if (el.value === 'mm/dd/yyyy') { el.placeholder = 'mm/dd/yyyy'; } el.value = ''; }
  for (const el of all('input[name$="_date"]')) { el.min = '0000-01-01'; el.max = '9999-12-31'; el.type = 'date'; }
  for (const el of all('.gnewtonEmail')) el.type = 'email';
  for (const el of all('.gnewtonRequired:not(div)')) el.required = true;
  for (const store of [load('store.' + client), load('store.' + client + '.' + hash)]) for (const [at, value] of Object.entries(store)) for (const el of all(at)) {
    if (el.type === 'checkbox') el.checked = value.includes(el.value); else if (el.type === 'radio') el.checked = el.value === value; else if (el.type !== 'file') el.value = value;
  }
  const mobile = form.querySelector('#mobile'); for (const type of ['input', 'blur']) mobile?.addEventListener(type, () => { mobile.value = phone(mobile.value); });
  for (const el of all('input:not([type=hidden], [type=file]), select, textarea')) for (const type of ['change', 'keyup']) el.addEventListener(type, () => update(el));
  for (const el of all('.gnewtonStartDate, .gnewtonEndDate')) el.addEventListener('change', () => {
    const start = el.classList.contains('gnewtonStartDate');
    for (const other of el.closest('.gnewtonSectionClass').querySelectorAll(start ? '.gnewtonEndDate' : '.gnewtonStartDate')) other.setAttribute(start ? 'min' : 'max', el.value || (start ? '0000-01-01' : '9999-12-31'));
  });
  for (const el of all('input[type=checkbox].gnewtonRequired')) el.addEventListener('change', () => { const group = all('[name=' + el.name + ']'); if (group.length > 1) for (const x of group) x.required = !group.some((y) => y.checked); });
  form.querySelector('#email')?.addEventListener('blur', (e) => { if (e.target.value && e.target.validity.valid) fetch('/career/api/' + client + '/duplicate-check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e.target.value, jobId: form.querySelector('#id').value }) }); });
  for (const el of all('input[type=file]')) el.addEventListener('change', () => { const name = el.files[0]?.name; form.querySelector('#' + el.id + 'Filled').style.display = name ? '' : 'none'; form.querySelector('#' + el.id + 'Empty').style.display = name ? 'none' : ''; form.querySelector('#' + el.id + 'Filled span').textContent = name ?? ''; });
  form.querySelector('.newtonStoreReset.block')?.addEventListener('click', () => { if (confirm('If you want to clear this entire form, click OK.')) { sessionStorage.clear(); form.reset(); } });
});
form.addEventListener('click', (e) => { const id = e.target.dataset?.clear; if (id) { const el = form.querySelector('#' + id); el.value = ''; el.dispatchEvent(new Event('change', { bubbles: true })); } });
window.__answers = () => {
  const out = {}, names = window.__names;
  for (const [key, name] of Object.entries(names)) {
    const els = [...form.elements].filter((x) => x.name === name && x.type !== 'hidden');
    out[key] = !els.length ? undefined : els[0].type === 'checkbox' || els[0].type === 'radio' ? els.filter((x) => x.checked).map((x) => x.value) : els[0].type === 'file' ? els[0].files[0]?.name ?? '' : els[0].tagName === 'SELECT' ? (els[0].value ? els[0].selectedOptions[0].text : '') : els[0].value;
  }
  return out;
};`;

export const BUILT_IN = { fax: 'fax_number', first: 'firstName', preferred: 'preferredName', last: 'lastName', email: 'email', resume: 'attachmentB', coverFile: 'attachmentC', otherFile: 'attachmentE', mobile: 'mobile', address: 'address1', city: 'city', state: 'state', zip: 'zipCode', comments: 'originalComments', privacy: 'ccpaDisclaimerAgree' };
/** The page. `body` is the employer's part, `names` its { answer key: control name }. */
export function formPage({ body, names, company = 'Halden Grid', client = '8a7883c60000aaaa0188000000000001', job = DATA_JOB, extra = '' }) {
  return htmlPage(`<div id="gnewtonCareerBody" class="gnewtonCareerBodyClass formBuilderBody"><div class="gnewtonSubmitResume">
<div id="gnewtonResumeFormTitle" class="gnewtonResumeFormTitleClass">Application For Employment<br></div><div id="gnewtonJobPosition" class="gnewtonJobPositionClass"><div id="gnewtonJobTitle" class="gnewtonJobTitleClass"></div></div><div class="dashed"></div>
<form id="gnewtonForm" name="gnewtonForm" method="post" enctype="multipart/form-data" action="/career/ApplyJob.action"><input type="hidden" id="id" name="id" value="${job.id}"/><input type="hidden" id="clientId" name="clientId" value="${client}"/>
<div class="nt-aux-contact" aria-hidden="true"><label for="fax_number">Fax Number</label><input type="text" id="fax_number" name="fax_number" value="" tabindex="-1" autocomplete="off"></div>
${['gender', 'race', 'veteran', 'disability', 'yourName', 'todayDate'].map((n) => `<input type="hidden" name="${n}" id="${n}" value=""/>`).join('')}
<div id="gnewtonReqiredTipTitle"><dl><div>Please take a few minutes to fill out our application form. Required Fields are denoted with a "<img src="${ICON}" alt="*"/>".</div></dl></div>
<div id="gnewtonResumeFormTable">${section('gnewtonPersonalInfo', 'Personal Information', text('firstName', 'First Name', 1) + text('preferredName', 'Preferred Name') + text('lastName', 'Last Name', 1) + text('email', 'Email', 1, 'gnewtonEmail', 75), '<div class="button newtonStoreReset block">Clear All Fields</div>')}
${section('gnewtonAttachmentsInfo', 'Attachments', file('transcript', 'attachmentB', 'Resume', 1) + file('coverLetter', 'attachmentC', 'Cover Letter') + file('other', 'attachmentE', 'Other'))}
${section('gnewtonContactInfo', 'Contact Information', field('mobile', 'Mobile Phone', `<input type="tel" name="mobile" id="mobile"${need(1, 'gnewtonPhone')} title="Mobile Phone" placeholder="(ddd) ddd-dddd" value="" autocomplete="off"/>`, 1) + text('address1', 'Address', 1, '', 75) + text('city', 'City', 1)
    + field('state', 'State', `<select id="state" name="state"${need(1)} title="State" data-value="" autocomplete="off"><option value="" disabled="disabled" hidden="hidden" selected="selected">Please Select</option>${STATES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`, 1) + text('zipCode', 'Postal Code', 1, 'gnewtonZipCode', 12))}
${body}
${section('gnewtonCommentsInfo', 'Comments', '<div class="gnewtonQuestionInputClass"><textarea id="originalComments" name="originalComments"></textarea></div>')}${extra}
${section('gnewtonPrivacyPolicyInfo', 'Privacy Policy Acknowledgement', `<div class="gnewtonFieldClass">By checking this box, you acknowledge and consent to terms of <a href="#" target="_blank">the privacy policy</a>.</div><div class="gnewtonQuestionLabelClass">${star(1)}<label>Acceptance</label></div><div class="gnewtonQuestionInputClass"><div><input type="checkbox" name="ccpaDisclaimerAgree" value="I have read and agree to this statement" class="gnewtonRequired" ns-qa="ccpaAgreeCheckbox"> I have read and agree to this statement</div></div>`)}
<div id="saveBtnBox" class="gnewtonSaveButtonBar"><button type="submit" class="gnewtonBlueBtn gnewtonSubmitBtn" ns-qa="submitBtn"><span id="submitSpinner" style="display: none"></span><span id="submitText">Submit</span></button></div></div></form></div></div>
<footer><h4>${company}</h4><a href="#">powered by Paycor</a></footer><script>window.__names = ${JSON.stringify({ ...BUILT_IN, ...names })};${SCRIPT}</script>`, {
    title: company, head: '<style>body{font:14px Arial}#gnewtonCareerBody{max-width:820px;margin:20px auto}.gnewtonFieldLabelClass,.gnewtonQuestionLabelClass{font-weight:700;margin-top:10px}.gnewtonSectionTitleClass{font-size:18px;margin-top:16px}.nt-aux-contact{position:absolute;left:-9999px;top:-9999px;width:0;height:0;opacity:0;overflow:hidden}input:not([type=checkbox],[type=radio],[type=file]),select,textarea{width:340px;padding:6px;box-sizing:border-box}dl,dd{margin:0}#gnewtonAttachmentsInfo .gnewtonFieldInputClass{position:relative;height:34px;padding-top:14px}#gnewtonAttachmentsInfo .gnewtonAttachment{position:absolute;top:0;left:5px;width:122px;height:30px;line-height:0;font-size:0;color:transparent}#gnewtonAttachmentsInfo .gnewtonAttachment::-webkit-file-upload-button{visibility:hidden}.emptyFileInput{color:#3498db;cursor:pointer}.button.block{float:right;font-size:12px}</style>',
  });
}

/** What a careful person has in the built-in fields. */
export const CONTACT = {
  fax: '', first: 'Jordan', preferred: ['Jo', ''], last: 'Testwell', email: 'jordan.testwell@example.com', resume: 'Jordan_Testwell_Resume.pdf', coverFile: '', otherFile: '', mobile: '(512) 555-0143',
  address: /^1200 Barton Springs Rd,? (Apt|Unit|#) ?4B$/i, city: 'Austin', state: 'Texas', zip: '78704', comments: '', privacy: '',
};
/** One of several acceptable answers; a failure then says which. */
export const oneOf = (list) => Object.assign((v) => list.some((w) => (w instanceof RegExp ? w.test([].concat(v ?? '').join(' | ')) : [].concat(v ?? '').join(' | ') === w)), { toString: () => `one of ${list.map((w) => (w instanceof RegExp ? w : JSON.stringify(w))).join(', ')}` });
/** expect from { key: answer | [acceptable answers] } */
export const expected = (wants) => Object.fromEntries(Object.entries(wants).map(([k, w]) => [k, Array.isArray(w) ? oneOf(w) : w]));

export async function typeContact(page) {
  await pickResume(page, '#transcript');
  for (const [id, value] of [['firstName', 'Jordan'], ['preferredName', 'Jo'], ['lastName', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['mobile', '5125550143'], ['address1', '1200 Barton Springs Rd, Apt 4B'], ['city', 'Austin'], ['zipCode', '78704']]) await page.type(`#${id}`, value);
  await choose(page, '#state', 'Texas');
}
/** Choose from a plain list with the keyboard: the list notices a real person (page.select() only writes the value). */
export async function choose(page, at, wanted) {
  await page.focus(at); await page.keyboard.type(wanted); await page.keyboard.press('Tab');
  const shown = await page.$eval(at, (s) => s.selectedOptions[0]?.text);
  if (shown !== wanted) throw new Error(`${at} shows "${shown}" instead of "${wanted}"`);
}
/** Answer one question by hand. */
export async function answer(page, name, q, value) {
  const at = `[name="${name}"]:not([type=hidden])`;
  if (q.type === 'checkbox') await page.click(`${at}[value="${value}"]`);
  else if (q.options) await choose(page, at, value);
  else if (q.type === 'date') { const [y, m, d] = value.split('-'); await page.click(at, { offset: { x: 12, y: 10 } }); await page.keyboard.type(m + d + y); }
  else await page.type(at, value);
}
export const routes = { '/career/api/8a7883c60000aaaa0188000000000001/duplicate-check': { body: '{"hasDuplicate":false}', type: 'application/json' } };
