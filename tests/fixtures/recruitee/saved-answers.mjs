import { answer, person, recruitee } from './_app.mjs';

/** The applicant saved an answer for a question asked in Ukrainian. It belongs to that question, not to every box on the page. */
export default {
  name: 'Recruitee — saved answer for a question in another alphabet is used for that question only',
  url: 'https://acme-kyiv.recruitee.com/o/data-analyst-remote-ukraine/c/new',
  page: recruitee({
    dial: '48', title: 'Data Analyst',
    questions: [
      { key: 'salary_ua', kind: 'text', label: 'Очікувана зарплата на рік' },
      { key: 'linkedin', kind: 'text', label: 'Your LinkedIn profile', required: false },
      { key: 'city', kind: 'text', label: 'Which city do you currently live in?' },
      { key: 'why', kind: 'longtext', label: 'Why would you like to join us?', required: false },
    ],
  }),
  profile: { customAnswers: [{ question: 'Очікувана зарплата', answer: '110000 USD на рік', isRegex: false }] },
  expect: {
    name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', cv: 'Jordan_Testwell_Resume.pdf',
    salary_ua: '110000 USD на рік', linkedin: /linkedin\.com\/in\/jordan-testwell-example/, city: /^Austin/,
  },
  blank: ['why', 'cover_letter_file'],
  async human(page) {
    await person(page);
    await answer(page, 'Очікувана', '110000 USD на рік');
    await answer(page, 'Your LinkedIn', 'https://www.linkedin.com/in/jordan-testwell-example');
    await answer(page, 'Which city', 'Austin');
  },
};
