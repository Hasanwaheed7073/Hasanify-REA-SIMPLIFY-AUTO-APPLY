import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Gusto: the application page of jobs.gusto.com (`/postings/<company>-<job>-<uuid>/applicants/new`), a plain server form with small scripts.
 * The form is that of a live posting which is kept in a public test suite (github.com/kensac/job-scripts, pull request 2056, saved 2026-12-06):
 * every name and id, the order of the parts, labels of employer questions that point at no box ("…_0_<question>" while the box is "…_0_text"),
 * radio buttons with `multiple` and a "[]" name behind an empty hidden value, "Add note (optional)" right under the choices, uploads inside their own
 * label. Its survey of 18 open forms found only text and single choice questions, and a required cover letter on 8 of them.
 * Page titles ("Apply for <job>") are from search results. From memory: the page around the form, and what the scripts write.
 * jobs.gusto.com itself refused the visit (a check of the browser), so nothing here was seen live.
 */
const ID = 'halden-grid-data-analyst-ee97c7b0-1111-4cbb-8e99-54b54ffe0001';
const url = `https://jobs.gusto.com/postings/${ID}/applicants/new`;
const YES_NO = ['Yes', 'No'];
const QUESTIONS = [
  { key: 'profileLink', part: 'details', text: 'Provide a link to your LinkedIn profile or personal website', required: true },
  { key: 'pay', text: 'What is your desired pay?', required: true },
  { key: 'start', text: 'What date are you available to start?', required: true },
  { key: 'why', text: 'Why do you want to work with us?', required: true },
  { key: 'authorized', text: 'Are you legally authorized to work in the United States?', options: YES_NO, required: true },
  { key: 'sponsorship', text: 'Will you now or in the future require sponsorship for employment visa status (e.g. H-1B)?', options: YES_NO, required: true },
  { key: 'referred', text: 'Were you referred to this position by a current Halden Grid employee? If yes, please add the name of the employee below', options: YES_NO, note: true, required: true },
  { key: 'near', text: 'Do you reside or plan to reside (within 25 miles) near our office in Reno, Nevada?', options: YES_NO, required: true },
  { key: 'tableau', text: 'Do you have experience with Tableau?', options: YES_NO, note: true, required: true },
  { key: 'years', text: 'How many years of professional experience do you have?', options: ['0-2 years', '3-5 years', '6-10 years', 'More than 10 years'], required: true },
];
const uuid = (i, o = 0) => `0bc3${i}0${o}0-207e-4ed1-9a33-624f8b4ed6${i}${o}`;
const q = (i, what) => ({ name: `job_applicant[custom_form_response_attributes][answers_attributes][${i}][${what}]`, id: `job_applicant_custom_form_response_attributes_answers_attributes_${i}_${what}` });
function question({ text, options, note, required }, i) {
  const at = q(i, 'text'), list = q(i, 'selected_option_uuids'), must = required ? ' required="required"' : '';
  const hidden = `<input value="${uuid(i)}" type="hidden" name="${q(i, 'question_uuid').name}" id="${q(i, 'question_uuid').id}"><input type="hidden" value="${options ? 'single_choice' : 'text'}" name="${q(i, 'question_type').name}" id="${q(i, 'question_type').id}">`;
  if (!options) return `<div><div>${hidden}<label for="${at.id.replace(/text$/, text)}">${text}</label><div><input${must} type="text" name="${at.name}" id="${at.id}"></div></div></div>`;
  return `<div><div>${hidden}<label for="${list.id}">${text}</label><div><input type="hidden" name="${list.name}[]" value="">
    ${options.map((o, n) => `<label for="${list.id}_${uuid(i, n + 1)}"><input name="${list.name}[]" multiple="multiple"${must} type="radio" value="${uuid(i, n + 1)}" id="${list.id}_${uuid(i, n + 1)}"> <span>${o}</span></label>`).join('')}
    ${note ? `<input placeholder="Add note (optional)" type="text" name="${at.name}" id="${at.id}">` : ''}</div></div></div>`;
}
const head = (title, note = '') => `<div><h3>${title}</h3>${note ? `<p>${note}</p>` : ''}</div>`;
const box = (key, label, more = '', type = 'text') => `<div><label for="job_applicant_${key}">${label}</label><div><input type="${type}" ${more}name="job_applicant[${key}]" id="job_applicant_${key}"></div></div>`;
const upload = (key, label) => `<div data-controller="file-upload"><div><div class="drop"><label for="job_applicant_${key}">
  <div data-file-upload-target="fileLabelContainer" hidden><p data-file-upload-target="fileLabel"></p><p>Click or drag over to replace the file</p></div>
  <div data-file-upload-target="fileUploadContainer"><span>${label}</span><p>PDF, up to 10MB</p></div>
  <input required="required" data-file-upload-target="input" data-action="file-upload#inputChanged" type="file" name="job_applicant[${key}]" id="job_applicant_${key}"></label></div></div></div>`;

const page = htmlPage(`
<header><a href="https://gusto.com" aria-label="Gusto"><svg width="60" height="20" aria-hidden="true"></svg></a></header>
<main><h1>Apply for Data Analyst</h1>
<form id="job-applicant-form" data-action="submit->validatable-form#validate" data-controller="referrer validatable-form" data-slug="${ID}" enctype="multipart/form-data" action="/postings/${ID}/applicants" accept-charset="UTF-8" method="post">
  <input type="hidden" name="authenticity_token" value="x">${['referring_url', 'utm_source', 'utm_content', 'utm_medium', 'utm_campaign', 'utm_term'].map((k) => `<input type="hidden" name="job_applicant[job_applicant_attribution_attributes][${k}]" id="job_applicant_job_applicant_attribution_attributes_${k}">`).join('')}
  <div><div>${head('Profile', 'Basic information about you')}<div>${box('first_name', 'First name', 'required="required" ')}${box('middle_name', 'Middle name')}${box('last_name', 'Last name', 'required="required" ')}</div></div>
  <div>${head('Contact Information', 'Recruiters will respond via these communication methods')}<div>${box('email', 'Email', 'required="required" ', 'email')}
    <div data-controller="phone-number"><label for="job_applicant_phone">Phone (optional)</label><div data-action="change->phone-number#validate"><input data-phone-number-target="phone" type="text" name="job_applicant[phone]" id="job_applicant_phone"></div><div data-phone-number-target="error"> </div></div></div></div>
  <div>${head('Application Details', 'Summarize your relevant experience')}
    <div data-controller="text-length" data-text-length-max-bytes-value="65535"><label for="job_applicant_additional_information">Additional information (optional)</label><div data-action="input->text-length#validate paste->text-length#validate"><textarea data-text-length-target="textarea" name="job_applicant[additional_information]" id="job_applicant_additional_information"></textarea></div><div data-text-length-target="error"></div></div>
    ${upload('cover_letter', 'Upload your cover letter')}${upload('resume', 'Upload your resume')}</div>
  <div>${head('Applicant details')}${QUESTIONS.map((x, i) => (x.part ? question(x, i) : '')).join('')}${head('Employer Questions', 'The following questions were created by the employer posting this job.')}${QUESTIONS.map((x, i) => (x.part ? '' : question(x, i))).join('')}</div>
  <div><div><input type="submit" name="commit" value="Submit your application" data-disable-with="Submit your application"></div></div></div>
</form></main>
<script>
(() => {
  const QUESTIONS = ${JSON.stringify(QUESTIONS.map(({ key, options }) => ({ key, options })))};
  document.addEventListener('change', (e) => {
    const drop = e.target.closest('[data-controller="file-upload"]'), phone = e.target.closest('[data-controller="phone-number"]');
    if (drop) { // file-upload#inputChanged: the name takes the place of the invitation
      const file = e.target.files[0]; drop.querySelector('[data-file-upload-target=fileLabel]').textContent = file ? file.name : '';
      drop.querySelector('[data-file-upload-target=fileLabelContainer]').hidden = !file; drop.querySelector('[data-file-upload-target=fileUploadContainer]').hidden = !!file;
    }
    if (phone) { const n = e.target.value.replace(/\\D/g, ''); phone.querySelector('[data-phone-number-target=error]').textContent = !e.target.value || n.length === 10 || (n.length === 11 && n[0] === '1') ? ' ' : 'Please enter a valid phone number'; }
  });
  window.__answers = () => {
    const out = {}, data = new FormData(document.getElementById('job-applicant-form')); // what the server receives
    for (const k of ['first_name', 'middle_name', 'last_name', 'email', 'phone', 'additional_information']) out[k] = data.get('job_applicant[' + k + ']');
    for (const k of ['cover_letter', 'resume']) out[k] = data.get('job_applicant[' + k + ']').name;
    out.phoneError = document.querySelector('[data-phone-number-target=error]').textContent.trim();
    QUESTIONS.forEach((x, i) => {
      const base = 'job_applicant[custom_form_response_attributes][answers_attributes][' + i + ']', note = data.get(base + '[text]');
      if (!x.options) { out[x.key] = note; return; }
      const id = data.getAll(base + '[selected_option_uuids][]').filter(Boolean)[0];
      out[x.key] = id ? document.querySelector('input[value="' + id + '"]').parentElement.textContent.trim() : ''; if (note !== null) out[x.key + 'Note'] = note;
    });
    return out;
  };
})();
</script>`, { title: 'Apply for Data Analyst', head: '<style>[hidden]{display:none!important} main{max-width:720px;margin:auto} form div{margin:4px 0} .drop{position:relative;border:1px dashed #999;padding:10px} .drop input{position:absolute;inset:0;opacity:0;width:100%;height:100%} input[type=text],input[type=email],textarea{width:100%}</style>' });

const either = (...list) => Object.assign((v) => list.includes(v ?? ''), { toString: () => list.map((x) => `"${x}"`).join(' or ') });
const person = { first_name: 'Jordan', middle_name: 'Lee', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\+?1?\D*512\D*555\D*0143$/, resume: 'Jordan_Testwell_Resume.pdf', profileLink: 'https://www.linkedin.com/in/jordan-testwell-example' };
const facts = { pay: /110[,.]?(?:000|k)/i, start: /^(?:0?3\/15\/2027|2027-03-15|March 15(?:th)?,? 2027|15 March 2027)$/i, authorized: 'Yes', sponsorship: 'No', referred: either('No', ''), near: either('No', ''), tableau: either('Yes', ''), years: '6-10 years' };
// The notes under the choices are optional, and the essay and the words about oneself are the applicant's.
const mine = ['additional_information', 'why', 'referredNote', 'tableauNote', 'phoneError'];

const at = (key) => `#${q(QUESTIONS.findIndex((x) => x.key === key), 'text').id}`;
const pick = async (page, key, text) => { const i = QUESTIONS.findIndex((x) => x.key === key), n = QUESTIONS[i].options.indexOf(text); await page.click(`input[value="${uuid(i, n + 1)}"]`); };
const type = async (page, where, text) => { await page.click(where, { count: 3 }); if (text) await page.keyboard.type(text); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); };
async function byHand(page) {
  for (const [k, v] of [['first_name', 'Jordan'], ['middle_name', 'Lee'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['phone', '(512) 555-0143']]) await type(page, `#job_applicant_${k}`, v);
  await pickResume(page, '#job_applicant_resume');
  for (const [k, v] of [['profileLink', 'https://www.linkedin.com/in/jordan-testwell-example'], ['pay', '$110,000 per year'], ['start', '03/15/2027']]) await type(page, at(k), v);
  for (const [k, v] of [['authorized', 'Yes'], ['sponsorship', 'No'], ['referred', 'No'], ['near', 'No'], ['tableau', 'Yes'], ['years', '6-10 years']]) await pick(page, k, v);
}

export default [
  {
    name: 'Gusto — application form', url, page,
    steps: async (tab, { problems }) => {
      const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
      if (info.title !== 'Data Analyst') problems.push(`job title: expected "Data Analyst", got "${info.title}"`);
      if (!['Halden Grid', ''].includes(info.company)) problems.push(`company: expected "Halden Grid" (it is in the address), got "${info.company}"`);
    },
    expect: { ...person, ...facts, cover_letter: either('', 'Cover_Letter.pdf') }, blank: mine,
    human: byHand,
  },
  {
    name: 'Gusto — answers the applicant changed or emptied stay that way', url, page,
    steps: async (tab, { check }) => {
      const { page: p } = tab;
      await type(p, at('pay'), '$95,000'); await type(p, '#job_applicant_phone', ''); await pick(p, 'years', '3-5 years'); await pick(p, 'authorized', 'No'); await type(p, at('profileLink'), 'jordan-testwell.example.com');
      await tab.settle({ quiet: 5000 });
      await check({ expect: { pay: '$95,000', years: '3-5 years', authorized: 'No', profileLink: 'jordan-testwell.example.com' }, blank: ['phone'] }, 'five seconds later');
      await tab.fill(); await tab.settle({ quiet: 3000 });
    },
    expect: { first_name: 'Jordan', email: 'jordan.testwell@example.com', resume: 'Jordan_Testwell_Resume.pdf', pay: '$95,000', years: '3-5 years', authorized: 'No', profileLink: 'jordan-testwell.example.com', sponsorship: 'No' }, blank: ['phone', ...mine],
    async human(p) {
      await byHand(p); await type(p, at('pay'), '$95,000'); await type(p, '#job_applicant_phone', ''); await pick(p, 'years', '3-5 years'); await pick(p, 'authorized', 'No'); await type(p, at('profileLink'), 'jordan-testwell.example.com');
    },
  },
];
