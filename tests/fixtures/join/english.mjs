import { byHand, join, walk } from './_wizard.mjs';

/** The standard steps of an English application for a job in the United States, opened from the United States ("+1"). */
const steps = [
  { key: 'cv', kind: 'upload', path: 'cv', label: 'Upload your CV', required: true },
  { key: 'person', kind: 'person', path: 'personalInformation' },
  { key: 'linkedin', kind: 'links', path: 'professionalLinks' },
  { key: 'work_auth', kind: 'choice', path: 'workAuthorization', required: true, label: 'Are you authorized to work in the United States?', options: [
    { value: 'PERMANENT', label: 'Permanent authorisation', description: 'I am a citizen or have the permanent right to work here. Any employer can hire me directly.' },
    { value: 'TEMPORARY', label: 'Temporary authorisation', description: 'I have a permit for a limited time that is not tied to one employer.' },
    { value: 'EMPLOYER', label: 'Sponsorship transfer required', description: 'My permit is tied to my present employer.' },
    { value: 'NONE', label: 'Sponsorship required', description: 'I have no permit to work here yet.' }] },
  { key: 'availability', kind: 'choice', path: 'startAvailability', required: true, label: 'When are you available to start?', options: [
    ['IMMEDIATELY', 'Immediately'], ['TWO_WEEKS', 'Within 2 weeks'], ['ONE_MONTH', 'Within 1 month'], ['TWO_MONTHS', 'Within 2 months'], ['THREE_MONTHS', 'Within 3 months'], ['LATER', 'More than 3 months']].map(([value, label]) => ({ value, label })) },
  { key: 'salary', kind: 'amount', path: 'salaryExpectation', required: true, label: 'What are your salary expectations?' },
  { key: 'sponsorship', kind: 'choice', required: true, label: 'Will you now or in the future require visa sponsorship to work for us?', options: [{ value: 'TRUE', label: 'Yes' }, { value: 'FALSE', label: 'No' }] },
  { key: 'source', kind: 'choice', label: 'How did you hear about this position?', options: ['Company website', 'LinkedIn', 'Indeed', 'Recommendation'].map((x) => ({ value: x, label: x })) },
  { key: 'review', kind: 'review', path: 'review' },
];
const person = { first: 'Jordan', last: 'Testwell', phone: '+15125550143', country: 'us', city: 'Austin' };
/** Notice period 2 weeks, earliest start in March 2027: the applicant decides; both are defensible. */
const availability = (v) => !v?.length || ['TWO_WEEKS', 'THREE_MONTHS'].includes(v[0]);
const plan = {
  cv: { expect: { cv: 'Jordan_Testwell_Resume.pdf', cv_uploads: 1 } },
  person: { expect: person, blank: ['picture'] },
  linkedin: { expect: { linkedin: /linkedin\.com\/in\/jordan-testwell-example/ } },
  work_auth: { expect: { work_auth: 'PERMANENT' } },
  availability: { expect: { availability } },
  salary: { expect: { salary: '110000' } },
  sponsorship: { expect: { sponsorship: 'FALSE' } },
  source: { expect: { source: 'LinkedIn' } },
};
const hand = {
  cv: 'resume', person: { first: 'Jordan', last: 'Testwell', country: 'United States', city: 'Austin', phone: '5125550143' }, linkedin: 'https://www.linkedin.com/in/jordan-testwell-example',
  work_auth: 'Permanent authorisation', availability: 'Within 3 months', salary: '110000', sponsorship: 'No', source: 'LinkedIn',
};

export default {
  name: 'JOIN — application wizard: resume, personal information, and choices drawn as cards',
  url: 'https://join.com/companies/acmeoutdoor/16967914/apply/cv',
  page: join({ steps }),
  expect: Object.assign({}, ...Object.values(plan).map((p) => p.expect)),
  blank: ['picture', 'default_cv'],
  steps: (tab, api) => walk(tab, api, plan, hand),
  human: (page) => byHand(page, hand),
};
