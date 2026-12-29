import { applicationQuestions1, applicationQuestions2 } from './_pages.mjs';
import { finalState, person, URL, workday } from './_site.mjs';

/**
 * The customer's own questions: the text stands in a legend, names and ids are 32-digit numbers, dropdowns say only "Select One".
 * Four Yes/No dropdowns follow each other. A list fades out for 200 ms after a pick and can still be clicked during that time.
 */
export default [
  {
    name: 'Workday — Application Questions 1 of 2',
    url: URL,
    page: workday({ steps: [applicationQuestions1()] }),
    async human(page) {
      const me = person(page);
      for (const [q, a] of [['authorized', 'Yes'], ['sponsorship', 'No'], ['adult', 'Yes'], ['relocate', 'No'], ['degree', "Master's Degree"]]) await me.answer(q, (n) => me.choose(n, a));
      await me.answer('salary', (n) => me.type(n, '110000'));
      await me.answer('start', (n) => me.date(n, '03152027'));
    },
    ...finalState,
    expect: { authorized: 'Yes', sponsorship: 'No', adult: 'Yes', relocate: 'No', salary: /110,?000/, start: '2027-03-15', degree: "Master's Degree", errors: '' },
    blank: ['relative'],
  },
  {
    name: 'Workday — Application Questions 2 of 2',
    url: URL,
    page: workday({ steps: [applicationQuestions2()] }),
    async human(page) {
      const me = person(page);
      for (const tool of ['Python', 'SQL', 'Tableau']) await me.answer('tools', (n) => me.pick(n, tool));
    },
    ...finalState,
    // The three tools are in the profile. Leaving the question open is fine too, ticking anything else is not.
    expect: { tools: (v) => !v || !v.length || (v.every((x) => ['Python', 'SQL', 'Tableau'].includes(x))), errors: '' },
    blank: ['noncompete', 'why'],
  },
];
