/**
 * Taleo Business Edition as a second employer sets it up (labels, names, codes
 * and options follow a real page). Traps:
 *  - "Language(s) Spoken" is a panel of boxes behind a button. The box on the
 *    page only repeats the result, and a click on a row is toggled by script
 *    while the browser's own toggle is cancelled, so clicking the small box
 *    itself changes nothing: the row's text has to be clicked;
 *  - "Highest Education Level" is followed by "Other Highest Education Level",
 *    and the empty choice of "Source" reads "--None--";
 *  - "Earliest Possible Start Date" and "Date Received" want M/D/YY;
 *  - the last step asks for the applicant's own signature.
 */
import { page, text, select, area, day, dates, entries, enter } from './_tbe.mjs';

const R = { required: true };
const STATES = ['Alabama', 'Alaska', 'Arkansas', 'Kansas', 'New Mexico', 'Tennessee', 'Texas', 'Utah', 'Virginia', 'West Virginia', 'American Samoa', 'Virgin Islands', 'Alberta', 'Ontario', 'Sao Paolo'];
const url = (rid) => `https://phg.tbe.taleo.net/phg01/ats/careers/v2/applyRequisition?org=ACMEORG&cws=37&rid=${rid}`;

/** A list of boxes in a panel (main.js, "Fullscreen Forms"). */
const panel = (id, label, options) => `<div class="col-xs-12 col-sm-6 "> <div class="form-group oracletaleocwsv2-form-group-full oracletaleocwsv2-custom-input oracletaleocwsv2-multiselect"> <label for="${id}" class="form-label">${label} </label>
<div class="oracletaleocwsv2-popup oracletaleocwsv2-multiselect-popup"> <a href="#" class="oracletaleocwsv2-close-popup-trigger oracletaleocwsv2-revert-data oracletaleocwsv2-close-icon"><i class="fa fa-remove"></i></a> <div class="oracletaleocwsv2-popup-inner"> <div class="oracletaleocwsv2-top-content"> <h3>${label}</h3> <a class="oracletaleocwsv2-checkalltoggle oracletaleocwsv2-nonechecked" href=""><i class="fa"></i> <span>Check/Uncheck All</span></a> </div>
<div class="oracletaleocwsv2-popup-content"> <div class="oracletaleocwsv2-multiselect-content">${options.map(([v, t]) => ` <div class="oracletaleocwsv2-checkbox-wrapper"> <div class="checkbox "> <input type="checkbox" value="${v}" name="${id}" tabindex="0"> <label> ${t} </label> </div> </div>`).join('')} </div> </div>
<div class="oracletaleocwsv2-bottom-content oracletaleocwsv2-button-navigation"> <a class="btn btn-primary btn-lg oracletaleocwsv2-close-popup-trigger">Save</a> <button type="button" class="btn btn-link btn-lg oracletaleocwsv2-close-popup-trigger oracletaleocwsv2-revert-data">Cancel</button> </div> </div> </div>
<div class="input-group oracletaleocwsv2-popup-trigger oracletaleocwsv2-multiselect-trigger"> <input type="text" id="${id}" name="${id}_total" tabindex="-1" class="form-control oracletaleocwsv2-multiselect-input" placeholder="Select All That Apply..."> <span class="input-group-btn"> <button aria-label="${label}" tabindex="0" class="btn btn-default oracletaleocwsv2-popup-trigger oracletaleocwsv2-multiselect-trigger" type="button"><i class="fa fa-list-ul"></i></button> </span> </div> <div class="oracletaleocwsv2-error-text"></div> </div> </div>`;
const PANEL = `
const group = document.querySelector('.oracletaleocwsv2-multiselect'), popup = group.querySelector('.oracletaleocwsv2-popup'), shown = group.querySelector('.oracletaleocwsv2-multiselect-input');
const ticked = () => $$('input:checked', popup).map((b) => b.parentElement.textContent.trim()).join(', ');
$$('.oracletaleocwsv2-popup-trigger', group).forEach((t) => t.addEventListener('click', (e) => { e.preventDefault(); popup.style.display = 'block'; }));
const turn = (w, on) => { w.querySelector('input').checked = on; w.querySelector('.checkbox').classList.toggle('oracletaleocwsv2-checked', on); };
$$('.oracletaleocwsv2-checkbox-wrapper', popup).forEach((w) => w.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); turn(w, !w.querySelector('input').checked); }));
popup.querySelector('.oracletaleocwsv2-checkalltoggle').addEventListener('click', (e) => { e.preventDefault(); const all = $$('input', popup).every((b) => b.checked); $$('.oracletaleocwsv2-checkbox-wrapper', popup).forEach((w) => turn(w, !all)); });
$$('.oracletaleocwsv2-close-popup-trigger', popup).forEach((c) => c.addEventListener('click', (e) => { e.preventDefault(); if (!c.classList.contains('oracletaleocwsv2-revert-data')) shown.value = ticked(); popup.style.display = 'none'; }));`;

const NAMES = { firstName: 'firstName', lastName: 'lastName', phone: 'phone', address: 'address', address2: 'secondaryAddress', city: 'city', state: 'state', zip: 'zipCode', country: 'country', source: 'source', otherSource: 'CUSTOM_292', referredBy: 'referredBy', languagesShown: 'CUSTOM_1292_total', otherLanguages: 'CUSTOM_1293',
  education: 'CUSTOM_288', otherEducation: 'CUSTOM_1291', relocate: 'CUSTOM_1163', start: 'CUSTOM_1165', workStatus: 'legalStatus', previously: 'CUSTOM_1168', salary: 'CUSTOM_1173' };
const click = (p, css) => p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), css).then(() => p.click(css));

const information = {
  name: 'Taleo Business Edition — languages in a panel, highest education with an "other" box, earliest possible start date',
  url: url(958),
  page: page({ job: 'Data Manager', title: 'Your Information', body: `<style>.oracletaleocwsv2-popup { display: none; position: fixed; inset: 0; background: #fff; z-index: 9; padding: 20px }</style>
<h2 aria-level="2" role="heading" tabindex="0"> Personal Information </h2> <p tabindex="0"> </p> <div class="row">
${text('firstName', 'First name', { ...R, max: 30 })}${text('lastName', 'Last name', { ...R, max: 30 })}${text('phone', 'Phone #', { ...R, max: 30, below: 'Preferred Phone Number' })}${text('address', 'Street address')}${text('secondaryAddress', 'Street Address 2')}${text('city', 'City', { max: 30 })}
${select('state', 'State/Territory', STATES.map((s) => `${s}=${s}`), { none: '' })}${text('zipCode', 'ZIP/Postal code', { max: 10 })}${select('country', 'Country', ['189=Afghanistan', '192=American Samoa', '221=Canada', '298=Micronesia', '362=United Arab Emirates', '363=United Kingdom', '364=United States', '372=Zimbabwe', '4587=Open'])}</div>
<h2 aria-level="2" role="heading" tabindex="0"> How did you hear about us? </h2> <p tabindex="0"> </p> <div class="row">
<div class="col-xs-12 col-sm-6"> <div class="form-group oracletaleocwsv2-form-group-full"> <label class="oracletaleocwsv2-required form-label" for="source">Source</label> <select required="required" class="form-control" name="source" id="source"> ${['-1=--None--', '45=Devex', '2=Employee Referral', '49=Friend', '43=Glassdoor', '46=Idealist', '7=Indeed.com', '44=LinkedIn', '3=Monster', '5=Other (Please Specify)', '1=Acme Careers webpage'].map((o) => `<option value="${o.split('=')[0]}">${o.split('=')[1]}</option>`).join('')} </select> <div class="oracletaleocwsv2-error-text"></div> </div> </div>
${text('CUSTOM_292', 'Other (Specify Source)')}${text('referredBy', 'Referred By', { max: 50 })}</div>
<h2 aria-level="2" role="heading" tabindex="0"> Additional Information </h2> <p tabindex="0"> </p> <div class="row">
${panel('CUSTOM_1292', 'Language(s) Spoken', [[4566, 'English'], [4567, 'Spanish'], [4568, 'French'], [4569, 'Mandarin'], [4570, 'Portuguese'], [4571, 'Other']])}${area('CUSTOM_1293', 'Other Language(s)')}
${select('CUSTOM_288', 'Highest Education Level', ['479=High School Diploma / GED', '477=Associates Degree', "478=Bachelor's Degree", "480=Master's Degree", '4565=Doctor of Medicine', '482=PhD', '483=Trade or Technical School Diploma', '481=Other'], R)}${text('CUSTOM_1291', 'Other Highest Education Level')}
${select('CUSTOM_1163', 'Willing to Relocate?', ['833=Yes', '834=No'])}${day('CUSTOM_1165', 'Earliest Possible Start Date')}
${select('legalStatus', 'Work Authorization', ['441=I am authorized to work in this country for any employer', '442=I am authorized to work in this country for my present employer only', '443=I require sponsorship to work in this country', '444=My status to work in this country is unknown'], R)}
${select('CUSTOM_1168', 'Previously Employee at Acme?', ['838=Yes', '839=No'])}${text('CUSTOM_1173', 'Salary Range Expectation')}</div>`,
  script: `${PANEL}
const NAMES = ${JSON.stringify(NAMES)}, box = (n) => $$('#step-02 [name="' + n + '"]')[0];
window.__answers = () => ({ ...Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, textOf(box(n))])), languages: ticked(), panel: popup.style.display === 'block' ? 'left open' : 'closed' });` }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', phone: /512.?555.?0143/, address: /^1200 Barton Springs Rd(,? Apt 4B)?$/, address2: /^(Apt 4B)?$/, city: 'Austin', state: 'Texas', zip: '78704', country: 'United States', source: 'LinkedIn',
    languages: 'English, Spanish', languagesShown: 'English, Spanish', education: "Master's Degree", relocate: 'No', start: /^0?3\/15\/(20)?27$/, workStatus: 'I am authorized to work in this country for any employer', previously: /^(No)?$/, salary: /^\$?110,?000/, panel: 'closed' },
  blank: ['otherSource', 'referredBy', 'otherLanguages', 'otherEducation'],
  human: async (p) => {
    await enter(p, { firstName: 'Jordan', lastName: 'Testwell', phone: '512-555-0143', address: '1200 Barton Springs Rd', secondaryAddress: 'Apt 4B', city: 'Austin', state: 'Texas', zipCode: '78704', country: 'United States', source: 'LinkedIn' });
    await click(p, 'button.oracletaleocwsv2-multiselect-trigger');
    for (const n of [1, 2]) await click(p, `.oracletaleocwsv2-checkbox-wrapper:nth-child(${n}) label`);
    await click(p, '.oracletaleocwsv2-popup .btn-primary');
    await enter(p, { CUSTOM_288: "Master's Degree", CUSTOM_1163: 'No', CUSTOM_1165: '3/15/27', legalStatus: 'I am authorized to work in this country for any employer', CUSTOM_1168: 'No', CUSTOM_1173: '110000' });
  },
};

const SCHOOL = { start: 'EDUCATION_dateFrom', end: 'EDUCATION_dateTo', degree: 'EDUCATION_degreeAchieved', received: 'EDUCATION_CUSTOM_1160', school: 'EDUCATION_schoolName', schoolCity: 'EDUCATION_city', schoolState: 'EDUCATION_state', field: 'EDUCATION_fieldOfStudy' };
const school = {
  name: 'Taleo Business Edition — education entry with "Date Received" beside "Date From" and "Date To"',
  url: url(959),
  page: page({ job: 'Data Manager', title: 'Work and Education History', body: entries('education', 'EDUCATION', { heading: 'Education History', intro: ' ', group: 'Education History', add: 'Add Education', fields: [
    dates('EDUCATION_dateFrom', 'dateFrom', 'Date From'), dates('EDUCATION_dateTo', 'dateTo', 'Date To', { present: true }), text('EDUCATION_degreeAchieved', 'Degree Achieved', R), day('EDUCATION_CUSTOM_1160', 'Date Received'),
    text('EDUCATION_schoolName', 'School Name', R), text('EDUCATION_city', 'City'), select('EDUCATION_state', 'State/Territory', STATES.map((s, i) => `${747 + i}=${s}`)), text('EDUCATION_fieldOfStudy', 'Field of study')] }),
  script: `const SCHOOL = ${JSON.stringify(SCHOOL)}; window.__answers = () => ({ ...Object.fromEntries([0, 1].flatMap((i) => Object.entries(SCHOOL).map(([k, n]) => [(i ? 'second.' : '') + k, saved.education[i]?.[n] ?? '']))), schools: saved.education.length });` }),
  expect: { start: '8/2016', end: '5/2018', degree: /Master/, received: /^(0?5\/\d{1,2}\/(20)?18)?$/, school: 'University of Texas at Austin', schoolCity: /^(Austin.*)?$/, schoolState: /^(Texas)?$/, field: 'Statistics',
    'second.start': '8/2012', 'second.end': '5/2016', 'second.degree': /Bachelor/, 'second.received': /^(0?5\/\d{1,2}\/(20)?16)?$/, 'second.school': 'Texas State University', 'second.schoolCity': /^(San Marcos.*)?$/, 'second.schoolState': /^(Texas)?$/, 'second.field': 'Mathematics', schools: 2 },
  human: async (p) => {
    for (const [from, to, degree, name, city, field] of [['2016', '2018', 'Master of Science', 'University of Texas at Austin', 'Austin', 'Statistics'], ['2012', '2016', 'Bachelor of Science', 'Texas State University', 'San Marcos', 'Mathematics']]) {
      const n = await p.evaluate(() => saved.education.length);
      await click(p, '.oracletaleocwsv2-add-education-trigger');
      await enter(p, { dateFrom_month: 'August', dateFrom_year: from, dateTo_month: 'May', dateTo_year: to, EDUCATION_degreeAchieved: degree, EDUCATION_schoolName: name, EDUCATION_city: city, EDUCATION_state: 'Texas', EDUCATION_fieldOfStudy: field }, '.oracletaleocwsv2-education-template');
      await click(p, '.oracletaleocwsv2-education-template .oracletaleocwsv2-save-edit-trigger');
      await p.waitForFunction((was) => saved.education.length > was, {}, n);
    }
  },
};

const signature = {
  name: 'Taleo Business Edition — the signature on the last step is the applicant’s',
  url: url(960),
  page: page({ job: 'Data Manager', title: 'Review and Submit', body: `<h2 aria-level="2" role="heading" tabindex="0"> Candidate Sign Off </h2> <p tabindex="0">I certify that all of the information in this application is true and correct as of this date.</p> <div class="row">
<div class="col-xs-12 col-sm-6"> <div class="form-group oracletaleocwsv2-form-group-full"> <label class="form-label" id="candESignature" for="candESignature">Candidate eSignature</label> <input type="text" aria-label="candESignature" class="form-control errorEnabledField" name="candESignature" id="candESignature" tabindex="0"> <div class="oracletaleocwsv2-error-text"></div> </div> </div>
${day('candEsignatureDate', 'Candidate eSignature Date')}</div>`, script: `window.__answers = () => Object.fromEntries(['candESignature', 'candEsignatureDate'].map((n) => [n, $$('[name="' + n + '"]')[0].value]));` }),
  blank: ['candESignature', 'candEsignatureDate'],
  human: async () => {}, // nothing to fill in for anyone but the applicant
};

export default [information, school, signature];
