/**
 * Questions that employers in India ask on every system (Keka, Kula, Zwayam, Darwinbox, Greenhouse …): pay in lakhs a year, notice in
 * days, experience in months, "UG" and "PG" degrees, marks as a percentage, whether one has a passport. The unit stands in the question.
 * A plain form on an employer's own site. The list of notice periods is copied from a real public form; "Current CTC", "Expected CTC"
 * and the notice period are asked by most of the real forms looked at; the other wordings are typical ones, from memory.
 */
import { htmlPage } from '../../harness/pages.mjs';

const NOTICE = ['Available to join immediate', 'Less than 30 days', '30 days', 'Between 30-60 days', '60 days', '90 days', 'More than 90 days'];
const LAKHS = ['0-10', '10-20', '20-30', '30-40', '40+'];
const CONTACT = [['first', 'First name'], ['last', 'Last name'], ['email', 'Email', 'email']];
const upTo = (n, step = 1) => Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => String(i * step));
/** One question, two boxes: [key, what the empty box says, choices or null for a text box] each. */
const split = (label, ...boxes) => ({ label, boxes });
const field = (q) => (q.boxes
  ? `<div class="form-group"><label>${q.label} *</label><div class="row">${q.boxes.map(([key, hint, list]) => (list ? `<select id="${key}" name="${key}"><option value="">${hint}</option>${list.map((t) => `<option>${t}</option>`).join('')}</select>` : `<input id="${key}" name="${key}" placeholder="${hint}">`)).join(' ')}</div></div>`
  : one(q));
const one = ([key, label, kind = 'text']) => (kind === 'yesno'
  ? `<fieldset id="${key}"><legend>${label} *</legend>${['Yes', 'No'].map((t) => `<label><input type="radio" name="${key}" value="${t}"> ${t}</label>`).join(' ')}</fieldset>`
  : `<p><label for="${key}">${label} *</label><br>${Array.isArray(kind) ? `<select id="${key}" name="${key}"><option value="">Select</option>${kind.map((t) => `<option>${t}</option>`).join('')}</select>` : `<input id="${key}" name="${key}" type="${kind}" style="width:420px">`}</p>`);

/** @param {object[]} questions  [key, label, 'text' | 'number' | 'yesno' | choices, what is right (undefined: stays blank), what a person enters] */
const form = (name, nr, { city, country }, questions, profile) => {
  const job = { '@context': 'https://schema.org', '@type': 'JobPosting', title: 'Senior Data Analyst', hiringOrganization: { '@type': 'Organization', name: 'Acme Cloud' }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: city, addressCountry: country } } };
  // A question over two boxes counts as two: [key, its label, '', what is right, what a person enters].
  const all = questions.flatMap((q) => q.boxes?.map(([key, , , right, typed]) => [key, q.label, '', right, typed]) ?? [q]), known = all.filter((q) => q[3] !== undefined);
  return {
    name: `India — ${name}`,
    url: `https://careers.acmecloud.example/apply/${nr}`,
    page: htmlPage(`<main><h1>Senior Data Analyst</h1><p>${city}, ${country}</p><form>${[...CONTACT, ...questions].map(field).join('\n')}<button type="submit">Submit application</button></form></main>
<script>window.__answers = () => ({ ...Object.fromEntries([...document.querySelectorAll('fieldset')].map((f) => [f.id, ''])), ...Object.fromEntries(new FormData(document.forms[0])) });</script>`,
    { title: 'Senior Data Analyst - Acme Cloud', head: `<script type="application/ld+json">${JSON.stringify(job)}</script>` }),
    profile,
    expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', ...Object.fromEntries(known.map((q) => [q[0], q[3]])) },
    blank: all.filter((q) => q[3] === undefined).map((q) => q[0]),
    async human(p) {
      for (const [id, text] of [['first', 'Jordan'], ['last', 'Testwell'], ['email', 'jordan.testwell@example.com'], ...known.map((q) => [q[0], q[4] ?? q[3]])]) { await p.focus(`#${id}`); await p.keyboard.type(text); }
    },
  };
};

/** The same made-up applicant, living and paid in India: 35 lakh rupees a year, two months' notice. Both jobs are over, so that the length of the work does not grow with the calendar: 98 to 100 months, eight years and two to four months. */
const INDIA = {
  personal: { phoneCountryCode: '+91', phone: '9000000000', address: { line1: '14, Example Road', line2: '', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038', country: 'India' } },
  workAuthorization: { citizenship: 'India' }, preferences: { desiredSalary: '3500000', salaryCurrency: 'INR', noticePeriod: '60 days', earliestStartDate: '' },
  experience: [{ company: 'Northwind Analytics', title: 'Senior Data Analyst', location: 'Bengaluru', startDate: '2021-03', endDate: '2026-09', current: false }, { company: 'Contoso Retail', title: 'Data Analyst', location: 'Pune', startDate: '2018-06', endDate: '2021-02', current: false }],
};
const MONTHS = /^(?:9[89]|100)$/, LEFT_OVER = /^[234]$/;

export default [
  form('pay in lakhs, notice in days, experience in months', 101, { city: 'Bengaluru', country: 'IN' }, [
    ['ctcNow', 'Current CTC (in LPA)'],
    ['ctc', 'Expected CTC (in LPA)', 'text', /^35(?:\.0+)?(?: ?(?:LPA|lakhs?))?$/i, '35'],
    ['ctcRange', 'Expected CTC range (LPA)', LAKHS, '30-40'],
    ['ctcRupees', 'Expected CTC (INR per annum)', 'text', /^(?:INR |₹ ?)?35,?00,?000$/, '3500000'],
    ['days', 'Notice period (in days)', 'number', '60'],
    ['notice', 'What is the notice period in your current employment?', NOTICE, '60 days'],
    ['years', 'Total work experience (in years)', 'number', /^8(?:\.\d+)?$/, '8'],
    ['months', 'Total work experience (in months)', 'number', MONTHS, '100'],
  ], INDIA),
  form('degrees, marks, passport and other profiles, asked of somebody from Texas', 102, { city: 'Pune', country: 'IN' }, [
    ['ug', 'UG degree', 'text', /^B(?:achelor|\.?S)/, 'Bachelor of Science'],
    ['ugMajor', 'UG specialization', 'text', /^Math/, 'Mathematics'],
    ['pg', 'PG degree', 'text', /^M(?:aster|\.?S)/, 'Master of Science'],
    ['marks', 'Percentage in graduation'], // the profile knows a grade of 3.8, no percentage
    ['passport', 'Do you have a valid passport?', 'yesno'], // the profile knows the citizenship, not the papers
    ['naukri', 'Naukri profile link'],
    ['linkedin', 'LinkedIn profile link', 'text', /linkedin\.com\/in\/jordan-testwell-example/, 'https://www.linkedin.com/in/jordan-testwell-example'],
  ]),
  form('the same for a job in Texas: salary in thousands, passport', 103, { city: 'Austin', country: 'US' }, [
    ['salary', 'Desired annual salary (in thousands of USD)', 'number', '110'],
    ['passport', 'Do you have a valid passport?', 'yesno'],
  ]),
  form('one question over two boxes: years and months, lakhs and thousands, number and unit', 104, { city: 'Bengaluru', country: 'IN' }, [
    ['years', 'Total Experience (Years)', upTo(30), '8'],
    ['months', 'Total Experience (Months)', upTo(11), LEFT_OVER, '4'],
    split('Overall work experience', ['allYears', 'Years', upTo(30), '8'], ['allMonths', 'Months', upTo(11), LEFT_OVER, '4']),
    split('Expected CTC', ['lakhs', 'Lakhs', upTo(99), '35'], ['thousands', 'Thousands', upTo(95, 5), '0']),
    split('Notice Period', ['length', 'e.g. 30', null, /^(?:60(?: days)?|2(?: months)?)$/, '60'], ['unit', 'Unit', ['Days', 'Weeks', 'Months'], /^(?:Days|Months)$/, 'Days']),
  ], INDIA),
];
