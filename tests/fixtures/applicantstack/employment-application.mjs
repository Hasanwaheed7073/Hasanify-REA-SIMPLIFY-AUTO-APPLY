import { applyPage, COMMON, fillCommon } from './_applicantstack.mjs';

/**
 * ApplicantStack form with an "Application for Employment" laid out by the employer
 * (class "qelayout"): fieldsets named after their legend, <label> without `for` above
 * each box, radio buttons side by side, native date boxes, and "repeat groups" of
 * schools / employers / references. Follows one live form and the site's repeatgroup.js:
 * empty rows after the first are hidden, "ADD SCHOOL" shows the next hidden one.
 * Shortened: 3 schools and 3 employers (live 5 and 5), 2 references (live 3).
 */
const YES_NO = ['Yes', 'No'];
const RED = '<font color="#FF0000">*</font> ';
const names = {}, expect = {}, person = [];

/** One box: `want` is the right answer, or a list of acceptable ones ('' = may stay empty). */
function box(key, col, label, want, { type = 'text', options, required } = {}) {
  const id = `qtn_1965_${7001 + Object.keys(names).length}`;
  names[key] = id;
  expect[key] = Array.isArray(want) ? (v) => want.some((w) => (w instanceof RegExp ? w.test(v) : w === v)) : want;
  person.push({ key, id, type, options, answer: [].concat(want)[0] });
  const control = options ? `<div id="${id}" class="mc-options-wrap">${options.map((o, i) => `<span class="inputradio-wrap" style="white-space: nowrap"><input type="radio" class="inputradio" name="${id}" id="${id}_${i + 1}" value="53605${id.slice(-2)}${i}" /> <span style="white-space: normal">${o}</span></span>`).join('')}</div>`
    : type === 'textarea' ? `<textarea style="width:100%" rows="3" class="as-input" name="${id}" id="${id}"></textarea>`
      : type === 'date' ? `<input type="date" name="${id}" id="${id}" class="form-control form-control-sm" aria-label="Qtn ${id.slice(4).replace('_', ' ')}" min="1926-01-01" max="2036-12-31" />`
        : `<input type="text" name="${id}" id="${id}" class="as-input" style="width:100%" />`;
  return `<div class="form-group col-md-${col}"><label class="control-label">${required ? RED : ''}${label}</label>${control}</div>`;
}
const CLEAR = '<div style="clear:both"></div>';
const fieldset = (title, inner) => `<fieldset id="${title}"> <legend>${title}</legend> ${inner} </fieldset>`;
const repeat = (title, button, rows) => `<div class="repeatgroup"> <table width="100%"> ${rows.map((r, i) => `<tr class="repeatobj"> <td> <div class="form-group col-md-12"><h4 class="sectionhead">${title} ${i + 1}</h4></div> ${r} ${CLEAR} <div class="form-group col-md-12"><hr /></div> </td> </tr>`).join(' ')} </table> <button type="button" class="addanother" style="display:none;">${button}</button> </div>`;

const SCHOOLS = [
  { name: 'University of Texas at Austin', place: ['Austin, TX', '', /^Austin/], done: 'Yes', degree: [/^Master/], major: 'Statistics' },
  { name: 'Texas State University', place: ['San Marcos, TX', '', /^San Marcos/], done: 'Yes', degree: [/^Bachelor/], major: 'Mathematics' },
  { name: '', place: '', done: '', degree: '', major: '' },
];
const JOBS = [
  { title: 'Senior Data Analyst', from: '2021-03-01', to: '', company: 'Northwind Analytics', place: ['Austin, TX', '', 'Austin'], duties: 'Built dashboards and forecasting models for the retail team.' },
  { title: 'Data Analyst', from: '2018-06-01', to: [/^2021-02-\d\d$/], company: 'Contoso Retail', place: ['Dallas, TX', '', 'Dallas'], duties: 'Owned weekly sales reporting and A/B test analysis.' },
  { title: '', from: '', to: '', company: '', place: '', duties: '' },
];
const TYPED = { 'school1.degree': 'Master of Science', 'school2.degree': 'Bachelor of Science', 'job2.to': '2021-02-28' };

const body = `<div class="sectionhead">Application for Employment</div><div class="qelayout"><div class="container-fluid responsive-application">
${fieldset('PERSONAL INFORMATION', [
    box('eligible', 12, 'Are you legally eligible to be employed in the United States? (Proof of identity and eligibility will be required upon employment)', 'Yes', { options: YES_NO, required: 1 }),
    box('adult', 12, 'Are you at least 18 years or older? (If no, you may be required to provide authorization to work)', 'Yes', { options: YES_NO, required: 1 }),
    box('workedHere', 12, 'Have you ever worked for this Company before?', ['No', ''], { options: YES_NO, required: 1 }),
    box('workedHereDetails', 12, 'If Yes, please provide details (Where/When/Job Title)', '', { type: 'textarea' }),
    box('functions', 12, 'Are you able to perform the essential functions of the job for which you are applying, with or without a reasonable accommodation?', ['Yes', ''], { options: YES_NO, required: 1 }),
    box('functionsNo', 12, 'If no, please explain', '', { type: 'textarea' })].join(' '))}
${fieldset('EMPLOYMENT DESIRED', [
    box('available', 4, 'When would you be available to begin work?', '2027-03-15', { type: 'date' }), box('kind', 4, 'Type of employment desired', ['Full Time', ''], { options: ['Full Time', 'Part Time', 'Seasonal'] }), box('pay', 4, 'Salary desired', [/^\$?110,?000/]), CLEAR,
    box('employed', 4, 'Are you currently employed?', ['Yes', ''], { options: YES_NO }), box('mayAsk', 4, 'If so may we inquire of your present employer?', '', { options: YES_NO }), box('leaving', 4, 'If presently employed, why are you considering leaving?', ''), CLEAR].join(' '))}
${fieldset('EDUCATION', `<p>Give record of all High Schools, Colleges, Universities and Vocational/Technical Schools you have attended.</p> ${repeat('School', 'ADD SCHOOL', SCHOOLS.map((s, i) => [
    box(`school${i + 1}.name`, 6, 'Name', s.name), box(`school${i + 1}.place`, 6, 'Location', s.place), CLEAR,
    box(`school${i + 1}.graduated`, 4, 'Did you Graduate?', s.done && [s.done, ''], { options: YES_NO }), box(`school${i + 1}.degree`, 4, 'Degree Received', s.degree), box(`school${i + 1}.major`, 4, 'Subjects Studied/Major', s.major)].join(' ')))}`)}
${fieldset('EMPLOYMENT HISTORY', `<p>Give your full employment record, starting with your current or most recent employment</p> ${repeat('Employer', 'ADD EMPLOYER', JOBS.map((j, i) => [
    box(`job${i + 1}.title`, 4, 'Job Title', j.title), box(`job${i + 1}.from`, 4, 'From', j.from, { type: 'date' }), box(`job${i + 1}.to`, 4, 'To', j.to, { type: 'date' }), CLEAR,
    box(`job${i + 1}.company`, 4, 'Company Name', j.company), box(`job${i + 1}.address`, 4, 'Company Address', j.place), box(`job${i + 1}.phone`, 4, 'Company Phone', ''), CLEAR,
    box(`job${i + 1}.boss`, 4, 'Supervisor Name', ''), box(`job${i + 1}.bossTitle`, 4, 'Supervisor Title', ''), box(`job${i + 1}.mayContact`, 4, 'May we Contact?', '', { options: YES_NO }), CLEAR,
    box(`job${i + 1}.duties`, 6, 'Responsibilities', j.duties, { type: 'textarea' }), box(`job${i + 1}.whyLeft`, 6, 'Reason for Leaving', '', { type: 'textarea' })].join(' ')))}`)}
${fieldset('MILITARY EXPERIENCE', [
    box('military.branch', 12, 'Branch', ''), box('military.from', 12, 'From', '', { type: 'date' }), box('military.to', 12, 'To', '', { type: 'date' }),
    box('military.training', 6, 'What type of education training and work experience relevant to the job did you receive while in the military?', '', { type: 'textarea' })].join(' '))}
${fieldset('REFERENCES', `<p>Please provide two references (not relatives).</p> ${repeat('Reference', 'ADD REFERENCE', [1, 2].map((n) => [
    box(`reference${n}.name`, 6, 'Name', ''), box(`reference${n}.relationship`, 6, 'Relationship', ''), CLEAR, box(`reference${n}.phone`, 6, 'Phone Number', ''), box(`reference${n}.email`, 6, 'Email', '')].join(' ')))}`)}
${fieldset('AUTHORIZATION', `<p>The facts set forth in this application are true and complete to the best of my knowledge.</p> ${box('signature', 8, 'Signature (type name)', '', { required: 1 })} ${box('signatureDate', 4, 'Date', '', { type: 'date', required: 1 })} ${CLEAR}`)}
</div></div>`;

const REPEATGROUP = `
for (const group of document.querySelectorAll('.repeatgroup')) {
  const rows = [...group.querySelectorAll('.repeatobj')], add = group.querySelector('.addanother');
  rows.slice(1).forEach((r) => { r.style.display = 'none'; add.style.display = ''; });
  add.addEventListener('click', () => {
    const next = rows.find((r) => r.style.display === 'none'); if (next) next.style.display = '';
    add.style.display = rows.some((r) => r.style.display === 'none') ? '' : 'none';
  });
}`;

const openRows = async (page) => {
  for (const text of ['ADD SCHOOL', 'ADD EMPLOYER']) await page.evaluate((t) => [...document.querySelectorAll('.addanother')].find((b) => b.textContent === t).click(), text);
};
const second = (key) => /^(school|job)2\./.test(key);
const make = (name, rowsOpened) => ({
  name,
  url: 'https://haldengrid.applicantstack.com/x/apply/a2qq17rkg',
  page: () => applyPage({ title: 'Data Analyst', names, body, script: REPEATGROUP, head: '<style>fieldset{border:1px groove #ddd;padding:1em 1.4em;margin:0 0 1.5em}.form-group{box-sizing:border-box;float:left;padding:0 8px 10px}.col-md-12{width:100%}.col-md-8{width:66%}.col-md-6{width:50%}.col-md-4{width:33.3%}.control-label{display:block;font-weight:700}</style>' }),
  // Rows that are still closed don't have to be filled; what is in them must not be wrong.
  expect: { ...COMMON, ...(rowsOpened ? expect : Object.fromEntries(Object.entries(expect).map(([k, want]) => [k, second(k) ? (v) => v === '' || v === want || (typeof want === 'function' && want(v)) : want]))) },
  ...(rowsOpened && { before: (tab) => openRows(tab.page) }),
  async human(page) {
    await fillCommon(page);
    if (rowsOpened) await openRows(page);
    for (const { key, id, type, options, answer } of person) {
      const value = TYPED[key] ?? (answer instanceof RegExp ? '110000' : answer);
      if (!value || (!rowsOpened && second(key))) continue;
      if (options) await page.click(`#${id}_${options.indexOf(value) + 1}`);
      else if (type === 'date') { const [y, m, d] = value.split('-'); await page.click(`#${id}`, { offset: { x: 12, y: 10 } }); await page.keyboard.type(`${m}${d}${y}`); } else await page.type(`#${id}`, value);
    }
  },
});

export default [
  make('ApplicantStack — "Application for Employment", as it opens', false),
  make('ApplicantStack — "Application for Employment", second school and employer opened', true),
];
