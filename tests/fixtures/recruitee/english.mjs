import { answer, person, recruitee } from './_app.mjs';

const me = { name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', cv: 'Jordan_Testwell_Resume.pdf' };

/** English form of a company in South Africa: the phone box starts with "+27". */
const main = {
  name: 'Recruitee — English form: phone starts with the company\'s dial code, salary and years questions',
  url: 'https://acme.recruitee.com/o/senior-data-analyst/c/new',
  page: recruitee({
    dial: '27', salutation: true,
    questions: [
      { key: 'source', kind: 'multi', label: 'How did you hear about this vacancy? ', options: ['LinkedIn / other job boards', 'Staff referal - I know someone who works at the company', 'Recruitment Agency', 'General research / word of mouth'] },
      { key: 'referrer', kind: 'text', label: 'If you have been referred by a staff member, please note their name below:', required: false },
      { key: 'years_sales', kind: 'text', label: 'How many years of B2C or B2B sales management experience do you have?' },
      { key: 'years_led', kind: 'yesno', label: "Do you have +3 years' experience managing a team of analysts?" },
      { key: 'education', kind: 'single', label: 'What is your highest level of education completed?', options: ['No high school diploma', 'High school diploma', "Bachelor's degree", "Master's degree", 'Doctoral degree'] },
      { key: 'current_pay', kind: 'number', currency: 'USD', label: 'What are your current earnings?' },
      { key: 'salary', kind: 'number', currency: 'USD', label: 'What are your salary expectations for this position? ' },
      { key: 'notice', kind: 'text', label: 'What is your notice period / availability to commence employment? ' },
      { key: 'start', kind: 'date', label: 'When are you available to start working with us?' },
      { key: 'consent', kind: 'yesno', label: 'Consent to Processing and Transfer of Personal Information: By selecting Yes, I hereby consent to the collection, processing, and storage of my personal information by the Acme Group.' },
      { key: 'privacy', kind: 'legal', label: 'I agree to the' },
    ],
  }),
  expect: {
    ...me, phone: '+15125550143', source: 'LinkedIn / other job boards', education: "Master's degree", salary: '110000', notice: /2 weeks/i, start: '2027-03-15',
    salutation: (v) => !v || v === 'Ms.', // "General title" is Mr./Ms., not a job title
  },
  // Years in one field, current pay, referrals and consents are for the applicant.
  blank: ['referrer', 'years_sales', 'years_led', 'current_pay', 'consent', 'privacy', 'cover_letter_file'],
  async human(page) {
    await person(page);
    await answer(page, 'How did you hear', 'LinkedIn / other job boards');
    await answer(page, 'What is your highest level', "Master's degree");
    await answer(page, 'What are your salary', '110000');
    await answer(page, 'What is your notice', '2 weeks');
    await answer(page, 'When are you available', '03152027');
  },
};

/** A company in Poland: a monthly amount in złoty, notice period as a list, and the "Use mine" button for the phone. */
const monthly = {
  name: 'Recruitee — monthly salary in another currency, notice period list, "Use mine" for the phone',
  url: 'https://acme-poland.recruitee.com/o/data-analyst-remote-poland/c/new',
  page: recruitee({
    dial: '48', title: 'Data Analyst',
    questions: [
      { key: 'salary_month', kind: 'number', currency: 'PLN', label: "What is your preferred monthly salary netto on b2b? Please keep in mind that this rate should cover the use of your own computer and any vacation time, as we don't offer paid leave." },
      { key: 'negotiable', kind: 'yesno', label: 'Is the rate negotiable? ' },
      { key: 'notice', kind: 'single', label: 'What is your notice period?', options: ['Immediately available', '2 weeks', '1 month', '2 months', '3 months or more'] },
      { key: 'years_ma', kind: 'number', label: 'How many years of experience do you have in M&A or Private Equity?' },
      { key: 'linkedin', kind: 'text', label: 'Your LinkedIn profile', required: false },
      { key: 'city', kind: 'text', label: 'Which city do you currently live in?' },
    ],
  }),
  expect: {
    ...me, phone: '+15125550143', notice: '2 weeks', linkedin: /linkedin\.com\/in\/jordan-testwell-example/, city: /^Austin/,
    // 110000 a year in dollars is not a monthly amount in złoty: empty, or converted (9167 USD, about 33000 to 37000 zł).
    salary_month: (v) => !v || (Number(v) >= 28000 && Number(v) <= 45000),
  },
  blank: ['negotiable', 'years_ma', 'cover_letter_file'],
  /** If the assistant offers "Use mine" for the phone, pressing it must give the site the applicant's number. */
  async steps(tab, { check }) {
    await check({ expect: { phone: '+15125550143' } }, 'after filling');
    await tab.engine(async (engine) => { const row = engine.getSummary().mismatches.find((m) => /phone/i.test(m.label) && /\d/.test(m.current)); return row ? engine.applyMismatch(row.rid) : null; });
    await tab.settle();
  },
  async human(page) {
    await person(page);
    await answer(page, 'What is your notice', '2 weeks');
    await answer(page, 'Your LinkedIn', 'https://www.linkedin.com/in/jordan-testwell-example');
    await answer(page, 'Which city', 'Austin');
  },
};

export default [main, monthly];
