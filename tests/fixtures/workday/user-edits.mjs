import { applicationQuestions1, myExperience, myInformation, PREFILLED, selfIdentify, voluntaryDisclosures } from './_pages.mjs';
import { experience, laterLooks, person, stepFilled, URL, workday } from './_site.mjs';

/** The applicant clears, shortens or changes something. It stays that way: on the step, and after "Save and Continue" and Back. */
const edited = ({ name, steps, saved, delays, byHand, edit, atOnce, required, expect, blank }) => ({
  name: `Workday — ${name}`, url: URL,
  page: workday({ steps, saved, delays }),
  async human(page) {
    const me = person(page);
    await byHand(me); await edit(me);
    await me.complete(required(me));
    await me.next(); await me.back();
  },
  async steps(tab, { check }) {
    const me = person(tab.page);
    if (!atOnce) await laterLooks(tab);
    await edit(me); await laterLooks(tab);
    await check({ expect, blank }, 'same step');
    await me.complete(required(me));
    await me.next(); await stepFilled(tab);
    await me.back(); await laterLooks(tab);
  },
  expect, blank,
});

export default [
  edited({
    name: 'cleared and shortened boxes on My Information',
    steps: [myInformation(), applicationQuestions1()], saved: PREFILLED,
    byHand: async (me) => {
      await me.type('legalName--firstName', 'Jordan'); await me.type('legalName--middleName', 'Lee'); await me.type('legalName--lastName', 'Testwell');
      await me.type('addressLine1', '1200 Barton Springs Rd'); await me.type('addressLine2', 'Apt 4B'); await me.type('city', 'Austin'); await me.choose('countryRegion', 'Texas');
      await me.type('postalCode', '78704'); await me.choose('phoneType', 'Mobile'); await me.type('phoneNumber', '5125550143');
    },
    edit: async (me) => { await me.type('legalName--middleName', ''); await me.type('addressLine1', '1200 Barton Springs'); await me.type('addressLine2', ''); await me.choose('phoneType', 'Home'); },
    required: (me) => ({ source: () => me.browse('source', ['Job Board', 'LinkedIn']), candidateIsPreviousWorker: () => me.pick('candidateIsPreviousWorker', 'No') }),
    expect: { addressLine1: '1200 Barton Springs', phoneType: 'Home' }, blank: ['legalName--middleName', 'addressLine2'],
  }),
  edited({
    name: 'cleared, shortened and unticked answers in a job',
    steps: [myExperience(), applicationQuestions1()],
    byHand: async (me) => {
      for (const s of ['Work Experience', 'Work Experience', 'Education', 'Education']) await me.add(s);
      await me.complete(experience(me)); await me.type('location', 'Austin, TX', 1); await me.type('roleDescription', 'Built dashboards and forecasting models for the retail team.', 1);
    },
    edit: async (me) => {
      await me.type('jobTitle', 'Data Analyst', 1); await me.type('location', '', 1);
      await me.tick('currentlyWorkHere', 1); await me.date('startDate', '032021', 1); await me.date('endDate', '112026', 1);
      await me.type('roleDescription', 'Built dashboards.', 1);
    },
    required: (me) => { const { 'job1.currentlyWorkHere': _, ...rest } = experience(me); return rest; },
    expect: { jobs: 2, 'job1.jobTitle': 'Data Analyst', 'job1.currentlyWorkHere': /^(false)?$/, 'job1.startDate': '2021-03', 'job1.endDate': '2026-11', 'job1.roleDescription': 'Built dashboards.' }, blank: ['job1.location'],
  }),
  edited({
    // What the extension could not answer here, the applicant picks and then takes out again.
    name: 'answers taken out of search lists and an emptied year in My Experience',
    steps: [myExperience(), applicationQuestions1()],
    byHand: async (me) => { for (const s of ['Work Experience', 'Work Experience', 'Education', 'Education']) await me.add(s); await me.complete(experience(me)); await me.date('firstYearAttended', '2016', 1); },
    edit: async (me) => {
      for (const [name, words] of [['skills', 'SQL'], ['fieldOfStudy', 'Statistics']]) {
        if (!(await me.pills(name, 1)).length) await me.search(name, words, words, 1);
        for (const label of await me.pills(name, 1)) await me.removePill(name, label, 1);
      }
      await me.emptyDate('firstYearAttended', 1); await me.leave();
    },
    required: (me) => experience(me),
    expect: { schools: 2 }, blank: ['skills', 'school1.fieldOfStudy', 'school1.firstYearAttended'],
  }),
  // Once right after filling, while the extension still checks its own work, and once after all its checks.
  ...[['at once', true], ['later', false]].map(([when, atOnce]) => edited({
    name: `a dropdown set back to "Select One" and a cleared answer on Application Questions, ${when}`,
    steps: [applicationQuestions1(), selfIdentify()], atOnce,
    byHand: async (me) => { await me.answer('degree', (n) => me.choose(n, "Master's Degree")); await me.answer('salary', (n) => me.type(n, '110000')); },
    edit: async (me) => { await me.answer('degree', (n) => me.choose(n, 'Select One')); await me.answer('salary', (n) => me.type(n, '')); },
    required: (me) => Object.fromEntries([['authorized', 'Yes'], ['sponsorship', 'No'], ['adult', 'Yes']].map(([q, a]) => [q, () => me.answer(q, (n) => me.choose(n, a))])),
    expect: { authorized: 'Yes' }, blank: ['degree', 'salary'],
  })),
  edited({
    // The dropdowns of a step get their options from the server. Until those arrive, a saved answer is shown as "Select One".
    name: 'a changed dropdown answer, while the server is slow with the options',
    steps: [voluntaryDisclosures(), selfIdentify()], delays: { options: 1300 },
    byHand: async (me) => { await me.choose('gender', 'Female'); await me.choose('ethnicity', 'Asian (United States of America)'); },
    edit: async (me) => { await me.choose('gender', 'I choose not to disclose'); await me.choose('ethnicity', 'I choose not to disclose (United States of America)'); },
    required: (me) => ({ hispanicOrLatino: () => me.choose('hispanicOrLatino', 'No'), veteranStatus: () => me.choose('veteranStatus', 'I am not a veteran'), acceptTermsAndAgreements: () => me.tick('acceptTermsAndAgreements') }),
    expect: { gender: 'I choose not to disclose', ethnicity: 'I choose not to disclose (United States of America)' },
  }),
  {
    // The site refuses to save because a required box is empty. Then the applicant presses Autofill once more, for the rest of the page.
    name: 'Workday — a required box stays empty after a refused save and a second Autofill',
    url: URL, page: workday({ steps: [myInformation()], saved: PREFILLED }),
    async human(page) { const me = person(page); await me.type('addressLine1', ''); await page.click('[data-automation-id=pageFooterNextButton]'); },
    async steps(tab, { check }) {
      const me = person(tab.page);
      await laterLooks(tab);
      await me.type('addressLine1', ''); await me.type('legalName--middleName', '');
      await tab.page.click('[data-automation-id=pageFooterNextButton]'); await laterLooks(tab);
      await check(this, 'save refused');
      await tab.fill(); await laterLooks(tab);
    },
    expect: { errors: /Address Line 1 is required/ }, blank: ['addressLine1', 'legalName--middleName'],
  },
];
