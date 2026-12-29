import { retype, readAs } from '../hirebridge/_webforms.mjs';
import { AGENCY, JOB, MONTHS, URL, US, application, area, checks, choose, list, radios, scrollTo, text, tick } from './_application.mjs';

/**
 * NEOGOV, step "Info": who the applicant is, a few facts, and what kind of job he wants. The lists are the only way to
 * give the state and the highest level of education, both required. The three boxes of the social security number and
 * the day of birth are off by default; agencies can switch them on.
 */
const EDUCATION = ['High School Diploma or Equivalent', 'Some College', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'];
const body = `<form><div class="box-container"><div class="page-header"><h2>General Information</h2></div>
<div class="box"><h3>Contact Information</h3><div class="row-fluid">${text('firstName', 'First Name', { required: true })}${text('middleName', 'Middle Name')}${text('lastName', 'Last Name', { required: true })}${text('formerLastName', 'Former Last Name')}${text('preferredFirstName', 'Preferred First Name')}</div>
<div class="row-fluid">${list('countryID', 'Country', ['United States', 'Canada', 'Mexico'], { required: true, on: 'United States', caption: 'Select Country' })}${text('address1', 'Address 1', { required: true })}${text('address2', 'Address 2')}${text('city', 'City', { required: true })}${list('stateID', 'State', US, { required: true, caption: 'Select State' })}${text('zip', 'Zip Code', { required: true, max: 10 })}</div>
<div class="row-fluid">${text('homePhone', 'Primary Phone', { max: 25 })}${text('homePhoneExt', 'Ext.', { max: 6 })}${text('alternatePhone', 'Alternate Phone', { max: 25 })}${text('alternatePhoneExt', 'Ext.', { max: 6 })}${text('email', 'Email Address', { required: true })}</div>
${radios('notificationType', 'Notification Preference', ['Email', 'Paper'])}</div>
<div class="box"><h3>Personal Information</h3>${radios('driverLicense', "Do you possess a valid driver's license?", ['Yes', 'No'])}
${radios('legalWork', 'Can you, after employment, submit proof of your legal right to work in the United States?', ['Yes', 'No'], { required: true })}
<div class="row-fluid">${list('highestEducationLevelID', 'What is your highest level of education?', EDUCATION, { required: true })}</div>
<fieldset><legend>Month and Day of Birth</legend><div class="row-fluid">${list('birthMonth', 'Month', MONTHS)}${list('birthDay', 'Day', Array.from({ length: 31 }, (_, i) => String(i + 1)))}</div></fieldset>
<fieldset><legend>Social Security Number</legend><div class="ssn-container">${[1, 2, 3].map((n) => `<label class="ssn-screenreader-label" for="ssn${n}">Social Security Number part ${n}</label><input type="text" id="ssn${n}" class="ssn-input${n}" maxlength="${[3, 2, 4][n - 1]}" autocomplete="off" data-bind="value: ssn${n}, valueUpdate: 'afterkeydown'">${n < 3 ? '<span class="ssn-dash">-</span>' : ''}`).join('')}</div></fieldset></div>
<div class="box box-last"><h3>Preferences</h3><fieldset><legend>What is the lowest salary you will accept?</legend><div class="row-fluid">${text('salaryMinYr', 'Per Year', { max: 12 })}${text('salaryMinHr', 'Per Hour', { max: 8 })}</div></fieldset>
${radios('relocate', 'Are you willing to relocate?', ['Yes', 'No', 'Maybe', 'No Response'])}${area('relocateComments', 'Relocation Comments')}
${checks('shiftType', 'What shifts will you work?', ['Day', 'Evening', 'Night', 'Rotating', 'Weekends', 'On Call'])}${area('objective', 'What is your objective?')}</div>
<div class="form-actions"><button type="submit" class="btn btn-large btn-primary btn-app-primary">Next</button></div></div></form>`;

const oneOf = (...ok) => (v) => ok.includes(v);
const page = () => application('general-info', body);
const expect = {
  firstName: 'Jordan', middleName: oneOf('Lee', 'L', ''), lastName: 'Testwell', preferredFirstName: 'Jo', countryID: 'United States', address1: /^1200 Barton Springs Rd/, address2: 'Apt 4B',
  city: 'Austin', stateID: 'Texas', zip: '78704', homePhone: /512.*555.*0143/, email: 'jordan.testwell@example.com', legalWork: 'Yes', highestEducationLevelID: "Master's Degree", salaryMinYr: /^110,?000/, relocate: 'No',
  notificationType: oneOf('', 'Email'), alternatePhone: oneOf('', '5125550143', '(512) 555-0143'), salaryMinHr: /^(?:5[23](?:\.\d+)?)?$/, // 110,000 a year
};
const blank = ['formerLastName', 'homePhoneExt', 'alternatePhoneExt', 'driverLicense', 'birthMonth', 'birthDay', 'ssn1', 'ssn2', 'ssn3', 'relocateComments', 'shiftType', 'objective'];
async function person(page) {
  for (const [key, words] of Object.entries({ firstName: 'Jordan', lastName: 'Testwell', preferredFirstName: 'Jo', address1: '1200 Barton Springs Rd', address2: 'Apt 4B', city: 'Austin', zip: '78704', homePhone: '5125550143', email: 'jordan.testwell@example.com', salaryMinYr: '110000' })) await page.type(`#${key}`, words);
  await choose(page, 'stateID', 'Texas');
  await tick(page, 'legalWork', 'Yes');
  await choose(page, 'highestEducationLevelID', "Master's Degree");
  await tick(page, 'relocate', 'No');
}

export default [
  {
    name: 'NEOGOV — general information, lists drawn by the page', url: URL, page, expect, blank, human: person,
    steps: (tab, { problems }) => readAs(tab, problems, { title: JOB, company: AGENCY, ats: 'NEOGOV' }),
  },
  {
    name: 'NEOGOV — general information, the applicant corrects it', url: URL, page,
    expect: { firstName: 'Jordan', city: 'Round Rock', homePhone: '', stateID: 'Oklahoma', legalWork: 'Yes', relocate: 'Maybe', salaryMinYr: '95000' }, blank,
    async change(page) {
      await retype(page, '#city', 'Round Rock');
      await retype(page, '#homePhone', '');
      await choose(page, 'stateID', 'Oklahoma');
      await tick(page, 'relocate', 'Maybe');
      await retype(page, '#salaryMinYr', '95000');
    },
    async human(page) { await person(page); await this.change(page); },
    async steps(tab) {
      await this.change(tab.page);
      await tab.settle();
      await tab.fill();
      await scrollTo(tab.page, 0); // and once more with the boxes he changed in view
      await tab.settle();
      await tab.fill();
    },
  },
  {
    name: 'NEOGOV — general information, filled after the applicant scrolled down', url: URL, page, blank: ['ssn1', 'ssn2', 'ssn3'],
    // Only what stands above the part in view, and no list.
    expect: { firstName: 'Jordan', lastName: 'Testwell', address1: /^1200 Barton Springs Rd/, city: 'Austin', zip: '78704', homePhone: /512.*555.*0143/, email: 'jordan.testwell@example.com' },
    before: (tab) => scrollTo(tab.page, 9999), human: person,
  },
];
