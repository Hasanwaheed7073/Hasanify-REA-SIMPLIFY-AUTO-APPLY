import { listed, select, write } from '../jobylon/_tools.mjs';
import { date, fieldset, list, page, radios, text } from './_form.mjs';

const url = (step) => `https://www.jobs.nhs.uk/candidate/application/5a1c/${step}`;
const fill = async (p, answers) => { for (const [k, v] of Object.entries(answers)) await write(p, `[id="${k}"]`, v); };
const NOT_SAID = 'Prefer not to say';

export const START = page('When you can start', `${date('start-date', 'When can you start?', { hint: 'For example, 27 3 2027' })}${list('notice', 'What is your notice period?', ['1 week', '2 weeks', '1 month', '2 months', '3 months'])}`);
export const START_ME = { 'start-date': /^15\/0?3\/2027$/, notice: '2 weeks' };
export const startByHand = async (p) => { await fill(p, { 'start-date-day': '15', 'start-date-month': '3', 'start-date-year': '2027' }); await select(p, '#notice', '2 weeks'); };
export const startUrl = url('availability');

export default [{
  name: 'NHS Jobs — name, British address boxes, a phone number with its country code',
  url: url('personal-details'),
  page: page('Your details', `${text('title', 'Title (optional)', { width: 4 })}${text('first-name', 'First name', { auto: 'given-name' })}${text('middle-names', 'Middle names (optional)', { auto: 'additional-name' })}${text('last-name', 'Last name', { auto: 'family-name' })}${text('email', 'Email address', { type: 'email', auto: 'email' })}
${text('phone-number', 'Phone number', { type: 'tel', auto: 'tel', hint: 'For international numbers include the country code' })}
${fieldset('What is your address?', `${text('address-line-1', 'Address line 1', { auto: 'address-line1' })}${text('address-line-2', 'Address line 2 (optional)', { auto: 'address-line2' })}${text('address-town', 'Town or city', { auto: 'address-level2' })}${text('address-county', 'County (optional)')}${text('address-postcode', 'Postcode', { auto: 'postal-code', width: 10 })}`)}`),
  expect: { 'first-name': 'Jordan', 'middle-names': 'Lee', 'last-name': 'Testwell', email: 'jordan.testwell@example.com', 'phone-number': /^(?:\+|00)1\D*512\D*555\D*0143$/, 'address-line-1': /1200 Barton Springs/, 'address-line-2': (v) => ['', 'Apt 4B'].includes(v ?? ''), 'address-town': 'Austin', 'address-county': (v) => ['', 'Texas', 'Travis County'].includes(v ?? ''), 'address-postcode': '78704' }, blank: ['title'],
  human: (p) => fill(p, { 'first-name': 'Jordan', 'middle-names': 'Lee', 'last-name': 'Testwell', email: 'jordan.testwell@example.com', 'phone-number': '+1 512 555 0143', 'address-line-1': '1200 Barton Springs Rd', 'address-line-2': 'Apt 4B', 'address-town': 'Austin', 'address-postcode': '78704' }),
}, {
  name: 'NHS Jobs — a start date in three boxes, day first',
  url: startUrl, page: START, expect: START_ME, human: startByHand,
}, {
  name: 'NHS Jobs — the date of birth in three boxes and the National Insurance number stay empty',
  url: url('identity'),
  page: page('About you', `${date('date-of-birth', 'What is your date of birth?', { hint: 'For example, 31 3 1980', auto: 'bday' })}${text('national-insurance-number', 'National Insurance number', { width: 10, hint: 'It’s on your National Insurance card, benefit letter, payslip or P60 – for example, ‘QQ 12 34 56 C’' })}${text('email', 'Email address', { type: 'email', auto: 'email' })}`),
  expect: { email: 'jordan.testwell@example.com' }, blank: ['date-of-birth', 'national-insurance-number'], human: (p) => fill(p, { email: 'jordan.testwell@example.com' }),
}, {
  name: 'NHS Jobs — the current job: month and year boxes, and the notice period that appears after "Yes"',
  url: url('employment'),
  page: page('Your current or most recent job', `${text('job-title', 'Job title')}${text('employer-name', 'Employer name')}${date('job-start', 'When did you start?', { hint: 'For example, 3 2019', parts: ['Month', 'Year'] })}${radios('current-job', 'Is this your current job?', [['Yes', text('notice-period', 'What is your notice period?', { width: 10 })], 'No'])}`),
  expect: { 'job-title': 'Senior Data Analyst', 'employer-name': 'Northwind Analytics', 'job-start': /^0?3\/2021$/, 'current-job': 'Yes', 'notice-period': '2 weeks' },
  async human(p) { await fill(p, { 'job-title': 'Senior Data Analyst', 'employer-name': 'Northwind Analytics', 'job-start-month': '3', 'job-start-year': '2021' }); await p.click('#current-job'); await fill(p, { 'notice-period': '2 weeks' }); },
}, {
  name: 'NHS Jobs — right to work, visa and professional registration are left and listed',
  url: url('eligibility'),
  page: page('Right to work', `${radios('right-to-work', 'Do you have the right to work in the UK?', ['Yes', 'No'], { hint: 'You can find out more on GOV.UK' })}${radios('visa', 'Do you need a visa or certificate of sponsorship to work in the UK?', ['Yes', 'No'])}${radios('registration', 'Do you have current UK professional registration?', ['Yes', 'No', 'Not required for this role'])}${text('email', 'Email address', { type: 'email', auto: 'email' })}`),
  expect: { email: 'jordan.testwell@example.com' }, blank: ['right-to-work', 'visa', 'registration'], human: (p) => fill(p, { email: 'jordan.testwell@example.com' }),
  steps: (tab, { problems }) => listed(tab, problems, { open: [/right to work/i, /visa/i, /professional registration/i] }),
}, {
  // "Is the gender you identify with the same as your sex registered at birth?": Yes for somebody who is not transgender.
  name: 'NHS Jobs — the standard equality questions of the British public service',
  url: url('equality'),
  page: page('Equality information', `${radios('sex', 'What is your sex?', ['Female', 'Male', NOT_SAID])}${radios('gender-identity', 'Is the gender you identify with the same as your sex registered at birth?', ['Yes', ['No', text('gender-description', 'What is your gender identity? (optional)')], NOT_SAID])}
${radios('sexual-orientation', 'Which of the following best describes your sexual orientation?', ['Heterosexual or straight', 'Gay or lesbian', 'Bisexual', ['Other', text('orientation-description', 'How would you describe your sexual orientation? (optional)')], NOT_SAID], { or: true })}
${radios('ethnicity', 'What is your ethnic group?', ['White', 'Mixed or multiple ethnic groups', 'Asian or Asian British', 'Black, African, Caribbean or Black British', 'Other ethnic group', NOT_SAID], { or: true })}
${radios('religion', 'What is your religion?', ['No religion', 'Christian', 'Buddhist', 'Hindu', 'Jewish', 'Muslim', 'Sikh', 'Any other religion', NOT_SAID], { or: true })}
${radios('marital-status', 'What is your legal marital or registered civil partnership status?', ['Never married and never registered in a civil partnership', 'Married', 'In a registered civil partnership', 'Divorced', 'Widowed', NOT_SAID], { or: true })}
${radios('disability', 'Do you have any physical or mental health conditions or illness lasting or expected to last 12 months or more?', ['Yes', 'No', NOT_SAID], { or: true })}`),
  expect: { sex: 'Female', 'gender-identity': 'Yes', 'sexual-orientation': 'Heterosexual or straight', ethnicity: 'Asian or Asian British', disability: (v) => ['', 'No'].includes(v ?? '') }, blank: ['religion', 'marital-status', 'gender-description', 'orientation-description'],
  async human(p) { for (const id of ['sex', 'gender-identity', 'sexual-orientation', 'ethnicity-3', 'disability-2']) await p.click(`#${id}`); },
}];
