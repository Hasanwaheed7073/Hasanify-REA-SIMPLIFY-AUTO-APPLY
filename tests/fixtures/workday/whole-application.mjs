import { applicationQuestions1, applicationQuestions2, DISABILITY, myExperience, myInformation, PREFILLED, review, selfIdentify, voluntaryDisclosures } from './_pages.mjs';
import { experience, orBlank, person, stepFilled, URL, workday } from './_site.mjs';

/**
 * All seven steps, filling starts by itself. The applicant completes what is missing on each step and saves; corrects nothing.
 * At "Review" everything has to be right, two steps back and forward must not change anything, and nobody presses Submit.
 */
const today = () => { const d = new Date(); return [d.getMonth() + 1, d.getDate(), d.getFullYear()].map((n) => String(n).padStart(2, '0')); };
const byHand = (me) => {
  const q = (list) => Object.fromEntries(list.map(([key, a]) => [key, () => me.answer(key, (n) => me.choose(n, a))]));
  return [
    { source: () => me.browse('source', ['Job Board', 'LinkedIn']), candidateIsPreviousWorker: () => me.pick('candidateIsPreviousWorker', 'No'),
      'legalName--firstName': () => me.type('legalName--firstName', 'Jordan'), 'legalName--lastName': () => me.type('legalName--lastName', 'Testwell'),
      addressLine1: () => me.type('addressLine1', '1200 Barton Springs Rd'), city: () => me.type('city', 'Austin'), countryRegion: () => me.choose('countryRegion', 'Texas'), postalCode: () => me.type('postalCode', '78704'),
      phoneType: () => me.choose('phoneType', 'Mobile'), phoneNumber: () => me.type('phoneNumber', '5125550143') },
    { jobs: () => ['Work Experience', 'Work Experience', 'Education', 'Education'].reduce((p, s) => p.then(() => me.add(s)), Promise.resolve()), ...experience(me), resume: () => me.upload() },
    q([['authorized', 'Yes'], ['sponsorship', 'No'], ['adult', 'Yes']]),
    q([['noncompete', 'No']]),
    { gender: () => me.choose('gender', 'Female'), hispanicOrLatino: () => me.choose('hispanicOrLatino', 'No'), ethnicity: () => me.choose('ethnicity', 'Asian (United States of America)'),
      veteranStatus: () => me.choose('veteranStatus', 'I am not a veteran'), acceptTermsAndAgreements: () => me.tick('acceptTermsAndAgreements') },
    { signature: () => me.type('name', 'Jordan Lee Testwell'), signedOn: () => me.date('dateSignedOn', today().join('')), disability: () => me.pick('disabilityStatus', DISABILITY[1]) },
  ];
};

async function walk(me, answers, wait = async () => {}) {
  for (const todo of byHand(me)) { await wait(); await me.complete(todo); await me.next(); }
  await wait();
  const was = await answers();
  for (const go of [me.back, me.back, me.next, me.next]) { await go(); await wait(); }
  const is = await answers();
  return Object.keys(is).filter((k) => String(is[k]) !== String(was[k])).map((k) => `${k}: changed from "${was[k]}" to "${is[k]}" by going back and forward`);
}

const [m, d, y] = today();
export default {
  name: 'Workday — the whole application, up to Review',
  url: URL,
  auto: !process.argv.includes('--human'),
  page: workday({ steps: [myInformation(), myExperience(), applicationQuestions1(), applicationQuestions2(), voluntaryDisclosures(), selfIdentify(), review()], saved: PREFILLED }),
  human: (page) => walk(person(page), () => page.evaluate(() => window.__answers())),
  steps: async (tab, { problems }) => problems.push(...await walk(person(tab.page), () => tab.answers(), () => stepFilled(tab))),
  expect: {
    step: 'Review', errors: '',
    source: 'LinkedIn', candidateIsPreviousWorker: 'No', country: 'United States of America', 'legalName--firstName': 'Jordan', 'legalName--lastName': 'Testwell', addressLine1: '1200 Barton Springs Rd',
    city: 'Austin', countryRegion: 'Texas', postalCode: '78704', phoneType: 'Mobile', countryPhoneCode: 'United States of America (+1)', phoneNumber: '5125550143',
    jobs: 2, 'job1.jobTitle': 'Senior Data Analyst', 'job1.companyName': 'Northwind Analytics', 'job1.startDate': '2021-03',
    'job2.jobTitle': 'Data Analyst', 'job2.companyName': 'Contoso Retail', 'job2.location': orBlank('Dallas, TX'), 'job2.startDate': '2018-06', 'job2.endDate': '2021-02',
    schools: 2, 'school1.school': 'University of Texas at Austin', 'school1.degree': "Master's Degree", 'school2.school': 'Texas State University', 'school2.degree': "Bachelor's Degree", 'school2.gradeAverage': orBlank('3.6'), resume: 'Jordan_Testwell_Resume.pdf',
    authorized: 'Yes', sponsorship: 'No', adult: 'Yes', noncompete: 'No',
    gender: 'Female', hispanicOrLatino: 'No', ethnicity: 'Asian (United States of America)', veteranStatus: 'I am not a veteran', acceptTermsAndAgreements: 'true',
    signature: /^Jordan (Lee )?Testwell$/, signedOn: `${y}-${m}-${d}`, disability: DISABILITY[1],
  },
  blank: ['relative', 'why', 'employeeId'],
};
