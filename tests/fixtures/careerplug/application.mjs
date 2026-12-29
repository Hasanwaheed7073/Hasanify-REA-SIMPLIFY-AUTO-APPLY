import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * CareerPlug: `<company>.careerplug.com/jobs/<id>/apps/new` (also `app.careerplug.com/jobs/<id>/apps/new`), a Rails form drawn with Formtastic and Bootstrap 3.
 * The whole form is copied from live pages (2026-12-29, two employers): ids, names, wrappers, the upload areas with "Type/Paste Text" beside them and
 * the closed text boxes behind it, the employer's questions as lists or text boxes with 20 rows, the text message question, the hidden zero before it,
 * the page title "JOB | EMPLOYER" and the JobPosting data. From memory: what the site's script does with a chosen file (the area closes, another one
 * shows the name and a "Remove file" link) and the words of the questions (shortened, invented where they named the employer).
 */
const url = 'https://haldengrid.careerplug.com/jobs/3595101/apps/new';
const COMPANY = 'Halden Grid', JOB = 'Data Analyst';
const YES_NO = ['Yes', 'No'];
const QUESTIONS = [
  { key: 'adult', text: 'Are you 18 years of age or older?', options: YES_NO, required: true },
  { key: 'background', text: 'Are you willing to consent to a background check if requested?', options: YES_NO, required: true },
  { key: 'pace', text: 'Please rate your comfort level with working in a fast paced environment where results are regularly measured.', options: ['1 - Not comfortable', '2', '3', '4', '5 - Very comfortable'], required: true },
  { key: 'yearsRetail', text: 'How many years of retail / sales experience do you have?', options: ['None', 'Less than 1 year', '1 - 3 years', 'More than 3 years'], required: true },
  { key: 'authorized', text: 'Are you legally authorized to work in the United States?', options: YES_NO, required: true },
  { key: 'employedBefore', text: 'Have you ever been employed here before? (If yes, give dates employed, position and reason for leaving)', required: true },
  { key: 'days', text: 'Please list ALL DAYS AND TIMES you ARE AVAILABLE to work and the number of hours you want per week.', required: true },
  { key: 'timeOff', text: 'Do you need any extended period of time off in the next year? (If Yes, please explain)', required: true },
  { key: 'weekends', text: 'This role requires availability for some nights and weekends. Are you able to work them?', options: YES_NO, required: true },
  { key: 'payOk', text: 'This is an hourly position that pays a base hourly rate plus commission. Are you comfortable with this pay structure?', options: YES_NO, required: true },
  { key: 'pay', text: 'What is your desired annual salary?', required: false },
  { key: 'statement', text: 'PLEASE INDICATE WHETHER THE FOLLOWING STATEMENT IS TRUE FOR YOU: I acknowledge that all answers in this application are true.', options: YES_NO, required: true },
];
const STATES = { AZ: 'Arizona', CA: 'California', NV: 'Nevada', NY: 'New York', OK: 'Oklahoma', TX: 'Texas', UT: 'Utah' };
const star = '<span title="required">*</span>';
const row = (kind, id, label, control, required, note = '') => `<div class="${kind} input ${required ? 'required' : 'optional'}${/select|text|file/.test(kind) ? '' : ' stringish'} form-group" id="${id}_input"><span class="form-label"><label for="${id}" class=" control-label">${label}${required ? star : ''}</label></span><span class="form-wrapper">${control}${note}</span></div>`;
const me = (key, label, { type = 'text', kind = 'string', required = false, more = '', cls = '' } = {}) => row(kind, `app_applicant_attributes_${key}`, label, `<input maxlength="255" id="app_applicant_attributes_${key}"${required ? ' required="required"' : ''} ${more} class="${cls}form-control" type="${type}" name="app[applicant_attributes][${key}]">`, required);
const placed = (key, label, cls = '') => me(key, label, { more: `placeholder="${label}" aria-label="${label}"`, cls });
const upload = (n, name, target, text, size, extra = '') => `<div class="file-area collapse in" data-name="${name}"><div class="file-area__content ${size} "><div class="file-area__button file-area__cloud ${size}">
  <div class="hidden input optional form-group" id="app_has_attachments_attributes_${n}_name_input"><span class="form-label"><label for="app_has_attachments_attributes_${n}_name" class=" control-label">Name</label></span><span class="form-wrapper"><input id="app_has_attachments_attributes_${n}_name" value="${name}" autocomplete="off" type="hidden" name="app[has_attachments_attributes][${n}][name]"></span></div>
  <div class="has-tooltip attach-link file input optional form-group" title="Attach file (.pdf, .doc, .docx, .rtf, .txt)" id="app_has_attachments_attributes_${n}_attachment_input"><span class="form-label"><label for="app_has_attachments_attributes_${n}_attachment" class=" control-label"><div class="file-area__icon"><i class="fa fa-cloud-upload"></i></div><div class="file-area__text">Upload File</div></label></span><span class="form-wrapper"><input id="app_has_attachments_attributes_${n}_attachment" class="reset" accept=".pdf,.doc,.docx,.rtf,.txt" type="file" name="app[has_attachments_attributes][${n}][attachment]"></span></div></div>
  <div class="file-area__or ${size}">Or</div><div class="file-area__button file-area__paste ${size}"><a data-toggle="collapse" class="paste-link" aria-expanded="false" href="#${target}"><div class="file-area__icon"><i class="fa fa-clipboard"></i></div><div class="file-area__text">Type/Paste Text</div></a></div></div>
  <div class="file-area__paste-holder"><div class="file-area__paste-content collapse text input optional form-group" id="${target}"><span class="form-wrapper"><textarea rows="20" placeholder="${text}" id="app_applicant_attributes_${extra}" class="reset form-control" name="app[applicant_attributes][${extra}]"></textarea></span></div></div></div>
  <div class="file-result-area collapse"><div class="file-result__content ${size}"><div class="filename"></div><a class="remove" aria-label="Remove file" href="#"><i class="fa fa-trash-o"></i></a></div></div>`;
const question = ({ key, text, options, required }, i) => {
  const base = `app_answer_sets_attributes_${i}`, name = `app[answer_sets_attributes][${i}]`, what = options ? 'answer_id' : 'answer_text', must = required ? ' required="required"' : '';
  return `<input autocomplete="off" type="hidden" value="55262${i}" name="${name}[question_id]" id="${base}_question_id"><fieldset class="inputs">${row(options ? ' select' : ' text', `${base}_${what}`, text, options
    ? `<select name="${name}[${what}]" id="${base}_${what}"${must} class="form-control" data-key="${key}"><option value="" label=" "></option>${options.map((o, n) => `<option value="91${i}${n}">${o}</option>`).join('')}</select>`
    : `<textarea rows="20" name="${name}[${what}]" id="${base}_${what}"${must} class="form-control" data-key="${key}"></textarea>`, required)}</fieldset>`;
};
const posting = { '@context': 'https://schema.org', '@type': 'JobPosting', title: JOB, hiringOrganization: { '@type': 'Organization', name: COMPANY }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Austin', addressRegion: 'TX', addressCountry: 'US' } } };

const page = htmlPage(`<div class="container"><h1 class="job-title">${JOB}</h1><div class="account-name">${COMPANY}</div><div class="job-location">Austin, TX</div>
<div id="apply-now-form" class="level-2"><h2 class="apply-heading"><em>Or apply here.</em></h2>
<form class="single_submit formtastic app" id="new_app" novalidate="novalidate" enctype="multipart/form-data" action="/jobs/3595101/apps" accept-charset="UTF-8" method="post"><input type="hidden" name="authenticity_token" value="x" autocomplete="off"><input autocomplete="off" type="hidden" value="3595101" name="app[job_id]" id="app_job_id"><p class="hint">* required fields</p>
<fieldset class="inputs"><div class="row"><div class="col-sm-12">${me('firstname', 'First Name', { required: true })}</div><div class="col-sm-12">${me('lastname', 'Last Name', { required: true })}</div></div>${me('email', 'Email', { required: true, type: 'email', kind: 'email', cls: 'email ' })}${me('phone', 'Phone', { required: true, type: 'tel', kind: 'phone', cls: 'phoneUS ' })}
<fieldset class="placeholder"><legend><span>Location</span></legend>${placed('address', 'Address')}${placed('city', 'City')}<div class="row"><div class="col-sm-6">${row('select', 'app_applicant_attributes_state', 'States', `<select name="app[applicant_attributes][state]" id="app_applicant_attributes_state" aria-label="States" class="form-control"><option value="">State</option>${Object.entries(STATES).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`)}</div><div class="col-sm-6">${placed('zip', 'ZIP Code', 'zip ')}</div></div></fieldset>
<div class="form-group"><label class="form-label control-label">Resume/CV *</label><fieldset class="resume-area">${upload(0, 'Resume', 'resume_text_input', 'Add resume text and qualifications here', 'large', 'resume_text')}</fieldset></div>
<div class="form-group"><label class="form-label control-label">Cover Letter</label><fieldset id="cover_letter" class="inputs">${upload(1, 'Cover Letter', 'cover_letter_input', 'Add cover letter text and qualifications here', 'small', 'cover_letter')}</fieldset></div>
${me('recent_title', 'Recent Job Title')}${me('recent_employer', 'Recent Employer')}</fieldset>
${QUESTIONS.map(question).join('')}
<div class="referral">${row('string', 'app_referral_employee_key', 'Referral code from a current employee', '<input id="app_referral_employee_key" class="form-control" type="text" name="app[referral][employee_key]">', false, '<span class="help-block">If no code provided, add their name instead.</span>')}</div>
<fieldset class="form-actions"><fieldset class="sms-messaging"><legend class="sms-messaging_prompt">Text me updates about my application</legend><input value="0" autocomplete="off" type="hidden" name="app[user_phone_number_attributes][applicant_agrees_sms]" id="app_user_phone_number_attributes_applicant_agrees_sms">
<div class="sms-messaging_choices">${[['1', 'Yes'], ['0', 'No']].map(([v, t]) => `<label class="sms-messaging_choice"><input type="radio" value="${v}" name="app[user_phone_number_attributes][applicant_agrees_sms]" id="app_user_phone_number_attributes_applicant_agrees_sms_${v}"> ${t}</label>`).join('')}</div><small class="sms-messaging_terms">Message and data rates may apply. Reply STOP to opt out.</small></fieldset>
<input type="submit" name="commit" value="Submit Application" class="btn g-recaptcha" data-disable-with="Submit Application"></fieldset></form></div><footer>Powered by <a href="https://www.careerplug.com">CareerPlug</a></footer></div>
<script>
(() => {
  for (const area of document.querySelectorAll('.file-area')) {
    const result = area.nextElementSibling, input = area.querySelector('input[type=file]');
    input.addEventListener('change', () => { if (!input.files.length) return; result.querySelector('.filename').textContent = input.files[0].name; area.classList.remove('in'); result.classList.add('in'); });
    result.querySelector('.remove').addEventListener('click', (e) => { e.preventDefault(); area.querySelectorAll('.reset').forEach((n) => { n.value = ''; }); result.classList.remove('in'); area.classList.add('in'); });
    area.querySelector('.paste-link').addEventListener('click', (e) => { e.preventDefault(); area.querySelector('.file-area__paste-content').classList.toggle('in'); });
  }
  window.__answers = () => {
    const out = {}, data = new FormData(document.getElementById('new_app')); // what the server receives
    for (const k of ['firstname', 'lastname', 'email', 'phone', 'address', 'city', 'state', 'zip', 'resume_text', 'cover_letter', 'recent_title', 'recent_employer']) out[k] = data.get('app[applicant_attributes][' + k + ']');
    ['resume', 'letter'].forEach((k, i) => { out[k] = data.get('app[has_attachments_attributes][' + i + '][attachment]').name; });
    for (const n of document.querySelectorAll('[data-key]')) out[n.dataset.key] = n.localName === 'select' ? n.selectedOptions[0].textContent : n.value;
    out.referral = data.get('app[referral][employee_key]'); const texts = data.getAll('app[user_phone_number_attributes][applicant_agrees_sms]'); out.texts = texts.length > 1 ? texts.at(-1) : '';
    return out;
  };
})();
</script>`, { title: `${JOB} | ${COMPANY}`, head: `<script type="application/ld+json">${JSON.stringify(posting)}</script><style>.collapse { display: none } .collapse.in { display: block } .hidden { display: none } .fa { display: inline-block; width: 14px; height: 14px; background: #999 } fieldset { border: 0 } textarea { width: 90%; height: 60px }</style>` });

const either = (...list) => Object.assign((v) => list.includes(v ?? ''), { toString: () => list.map((x) => `"${x}"`).join(' or ') });
const person = { firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\+?1?\D*512\D*555\D*0143$/, address: /^1200 Barton Springs Rd,? (?:Apt|Unit|#) ?4B$/i, city: 'Austin', state: 'TX', zip: '78704', resume: 'Jordan_Testwell_Resume.pdf', recent_title: 'Senior Data Analyst', recent_employer: 'Northwind Analytics' };
const answers = { adult: 'Yes', authorized: 'Yes', pay: /110[,.]?000/, employedBefore: either('No', '') };
const mine = ['background', 'pace', 'yearsRetail', 'days', 'timeOff', 'weekends', 'payOk', 'statement', 'referral', 'texts', 'resume_text'];

const box = (key) => `[data-key="${key}"]`, own = (key) => `#app_applicant_attributes_${key}`;
const type = async (p, where, text) => { await p.click(where, { count: 3 }); if (text) await p.keyboard.type(text); else await p.keyboard.press('Backspace'); await p.keyboard.press('Tab'); };
const choose = async (p, where, text) => { await p.focus(where); await p.keyboard.type(text); await p.keyboard.press('Tab'); };
async function byHand(p) {
  for (const [k, v] of [['firstname', 'Jordan'], ['lastname', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['phone', '(512) 555-0143'], ['address', '1200 Barton Springs Rd, Apt 4B'], ['city', 'Austin'], ['zip', '78704'], ['recent_title', 'Senior Data Analyst'], ['recent_employer', 'Northwind Analytics']]) await type(p, own(k), v);
  await choose(p, own('state'), 'Texas'); await pickResume(p, '#app_has_attachments_attributes_0_attachment');
  await choose(p, box('adult'), 'Yes'); await choose(p, box('authorized'), 'Yes'); await type(p, box('pay'), '$110,000');
}
async function changes(p) {
  await type(p, own('city'), 'Round Rock'); await type(p, own('zip'), ''); await choose(p, box('adult'), 'No'); await type(p, box('pay'), '$95,000');
  await p.click('.resume-area .file-result-area .remove');
}
const changed = { expect: { city: 'Round Rock', adult: 'No', pay: '$95,000', firstname: 'Jordan', recent_title: 'Senior Data Analyst' }, blank: ['zip', 'resume'] };

export default [
  {
    name: 'CareerPlug — application form', url, page,
    steps: async (tab, { problems }) => {
      const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
      if (info.company !== COMPANY) problems.push(`company: expected "${COMPANY}", got "${info.company}"`);
      if (info.title !== JOB) problems.push(`job title: expected "${JOB}", got "${info.title}"`);
    },
    expect: { ...person, ...answers, letter: '' }, blank: mine, human: byHand,
  },
  {
    name: 'CareerPlug — changed answers, an emptied box and a removed resume stay that way', url, page,
    steps: async (tab, { check }) => {
      await changes(tab.page); await tab.settle({ quiet: 5000 }); await check(changed, 'changed by hand');
      await tab.fill(); await tab.settle({ quiet: 3000 });
    },
    ...changed,
    human: async (p) => { await byHand(p); await changes(p); },
  },
];
