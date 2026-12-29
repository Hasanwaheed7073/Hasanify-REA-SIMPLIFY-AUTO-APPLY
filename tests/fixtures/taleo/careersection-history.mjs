/**
 * Taleo Enterprise — "Education and Experience" as another customer set it up:
 * every date is a little group of its own (legend "Start Date") whose two lists
 * are only called "Month" and "Year"; required marks are hidden words inside
 * the label; the page has one education and two work blocks (the applicant
 * pressed Add once) and a licence block that asks for the ISSUING organisation.
 */
import { page, list, enter } from './_careersection.mjs';

const P = 'editTemplateMultipart-editForm-content-ftf-gp-j_id_id9pc9-page_0-';
const must = '<span class="hidden-audible">.&nbsp;Required</span>';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => `${i}=${m}`), YEARS = Array.from({ length: 50 }, (_, i) => `${2027 - i}=${2027 - i}`);
const row = (id, label, control) => `<div class="editable-field"><label for="${id}">${label}</label>${control}</div>`;
const text = (id, label, max = 110) => row(id, label, `<input type="text" class="input-text" maxlength="${max}" id="${id}" name="${id}" value="">`);
const choose = (id, label, options) => row(id, label, list(id, options, { first: '<option value="-1">Not Specified</option>' }));
const date = (id, label) => `<fieldset class="no-border"><legend>${label}</legend>${row(`${id}.month`, 'Month', list(`${id}.month`, MONTHS, { first: '<option value="-1">Month</option>' }))}${row(`${id}.year`, 'Year', list(`${id}.year`, YEARS, { first: '<option value="-1">Year</option>' }))}</fieldset>`;
const job = (i) => `${P}we-wei-${i}-frm-dv_cs_experience_`, now = (i) => `${P}we-wei-${i}-frm:dv_cs_experience_CurrentEmployer`, edu = `${P}csef-efi-0-frm-dv_cs_education_`, lic = `${P}clf-lci-0-frm-dv_cs_certification_`;

const work = (i) => `<fieldset id="${P}we-wei-${i}-frm"><legend>Work Experience ${i + 1}</legend><div class="editable-field"><input type="checkbox" class="input-checkbox" id="${now(i)}" name="${now(i)}"><label for="${now(i)}">Current Job</label></div>
${text(`${job(i)}Employer`, `Employer${must}`)}${text(`${job(i)}JobTitle`, `Job Title${must}`)}${date(`${job(i)}BeginDate`, `Start Date${must}`)}${date(`${job(i)}EndDate`, 'End Date')}<a href="#" role="button" onclick="return false">Remove Work Experience</a></fieldset>`;
const read = (i) => `employer${i + 1}: val('${job(i)}Employer'), title${i + 1}: val('${job(i)}JobTitle'), current${i + 1}: val('${now(i)}'), start${i + 1}: val('${job(i)}BeginDate.month') + ' ' + val('${job(i)}BeginDate.year'), end${i + 1}: val('${job(i)}EndDate.month') + ' ' + val('${job(i)}EndDate.year')`;

const values = { [`${edu}Institution`]: 'University of Texas at Austin', [`${edu}Program`]: 'Statistics', [`${edu}StudyLevel`]: "Master's Degree", [`${edu}LevelCompleted`]: 'Yes', [`${job(0)}Employer`]: 'Northwind Analytics', [`${job(0)}JobTitle`]: 'Senior Data Analyst', [`${job(0)}BeginDate.month`]: 'Mar', [`${job(0)}BeginDate.year`]: '2021',
  [`${job(1)}Employer`]: 'Contoso Retail', [`${job(1)}JobTitle`]: 'Data Analyst', [`${job(1)}BeginDate.month`]: 'Jun', [`${job(1)}BeginDate.year`]: '2018', [`${job(1)}EndDate.month`]: 'Feb', [`${job(1)}EndDate.year`]: '2021', [`${lic}Name`]: 'AWS Certified Data Analytics' };

export default {
  name: 'Taleo Enterprise — education and experience with "Month" / "Year" labels',
  url: 'https://acme.taleo.net/careersection/2/jobapply.ftl?job=2600124&lang=en',
  page: page({ step: 'Work Experience', job: 'Fleet Data Analyst', body: `<h2 class="subtitle">Education and Experience</h2>
<h3>Education Summary</h3><fieldset id="${P}csef-efi-0-frm"><legend>Education 1</legend>${text(`${edu}Institution`, `Name of Educational Institution${must}`)}${text(`${edu}Program`, `Area of Study Limit answer to 50 characters${must}`, 50)}
${choose(`${edu}StudyLevel`, `Education Level${must}`, ['1=High School Diploma/GED', "2=Associate's Degree/College Diploma", "3=Bachelor's Degree", "4=Master's Degree", '5=Doctorate'])}${choose(`${edu}LevelCompleted`, 'Education Level Completed?', ['1=Yes', '2=No'])}<a href="#" role="button" onclick="return false">Remove Education</a></fieldset>
<h3>Work Experience Summary</h3>${work(0)}${work(1)}
<h3>Licensure/Certification Summary</h3><fieldset id="${P}clf-lci-0-frm"><legend>Licensure/Certification 1</legend>${text(`${lic}Name`, 'Licensure/Certification')}${text(`${lic}Number`, 'Number/ID')}${text(`${lic}Issuer`, 'Issuing Organization')}</fieldset>`,
  answers: `{ school: val('${edu}Institution'), area: val('${edu}Program'), level: val('${edu}StudyLevel'), completed: val('${edu}LevelCompleted'), ${read(0)}, ${read(1)}, licence: val('${lic}Name'), licenceNumber: val('${lic}Number'), licenceIssuer: val('${lic}Issuer') }` }),
  expect: { school: 'University of Texas at Austin', area: 'Statistics', level: "Master's Degree", completed: /^(Yes)?$/, employer1: 'Northwind Analytics', title1: 'Senior Data Analyst', current1: 'yes', start1: 'Mar 2021', end1: '', employer2: 'Contoso Retail', title2: 'Data Analyst', current2: '', start2: 'Jun 2018', end2: 'Feb 2021',
    licence: /^(AWS Certified Data Analytics)?$/, licenceIssuer: /^(AWS|Amazon.*)?$/ },
  blank: ['licenceNumber'],
  human: async (p) => { await enter(p, values); await p.click(`[id="${now(0)}"]`); },
};
