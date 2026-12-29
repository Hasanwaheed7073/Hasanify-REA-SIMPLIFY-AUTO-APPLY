import { htmlPage } from '../../harness/pages.mjs';

/**
 * isolved Hire / ApplicantPro (the same software): the application itself, https://<company>.isolvedhire.com/apply/<job>-0.php.
 * It opens after a one-time code or a sign-in, so it was not visited. Taken from the public notes and test pages of the open-source
 * project "atsfill" (github.com/shbernal/atsfill, docs/adapters/isolvedhire.md and tests/pages/isolvedhire, read 2026-12-29), which
 * describe 15 employers: the list of steps, #landingStrip that every step is loaded into, "Proceed to Next Step", lists and boxes that
 * have an id and no name, several check boxes with the same id, a follow-up question loaded under an answer, a source list that is loaded
 * for the kind of source, "Upload Files" that appears once a file is chosen, "...." as the empty choice, the names of all controls.
 * The frame (menu, FAQ search) is that of live job pages. Made up: the questions, and the words beside the boxes of the references step.
 */
export const DEFAULT_STEPS = ['instructions', 'screening', 'references', 'resume', 'eeoc', 'source', 'disclosure', 'submit'];
const TITLES = { instructions: 'Instructions', screening: 'Job Questions', references: 'References', resume: 'Resume', eeoc: 'Voluntary Disclosure', source: 'Source', disclosure: 'Applicant Statement', submit: 'Submit Application' };

/** One question of the employer. `q`: { id, key, label, type: 'list'|'text'|'area'|'boxes'|'choice', options, required, asks: [index of the answer, follow-up questions] } */
const question = (q) => {
  const star = q.required === false ? '' : '*', must = q.required === false ? '' : ' required', data = `data-question-title="${q.label}" data-id="${q.id}" data-key="${q.key}"`;
  const label = q.type === 'boxes' || q.type === 'choice' ? `<label class="control-label">${q.label}${star}</label>` : `<label class="control-label" for="${q.id}">${q.label}${star}</label>`;
  if (q.type === 'boxes') return label + q.options.map((o, i) => `<div class="checkbox"><label><input type="checkbox" id="${q.id}" name="${q.id}" class="${must.trim()}" data-id="${q.id}" data-key="${q.key}" data-answer-id="${q.id}${i}" value="${q.id}${i}"> ${o}</label></div>`).join('');
  if (q.type === 'choice') return label + q.options.map((o, i) => `<div class="radio"><label><input type="radio" name="${q.id}" class="${must.trim()}" data-id="${q.id}" data-key="${q.key}" value="${q.id}${i}"> ${o}</label></div>`).join('');
  if (q.type === 'area') return `${label}<textarea data-maxlength="5000" ${data} id="${q.id}" class="form-control${must}" maxlength="5001"></textarea>`;
  if (q.type === 'text') return `${label}<input data-maxlength="5000" ${data} type="text" id="${q.id}" class="form-control${must}" value="" maxlength="5001">`;
  return `${label}<select ${data} id="${q.id}" class="form-control${must}${q.asks ? ' conditional-answer-select' : ''}"${q.asks ? ` data-conditional_answer="${q.asks[0]}" data-group_id="11"` : ''}><option value=""></option>${q.options.map((o, i) => `<option value="${q.id}${i}">${o}</option>`).join('')}</select>${q.asks ? `
    <div id="conditional_questions_div_${q.id}" style="display: none;"></div>` : ''}`;
};
const choice = (name, options) => options.map(([value, text]) => `<div class="radio"><label><input type="radio" name="${name}" class="required" value="${value}"> ${text}</label></div>`).join('');
const block = (title, tag, inner) => `<ul class="list-group"><li class="list-group-item"><${tag} class="accent">${title}</${tag}></li><li class="list-group-item background-theme">${inner}</li></ul>`;
const footer = (first, last) => `<div class="application-footer">${first ? '' : '<button id="previous">Back</button>'}<button id="next">${last ? 'Submit Application' : 'Proceed to Next Step'}</button></div>`;

/** Kinds of sources and what is listed for each ("Other" is added to every list by the page). */
const SOURCES = { 1: ['Company Website', ['Halden Grid Website']], 2: ['Job Board', ['Indeed', 'LinkedIn', 'ZipRecruiter']], 3: ['Social Media', ['Facebook', 'LinkedIn']], 4: ['Referral', ['Employee Referral']], 5: ['Other', []] };

const VIEWS = (questions, references) => ({
  instructions: '<p>Please make sure you fill out all the questions.</p>',
  screening: `<form id="new_screening" action="javascript:void(0);" class="validate"><ul class="list-group"><li class="list-group-item"></li><li class="list-group-item background-theme"><div id="form_group_11" class="form-group">${questions.map(question).join('\n')}</div></li></ul></form>`,
  references: `<p><b><i>You must provide at least 1 reference(s).</i></b></p><form id="new_references" class="form-horizontal validate" action="javascript:void(0);">${Array.from({ length: references }, (_, i) => i + 1).map((n) => block(`Reference #${n}`, 'h4', [['name', 'Name'], ['company', 'Company'], ['occupation', 'Occupation'], ['phone', 'Phone Number'], ['email', 'Email Address'], ['years_known', 'Years Known']]
    .map(([name, text]) => `<div class="form-group"><label class="control-label col-sm-4" for="${name}_${n}">${text}${n === 1 ? '*' : ''}</label><div class="col-sm-8"><input type="text" name="${name}_${n}" id="${name}_${n}" class="form-control${n === 1 ? ' required' : ''}"></div></div>`).join(''))).join('')}</form>`,
  resume: `${block('Submitted Documents', 'h2', `<div class="uploaded-resumes-container"></div><form class="validate" id="upload_resume" action="upload_resume.php" method="post" enctype="multipart/form-data"><input type="hidden" name="applications_id" value="5001">
    <label for="default_resume" class="sr-only">Choose a file</label><input type="file" name="resume" class="required" id="default_resume"></form>`)}
    <ul class="list-group"><li class="list-group-item background-theme"><form class="validate" id="text_resume"><label for="resume_text" class="sr-only">Text Resume</label><textarea name="text" id="resume_text" class="form-control"></textarea></form></li></ul>`,
  eeoc: `<form class="validate" id="new_eeoc"><input type="hidden" name="applications_id" value="5001">
    ${block('Sex/Gender', 'h2', `<fieldset><legend class="sr-only">Sex/Gender</legend>${choice('sex_type', [['m', 'Male'], ['f', 'Female'], ['u', 'I choose not to provide my gender.']])}</fieldset>`)}
    ${block('Race/Ethnicity', 'h2', `<fieldset><legend class="sr-only">Race/Ethnicity</legend>${choice('ethnic_type', [['1', 'Hispanic or Latino'], ['2', 'White (Not Hispanic or Latino)'], ['3', 'Black or African American (Not Hispanic or Latino)'], ['4', 'Asian (Not Hispanic or Latino)'], ['5', 'Two or More Races (Not Hispanic or Latino)'], ['6', 'I choose not to provide my race/ethnicity.']])}</fieldset>`)}
    ${block('VETERANS INVITATION TO SELF-IDENTIFY', 'h4', `<fieldset><legend class="sr-only">Veterans Classification</legend>${choice('is_vet_2014', [['1', 'I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERANS'], ['0', 'I AM NOT A PROTECTED VETERAN'], ['2', "I DON'T WISH TO ANSWER"]])}</fieldset>`)}
    <ul class="list-group"><li class="list-group-item"><h4>Voluntary Self-Identification of Disability</h4><div id="applicant_disabled_data"></div></li><li class="list-group-item background-theme">
      <select class="form-control required zeroValue" name="is_disabled" id="is_disabled" data-question-title="Disability Classification"><option value="0">....</option><option value="1">Yes, I have a disability, or have had one in the past</option><option value="2">No, I do not have a disability and have not had one in the past</option><option value="3">I do not want to answer</option></select></li></ul></form>`,
  source: `<form class="validate form-horizontal" id="new_source"><label for="source_id" class="control-label">How did you hear about this position?*</label>
    <select data-question-title="Source Type" class="form-control required" name="source_type_id" id="source_type_id"><option value="" selected>-- Select a Source Type--</option>${Object.entries(SOURCES).map(([v, [t]]) => `<option value="${v}">${t} </option>`).join('')}</select>
    <select data-question-title="Source" style="display: none;" class="form-control required" name="source_id" id="source_id"></select>
    <label for="source_other" class="control-label">If Employee or Other, please describe:</label><input data-maxlength="50" type="text" id="source_other" class="form-control" name="source_other" value="" disabled maxlength="51"></form>`,
  disclosure: `<p>I certify that my answers are true and complete to the best of my knowledge.</p><form id="new_disclosure"><input type="hidden" name="disclosure_agreed_at" value=""><label><input type="checkbox" id="disclosure_agreed_at" name="disclosure_agreed_at" class="required" data-question-title="Agreement Checkbox"> I agree to the above.</label>
    <p>Please sign below</p><canvas class="pad" width="300" height="80"></canvas></form>`,
  submit: '<div class="instructions">You have completed the required sections of the application.</div>',
});

/** The wizard at the step `start`. `questions` see above, `popup` opens it with the dialog for the contact details. */
export function wizard({ questions, steps = DEFAULT_STEPS, start = 'instructions', references = 2, popup = false, company = 'Halden Grid' }) {
  const views = VIEWS(questions, references);
  const full = (f) => `<h1>${TITLES[f]}</h1>${views[f]}${footer(steps[0] === f, f === 'submit')}`;
  const page = htmlPage(`<style>.modal { display: none } .modal.in { display: block; position: fixed; inset: 40px 25%; background: #fff; border: 1px solid; padding: 12px; z-index: 5 } .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0) } .step { display: block } canvas { border: 1px solid }</style>
<nav><a href="/jobs/">Jobs</a> <a href="/account/">My Account</a> <a href="/account/logout.php">Logout</a></nav>
<form id="faq_bar_form" action="javascript:void(0);"><input type="hidden" name="csrf_token" value="token-1"><input type="text" name="searchCriteria" id="faq_bar_searchCriteria" placeholder="Search the FAQ here"></form>
<div id="steps" data-orig-job-app="4100200-5001">${steps.map((f) => `<a class="list-group-item step ${f === start ? 'current' : 'incomplete'}" data-file="${f}"><span>${TITLES[f]}</span></a>`).join('')}</div>
<div id="landingStrip">${full(start)}</div>
<div class="modal fade ${popup ? 'in' : ''}" id="verify_contact_info_popup"><h4 class="modal-title">Please take a minute to update your contact information</h4><form id="contact_info" action="javascript:void(0);"><input type="hidden" name="email" id="email" value="jordan.testwell@example.com">
  <label for="first_name">First Name*</label><input type="text" name="first_name" id="first_name" class="required" value="Jordan"><label for="last_name">Last Name*</label><input type="text" name="last_name" id="last_name" class="required" value="Testwell"><label for="contact_number">Phone Number*</label><input type="text" name="contact_number" id="contact_number" class="required" value="5125550143">
  <label for="applicant_consent_approval">Text Message Consent*</label><select name="applicant_consent_approval" id="applicant_consent_approval" class="required"><option value=""></option><option value="1">Yes, I agree to be contacted by text messages</option><option value="2">No, I do not agree to receive text messages</option></select>
  <input type="checkbox" id="info_use_consent" name="info_use_consent"><span>I agree to the Privacy Policy.*</span><input type="button" id="verify_contact_info_button" value="Save"></form></div>
<script>
(() => {
  const order = ${JSON.stringify(steps)}, strip = document.getElementById('landingStrip'), SOURCES = ${JSON.stringify(SOURCES)};
  const saved = window.__saved = {}; // what the server keeps: answers as they are given, the other steps when the applicant goes on
  const current = () => document.querySelector('#steps a.step.current').dataset.file;
  const view = async (f, more = {}) => (await fetch('/apply/view.php?' + new URLSearchParams({ n: 'apply', f, csrf_token: 'token-1', ...more }))).text();
  const text = (el) => el.type === 'checkbox' || el.type === 'radio' ? el.closest('label').textContent.trim() : el.localName === 'select' ? el.selectedOptions[0]?.textContent.trim() ?? '' : el.value;
  const keep = (el) => {
    const key = el.dataset.key || el.name || el.id;
    if (el.type === 'file' || el.type === 'hidden') return;
    if (el.type === 'checkbox') saved[key] = [...strip.querySelectorAll('input[type=checkbox]')].filter((b) => (b.dataset.key || b.name) === key && b.checked).map(text);
    else if (el.type !== 'radio') saved[key] = text(el);
    else if (el.checked) saved[key] = text(el);
  };
  const boxes = (root) => [...root.querySelectorAll('input, select, textarea')];
  const restore = async (root) => { // the server writes the saved answers into the step
    for (const el of boxes(root)) {
      const v = saved[el.dataset.key || el.name || el.id];
      if (v == null || el.type === 'file' || el.type === 'hidden') continue;
      if (el.type === 'checkbox' || el.type === 'radio') el.toggleAttribute('checked', [].concat(v).includes(text(el)));
      else if (el.localName === 'select') [...el.options].forEach((o) => o.toggleAttribute('selected', o.textContent.trim() === v));
      else if (el.localName === 'textarea') el.textContent = v; else el.setAttribute('value', v);
    }
    if (saved.resume) root.querySelector('.uploaded-resumes-container')?.insertAdjacentHTML('beforeend', '<div class="file"><p>' + saved.resume + '</p></div>');
  };
  async function getFile(f) {
    const holder = document.createElement('template'); holder.innerHTML = await view(f); await restore(holder.content);
    setTimeout(async () => { // the page fades the step in
      strip.replaceChildren(holder.content);
      document.querySelectorAll('#steps a.step').forEach((a) => a.classList.toggle('current', a.dataset.file === f));
      const data = document.getElementById('applicant_disabled_data');
      if (data) data.innerHTML = '<label>Employee ID (if applicable)</label><input type="text" name="disabled_employee_id">';
    }, 100);
  }
  document.getElementById('steps').addEventListener('click', (e) => { const s = e.target.closest('a.step'); if (s) getFile(s.dataset.file); });
  const answered = (el) => el.disabled || (el.type === 'file' ? !!saved.resume : el.type === 'radio' || el.type === 'checkbox' ? [...strip.querySelectorAll('input[name="' + el.name + '"]')].some((b) => b.checked) : el.value.trim() && !(el.matches('.zeroValue') && el.value === '0'));
  strip.addEventListener('click', (e) => {
    const at = order.indexOf(current());
    if (e.target.closest('#next')) {
      if (current() === 'submit') { window.__submitted = (window.__submitted || 0) + 1; return; }
      strip.querySelectorAll('[id^=message_]').forEach((m) => m.remove());
      const missing = boxes(strip).filter((el) => el.matches('.required') && !answered(el));
      if (missing.length) { for (const el of missing) (el.closest('.checkbox, .radio') ?? el).insertAdjacentHTML('afterend', '<p id="message_' + (el.name || el.id) + '">Error: This question must be answered.</p>'); return; }
      boxes(strip).forEach(keep); getFile(order[at + 1]);
    }
    if (e.target.closest('#previous')) getFile(order[at - 1]);
    if (e.target.closest('#new_upload_button')) {
      const input = document.getElementById('default_resume');
      const body = new FormData(document.getElementById('upload_resume'));
      fetch('/apply/upload_resume.php', { method: 'POST', body }).then(() => { saved.resume = input.files[0].name; getFile('resume'); });
    }
  });
  strip.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.closest('#new_screening')) keep(el); // updateAnswer
    if (el.matches('.conditional-answer-select')) {
      const div = document.getElementById('conditional_questions_div_' + el.dataset.id), asks = el.selectedIndex === Number(el.dataset.conditional_answer);
      div.innerHTML = asks ? await view('buildAdditionalQuestions', { parent_question_id: el.dataset.id, group_id: el.dataset.group_id, app_id: '5001' }) : ''; div.style.display = asks ? '' : 'none';
    }
    if (el.id === 'source_type_id') {
      const list = document.getElementById('source_id'); list.innerHTML = '';
      list.innerHTML = await view('getSources', { source_type_id: el.value, selected_id: '', hide_internal: '1' }) + "<option value='1'>Other</option>"; list.style.display = '';
    }
    if (el.id === 'source_id' || el.id === 'source_type_id') { const other = document.getElementById('source_other'); other.disabled = !(document.getElementById('source_id').value === '1' || document.getElementById('source_type_id').value === '4'); other.classList.toggle('required', !other.disabled); }
    if (el.id === 'default_resume' && !document.getElementById('new_upload_button')) document.getElementById('upload_resume').insertAdjacentHTML('beforeend', '<button type="button" id="new_upload_button">Upload Files</button>');
  });
  document.getElementById('verify_contact_info_button').addEventListener('click', () => {
    const consent = document.getElementById('applicant_consent_approval').selectedOptions[0].textContent, use = document.getElementById('info_use_consent').checked;
    if (!consent || !use) return document.getElementById('contact_info').insertAdjacentHTML('beforeend', '<p id="message_info_use_consent">Error: Agreement is missing.</p>');
    saved.texts = consent; document.getElementById('verify_contact_info_popup').classList.remove('in');
  });
  /** Everything kept by the server, and what stands in the step on the screen. */
  window.__answers = () => {
    const now = {};
    for (const el of boxes(strip)) { const key = el.dataset.key || el.name || el.id; if (el.type === 'hidden' || el.closest('#new_screening')) continue; if (el.type === 'file') { if (el.files[0]) now.chosenFile = el.files[0].name; } else if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) now[key] = text(el); } else if (!(el.localName === 'select' && ['', '0'].includes(el.value))) now[key] = text(el); }
    return { ...saved, ...now, step: current(), faq: document.getElementById('faq_bar_searchCriteria').value, popupTexts: document.getElementById('applicant_consent_approval').selectedOptions[0].textContent, popupPrivacy: document.getElementById('info_use_consent').checked ? 'on' : '' };
  };
})();
</script>`, { title: `Application - ${company}` });
  const follow = Object.fromEntries(questions.filter((q) => q.asks).map((q) => [String(q.id), q.asks[1].map(question).join('') + '<br><br>']));
  const routes = {
    '/apply/view.php': (req, url) => {
      const u = new URL(url, 'https://x'), f = u.searchParams.get('f');
      if (f === 'buildAdditionalQuestions') return { body: follow[u.searchParams.get('parent_question_id')] ?? '', type: 'text/html', delay: 150 };
      if (f === 'getSources') return { body: `<option value="">-- Select a Source --</option>${(SOURCES[u.searchParams.get('source_type_id')]?.[1] ?? []).map((t, i) => `<option value="20${i}">${t}</option>`).join('')}`, type: 'text/html', delay: 150 };
      return { body: full(f), type: 'text/html', delay: 120 };
    },
    '/apply/upload_resume.php': () => ({ body: 'ok', type: 'text/plain', delay: 200 }),
  };
  return { page, routes };
}

/** "Proceed to Next Step", and wait until the next step stands on the page. */
export async function proceed(page, to) {
  await page.click('#next');
  await page.waitForFunction((title) => document.querySelector('#landingStrip h1')?.textContent === title, { timeout: 5000 }, TITLES[to]);
}
export async function back(page, to) {
  await page.click('#previous');
  await page.waitForFunction((title) => document.querySelector('#landingStrip h1')?.textContent === title, { timeout: 5000 }, TITLES[to]);
}
/** Choose from a list with the keyboard, type into a box. */
export async function choose(page, at, text) { await page.focus(at); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
export async function write(page, at, text) { await page.click(at, { count: 3 }); if (text) await page.keyboard.type(text); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); }
export async function tick(page, name, text) {
  const box = (await page.evaluateHandle((n, t) => [...document.querySelectorAll(`#landingStrip input[name="${n}"]`)].find((b) => b.closest('label').textContent.trim() === t), name, text)).asElement();
  await box.click();
}
