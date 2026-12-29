import { act } from '../taleo/_act.mjs';
import { MONTHS, URL, US, application, area, choose, list, radios, text, tick, yearsBack } from './_application.mjs';

/**
 * NEOGOV, steps "Work" and "Education": one job or school at a time. "Add" opens a form (.edit-dialog), "Save" keeps it
 * and turns it into a few lines, and nothing counts before that. Months and years are lists, and "Present" is the
 * thirteenth month of the last day of a job (the list of years goes away then). For a job the hours per week are
 * required, which no résumé says: the applicant has to finish the form himself. Real: the fields, which are required,
 * the choices of the months. From memory: the words on "Add", the order.
 */
const years = yearsBack(2026, 1970);
const date = (key, legend, months, required) => `<fieldset><legend class="work-fieldset-label">${legend}</legend><div class="row-fluid">${list(`${key}Month`, 'Month', months, { required })}<span class="year">${list(`${key}Year`, 'Year', years, { required })}</span></div></fieldset>`;
const dialog = (name, inner) => `<div class="box-container edit-dialog"><div class="box"><div class="container-fluid">${inner}</div></div><div class="box box-last"><div class="form-actions"><button type="button" class="btn btn-app-primary save" data-section-name="${name}">Save</button> <button type="button" class="btn btn-app-secondary cancel" data-section-name="${name}">Cancel</button></div><div class="inline-message validation-error hide">Please fill in the required fields.</div></div></div>`;
const WORK = dialog('Work Experience', `<fieldset><legend>Employer</legend><div class="row-fluid">${text('e@_companyName', 'Company Name', { required: true })}${text('e@_address', 'Address')}${text('e@_city', 'City', { required: true })}${list('e@_state', 'State', US, { required: true })}${text('e@_zip', 'Zip Code')}${list('e@_country', 'Country', ['United States', 'Canada', 'Mexico'], { on: 'United States' })}${text('e@_phone', 'Phone')}${text('e@_website', 'Website')}</div></fieldset>
${radios('e@_mayContact', 'May we contact this employer?', ['Yes', 'No'])}
<fieldset><legend>Position</legend><div class="row-fluid">${text('e@_positionTitle', 'Position Title', { required: true })}${text('e@_hoursPerWeek', 'Hours worked per week', { required: true, max: 3 })}${text('e@_monthlySalary', 'Monthly Salary')}${text('e@_employeesSupervised', '# of Employees Supervised', { max: 4 })}</div></fieldset>
${date('e@_start', 'Start Date', MONTHS, true)}${date('e@_end', 'End Date', [...MONTHS, 'Present'], true)}
<fieldset><legend>Supervisor</legend><div class="row-fluid">${text('e@_supervisorName', 'Name of Supervisor')}${text('e@_supervisorTitle', 'Title')}</div></fieldset>
${area('e@_duties', 'Duties', { required: true })}${area('e@_reasonForLeaving', 'Reason for Leaving')}`);
const SCHOOL = dialog('Education', `<div class="row-fluid">${list('e@_schoolType', 'School Type', ['High School', 'College/University', 'Graduate School', 'Technical/Vocational School'], { required: true })}${text('e@_schoolName', 'School Name', { required: true })}${text('e@_city', 'City', { required: true })}${list('e@_state', 'State', US, { required: true })}${list('e@_country', 'Country', ['United States', 'Canada', 'Mexico'], { required: true, on: 'United States' })}${text('e@_website', 'Website')}</div>
<div class="row-fluid">${text('e@_major', 'Major/Minor')}${list('e@_degree', 'Degree', ['No Degree', 'High School Diploma', "Associate's", "Bachelor's", "Master's", 'Doctorate', 'Professional'], { required: true })}${text('e@_units', 'Units Completed')}${list('e@_unitType', 'Unit Type', ['Semester Units', 'Quarter Units'])}</div>
${date('e@_start', 'Start Date', MONTHS, false)}${date('e@_end', 'End Date', MONTHS, false)}${radios('e@_graduated', 'Did you graduate?', ['Yes', 'No'])}`);

const pane = (title, add, entry, summary) => () => application(title === 'Education' ? 'education' : 'work', `<div class="page-header"><h2>${title}</h2></div><div class="items-list"><ul></ul></div><button type="button" id="add" class="btn btn-large btn-app-secondary">${add}</button><div class="form-actions"><button type="button" class="btn btn-large btn-app-primary next">Next</button></div>`, { js: `
const ENTRY = ${JSON.stringify(entry)}, KEPT = window.__kept = [];
let count = 0;
$('#add').on('click', () => {
  const n = count++, $li = $('<li>').html(ENTRY.replaceAll('@', n)).appendTo('.items-list ul');
  bind($li[0]); $('#add').hide();
  $('#e' + n + '_endMonth').on('change', function () { $(this).closest('fieldset').find('.year').toggle(vm['e' + n + '_endMonth'] !== 'Present'); });
  $li.find('.cancel').on('click', () => { for (const k in vm) if (k.startsWith('e' + n + '_')) delete vm[k]; $li.remove(); $('#add').show(); });
  $li.find('.save').on('click', () => {
    const missing = $li.find('[aria-required=true]').toArray().filter((el) => !vm[el.name] && !(/endYear/.test(el.name) && vm[el.name.replace('Year', 'Month')] === 'Present'));
    $li.find('.validation-error').toggleClass('hide', !missing.length);
    if (missing.length) return;
    KEPT.push(n);
    $li.html('<div class="box"><dl><dt>' + vm['e' + n + '_${summary[0]}'] + '</dt><dd>' + vm['e' + n + '_${summary[1]}'] + '</dd></dl><a href="javascript:void(0)" class="item-edit-button"><span class="ss-write"></span>Edit</a> <a href="javascript:void(0)" class="item-remove-button">Remove</a></div>'); $('#add').show();
  });
});
window.__answers = () => ({ ...structuredClone(vm), saved: KEPT.map((n) => vm['e' + n + '_${summary[1]}']) });` });

const entry = (n, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`e${n}_${k}`, v]));
const JOBS = [
  { companyName: 'Northwind Analytics', city: 'Austin', state: 'Texas', positionTitle: 'Senior Data Analyst', startMonth: 'March', startYear: '2021', endMonth: 'Present', duties: 'Built dashboards and forecasting models for the retail team.' },
  { companyName: 'Contoso Retail', city: 'Dallas', state: 'Texas', positionTitle: 'Data Analyst', startMonth: 'June', startYear: '2018', endMonth: 'February', endYear: '2021', duties: 'Owned weekly sales reporting and A/B test analysis.' },
];
const ONLY_HE_KNOWS = ['address', 'zip', 'phone', 'website', 'mayContact', 'hoursPerWeek', 'monthlySalary', 'employeesSupervised', 'supervisorName', 'supervisorTitle', 'reasonForLeaving'];
const either = (...ok) => (v) => ok.includes(v);
const SCHOOLS = [
  { schoolType: either('College/University', 'Graduate School'), schoolName: 'University of Texas at Austin', city: 'Austin', state: 'Texas', major: /Statistics/, degree: "Master's", startMonth: 'August', startYear: '2016', endMonth: 'May', endYear: '2018', graduated: 'Yes' },
  { schoolType: 'College/University', schoolName: 'Texas State University', city: 'San Marcos', state: 'Texas', major: /Mathematics/, degree: "Bachelor's", startMonth: 'August', startYear: '2012', endMonth: 'May', endYear: '2016', graduated: 'Yes' },
];

/** The applicant gives what is still missing of entry n (typing, opening lists), as `values`. */
async function complete(page, n, values) {
  for (const [k, v] of Object.entries(values)) {
    const key = `e${n}_${k}`, kind = await page.evaluate((id) => (vm[id] ? '' : document.getElementById(id)?.localName ?? 'radio'), key);
    if (kind === 'select') await choose(page, key, v);
    else if (kind === 'radio') await tick(page, key, v);
    else if (kind) await page.type(`#${key}`, v);
  }
}
const save = (page) => page.click('.save');
const opened = (page) => page.evaluate(() => !!document.querySelector('.edit-dialog'));

export default [
  {
    name: 'NEOGOV — work experience, one form per job, the applicant finishes and saves it', url: URL, page: pane('Work Experience', 'Add Work Experience', WORK, ['positionTitle', 'companyName']),
    expect: { saved: ['Northwind Analytics', 'Contoso Retail'] },
    async steps(tab, { check, problems }) {
      for (const [n, job] of JOBS.entries()) {
        if (!(await opened(tab.page))) { problems.push(`the form for job ${n + 1} was not opened`); await tab.page.click('#add'); await act(tab, () => tab.fill()); }
        await check({ expect: entry(n, job), blank: ONLY_HE_KNOWS.map((k) => `e${n}_${k}`) }, `job ${n + 1}`);
        await complete(tab.page, n, { ...job, hoursPerWeek: '40' });
        await tab.settle();
        await act(tab, () => save(tab.page));
        if (!n && !(await opened(tab.page))) await tab.fill();
      }
      if (await opened(tab.page)) problems.push('a form for a third job was opened');
    },
    async human(page) { for (const [n, job] of JOBS.entries()) { await page.click('#add'); await complete(page, n, { ...job, hoursPerWeek: '40' }); await save(page); } },
  },
  {
    name: 'NEOGOV — education, one form per school', url: URL, page: pane('Education', 'Add Education', SCHOOL, ['degree', 'schoolName']),
    expect: { ...entry(0, SCHOOLS[0]), ...entry(1, SCHOOLS[1]), saved: ['University of Texas at Austin', 'Texas State University'] },
    blank: ['e0_website', 'e0_units', 'e0_unitType', 'e1_website', 'e1_units', 'e1_unitType'],
    async human(page) {
      for (const [n, s] of SCHOOLS.entries()) { await page.click('#add'); await complete(page, n, { ...s, schoolType: 'College/University', major: ['Statistics', 'Mathematics'][n] }); await save(page); }
    },
  },
];
