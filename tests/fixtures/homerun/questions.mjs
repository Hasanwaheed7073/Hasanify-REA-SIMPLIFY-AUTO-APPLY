/** Homerun's second step: every answer to choose from is a button, "Yes" / "No" or a list with letters (A, B, C…) in front. */
import { BASIC, by, homerun } from './_apply.mjs';

const questions = [
  { key: 'department', id: 2339656, kind: 'many', label: 'Which department would you like to work in?', required: true, options: ['Public Library', 'Grants & Innovation', 'Scientific Research', 'Finance & Accounting', 'Information Technology'] },
  { key: 'years', id: 2339657, kind: 'one', label: 'Total Relevant Experience (In years)', required: true, options: ['0-2', '3-5', '6-8', '9-12', '13-15', '15+'] },
  { key: 'source', id: 2339660, kind: 'one', label: 'How did you hear about this vacancy?', required: true, options: ['LinkedIn', 'Indeed', 'Our website', 'A friend or colleague', 'Other'] },
  { key: 'english', id: 2478603, kind: 'yesno', label: 'Are you fluent in English? (spoken & written)', required: true },
  { key: 'dutch', id: 2478604, kind: 'yesno', label: 'Are you fluent in Dutch (spoken & written)?', required: true },
  { key: 'permit', id: 2478605, kind: 'yesno', label: 'Do you have a valid work permit for the Netherlands?', required: true },
  { key: 'salary', id: 2339658, kind: 'text', label: 'Expected Salary', required: true },
  { key: 'distance', id: 2478601, kind: 'text', label: 'If you do not live in Amsterdam, how far away do you live (in kilometers)?', required: true },
  { key: 'why', id: 2339652, kind: 'area', label: 'Motivational letter: Why do you want to work here?' },
];

export default {
  name: 'Homerun — second step: lists of lettered buttons, yes/no buttons, consent on the last step',
  url: 'https://acme-outdoor.homerun.co/senior-data-analyst/en_GB/apply',
  page: homerun({ company: 'Acme Outdoor', title: 'Senior Data Analyst', lang: 'en_GB', personal: [...BASIC, { name: 'city', label: 'City' }], resume: '', questions, consent: 'I agree that my data may be used for recruitment purposes and will be kept for a period of 12 months.' }),
  expect: {
    first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', city: 'Austin',
    years: '6-8', source: 'LinkedIn', english: 'no', dutch: (v) => !v || v === 'no', salary: (v) => !v || /110[,.]?000/.test(v), step: '3',
  },
  // Which team, the permit for a named country other than the applicant's, and the consent are the applicant's own.
  blank: ['department', 'permit', 'distance', 'why', 'consent', 'trap', 'robot'],
  async steps(tab, { check, problems }) {
    const p = tab.page;
    await by.next(p);
    await tab.waitForRun(); await tab.settle({ quiet: 1500 });
    await check({ expect: { years: '6-8', source: 'LinkedIn', english: 'yes', dutch: (v) => !v || v === 'no', salary: (v) => !v || /110[,.]?000/.test(v), step: '2' }, blank: ['department', 'permit', 'distance', 'why'] }, 'second step');
    // Required questions that were left alone have to be on the applicant's list.
    const listed = (await tab.summary()).report.map((r) => r.label).join(' | ');
    for (const rx of [/Which department/, /how far away/]) if (!rx.test(listed)) problems.push(`[second step] a required question is neither answered nor listed for the applicant: ${rx}`);
    // The applicant changes an answer: pressing Autofill again must not bring the first one back.
    await by.pick(p, 2478603, 'no');
    await new Promise((r) => setTimeout(r, 1200));
    await tab.fill();
    await check({ expect: { english: 'no' } }, 'changed by hand');
    await by.next(p); await tab.settle({ quiet: 1500 });
  },
  async human(p) {
    for (const [k, v] of Object.entries({ first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', city: 'Austin' })) await by.type(p, k, v);
    await by.next(p);
    await by.pick(p, 2339657, '6-8'); await by.pick(p, 2339660, 'LinkedIn'); await by.pick(p, 2478603, 'no');
    await by.type(p, 'questions[2339658]', '110000');
    await by.next(p);
  },
};
