/**
 * Contact Form 7 under a job description on an employer's own domain. The wrapper, the class names and the hidden fields come
 * from a live application page; the default template (question and box inside ONE label), the choices without labels, the
 * "Other" box, the quiz, the honeypot add-on and the behaviour of the script are from memory of the public source.
 *
 *  • Choices are <span class="wpcf7-list-item"><input type="radio"><span class="wpcf7-list-item-label">Yes</span></span>, with a label
 *    around each only if the employer asked for it. Copied from the default template, the question's own label then goes around
 *    ALL of them. Three kinds are here: no label at all, a label around everything and one around each, only the big one.
 *  • The text box beside "Other" is disabled until that choice is made.
 *  • The quiz ("7+4=?") keeps robots out: only the applicant may answer it.
 *  • The button stays disabled until the consent is ticked. After sending, the form is emptied and a line of text appears.
 */
import { byHand, cv, mustKnow, retype, sends, wordpress } from '../wordpress/_site.mjs';

const wrap = (name, control) => `<span class="wpcf7-form-control-wrap" data-name="${name}">${control}</span>`;
const input = (name, type, req, more = '') => wrap(name, `<input ${type === 'date' || type === 'number' ? '' : 'size="40" maxlength="400" '}class="wpcf7-form-control wpcf7-${type}${req ? ' wpcf7-validates-as-required' : ''}" ${req ? 'aria-required="true" ' : ''}aria-invalid="false" value="" type="${type}" name="${name}"${more}>`);
const asked = (q, control) => `<p><label> ${q}<br>\n${control} </label>\n</p>`;
const choices = (name, type, options, { free, each } = {}) => wrap(name, `<span class="wpcf7-form-control wpcf7-${type}">${options.map((o, k) => { const last = k === options.length - 1; return `<span class="wpcf7-list-item${k ? '' : ' first'}${last ? ' last' : ''}${last && free ? ' has-free-text' : ''}">${each ? '<label>' : ''}<input type="${type}" name="${name}${type === 'checkbox' ? '[]' : ''}" value="${o}"><span class="wpcf7-list-item-label">${o}</span>${each ? '</label>' : ''}${last && free ? ` <input type="text" name="_wpcf7_free_text_${name}" class="wpcf7-free-text">` : ''}</span>`; }).join('')}</span>`);
const unit = 'wpcf7-f411-p52-o1';
const form = `<h2>Apply now</h2><div class="wpcf7 js" id="${unit}" lang="en-US" dir="ltr" data-wpcf7-id="411"><div class="screen-reader-response"><p role="status" aria-live="polite" aria-atomic="true"></p><ul></ul></div>
<form action="/careers/estimator/#${unit}" method="post" class="wpcf7-form init" aria-label="Contact form" enctype="multipart/form-data" novalidate="novalidate" data-status="init">
<fieldset class="hidden-fields-container"><input type="hidden" name="_wpcf7" value="411"><input type="hidden" name="_wpcf7_version" value="6.1"><input type="hidden" name="_wpcf7_unit_tag" value="${unit}"></fieldset>
${asked('Your name (required)', input('your-name', 'text', true, ' autocomplete="name"'))}${asked('Your email (required)', input('your-email', 'email', true, ' autocomplete="email"'))}${asked('Phone number', input('tel-712', 'tel'))}
${wrap('', `<span id="wpcf7-6750-wrapper" class="wpcf7-form-control-wrap your-website-wrap" style="display:none !important; visibility:hidden !important;"><label for="wpcf7-6750-field" class="hp-message">Please leave this field empty.</label><input id="wpcf7-6750-field" class="wpcf7-form-control wpcf7-text" type="text" name="your-website" value="" size="40" tabindex="-1" autocomplete="new-password"></span>`)}
${asked('City and state', input('text-88', 'text'))}
<p>Are you 18 years or older?<br>
${choices('radio-104', 'radio', ['No', 'Yes'])}</p>
${asked('Are you authorized to work in the United States?', choices('radio-101', 'radio', ['No', 'Yes'], { each: true }))}${asked('Do you have a valid driver’s license?', choices('radio-103', 'radio', ['Yes', 'No']))}${asked('Will you now or in the future need visa sponsorship?', choices('radio-102', 'radio', ['Yes', 'No']))}
${asked('How did you hear about this job?', choices('checkbox-201', 'checkbox', ['Our website', 'LinkedIn', 'Yard sign', 'Other'], { free: true }))}
${asked('When can you start?', input('date-301', 'date'))}${asked('Expected salary per year (USD)', input('number-302', 'number', false, ' min="0"'))}${asked('LinkedIn', input('url-303', 'url'))}
${asked('Tell us about a roof you are proud of', wrap('your-message', '<textarea cols="40" rows="10" maxlength="2000" class="wpcf7-form-control wpcf7-textarea" aria-invalid="false" name="your-message"></textarea>'))}
${asked('Upload your CV (pdf, 5 MB max)', wrap('file-401', '<input size="40" class="wpcf7-form-control wpcf7-file" accept=".pdf,.doc,.docx" aria-invalid="false" type="file" name="file-401">'))}
<p>${wrap('quiz-501', '<label><span class="wpcf7-quiz-label">7+4=?</span> <input size="40" class="wpcf7-form-control wpcf7-quiz" autocomplete="off" aria-required="true" aria-invalid="false" type="text" name="quiz-501"></label><input type="hidden" name="_wpcf7_quiz_answer_quiz-501" value="b1a0">')}</p>
<p>${wrap('acceptance-601', '<span class="wpcf7-form-control wpcf7-acceptance"><span class="wpcf7-list-item"><label><input type="checkbox" name="acceptance-601" value="1" aria-invalid="false"><span class="wpcf7-list-item-label">I have read the privacy policy and agree to it.</span></label></span></span>')}</p>
<p><input class="wpcf7-form-control wpcf7-submit has-spinner" type="submit" value="Submit"></p><div class="wpcf7-response-output" aria-hidden="true"></div></form></div>`;
const site = `<script>(() => {
  const form = document.querySelector('.wpcf7-form'), button = form.querySelector('.wpcf7-submit'), out = form.querySelector('.wpcf7-response-output'), ok = () => { button.disabled = !form.elements['acceptance-601'].checked; };
  form.querySelectorAll('.has-free-text').forEach((span) => { const free = span.querySelector('.wpcf7-free-text'), pick = span.querySelector('[type=radio],[type=checkbox]'); const set = () => { free.disabled = !pick.checked; }; set(); form.addEventListener('change', (e) => { set(); if (e.target === pick && pick.checked) free.focus(); }); });
  form.addEventListener('change', ok); form.addEventListener('reset', () => setTimeout(ok)); ok();
  form.addEventListener('submit', (e) => { e.preventDefault(); window.__sent = window.__answers(); form.classList.replace('init', 'submitting'); setTimeout(() => { form.classList.replace('submitting', 'sent'); form.reset(); out.textContent = 'Thank you for your message. It has been sent.'; }, 500); });
})();</script>`;
const map = { name: 'your-name', email: 'your-email', phone: 'tel-712', place: 'text-88', authorized: 'radio-101', sponsorship: 'radio-102', licence: 'radio-103', adult: 'radio-104', source: 'checkbox-201[]', sourceOther: '_wpcf7_free_text_checkbox-201', start: 'date-301', salary: 'number-302', linkedin: 'url-303', essay: 'your-message', cv: 'file-401', quiz: 'quiz-501', agreed: 'acceptance-601', trap: 'your-website' };
const at = (name) => `.wpcf7-form [name="${name}"]`;
const mine = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, place: /^Austin,? (Texas|TX)/, authorized: 'Yes', sponsorship: 'No', adult: 'Yes', source: 'LinkedIn', start: '2027-03-15', salary: '110000', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', cv: 'Jordan_Testwell_Resume.pdf' };

const url = 'https://www.brightharborroofing.com/careers/estimator/';
const page = wordpress({ site: 'Bright Harbor Roofing', title: 'Estimator', intro: '<p>You climb roofs, measure them and tell people honestly what a repair costs.</p>', body: form, foot: sends(map, '.wpcf7-form') + site });
const sendIt = async (p) => {
  await retype(p, at('quiz-501'), '11');
  await p.click(at('acceptance-601'));
  await p.click('.wpcf7-submit');
  await p.waitForFunction(() => /has been sent/.test(document.querySelector('.wpcf7-response-output').textContent), { timeout: 5000 });
};

export default [{
  name: 'Contact Form 7 — application under a job description',
  url, page,
  expect: mine,
  blank: ['licence', 'sourceOther', 'essay', 'quiz', 'agreed', 'trap'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: 'Bright Harbor Roofing', title: 'Estimator' });
    await retype(tab.page, at('text-88'), 'Round Rock, TX');
    await retype(tab.page, at('number-302'), '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { place: 'Round Rock, TX', salary: '' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, at('text-88'), 'Austin, TX');
    await retype(tab.page, at('number-302'), '110000');
  },
  async human(p) {
    await byHand(p, { [at('your-name')]: 'Jordan Testwell', [at('your-email')]: mine.email, [at('tel-712')]: '5125550143', [at('text-88')]: 'Austin, TX', [`${at('radio-101')}[value=Yes]`]: true, [`${at('radio-102')}[value=No]`]: true, [`${at('radio-104')}[value=Yes]`]: true, [`${at('checkbox-201[]')}[value=LinkedIn]`]: true, [at('number-302')]: '110000', [at('url-303')]: mine.linkedin, [at('file-401')]: cv() });
    await p.focus(at('date-301'));
    await p.keyboard.type('03152027');
  },
}, {
  name: 'Contact Form 7 — the form is emptied after it was sent and must stay empty',
  url, page, submits: true,
  expect: Object.fromEntries(['name', 'email', 'phone', 'place', 'start', 'salary', 'linkedin', 'cv'].map((k) => [k, ''])),
  async steps(tab, { problems }) {
    await sendIt(tab.page);
    await new Promise((r) => setTimeout(r, 3000));
    const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
    if (apps.length !== 1 || apps[0].title !== 'Estimator') problems.push(`tracker: expected one application for Estimator, got ${JSON.stringify(apps.map((a) => [a.company, a.title, a.status]))}`);
  },
  async human(p) {
    await byHand(p, { [at('your-name')]: 'Jordan Testwell', [at('your-email')]: mine.email });
    await sendIt(p);
  },
}];
