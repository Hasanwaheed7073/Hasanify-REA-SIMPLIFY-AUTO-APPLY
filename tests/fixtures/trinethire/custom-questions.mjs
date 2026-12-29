import { libPage } from '../../harness/pages.mjs';

/**
 * TriNet Hire: the parts of the form that differ from job to job, "hours of availability" and the employer's own questions.
 * My own visits showed neither with an open form. The markup is that of two forms saved from live postings on 2026-12 by the public project
 * kensac/job-scripts (extension/tests/fixtures/trinethire-*.html, read 2026-12-29); behaviour and frame are those of the pages I saw (see application.mjs).
 *  • Every question of the employer has a label for="applicant_name": there is no such box. All of them use the ids response_yes, response_no and response again.
 *  • Each choice is a label in a label: <label><label class="control …">Yes<input type="radio" …>
 *  • Availability is one text box a day: the day is written, in small letters, in the first cell of the row; the question's label points nowhere.
 * Invented: company, job and the wording of the employer's questions.
 */
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const box = (key, label, type = 'text') => `<div class="form-group"><label class="required" for="${key}">${label}</label><input autocomplete="off" class="form-control" type="${type}" name="applicant[${key}]" id="applicant_${key}"></div>`;
const list = (key, label) => `<div class="form-group canned-questions"><label class="" for="${key}">${label}</label> <select autocomplete="off" class="form-control chosen-select" data-placeholder="${label}" data-type="select" name="applicant[${key}]" id="applicant_${key}"><option value="" label=" "></option><option value="true">Yes</option><option value="false">No</option></select></div>`;
const own = (n, kind, label, inner) => `<div class="form-group"><input autocomplete="off" value="${kind}" name="answers[${n}][question_type]" class="question-type" type="hidden" id="applicant_question_type"><input autocomplete="off" value="true" class="question-mandatory" type="hidden" name="applicant[mandatory]" id="applicant_mandatory">
  <label class="required" for="applicant_name">${label}</label>${inner}</div>`;
const yesNo = (n, label) => own(n, 'yes_no', label, ['Yes', 'No'].map((t) => `<div class="radio"><label><label class="control control--radio radio-small undefined" style="">${t}<input autocomplete="off" type="radio" name="answers[${n}][response][]" id="response_${t.toLowerCase()}" value="${t.toLowerCase()}" data-label="${t}"><div class="control__indicator"></div></label></label></div>`).join(''));
const paragraph = (n, label) => own(n, 'paragraph', label, `<textarea name="answers[${n}][response][]" id="response" class="form-control"></textarea>`);

const BODY = `<div id="wrapper"><section id="main" class="container"><header id="header"><h3 class="job-name">Data Analyst</h3></header>
<aside class="col-md-5"><h2>Apply for this job</h2><form autocomplete="off" class="new_applicant" id="new_applicant" enctype="multipart/form-data" action="/companies/40100-halden-grid-inc/jobs/100200-data-analyst" method="post">
<input type="hidden" name="applicant[source]" id="applicant_source" value="Our Job Board"><div id="error_explanation" class="hide"></div>
${box('first_name', 'First name')}${box('last_name', 'Last name')}${box('email', 'Email address', 'email')}
<div class="form-group canned-questions"><label class="" for="work_hours">What are your hours of availability?</label><div class="thire-tbl-wrapper thire-tble-light-style"><table class="table thire-tbl-content"><thead></thead><tbody>
  ${DAYS.map((d) => `<tr><td style="width: 35%" class="display">${d}</td><td><input autocomplete="off" class="form-control work-hour-text" placeholder="e.g: All day, Night shift, 9am-5pm,..." maxlength="190" size="190" type="text" name="applicant[${d}]" id="applicant_${d}"></td></tr>`).join('')}</tbody></table></div></div>
<div class="form-group canned-questions"><label class="" for="languages">What languages do you speak?</label><input autocomplete="off" placeholder="What languages do you speak?" class="form-control" maxlength="190" size="190" type="text" name="applicant[languages]" id="applicant_languages"></div>
${list('commercial_drivers_license', 'Do you have a Commercial Drivers License?')}
<div class="questionnaire-questions">
${yesNo(31436, 'Do you have a bachelor’s degree or higher?')}
${paragraph(31437, 'Briefly describe a reporting system you built yourself. Which tools did you use?')}
${yesNo(31438, 'Do you have hands-on experience with SQL?')}
${yesNo(31439, 'Do you have a reliable way to get to work?')}
${paragraph(31440, 'How many years of work experience do you have in total?')}
</div>
<div class="form-group"><input autocomplete="off" type="submit" name="commit" value="Submit Application" id="apply_candidate" class="btn btn-primary col-md-12"></div></form></aside></section></div>`;

const JS = `$('.chosen-select').chosen({ width: '280px' });
$('#apply_candidate').on('click', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
const KEYS = { 31436: 'degree', 31437: 'essay', 31438: 'sql', 31439: 'transport', 31440: 'years' };
window.__answers = () => {
  const out = { degree: '', sql: '', transport: '' };
  for (const [k, v] of new FormData(document.querySelector('#new_applicant'))) { const own = /^answers\\[(\\d+)\\]\\[response\\]/.exec(k), known = /^applicant\\[(.+)\\]$/.exec(k); if (own) out[KEYS[own[1]]] = v; else if (known) out[known[1]] = v; }
  return out;
};`;
const base = {
  url: 'https://app.trinethire.com/companies/40100-halden-grid-inc/jobs/100200-data-analyst',
  page: () => libPage({
    title: 'Data Analyst', css: ['chosen-js/chosen.css'], scripts: ['jquery/dist/jquery.js', 'chosen-js/chosen.jquery.js'], body: BODY, js: JS,
    head: `<meta property="og:site_name" content="TriNet Applicant Tracking"><meta property="og:title" content="Halden Grid, Inc. | Data Analyst"><style>.hide{display:none}aside{width:420px}.form-group{margin:10px 0}label.required:after{content:" *"}.radio label.required:after{content:""}.form-control{width:100%;box-sizing:border-box;padding:6px}.display{text-transform:capitalize}.control{position:relative;padding-left:26px;cursor:pointer}.control input{position:absolute;opacity:0;z-index:-1}.control__indicator{position:absolute;left:0;top:0;width:16px;height:16px;border:1px solid #777;border-radius:50%}.control input:checked~.control__indicator{background:#246}</style>`,
  }),
};
const RIGHT = { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', languages: /^(?=.*English)(?=.*Spanish)/, degree: 'yes', years: /^(?:about |over )?8\+?(?: years?)?\.?$/i, sql: /^(?:yes)?$/ };
const blank = [...DAYS, 'commercial_drivers_license', 'essay', 'transport'];

/** A press on the words of a choice, as a person does it: the round box itself is drawn. */
async function pick(page, n, text) {
  const words = (await page.evaluateHandle((name, t) => [...document.querySelectorAll(`input[name="answers[${name}][response][]"]`)].find((b) => b.dataset.label === t).closest('.control'), n, text)).asElement();
  await words.click();
}
const retype = async (page, at, text) => { await page.click(at, { count: 3 }); if (text) await page.keyboard.type(text); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); };
async function byHand(page) {
  for (const [key, text] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['languages', 'English, Spanish']]) await page.type(`#applicant_${key}`, text);
  await pick(page, 31436, 'Yes'); await pick(page, 31438, 'Yes'); await page.type('[name="answers[31440][response][]"]', '8');
}
const CHANGED = { degree: 'no', languages: '', years: '9', monday: '9am-5pm', transport: 'yes' };
const change = async (page) => { await pick(page, 31436, 'No'); await pick(page, 31439, 'Yes'); await retype(page, '#applicant_languages', ''); await retype(page, '[name="answers[31440][response][]"]', '9'); await retype(page, '#applicant_monday', '9am-5pm'); };

export default [
  { ...base, name: 'TriNet Hire — hours of availability and the employer’s own questions', expect: RIGHT, blank, human: byHand },
  {
    ...base, name: 'TriNet Hire — own questions: changed answers stay',
    expect: { ...RIGHT, ...CHANGED }, blank: blank.filter((k) => !(k in CHANGED)),
    steps: async (tab, { check }) => { await change(tab.page); await tab.settle({ quiet: 4000 }); await check({ expect: CHANGED }, 'changed by hand'); await tab.fill(); await tab.settle({ quiet: 2500 }); },
    async human(page) { await byHand(page); await change(page); },
  },
];
