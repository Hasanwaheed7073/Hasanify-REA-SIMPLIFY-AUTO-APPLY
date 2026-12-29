import { SHORT, card, leverPage, person, url } from './_lever.mjs';

/** Legal departments write long questions: this one has more than 300 characters, like a required one seen on a live Lever form. */
export default {
  name: 'Lever — required question longer than 300 characters',
  url,
  page: leverPage(SHORT, card('Work authorization', '4a', [
    ['authorized', 'multiple-choice', 'Are you authorized to work in the United States?', ['Yes', 'No']],
    ['petition', 'dropdown', 'For Bright Harbor to employ you now or at any time in the future, would we have to file an application for an employment-based visa or any other immigration status on your behalf, or sponsor you in another way, so that you can start or continue working with us? If you currently hold a nonimmigrant status, for example F-1 or H-1B, your answer to this question should be "yes".', ['Yes', 'No']],
  ])),
  expect: { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', authorized: 'Yes', petition: 'No' },
  steps: async (tab, { problems }) => {
    const { petition } = await tab.answers();
    const { report } = await tab.summary();
    if (!petition && !report.some((r) => /immigration|visa/i.test(r.label))) problems.push(`assistant list: a required question was left open but is not listed (listed: ${report.map((r) => r.label).join(', ') || 'nothing'})`);
  },
  human: async (page) => { const p = person(page); await p.type('name', 'Jordan Testwell'); await p.type('email', 'jordan.testwell@example.com'); await p.tick('authorized', 'Yes'); await p.choose('petition', 'No'); },
};
