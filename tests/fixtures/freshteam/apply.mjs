import { htmlPage } from '../../harness/pages.mjs';
import { clickText, pickResume } from '../bamboohr/_person.mjs';

/**
 * Freshteam career page (<company>.freshteam.com/jobs/<id>/<slug>), after "Apply
 * Now" was pressed. Markup, names and behaviour follow two live forms and the
 * site's public script (portal.js):
 *  - labels have no "for"; the names are "applicant[lead_attributes[…]]", and the
 *    box called "phone" can carry any label the employer likes;
 *  - "+ Add Employer" and "+ Add Education" append a group of boxes. Every name in
 *    an education group contains "qualifications_attributes", also "Grade";
 *  - start and end dates are read-only boxes that open bootstrap's calendar
 *    ("MM dd, yyyy");
 *  - ticking "I currently work here" empties and hides the end date;
 *  - the form is posted by the browser, so what counts is what the boxes hold.
 * The calendar is a small copy of bootstrap-datepicker (same class names).
 * Left out: reCAPTCHA, the resume parser (it only fills empty boxes).
 */
const star = '<span class="required">*</span>';
const box = (name, label, required, cls = '') => `<div class="form-group ${cls}"><label class="">${label}${required ? star : ''}</label><input size="25" class="form-control" type="text" name="applicant[lead_attributes[${name}]]" id="applicant_lead_attributes[${name}]"></div>`;

const SCRIPT = (open) => `
const NAME = (list, field) => 'applicant[lead_attributes][' + list + '][][' + field + ']';
const star = ' <span class="required">*</span>';
const make = (list, items) => items.map(([type, name, label, required]) => type === 'checkbox'
  ? '<div class="vertical-align form-group"><input type="checkbox" name="' + NAME(list, name) + '" value="1"><span> ' + label + '</span></div>'
  : '<div class="' + (type === 'date' ? 'datepicker-popover ' : '') + 'form-group"><label>' + label + (required ? star : '') + '</label>' + (type === 'textarea' ? '<textarea class="form-control form-group" cols="100" rows="4" name="' + NAME(list, name) + '"></textarea>'
    : type === 'date' ? '<input data-date-format="MM dd, yyyy" data-provide="datepicker" data-date-end-date="0d" data-date-autoclose="true" readonly="readonly" name="' + NAME(list, name) + '" class="form-control ' + name + '">'
    : '<input class="form-control form-group" type="text" name="' + NAME(list, name) + '">') + '</div>').join('');
const EMPLOYER = [['text', 'title', 'Designation', 1], ['text', 'company', 'Company/Business name', 1], ['date', 'start_date', 'Start date', 1], ['date', 'end_date', 'End date', 1], ['checkbox', 'is_current', 'I currently work here'], ['textarea', 'summary', 'Summary']];
const EDUCATION = [['text', 'degree', 'Degree', 1], ['text', 'field_of_study', 'Field of study/major'], ['text', 'school_name', 'Institution/school name', 1], ['date', 'start_date', 'Start date', 1], ['date', 'end_date', 'End date', 1], ['checkbox', 'is_current', 'Currently pursuing'], ['text', 'grade', 'Grade']];
function add(button, kind) {
  const group = document.createElement('div'); group.className = kind + '-group';
  group.innerHTML = kind === 'employer' ? make('positions_attributes', EMPLOYER) : make('qualifications_attributes', EDUCATION);
  const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'btn btn-remove btn-remove-' + kind; remove.textContent = kind === 'employer' ? 'Remove this employer' : 'Remove this degree'; remove.onclick = () => group.remove(); group.append(remove);
  group.querySelector('[type=checkbox]').addEventListener('click', (e) => { const end = group.querySelector('.end_date'); end.parentElement.classList.toggle('hidden', e.target.checked); if (e.target.checked) end.value = ''; if (kind === 'employer') for (const other of document.querySelectorAll('.employer-group [type=checkbox]:not(:checked)')) other.disabled = e.target.checked; });
  button.before(group);
}
for (const kind of ['employer', 'education']) { const b = document.querySelector('#add-' + kind); b.addEventListener('click', () => add(b, kind)); for (let i = 0; i < ${open}; i++) b.click(); }
document.querySelector('#uploadFile').addEventListener('change', (e) => { document.querySelector('#uploadValue').textContent = e.target.files[0]?.name ?? 'Apply With Resume'; });

// bootstrap-datepicker, days -> months -> years by clicking the heading.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let cal = null;
const closeCal = () => { cal?.remove(); cal = null; };
function openCal(input) {
  closeCal(); let at = input.value ? new Date(input.value) : new Date(), view = 'days';
  cal = document.createElement('div'); cal.className = 'datepicker datepicker-dropdown dropdown-menu datepicker-orient-left datepicker-orient-bottom';
  const draw = () => {
    const y = at.getFullYear(), m = at.getMonth(), decade = y - (y % 10);
    const head = view === 'days' ? MONTHS[m] + ' ' + y : view === 'months' ? y : decade + '-' + (decade + 9);
    const cells = view === 'days' ? Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => '<td class="day">' + (i + 1) + '</td>').join('').replace(/((?:<td.*?<\\/td>){7})/g, '$1</tr><tr>')
      : view === 'months' ? '<td>' + MONTHS.map((n) => '<span class="month">' + n.slice(0, 3) + '</span>').join('') + '</td>' : '<td>' + Array.from({ length: 10 }, (_, i) => '<span class="year">' + (decade + i) + '</span>').join('') + '</td>';
    cal.innerHTML = '<div class="datepicker-' + view + '"><table class="table-condensed"><thead><tr><th class="prev">«</th><th colspan="5" class="datepicker-switch">' + head + '</th><th class="next">»</th></tr></thead><tbody><tr>' + cells + '</tr></tbody></table></div>';
  };
  cal.addEventListener('mousedown', (e) => e.preventDefault());
  cal.addEventListener('click', (e) => {
    e.stopPropagation(); const t = e.target, step = t.classList.contains('prev') ? -1 : t.classList.contains('next') ? 1 : 0;
    if (step) at = view === 'days' ? new Date(at.getFullYear(), at.getMonth() + step, 1) : new Date(at.getFullYear() + step * (view === 'years' ? 10 : 1), at.getMonth(), 1);
    else if (t.classList.contains('datepicker-switch')) view = view === 'days' ? 'months' : 'years';
    else if (t.classList.contains('year')) { at = new Date(Number(t.textContent), at.getMonth(), 1); view = 'months'; }
    else if (t.classList.contains('month')) { at = new Date(at.getFullYear(), [...cal.querySelectorAll('.month')].indexOf(t), 1); view = 'days'; }
    else if (t.classList.contains('day')) { input.value = MONTHS[at.getMonth()] + ' ' + t.textContent.padStart(2, '0') + ', ' + at.getFullYear(); input.dispatchEvent(new Event('change', { bubbles: true })); return closeCal(); }
    else return;
    draw();
  });
  draw(); document.body.append(cal); const r = input.getBoundingClientRect(); cal.style.left = r.left + scrollX + 'px'; cal.style.top = r.bottom + scrollY + 'px';
}
document.addEventListener('click', (e) => { const input = e.target.closest?.('[data-provide=datepicker]'); if (input) openCal(input); else closeCal(); });

window.__answers = () => {
  const v = (root, name) => { const i = root.querySelector('[name="' + name + '"]'); return i.type === 'checkbox' ? i.checked : i.type === 'file' ? i.files[0]?.name ?? '' : i.value; }, out = {};
  for (const k of ['first_name', 'middle_name', 'last_name', 'email', 'mobile', 'phone']) out[k] = v(document, 'applicant[lead_attributes[' + k + ']]');
  out.resume = document.querySelector('#uploadFile').files[0]?.name ?? ''; out.link = v(document, 'applicant[lead_attributes][profile_links][][url]');
  document.querySelectorAll('.employer-group').forEach((g, i) => { for (const [, k] of EMPLOYER) out['job' + (i + 1) + '.' + k] = v(g, NAME('positions_attributes', k)); });
  document.querySelectorAll('.education-group').forEach((g, i) => { for (const [, k] of EDUCATION) out['school' + (i + 1) + '.' + k] = v(g, NAME('qualifications_attributes', k)); });
  return out;
};`;

const page = ({ open, phoneLabel }) => htmlPage(`<header id="job-details-header"><h1>Data Analyst</h1><a href="#applicant-form" class="btn btn-custom disabled">Apply Now</a></header>
<div id="applicant-form"><h2>Submit Your Application</h2><form name="applicant_form" enctype="multipart/form-data" action="/jobs/Qk3w/applicants" method="post"><input name="utf8" type="hidden" value="&#x2713;">
<div class="application-btn"><div class="resume-upload"><label class="btn btn-primary" id="uploadValue"> Apply With Resume ${star}</label><input type="file" class="upload-file" id="uploadFile" name="applicant[lead_attributes[resumes_attributes][][content]]" data-label="Apply With Resume" data-url="/jobs/leads/parse_resume" title="Apply With Resume"></div></div>
${box('first_name', 'First Name', 1, 'first_name')}${box('middle_name', 'Middle Name', 0, 'middle_name')}${box('last_name', 'Last Name', 1, 'last_name')}${box('email', 'Email', 1)}${box('mobile', 'Mobile', 1)}${box('phone', phoneLabel, 0)}
<div class="form-group section-group"><div class="link-label"><div class="link-label-title">Social Network and Web Links</div>Links to some of your work (portfolio, blog, code)</div><div class="form-group link-group"><div class="form-group"><input class="form-control" type="text" placeholder="Hyperlink" name="applicant[lead_attributes][profile_links][][url]" id="applicant_lead_attributes[profile_links][][url]"><button type="button" class="btn btn-add add"> + </button></div></div></div>
<div class="form-group"><div class="form-group group-field"><label class="link-label"><div class="link-label-title"> Employer </div></label><button type="button" class="btn btn-add" id="add-employer"> + Add Employer </button></div></div>
<div class="form-group"><div class="form-group group-field"><label class="link-label"><div class="link-label-title"> Education </div></label><button type="button" class="btn btn-add" id="add-education"> + Add Education </button></div></div>
<input type="submit" name="commit" value="Submit Application" class="btn btn-primary btn-lg" id="submit-button"></form></div><script>${SCRIPT(open)}</script>`,
{ title: 'Careers', head: `<style>body{font:14px Arial;margin:20px;max-width:760px}.form-group{margin:8px 0}label{display:block}.required{color:#c00}.hidden{display:none}.resume-upload{position:relative;width:220px;height:40px;border:1px solid #2a9}.upload-file{position:absolute;inset:0;opacity:0}.employer-group,.education-group{border:1px solid #ddd;padding:8px;margin:8px 0}.datepicker{position:absolute;background:#fff;border:1px solid #888;padding:6px;z-index:9}.datepicker td.day,.datepicker span,.datepicker th{padding:4px 6px;cursor:pointer;display:inline-block}</style>` });

const JOBS = [['Senior Data Analyst', 'Northwind Analytics', 2021, 'Mar'], ['Data Analyst', 'Contoso Retail', 2018, 'Jun', 2021, 'Feb']];
const SCHOOLS = [['Master of Science', 'Statistics', 'University of Texas at Austin', 2016, 'Aug', 2018, 'May', '3.8'], ['Bachelor of Science', 'Mathematics', 'Texas State University', 2012, 'Aug', 2016, 'May', '3.6']];
const when = (year, month) => new RegExp(`^${month}[a-z]* \\d\\d, ${year}$`);

/** Pick a month in the calendar (any day will do; the form insists on one). */
async function pickDate(page, input, year, month) {
  await input.click();
  await page.click('.datepicker-switch');
  await page.click('.datepicker-switch');
  while (!(await page.$$eval('.datepicker .year', (all, y) => all.some((x) => x.textContent === y), String(year)))) await page.click('.datepicker .prev');
  await clickText(page, '.datepicker .year', String(year));
  await clickText(page, '.datepicker .month', month);
  await clickText(page, '.datepicker .day', '1');
}

const variant = (name, open, phoneLabel) => ({
  name,
  url: 'https://kestrel-office.freshteam.com/jobs/Qk3wZp81/data-analyst#applicant-form',
  page: () => page({ open, phoneLabel }),
  expect: {
    first_name: 'Jordan', middle_name: (v) => v === '' || v === 'Lee', last_name: 'Testwell', email: 'jordan.testwell@example.com',
    // Where the employer is, nothing on the page tells: the number may have its country code.
    mobile: /^(\+1)?5125550143$/, phone: phoneLabel === 'Phone' ? /^((\+1)?5125550143)?$/ : /linkedin\.com\/in\/jordan-testwell-example/,
    link: /jordan\.example\.com|portfolio\.example\.com/, resume: 'Jordan_Testwell_Resume.pdf',
    ...Object.fromEntries(JOBS.slice(0, open).flatMap(([title, company, y1, m1, y2, m2], i) => [['title', title], ['company', company], ['start_date', when(y1, m1)], ...(y2 ? [['end_date', when(y2, m2)]] : []), ['is_current', !y2], ['summary', /./]].map(([k, v]) => [`job${i + 1}.${k}`, v]))),
    // "Grade": the grade point average, or nothing. Never a degree.
    ...Object.fromEntries(SCHOOLS.slice(0, open).flatMap(([degree, major, school, y1, m1, y2, m2, gpa], i) => [['degree', degree], ['field_of_study', major], ['school_name', school], ['start_date', when(y1, m1)], ['end_date', when(y2, m2)], ['is_current', false], ['grade', (v) => v === '' || v === gpa]].map(([k, v]) => [`school${i + 1}.${k}`, v]))),
  },
  async human(page) {
    const type = async (sel, text, nth = 0) => { const el = (await page.$$(sel))[nth]; await el.click(); await el.type(text); };
    for (const [k, v] of [['first_name', 'Jordan'], ['last_name', 'Testwell'], ['email', 'jordan.testwell@example.com'], ['mobile', '5125550143'], ['phone', phoneLabel === 'Phone' ? '' : 'https://www.linkedin.com/in/jordan-testwell-example']]) await type(`[name="applicant[lead_attributes[${k}]]"]`, v);
    await type('.link-group input', 'https://portfolio.example.com/jordan');
    await pickResume(page, '#uploadFile');
    for (const [i, [title, company, y1, m1, y2, m2]] of JOBS.slice(0, open).entries()) {
      const at = (await page.$$('.employer-group'))[i];
      for (const [k, v] of [['title', title], ['company', company], ['summary', 'Reports for the retail team.']]) { const el = await at.$(`[name$="[${k}]"]`); await el.click(); await el.type(v); }
      await pickDate(page, await at.$('.start_date'), y1, m1);
      if (y2) await pickDate(page, await at.$('.end_date'), y2, m2); else await (await at.$('[type=checkbox]')).click();
    }
    for (const [i, [degree, major, school, y1, m1, y2, m2, gpa]] of SCHOOLS.slice(0, open).entries()) {
      const at = (await page.$$('.education-group'))[i];
      for (const [k, v] of [['degree', degree], ['field_of_study', major], ['school_name', school], ['grade', gpa]]) { const el = await at.$(`[name$="[${k}]"]`); await el.click(); await el.type(v); }
      await pickDate(page, await at.$('.start_date'), y1, m1);
      await pickDate(page, await at.$('.end_date'), y2, m2);
    }
  },
});

export default [
  variant('Freshteam — one employer and one degree opened', 1, 'Phone'),
  variant('Freshteam — two employers and two degrees opened, phone box renamed to "LinkedIn profile"', 2, 'LinkedIn profile'),
];
