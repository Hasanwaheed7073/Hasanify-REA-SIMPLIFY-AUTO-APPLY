/**
 * PageUp career site: the application form with questions, education and self-identification. The behaviour is copied from the
 * scripts every such site serves in the open (December 2026), with the same libraries in the same versions:
 *  - phone: intl-tel-input; the country comes from the visitor's address on the network. On "change" the site itself rewrites the
 *    box to +1…, or marks it as wrong when the number does not fit the chosen country;
 *  - school, degree, discipline: Tom Select with rows from the server; the name of the chosen row goes into a hidden box beside it;
 *  - "Add another education" copies a template and puts a random number into its ids; the year becomes compulsory with the month;
 *  - a follow-up question is hidden and disabled until the answer it belongs to is chosen;
 *  - choices with a text box of their own ("I self-describe") switch that box on.
 * From memory: names and ids inside education and the questions, their wording, and the list of schools.
 * #0 visitor in the United States, #1 the site takes the visitor for an Australian, #2 the applicant changes and removes things,
 * #3 an applicant with an Indian number (ten digits as well) on a site that starts with the United States.
 */
import fs from 'node:fs';
import { libPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), url = 'https://harborview-careers.careerpages.rec-marketing.dc2.pageuppeople.com/jobs/senior-data-analyst-austin-texas-united-states/apply';
const UTILS = fs.readFileSync(new URL('../../node_modules/intl-tel-input/dist/js/utils.js', import.meta.url), 'utf8');
const LISTS = {
  schools: ['Texas A&M University', 'Texas State University', 'Texas Tech University', 'University of Houston', 'University of Texas - Austin', 'University of Texas - Dallas', 'University of Texas - San Antonio'],
  degrees: ['High School', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctor of Philosophy (Ph.D.)', 'Other'],
  disciplines: ['Accounting', 'Computer Science', 'Economics', 'Mathematics', 'Philosophy', 'Physics', 'Statistics', 'Other'],
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], F = 'form_submission[fields_attributes]';
const label = (id, words, r) => `<label for="${id}" class="form-template-field-label"><span class="ada-label-text rich-text-label"> ${words} ${r ? '<small class="question-label-required">(required)</small>' : ''}</span><span class="ada-unique-content">${(words.length * 7919 + 0xb0a72b).toString(16)}</span></label>`;
const box = (n, key, words, type = 'text', r = true) => `<div class="form-group form-template-field-string">${label(`form_${key}_1_0_${n}`, words, r)}<input class="form-control" maxlength="150" ${r ? 'required="required" aria-required="true" ' : ''}id="form_${key}_1_0_${n}" type="${type}" name="${F}[${n}][string_value]"></div>`;
const remote = (i, key, words, list, more = '') => { const id = `education_${i}_${key}`; return `<div class="form-group">${label(id, words)}<select class="form-control" id="${id}" name="${F}[5][educations][${i}][${key}_id]" placeholder="Search..." data-controller="education-select" data-options-url="/education/${list}" data-education-select-hidden-field-selector-value=".${key}-name"></select><input type="hidden" class="${key}-name" name="${F}[5][educations][${i}][${key}_name]">${more}</div>`; };
const span = (i, key, words) => `<div class="form-group row" data-controller="education-date"><span class="form-template-field-label">${words}</span> <select class="form-control month" aria-label="${words} month" id="education_${i}_${key}_month" name="${F}[5][educations][${i}][${key}][month]"><option value="">Month</option>${MONTHS.map((m, k) => `<option value="${k + 1}">${m}</option>`).join('')}</select> <input class="form-control year" type="text" inputmode="numeric" maxlength="4" placeholder="Year" aria-label="${words} year" id="education_${i}_${key}_year" name="${F}[5][educations][${i}][${key}][year]"></div>`;
const school = (i) => `<div class="education-question-group">${remote(i, 'school', 'School', 'schools')}${remote(i, 'degree', 'Degree', 'degrees')}${remote(i, 'discipline', 'Discipline', 'disciplines')}${span(i, 'start', 'Start date')}${span(i, 'end', 'End date')}<button type="button" class="plain-button education-question-remove-education">Remove</button></div>`;
const list = (n, words, choices, r) => `<div class="form-group form-template-field-job-question" data-question-uid="q${n}">${label(`form_q_1_0_${n}`, words, r)}<select class="form-control" id="form_q_1_0_${n}" name="${F}[${n}][option]"${r ? ' required' : ''}><option value="" label=" "></option>${choices.map(([t, then]) => `<option value="o${n}-${t.length}"${then ? ` data-target-question-uid="${then}"` : ''}>${t}</option>`).join('')}</select></div>`;
const self = (n, words, choices) => `<div class="form-group">${label(`form_d_1_0_${n}`, words)}<select class="form-control" id="form_d_1_0_${n}" name="${F}[${n}][option]"><option value="" label=" "></option>${choices.map((t) => `<option value="d${n}-${t.length}"${/describe/.test(t) ? ' data-supports-text-input="true"' : ''}>${t}</option>`).join('')}</select><input type="text" class="form-control question-select-text-input d-none" disabled aria-label="Please describe" name="${F}[${n}][text]"></div>`;

const BODY = `<nav><a href="/">Harborview Institute</a></nav><div class="block-job-application"><h1>Senior Data Analyst</h1><p>Austin, Texas, United States</p>
  <form id="new_form_submission_1_0" class="form-template call-to-action-form" enctype="multipart/form-data" method="post" action="/call_to_actions/996583a8/form_submissions" data-controller="job-conditional-question job-questions"><input type="hidden" name="form_submission_hp" value="true">
  ${box(0, 'first_name', 'First Name')}${box(1, 'last_name', 'Last Name')}${box(2, 'email', 'Email', 'email')}
  <div class="form-group form-template-field-phone" data-controller="phone-validator">${label('form_phone_1_0_3', 'Phone', 1)}<input class="form-control" type="tel" required="required" id="form_phone_1_0_3" name="${F}[3][phone_value]"></div>
  <div class="form-group form-template-field-file">${label('form_resume_1_0_4', 'Resume', 1)}<input class="form-control" type="file" required="required" accept=".pdf,.doc,.docx" id="form_resume_1_0_4" name="${F}[4][file]"></div>
  <div class="form-group greenhouse-education" data-controller="education"><h3>Education</h3><div class="educations">${school(0)}</div><template>${school('--template--')}</template><button type="button" class="plain-button add-education">Add another education</button></div>
  ${list(6, 'Are you authorized to work in the United States?', [['Yes'], ['No', 'q7']], 1)}<fieldset data-question-uid="q7" hidden disabled>${box(7, 'permit', 'What kind of permit would you need?')}</fieldset>
  ${list(8, 'How did you hear about this job?', [['Career fair'], ['Employee referral', 'q9'], ['Indeed'], ['LinkedIn'], ['Our career site']], 1)}<fieldset data-question-uid="q9" hidden disabled>${box(9, 'referrer', 'Who referred you?')}</fieldset>
  <div class="form-template-field-question-set form-template-field-question-set-demographic-questions"><h3>Voluntary questions</h3>${self(10, 'What is your gender?', ['Man', 'Woman', 'Non-binary', 'I self-describe as', "I don't wish to answer"])}${self(11, 'Are you a veteran?', ['Yes, I am a veteran', 'No, I am not a veteran', "I don't wish to answer"])}</div>
  <div class="form-group form-group-submit"><button name="next_step" type="submit" class="btn btn-primary" id="form_submit_1_0">Submit application</button></div></form></div>`;
const JS = `
var made = { 'phone-validator': function (el) {
    var input = el.querySelector('input[type="tel"]:enabled'), iti = intlTelInput(input, { initialCountryLookup: function () { return fetch('/api/country_code').then(function (r) { return r.json(); }).then(function (d) { return d.country_code; }); }, countryOrder: ['us', 'au'], placeholderNumberPolicy: 'AGGRESSIVE', separateDialCode: false, strictMode: false, numberDisplayFormat: 'NATIONAL',
      allowedNumberTypes: ['FIXED_LINE_OR_MOBILE', 'FIXED_LINE', 'MOBILE', 'PAGER', 'PERSONAL_NUMBER', 'PREMIUM_RATE', 'SHARED_COST', 'TOLL_FREE', 'UAN', 'UNKNOWN', 'VOICEMAIL', 'VOIP'], loadUtils: function () { return import('/lib/utils.js'); } });
    input.addEventListener('change', function () { if (intlTelInput.utils && iti.isValidNumberPrecise()) { input.setCustomValidity(''); input.value = iti.getNumber(); } else input.setCustomValidity('Please enter a valid phone number.'); });
    input.addEventListener('keyup', function () { input.setCustomValidity(''); }); },
  'education-select': function (el) { new TomSelect(el, { wrapperClass: 'ts-wrapper selectize-control', controlClass: 'ts-control selectize-input items', dropdownClass: 'ts-dropdown selectize-dropdown', dropdownContentClass: 'ts-dropdown-content selectize-dropdown-content', copyClassesToDropdown: true, hidePlaceholder: true, refreshThrottle: 0, valueField: 'id', labelField: 'text', searchField: 'text', options: [], create: false,
      load: function (query, done) { if (!query.length) return done(); fetch(el.dataset.optionsUrl + '?term=' + encodeURIComponent(query)).then(function (r) { if (r.ok) return r.json(); }).then(function (d) { d ? done(d.items) : done(); }); },
      onChange: function (value) { var o = el.querySelector("option[value='" + value + "']"); if (o) o.closest('.education-question-group').querySelector(el.dataset.educationSelectHiddenFieldSelectorValue).value = o.text; } }); el.classList.add('selectized'); },
  'education-date': function (el) { var m = el.querySelector('.month'), y = el.querySelector('.year'), set = function () { y.required = !!m.value; }; set(); m.addEventListener('change', set); },
  education: function (el) { el.addEventListener('click', function (e) { if (e.target.matches('.education-question-remove-education')) e.target.closest('.education-question-group').remove();
    if (e.target.matches('.add-education')) { var d = document.createElement('div'); d.innerHTML = el.querySelector('template').innerHTML.replace(/--template--/g, Math.floor(Math.random() * 100000)).trim(); el.querySelector('.educations').appendChild(d.firstChild); } }); },
  'job-conditional-question': function (el) { el.addEventListener('change', function (e) { if (!e.target.matches('select') || !e.target.closest('.form-template-field-job-question')) return; var all = [].map.call(e.target.options, function (o) { return o.dataset.targetQuestionUid; }).filter(Boolean), now = e.target.selectedOptions[0].dataset.targetQuestionUid;
    el.querySelectorAll('fieldset[data-question-uid]').forEach(function (f) { if (all.includes(f.dataset.questionUid)) { f.hidden = f.disabled = now !== f.dataset.questionUid; } }); }); },
  'job-questions': function (el) { el.querySelectorAll('.form-template-field-question-set-demographic-questions select.form-control').forEach(function (s) { s.addEventListener('change', function () { var on = s.selectedOptions[0].dataset.supportsTextInput === 'true', t = s.nextElementSibling; t.disabled = !on; t.classList.toggle('d-none', !on); }); }); } };
function connect() { document.querySelectorAll('[data-controller]').forEach(function (el) { el.dataset.controller.split(' ').forEach(function (n) { if (!el['c-' + n]) { el['c-' + n] = true; made[n](el); } }); }); }
new MutationObserver(connect).observe(document.body, { childList: true, subtree: true }); connect();
document.addEventListener('submit', function (e) { e.preventDefault(); });
window.__answers = function () { var v = function (id) { var e = document.getElementById(id); return !e || e.disabled || e.closest('fieldset:disabled') ? '' : e.localName === 'select' ? (e.value ? e.selectedOptions[0].text : '') : e.value; }, phone = document.getElementById('form_phone_1_0_3'), file = document.getElementById('form_resume_1_0_4').files[0], out = { first: v('form_first_name_1_0_0'), last: v('form_last_name_1_0_1'), email: v('form_email_1_0_2'), phone: phone.value, phoneError: phone.validationMessage, resume: file ? file.name : '', permit: v('form_permit_1_0_7'), referrer: v('form_referrer_1_0_9'), authorized: v('form_q_1_0_6'), source: v('form_q_1_0_8'), gender: v('form_d_1_0_10'), veteran: v('form_d_1_0_11') };
  document.querySelectorAll('.education-question-group').forEach(function (g, i) { var s = function (q) { return g.querySelector(q).value; }; out['edu' + (i + 1)] = [s('.school-name'), s('.degree-name'), s('.discipline-name'), s('[id$=start_month]') + '/' + s('[id$=start_year]'), s('[id$=end_month]') + '/' + s('[id$=end_year]')].join(' | '); }); return out; };`;
const CSS = '<style>.form-group{margin:0 0 12px}.form-control{display:block;width:420px;box-sizing:border-box;padding:6px 12px;font:inherit}.row .form-control{display:inline-block;width:160px}.d-none,.ada-unique-content,.education-question-group:first-child .education-question-remove-education{display:none}.form-template-field-label{display:block}fieldset{border:0;padding:0;margin:0}</style>';

const page = libPage({ css: ['tom-select/dist/css/tom-select.bootstrap5.min.css', 'intl-tel-input/dist/css/intlTelInput-no-assets.min.css'], scripts: ['tom-select/dist/js/tom-select.complete.min.js', 'intl-tel-input/dist/js/intlTelInput.min.js'], body: BODY, js: JS, head: CSS, title: 'Senior Data Analyst | Harborview Institute' });
const routes = (country) => ({ ...page.routes, '/lib/utils.js': { type: 'text/javascript', body: UTILS }, '/api/country_code': () => ({ type: 'application/json', delay: 200, body: JSON.stringify({ country_code: country }) }),
  ...Object.fromEntries(Object.entries(LISTS).map(([k, all]) => [`/education/${k}`, (req, u) => ({ type: 'application/json', delay: 250, body: JSON.stringify({ items: all.map((text, i) => ({ id: `${k[0]}${i + 1}`, text })).filter((o) => o.text.toLowerCase().includes(u.searchParams.get('term').toLowerCase())) }) })])) });

const answers = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', phoneError: '', resume: 'Jordan_Testwell_Resume.pdf', authorized: 'Yes', source: 'LinkedIn', gender: 'Woman', veteran: 'No, I am not a veteran' };
const edu1 = "University of Texas - Austin | Master's Degree | Statistics | 8/2016 | 5/2018", edu2 = "Texas State University | Bachelor's Degree | Mathematics | 8/2012 | 5/2016";
const type = async (p, sel, value) => { await p.click(sel, { count: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type(value); await p.keyboard.press('Tab'); };
const choose = async (p, sel, words) => { await p.focus(sel); await p.keyboard.type(words); await p.keyboard.press('Tab'); };
const group = (p, n, part) => p.evaluateHandle((i, s) => document.querySelectorAll('.education-question-group')[i].querySelector(s), n, part);
async function find(p, n, key, typed, words) { const control = await group(p, n, `[id$=_${key}] + .ts-wrapper .ts-control`); await control.click(); await wait(150); await p.keyboard.type(typed); await (await p.waitForFunction((t) => [...document.querySelectorAll('.ts-dropdown .option')].find((o) => o.offsetParent && o.textContent === t), { timeout: 4000 }, words)).click(); await wait(100); }
async function study(p, n, [s, st], [d, dt], [f, ft], from, to) { await find(p, n, 'school', s, st); await find(p, n, 'degree', d, dt); await find(p, n, 'discipline', f, ft); for (const [k, [m, y]] of [['start', from], ['end', to]]) { await (await group(p, n, `[id$=${k}_month]`)).focus(); await p.keyboard.type(m); await (await group(p, n, `[id$=${k}_year]`)).click(); await p.keyboard.type(y); } }
const human = (number) => async (p) => {
  await p.waitForSelector('.iti'); await p.waitForFunction(() => window.intlTelInput.utils); await wait(400);
  await type(p, '#form_first_name_1_0_0', 'Jordan'); await type(p, '#form_last_name_1_0_1', 'Testwell'); await type(p, '#form_email_1_0_2', 'jordan.testwell@example.com'); await type(p, '#form_phone_1_0_3', number); await pickResume(p, '#form_resume_1_0_4');
  await study(p, 0, ['University of Texas', 'University of Texas - Austin'], ['Master', "Master's Degree"], ['Stat', 'Statistics'], ['August', '2016'], ['May', '2018']); await p.click('.add-education');
  await study(p, 1, ['Texas State', 'Texas State University'], ['Bachelor', "Bachelor's Degree"], ['Math', 'Mathematics'], ['August', '2012'], ['May', '2016']);
  await choose(p, '#form_q_1_0_6', 'Yes'); await choose(p, '#form_q_1_0_8', 'LinkedIn'); await choose(p, '#form_d_1_0_10', 'Woman'); await choose(p, '#form_d_1_0_11', 'No');
};
/** Another number, another source with its follow-up, another school; the second school is taken out. */
async function change(p) { await type(p, '#form_phone_1_0_3', '7375550199'); await choose(p, '#form_q_1_0_8', 'Employee'); await type(p, '#form_referrer_1_0_9', 'Sam'); await find(p, 0, 'school', 'Texas Tech', 'Texas Tech University'); await (await group(p, 1, '.education-question-remove-education')).click(); }
const changed = { phone: '+17375550199', source: 'Employee referral', referrer: 'Sam', edu1: edu1.replace('University of Texas - Austin', 'Texas Tech University'), edu2: undefined };
const base = { url, page, routes: routes('US'), blank: ['permit', 'referrer'] };

export default [
  { ...base, name: 'PageUp — application form of a career site', expect: { ...answers, edu1, edu2 }, human: human('5125550143') },
  { ...base, name: 'PageUp — application form, the site expects an Australian number', routes: routes('AU'), expect: { ...answers, edu1, edu2 }, human: human('+15125550143') },
  { ...base, name: 'PageUp — application form, changed by the applicant', expect: { ...answers, ...changed }, blank: ['permit'],
    async steps(tab, { check }) { await tab.settle({ quiet: 1500 }); await change(tab.page); await wait(2000); await check({ expect: changed }, 'a moment after the change'); await tab.fill(); await tab.settle({ quiet: 1500 }); },
    async human(p) { await human('5125550143')(p); await change(p); } },
  { ...base, name: 'PageUp — application form, an applicant with an Indian number', profile: { personal: { phone: '9876543210', phoneCountryCode: '+91' } }, expect: { ...answers, phone: '+919876543210' }, human: human('+919876543210') },
];
