import { libPage } from '../../harness/pages.mjs';
import { readAs, retype } from '../hirebridge/_webforms.mjs';

/**
 * TalentEd Hire / PowerSchool Applicant Tracking (<district>.tedk12.com/hire/…): the application behind the sign-in.
 *
 * Real, from public pages and their script: the frame (tabs, .mainPanel, questions as rows of a table without any
 * <label>, buttons in a <fieldset>) and the date boxes: read-only, a jQuery UI calendar opens on focus, and what counts
 * is three hidden boxes (…_txtYear, _txtMonth, _txtDay) which the site fills when the box changes. From the public help
 * page: the whole work history with an explanation of gaps, three references (one the latest supervisor), the box
 * "Letter of Interest" where the cover letter goes, "Save and Submit". From memory: the other questions, ids, the address, that these date boxes
 * stand in the work history. Invented: district and job.
 */
const TITLE = 'Attendance Data Specialist';
const input = (id, more = '') => `<input name="${id.replace(/_/g, ':')}" type="text" id="${id}" maxlength="200" size="40"${more}>`;
const date = (id) => `${input(id, ' class="cof-date" autocomplete="off"')} <span>(mm/dd/yyyy)</span><input type="hidden" name="${id}-cof-removed-slash-string" id="${id}-cof-removed-slash-string">${['Year', 'Month', 'Day'].map((x) => `<input type="hidden" name="${id}_txt${x}" id="${id}_txt${x}">`).join('')}`;
const area = (id) => `<textarea name="${id.replace(/_/g, ':')}" id="${id}" rows="5" cols="60"></textarea>`;
const yesNo = (id) => `<span id="${id}">${['Yes', 'No'].map((v, i) => `<input id="${id}_${i}" type="radio" name="${id.replace(/_/g, ':')}" value="${v}"><span>${v}</span> `).join('')}</span>`;
const line = (question, control, must) => `<tr> <td class="Question">${must ? '<span class="required">*</span> ' : ''}${question}</td> <td class="Answer Long"> ${control} </td> </tr>`;
const panel = (heading, inner) => `<div class="mainPanel"> <span class="panelContent"> <h5>${heading}</h5> ${inner} </span> </div>`;
const table = (rows) => `<table class="regPtn"> <tbody>${rows.join('')}</tbody></table>`;

const job = (n) => { const id = `rptWork_ctl0${n}_`; return `<h6>Employer ${n + 1}</h6>${table([
  line('Employer or School District', input(`${id}f1`), 1), line('Position', input(`${id}f2`), 1), line('City', input(`${id}f3`)), line('State', input(`${id}f4`)),
  line('From', date(`${id}from`), 1), line('To', date(`${id}to`)), line('Duties', area(`${id}f5`)), line('Name of Principal or Supervisor', input(`${id}f6`)), line("Principal's Phone Number", input(`${id}f7`)), line("Principal's Email Address", input(`${id}f8`)),
  line('Reason for Leaving', input(`${id}f9`)),
])}`; };
const reference = (n) => { const id = `rptRef_ctl0${n}_`; return `<h6>Reference ${n + 1}</h6>${table([line('Name', input(`${id}r1`), 1), line('Position', input(`${id}r2`)), line('School or Organization', input(`${id}r3`)), line('Email Address', input(`${id}r4`), 1), line('Phone Number', input(`${id}r5`)), line('Is this your current or most recent supervisor?', yesNo(`${id}r6`))])}`; };
const questions = table([
  line('Letter of Interest', area('q_letter')), line('Present salary', input('q_salary')), line('Desired salary', input('q_wanted')), line('How many days were you absent from work during the last school year?', input('q_absent')),
  line('Total years of experience in public schools', input('q_years')), line('Are you currently under contract with a school district?', yesNo('q_contract')), line('Do you hold a valid teaching certificate issued by this state?', yesNo('q_certificate')),
  line('Have you ever been dismissed, or has your contract not been renewed?', yesNo('q_dismissed')), line('Are you legally authorized to work in the United States?', yesNo('q_authorized'), 1),
]);
const tab = (page, text, on) => `<li class="${on ? 'active accentCustom' : 'altCustom'}"> <a href="${page}" class="altCustom"> <span class="tabInside altCustom">${text}</span></a></li>`;
const body = `<form name="frmApplication" method="post" action="./Application.aspx?JobID=2417" id="frmApplication"><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="">
<div id="applicantHeader_divLogin" class="fullPanel altCustom"><span class="panelContent"><span id="applicantHeader_lblDistrictLinks"><a href="#">Otter Bend Public Schools</a> | <a href="#">Employees</a></span></span></div>
<ul id="tabs">${tab('index.aspx', 'Job Listings', 1)}${tab('ViewProfile.aspx', 'Profile')}${tab('ViewJobHistory.aspx', 'Application Status')}${tab('ViewReferences.aspx', 'References')}${tab('ViewDocuments.aspx', 'Documents')}</ul>
<div class="mainPanel altCustom"> <span class="panelContent"> <h5>Apply for: ${TITLE}</h5> </span> </div>
${panel('Work History', `<p>Enter your complete work history, most recent first.</p>${job(0)}${job(1)}${table([line('Explain any gaps in your work history', area('q_gaps'))])}`)}
${panel('References', `<p>One of them must be your current or most recent supervisor.</p>${[0, 1, 2].map(reference).join('')}`)}${panel('Additional Questions', questions)}
<fieldset class="buttons"> <legend class="cos-sr-only">Actions</legend> <input type="button" value="Save" id="cmdSave"> <input type="submit" name="cmdFinish" value="Save and Submit" id="cmdFinish"> </fieldset></form>`;

/** The date boxes, rewritten after what the public script does. */
const JS = `
window.__posts = 0; document.forms[0].addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
$.datepicker.setDefaults({ changeMonth: true, changeYear: true, yearRange: '-60:+5' });
$('.cof-date').each(function () {
  const id = this.id, $box = $(this); let last = '';
  const keep = (y, m, d) => { $('#' + id + '_txtYear').val(y); $('#' + id + '_txtMonth').val(m); $('#' + id + '_txtDay').val(d); $('#' + id + '-cof-removed-slash-string').val(y + m + d); $box.val(y && m && d ? m + '/' + d + '/' + y : '').trigger('change'); };
  const changed = (text) => { if (text === last) return; last = text; const p = text.split('/'); if (!text) keep('', '', ''); else if (p.length === 3 && p.every((x) => !isNaN(x))) keep(p[2], p[0], p[1]); };
  $box.prop('readonly', true).datepicker({
    beforeShow: () => { setTimeout(() => { const cal = document.getElementById('ui-datepicker-div'); (cal?.querySelector('.ui-datepicker-current-day a') ?? cal?.querySelector('td.ui-datepicker-today a') ?? cal?.querySelector('.ui-datepicker-prev'))?.focus(); }, 50); },
    onSelect: (text) => { changed(text); setTimeout(() => { $.datepicker._lastInput = $box[0]; $box[0].focus(); setTimeout(() => { $.datepicker._lastInput = null; }, 0); }, 0); },
  });
  $box.on('change blur', () => changed($box.val().trim()));
  $box.on('keydown', (e) => { if (![40, 13, 32].includes(e.which) || $('#ui-datepicker-div').is(':visible')) return; e.preventDefault(); $box.datepicker('show'); });
});
window.__answers = () => {
  const out = {};
  for (const el of document.querySelectorAll('#frmApplication :is(input[type=text], textarea)')) if (!el.classList.contains('cof-date')) out[el.id.replace(/^rpt|ctl0/g, '')] = el.value;
  for (const el of document.querySelectorAll('.cof-date')) { const [y, m, d] = ['Year', 'Month', 'Day'].map((x) => $('#' + el.id + '_txt' + x).val()); out[el.id.replace(/^rpt|ctl0/g, '')] = y ? [y, m, d].join('-') : ''; }
  for (const el of document.querySelectorAll('#frmApplication input[type=radio]:checked')) out[el.name.replaceAll(':', '_').replace(/^rpt|ctl0/g, '')] = el.value;
  return out;
};`;
const page = libPage({ css: ['jquery-ui-dist/jquery-ui.css'], scripts: ['jquery/dist/jquery.js', 'jquery-ui-dist/jquery-ui.js'], title: 'PowerSchool Applicant Tracking - Application', body, js: JS, head: '<style>body{font:13px Arial;width:980px;margin:auto}#tabs{display:flex;gap:12px;list-style:none;padding:0}.mainPanel{border:1px solid #ccd;margin:10px 0;padding:8px}td.Question{width:300px;vertical-align:top}.required{color:#c00}.cos-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style>' });

const work = {
  Work_0_f1: 'Northwind Analytics', Work_0_f2: 'Senior Data Analyst', Work_0_f3: 'Austin', Work_0_f4: /^(TX|Texas)$/, Work_0_from: /^2021-0?3-\d+$/, Work_0_to: '', Work_0_f5: /dashboards and forecasting/,
  Work_1_f1: 'Contoso Retail', Work_1_f2: 'Data Analyst', Work_1_f3: 'Dallas', Work_1_f4: /^(TX|Texas)$/, Work_1_from: /^2018-0?6-\d+$/, Work_1_to: /^2021-0?2-\d+$/, Work_1_f5: /weekly sales reporting/,
};
const theirs = [0, 1].flatMap((n) => ['f6', 'f7', 'f8', 'f9'].map((f) => `Work_${n}_${f}`));
const blank = [...theirs, ...[0, 1, 2].flatMap((n) => ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'].map((f) => `Ref_${n}_${f}`)), 'q_gaps', 'q_salary', 'q_absent', 'q_years', 'q_contract', 'q_certificate', 'q_dismissed'];

/** A person opens the calendar, takes the month and the year from its lists and clicks a day. */
export async function pickDate(p, id, y, m, d) {
  await p.click(`#${id}`); await p.waitForSelector('#ui-datepicker-div', { visible: true });
  await new Promise((r) => setTimeout(r, 90));
  await p.select('.ui-datepicker-year', String(y)); await p.select('.ui-datepicker-month', String(m - 1));
  await (await p.waitForSelector(`xpath///*[@id="ui-datepicker-div"]//td/a[normalize-space()="${d}"]`)).click();
  await p.waitForSelector('#ui-datepicker-div', { hidden: true });
}
async function person(p) {
  const jobs = [['Northwind Analytics', 'Senior Data Analyst', 'Austin', 'TX', 'Built dashboards and forecasting models.'], ['Contoso Retail', 'Data Analyst', 'Dallas', 'TX', 'Owned weekly sales reporting.']];
  for (const [n, j] of jobs.entries()) for (const [i, text] of j.entries()) await p.type(`#rptWork_ctl0${n}_f${i + 1}`, text);
  await pickDate(p, 'rptWork_ctl00_from', 2021, 3, 1); await pickDate(p, 'rptWork_ctl01_from', 2018, 6, 1); await pickDate(p, 'rptWork_ctl01_to', 2021, 2, 26);
  await p.type('#q_letter', 'Dear Hiring Team, I would love to help you.'); await p.type('#q_wanted', '110000'); await p.click('#q_authorized_0');
}
const change = async (p) => { await pickDate(p, 'rptWork_ctl00_from', 2021, 5, 17); await retype(p, '#rptWork_ctl00_f2', 'Lead Analyst'); await retype(p, '#rptWork_ctl01_f3', ''); await p.click('#q_authorized_1'); };

export default [
  {
    name: 'TalentEd — application: work history with calendars, a principal’s phone, three references', url: 'https://otterbend.tedk12.com/hire/Application.aspx?JobID=2417', page,
    expect: { ...work, q_wanted: /^\$?110,?000/, q_authorized: 'Yes', q_letter: /^Dear Hiring Team, I would love to help/ }, blank, human: person,
    steps: (t, { problems }) => readAs(t, problems, { title: (v) => !/tracking/i.test(v), company: /^Otter ?Bend/i, ats: /TalentEd|PowerSchool/ }),
  },
  {
    name: 'TalentEd — the applicant takes another day from the calendar and corrects two boxes', url: 'https://otterbend.tedk12.com/hire/Application.aspx?JobID=2417', page,
    expect: { Work_0_from: '2021-05-17', Work_0_f2: 'Lead Analyst', Work_1_f3: '', q_authorized: 'No', Work_1_f2: 'Data Analyst' },
    async human(p) { await person(p); await change(p); },
    async steps(t, { check }) { await change(t.page); await t.settle(); await t.fill(); await check({ expect: this.expect }, 'filled again'); },
  },
];
