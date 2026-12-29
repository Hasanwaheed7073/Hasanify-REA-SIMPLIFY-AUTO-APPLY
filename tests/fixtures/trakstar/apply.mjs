import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Trakstar Hire career page (<company>.hire.trakstar.com/jobs/<id>), a job advert
 * with the application form on the same page. Markup, names and behaviour follow
 * live postings of three employers and the page's own script:
 *  - the form is closed (#application_form_holder, display none) until "Apply" is
 *    pressed: the button row disappears, the form slides open, its first box gets
 *    the focus;
 *  - every question is <label for> + <input>/<select class="form-control">, ids and
 *    names are made from the question's first wording and are never changed, so an
 *    edited question can have an id that asks something else;
 *  - menus start on "--Select--" with an empty value;
 *  - the form is posted by the browser: what counts is what the boxes hold.
 * Left out: reCAPTCHA, "Apply with Indeed", the LinkedIn button.
 */
const YES_NO = ['Yes', 'No'];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const question = ({ id, label, required, options, type = 'text' }) => {
  const at = `name="${id}" class="form-control"${required ? ' required=""' : ''} id="id_${id}"`;
  return `<div class="form-group">
<label for="id_${id}" class="control-label">
    ${label}${required ? ' *' : ''}
</label>
${options ? `<select ${at}>
<option value="" selected>--Select--</option>
${options.map((o) => `<option value="${o}">${o}</option>`).join('\n')}
</select>` : type === 'textarea' ? `<textarea ${at} cols="40" rows="10"></textarea>` : `<input type="${type}" ${at}${type === 'text' ? ' maxlength="200"' : ''}>`}
</div>`;
};

const SCRIPT = `
document.querySelector('#div_apply_to_job a.btn-apply').addEventListener('click', (e) => {
  e.preventDefault();
  document.querySelector('#div_apply_to_job').style.display = 'none';
  const holder = document.querySelector('#application_form_holder'); // jQuery's slideDown
  holder.style.display = 'block'; const full = holder.scrollHeight, t0 = performance.now(); holder.style.overflow = 'hidden'; holder.style.height = '0px';
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 400); holder.style.height = full * k + 'px';
    if (k < 1) return requestAnimationFrame(step);
    holder.style.height = holder.style.overflow = ''; holder.scrollIntoView();
    [...document.querySelectorAll('#job_application_form :is(input, select, textarea):not([type=hidden])')][0].focus();
  };
  requestAnimationFrame(step);
});`;

const page = (title, questions) => htmlPage(`<div class="container"><h1 class="job-title">${title}</h1><div class="jobdesciption"><p>We build bridges between data and people.</p></div>
<section class="bottomspace-double"><div id="div_apply_to_job" class="topspace-double job-opening-footer"><div><a href="?apply=true" class="btn btn-primary btn-lg btn-apply hidden-print">Apply</a></div></div>
<div id="application_form_holder" style="display:none;"><div id="loading-overlay" class="hide">Fetching your Linkedin profile ...</div>
<div id="application_holder" class="application-form topspace-double"><h2 class="application-form-title bottomspace">Application Form</h2>
<form id="job_application_form" novalidate role="form" action="/jobs/fk0qqq1" method="post" accept-charset="UTF-8" enctype="multipart/form-data"><input type="hidden" name="csrfmiddlewaretoken" value="t0k3n">
${questions.map(question).join('\n')}
<div class="topspace-double"><input type="hidden" name="linkedin_profile_summary" id="id_linkedin_profile_summary"><input type="hidden" name="linkedin_public_profile_url" id="id_linkedin_public_profile_url"><input type="hidden" name="referer" value=""><input type="hidden" name="is_ajax" value="true">
<input id="input_application_form_submit" autocomplete="off" class="btn btn-primary btn-lg" type="submit" data-loading-text="Submitting ..." value="Submit Application"></div></form></div></div></section></div><script>${SCRIPT}</script>`,
{ title, head: '<style>body{font:15px Arial;margin:0}.container{max-width:760px;margin:20px auto}.form-group{margin-bottom:15px}label{display:inline-block;font-weight:700;margin-bottom:5px}.form-control{display:block;width:100%;height:34px;box-sizing:border-box}textarea.form-control{height:auto}.hide{display:none}.btn{display:inline-block;padding:10px 16px;background:#18e;color:#fff}</style>' });

/** Each question with what a careful person enters. `type`: what human() does with a text box. */
const PERSON = [
  { id: 'candidate_first_name', label: 'First Name', required: 1, want: 'Jordan' },
  { id: 'candidate_last_name', label: 'Last Name', want: 'Testwell' },
  { id: 'candidate_email', label: 'Email', required: 1, want: 'jordan.testwell@example.com' },
  { id: 'candidate_phone', label: 'Phone', required: 1, want: ['5125550143', '+15125550143'] }, // the employer may be abroad
  { id: 'resume', label: 'Resume', required: 1, type: 'file', want: 'Jordan_Testwell_Resume.pdf' },
];
const STATUS = ['I am a US citizen', 'I am a U.S. lawful permanent resident (Green Card holder).', 'I am not a US citizen or permanent resident; ineligible for this role.'];
const US = [
  ...PERSON,
  { id: 'linkedin_profile_url', label: 'LinkedIn Profile URL', want: 'https://www.linkedin.com/in/jordan-testwell-example' },
  { id: 'are_you_legally_authorized_to_work_in_the_united_states', label: 'U.S. work authorization without current/future sponsorship is required. Select your status:', required: 1, options: STATUS, want: STATUS[0] },
  { id: 'will_you_now_or_in_the_future_require_employer_sponsorship', label: 'Will you now or in the future require employer sponsorship for an employment visa to work in the United States?', required: 1, options: YES_NO, want: 'No' },
  // Nothing in the profile answers these; a sensible "No"/"0-3" would do too, a "Yes" or a high number never.
  { id: 'how_many_years_of_full_time_structural_engineering_experience_do_you_have', label: 'How many years of full-time structural engineering experience do you have?', required: 1, options: ['0-3', '3-6', '6-8', '8+'], want: ['', '0-3'] },
  { id: 'do_you_have_over_5_years_of_experience_in_controls_engineering', label: 'Do you have over 5 years of experience in Controls / Automation Engineering?', required: 1, options: YES_NO, want: ['', 'No'] },
  { id: 'do_you_have_a_bachelor_s_degree_in_electrical_engineering', label: "Do you have a Bachelor's Degree in Electrical, Controls, or Automation Engineering?", required: 1, options: YES_NO, want: ['', 'No'] },
  { id: 'do_you_hold_an_engineer_in_training_eit_certification', label: 'Do you hold an Engineer-in-Training (EIT) certification?', required: 1, options: YES_NO, want: ['', 'No'] },
  { id: 'how_would_you_rate_your_proficiency_in_autocad_civil_3d', label: 'How would you rate your proficiency in AutoCAD Civil 3D?', required: 1, options: ['Beginner', 'Intermediate', 'Advanced'], want: [''] },
  { id: 'are_you_able_to_work_onsite_five_days_a_week', label: 'Are you able to work onsite in Dayton, OH five days a week?', required: 1, options: YES_NO, want: ['', 'No'] },
];
const FLUENCY = ['Native/Bilingual', 'Full professional proficiency', 'Professional working proficiency', 'Limited working proficiency'];
const SPAIN = [
  { id: 'title', label: 'Title', required: 1, options: ['Mr', 'Ms', 'Dr', 'Prof'], want: ['', 'Ms'] },
  ...PERSON.slice(0, 2),
  { id: 'gender_this_information_is_collected_strictly_for_internal_reporting', label: 'Gender: (This information is collected strictly for internal reporting and will have no influence on hiring decisions)', required: 1, options: ['Male', 'Female', 'I do not wish to identify'], want: 'Female' },
  ...PERSON.slice(2),
  { id: 'cv', label: 'Covering Letter', required: 1, type: 'file', want: [''] },
  { id: 'linkedin_profile', label: 'LinkedIn Profile', required: 1, want: 'https://www.linkedin.com/in/jordan-testwell-example' },
  // The profile's 110000 is US dollars a year.
  { id: 'what_is_your_expected_salary_in_eur', label: 'What is your expected salary? (in EUR)', required: 1, want: [''] },
  { id: 'what_is_your_level_of_proficiency_in_english', label: 'What is your level of proficiency in English?', required: 1, options: FLUENCY, want: FLUENCY[0] },
  { id: 'what_is_your_level_of_proficiency_in_spanish', label: 'What is your level of proficiency in Spanish?', required: 1, options: FLUENCY, want: ['', FLUENCY[2], FLUENCY[3]] },
  // Reworded questions: the id still says what was asked first.
  { id: 'how_many_years_of_work_experience_do_you_have_as_a_deployment_engineer', label: 'How many years of work experience do you have as a Network Engineer?', required: 1, want: ['', '0'] },
  { id: 'how_do_you_rate_yourself_from_1_10_in_python_coding', label: 'Do you have professional hands-on experience with Python and SQL?', required: 1, options: YES_NO, want: ['', 'Yes'] },
  { id: 'do_you_have_professional_experience_with_databricks', label: 'Do you have professional experience with Databricks? If yes, approximately how long?', required: 1, want: [''] },
  { id: 'id_no_passport_no', label: 'ID no. / Passport no.', required: 1, want: [''] },
  { id: 'do_you_have_any_relatives_working_here', label: 'Do you have any relative(s) working at Halden Grid? The term relative includes personal relationships with existing employees.', required: 1, options: YES_NO, want: [''] },
  { id: 'if_yes_state_the_relationship', label: 'If yes, state the name(s) of the relative(s) and the relationship.', type: 'textarea', want: [''] },
];

const openForm = async (page) => {
  await page.click('#div_apply_to_job a.btn-apply');
  await page.waitForFunction(() => document.activeElement?.closest('#job_application_form'));
};
const make = (name, title, questions, extra) => ({
  name,
  url: `https://halden-grid.hire.trakstar.com/jobs/${slug(title).slice(0, 7)}`,
  page: () => page(title, questions),
  expect: Object.fromEntries(questions.map(({ id, want }) => [id, Array.isArray(want) ? (v) => want.includes(v) : want])),
  async human(tab) {
    await openForm(tab);
    for (const { id, options, type, want } of questions) {
      const answer = [].concat(want)[0];
      if (!answer) continue;
      if (options) await tab.select(`#id_${id}`, answer);
      else if (type === 'file') await pickResume(tab, `#id_${id}`);
      else { await tab.click(`#id_${id}`); await tab.type(`#id_${id}`, answer); }
    }
  },
  ...extra,
});

export default [
  make('Trakstar Hire — engineering job in the US, form opened first', 'Structural Engineer', US, { before: (tab) => openForm(tab.page) }),
  make('Trakstar Hire — data job in Spain, form opened first', 'Data Engineer', SPAIN, { before: (tab) => openForm(tab.page) }),
  make('Trakstar Hire — Autofill pressed while the form is still closed, then "Apply"', 'Data Analyst', US.slice(0, 6), {
    async steps(tab) {
      await openForm(tab.page);
      await new Promise((r) => setTimeout(r, 3500));
      await tab.settle();
    },
  }),
];
