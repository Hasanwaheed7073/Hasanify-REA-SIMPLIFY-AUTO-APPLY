import { htmlPage } from '../../harness/pages.mjs';

const YES_NO = (id, question) => `<p><label for="${id}">${question}</label><select id="${id}" name="${id}"><option value="">Please select</option><option>Yes</option><option>No</option></select></p>`;
const box = (id, label, type = 'text') => `<p><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}"></p>`;
const page = (body) => htmlPage(`<h1>Data Analyst</h1><form>${body}<button type="submit">Submit application</button></form>`);

const NURSE = {
  personal: { firstName: 'Amara', lastName: 'Exampleton', email: 'amara@example.com', phone: '+44 (0)7700 900123', phoneCountryCode: '', address: { line1: '14 Sample Road', line2: '', city: 'London', state: '', postalCode: 'N1 9AA', country: 'United Kingdom' } },
  workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'British citizen', citizenship: 'British', countries: [] },
};

const OLD_FIRST = { experience: [
  { company: 'Contoso Retail', title: 'Data Analyst', location: 'Dallas, TX', startDate: '2018-06', endDate: '2021-02', current: false, description: '' },
  { company: 'Northwind Analytics', title: 'Senior Data Analyst', location: 'Austin, TX', startDate: '2021-03', endDate: '', current: true, description: '' },
] };
const filled = (html, values) => Object.entries(values).reduce((t, [k, v]) => t.replace(new RegExp(`(name="${k}\\w+" )`), `$1value="${v}" `), html);
const JOB_BLOCK = (n, values) => filled(`<fieldset><legend>Job</legend>${box(`company${n}`, 'Company')}${box(`title${n}`, 'Job title')}${box(`from${n}`, 'Start date (MM/YYYY)')}${box(`to${n}`, 'End date (MM/YYYY)')}</fieldset>`, values);

const RADIOS = (name, question, options) => `<fieldset><legend>${question}</legend>${options.map((o) => `<label><input type="radio" name="${name}" value="${o}"> ${o}</label>`).join(' ')}</fieldset>`;
const COMMON = page(box('first', 'First name') + YES_NO('office', 'This role is based in our Austin office. Are you able to work on site three days a week?') + RADIOS('travel', 'Are you willing to travel up to 25% of the time?', ['Yes', 'No'])
  + YES_NO('weekends', 'Are you able to work weekends and holidays?') + YES_NO('licence', 'Do you have a valid driver’s license?') + RADIOS('crime', 'Have you ever been convicted of a felony?', ['Yes', 'No'])
  + YES_NO('fired', 'Have you ever been terminated or asked to resign from a job?') + YES_NO('drugs', 'Are you willing to take a drug test?') + `<label><input type="checkbox" name="nights" id="nights"> I can work night shifts</label>`);

/** People who aren't the usual test applicant, on forms that don't say much about themselves. */
export default [
  {
    name: 'Generic — a phone number typed with its country code',
    url: 'https://careers.acme.example/apply/51', profile: NURSE,
    page: page(box('first', 'First name') + box('last', 'Last name') + box('phone', 'Phone', 'tel')),
    expect: { first: 'Amara', last: 'Exampleton', phone: '+447700900123' },
  },
  {
    name: 'Generic — a phone number from another country than the address',
    url: 'https://careers.acme.example/apply/54', profile: { ...NURSE, personal: { ...NURSE.personal, phone: '+1 (512) 555-0143' } },
    page: page(box('first', 'First name') + box('phone', 'Phone', 'tel')),
    expect: { first: 'Amara', phone: '+15125550143' },
  },
  {
    name: 'Generic — only one question names the country of the job',
    url: 'https://careers.acme.example/apply/52',
    page: page(box('first', 'First name') + YES_NO('auth', 'Are you legally authorized to work in Germany?') + YES_NO('sponsor', 'Will you now or in the future require sponsorship for an employment visa?')),
    expect: { first: 'Jordan' },
    blank: ['auth', 'sponsor'], // a U.S. citizen would need a visa there, and the profile says nothing about it
  },
  {
    name: 'Generic — the oldest job first in the profile',
    url: 'https://careers.acme.example/apply/53',
    profile: OLD_FIRST,
    page: page(`${box('first', 'First name')}<fieldset><legend>Work experience</legend>${box('company', 'Company')}${box('title', 'Job title')}${box('from', 'Start date (MM/YYYY)')}${box('to', 'End date (MM/YYYY)')}<label><input type="checkbox" name="now"> I currently work here</label></fieldset>`),
    expect: { first: 'Jordan', company: 'Northwind Analytics', title: 'Senior Data Analyst', from: '03/2021', now: 'on' },
    blank: ['to'],
  },
  {
    // The site has read the resume and knows the older job already.
    name: 'Generic — the oldest job first in the profile, and on the page',
    url: 'https://careers.acme.example/apply/55', profile: OLD_FIRST,
    page: page(`${box('first', 'First name')}<h2>Work experience</h2><div id="jobs">${JOB_BLOCK(1, { company: 'Contoso Retail', title: 'Data Analyst', from: '06/2018', to: '02/2021' })}</div><button type="button" id="add">Add another job</button>`)
      .replace('</body>', `<script>let n = 1; document.getElementById('add').addEventListener('click', () => { const t = document.createElement('div'); t.innerHTML = ${JSON.stringify(JOB_BLOCK('N', {}))}.replaceAll('N"', ++n + '"'); document.getElementById('jobs').append(t.firstChild); });</script></body>`),
    expect: { first: 'Jordan', company1: 'Contoso Retail', title1: 'Data Analyst', company2: 'Northwind Analytics', title2: 'Senior Data Analyst', from2: '03/2021' },
  },
  {
    name: 'Generic — the questions every employer asks, answered once in the profile',
    url: 'https://careers.acme.example/apply/56',
    profile: { screening: { onsite: true, onsiteDays: '3', travel: true, travelShare: '25%', weekends: false, nights: true, driversLicense: true, convicted: false, dismissed: true, drugTest: null } },
    page: COMMON,
    expect: { first: 'Jordan', office: 'Yes', travel: 'Yes', weekends: 'No', licence: 'Yes', crime: 'No', nights: 'on' },
    blank: ['fired', 'drugs'], // one needs an explanation, the other was left on "Ask me"
  },
  {
    name: 'Generic — the same questions for somebody who has said nothing about them',
    url: 'https://careers.acme.example/apply/57', page: COMMON,
    expect: { first: 'Jordan' },
    blank: ['office', 'travel', 'weekends', 'licence', 'crime', 'fired', 'drugs', 'nights'],
  },
];
