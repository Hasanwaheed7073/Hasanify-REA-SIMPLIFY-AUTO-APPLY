import { CONTACT, RESUME_CHOICE, ask, jazzPage } from './_jazzhr.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * JazzHR: the employer's own questions. Every menu starts on "-- No answer --",
 * whose value is not empty, and the site's own check accepts it. A question
 * that silently stays there is sent unanswered.
 */
const YN = ['Yes', 'No'];
const Q = {
  sponsorship: [3050764, 'Will you require sponsorship support now or in the future?', { options: YN, required: true }],
  eligible: [3104010, 'Are you eligible to work in the United States for any employer?', { options: YN, required: true }],
  allowed: [3050768, 'Are you legally allowed to work in the United States?', { options: YN, required: true }],
  clearance: [3050770, 'Do you currently hold an active Top Secret clearance?', { options: YN }],
  source: [3050765, 'How did you hear about this position?', { options: ['Indeed', 'LinkedIn', 'Company website', 'Other'] }],
  state: [3050766, 'What state are you located in?', {}],
  fullName: [3050771, 'What is your full legal name', {}],
  pay: [3050767, 'What are your compensation expectations?', { required: true }],
  mdmYears: [3050769, 'How many years of experience do you have with Master Data Management?', { options: ['<10 years', '10-15 years', '15+ years'] }],
  health: [3104007, 'Do you have direct professional experience with healthcare data?', { options: YN }],
  fit: [3104008, 'Please provide a summary of why you would be a good fit for the role.', { long: true }],
};
const fields = [CONTACT, RESUME_CHOICE, ...Object.values(Q).map(([n, text, opts]) => ask(n, text, opts))].join('\n');
const byQuestion = Object.fromEntries(Object.entries(Q).map(([key, [n]]) => [key, `q${n}`]));
const named = (map) => Object.fromEntries(Object.entries(map).map(([key, v]) => [byQuestion[key] || key, v]));

export default {
  name: "JazzHR — the employer's own questions",
  url: 'https://acme.applytojob.com/apply/f6G7h8J9k0/Data-Analyst',
  page: jazzPage(fields, 'Data Analyst'),
  expect: named({
    firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/, resume: 'Jordan_Testwell_Resume.pdf',
    sponsorship: 'No', eligible: 'Yes', allowed: 'Yes', clearance: 'No', source: 'LinkedIn', state: /^(Texas|TX)$/, fullName: /^Jordan (Lee )?Testwell$/, pay: /110,?000/,
  }),
  // Years in a named field, a field nobody mentioned, and an essay are the applicant's to answer.
  blank: [byQuestion.mdmYears, byQuestion.health, byQuestion.fit],
  /** A required question left on "No answer" must at least be listed for the applicant. */
  async steps(tab, { problems }) {
    const a = await tab.answers();
    const { report } = await tab.summary();
    for (const key of ['sponsorship', 'eligible', 'allowed']) {
      const [, text] = Q[key];
      if (!a[byQuestion[key]] && !report.some((r) => r.label.includes(text.slice(0, 30)))) problems.push(`assistant: "${text}" is still unanswered and not listed under "needs you"`);
    }
  },
  async human(page) {
    for (const [id, text] of [['resumator-firstname-value', 'Jordan'], ['resumator-lastname-value', 'Testwell'], ['resumator-email-value', 'jordan.testwell@example.com'], ['resumator-phone-value', '512-555-0143'],
      [`resumator-questionnaire-${byQuestion.state}`, 'Texas'], [`resumator-questionnaire-${byQuestion.fullName}`, 'Jordan Lee Testwell'], [`resumator-questionnaire-${byQuestion.pay}`, '$110,000']]) {
      await page.click(`#${id}`);
      await page.keyboard.type(text);
    }
    await page.click('#resumator-choose-upload');
    await pickResume(page, '#resumator-resume-value');
    for (const [key, value] of [['sponsorship', 'No'], ['eligible', 'Yes'], ['allowed', 'Yes'], ['clearance', 'No'], ['source', 'LinkedIn']]) await page.select(`#resumator-questionnaire-${byQuestion[key]}`, value);
  },
};
