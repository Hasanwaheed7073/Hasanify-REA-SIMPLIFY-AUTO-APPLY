import { comeetPage, contact, formFrame } from './_comeet.mjs';

/** Comeet's questionnaires: radio lists, tick lists, text boxes and "Choose" drop-downs made of links. */
const YN = ['Yes', 'No'];
const questions = {
  citizen: { title: 'Are you a US Citizen?', type: 'radio', options: YN, required: true },
  authorized: { title: 'Are you legally authorized to work in the United States?', type: 'radio', options: YN, required: true },
  sponsorship: { title: 'Will you require any sponsorship in the future?', type: 'radio', options: YN, required: true },
  tools: { title: 'Which of these tools have you used at work?', type: 'tick', options: ['Excel', 'Power BI', 'SAS'] },
  salary: { title: 'What are your salary expectations?', type: 'text', required: true },
  why: { title: 'Why are you interested in this position?', type: 'long' },
  source: { title: 'How did you hear about us?', type: 'menu', options: ['Company website', 'Glassdoor', 'LinkedIn', 'Other'], required: true },
  gender: { title: 'Gender', type: 'menu', options: ['Male', 'Female', 'Prefer not to say'] },
  race: { title: 'Race / Ethnicity', type: 'menu', explanation: 'Please mark the one that describes the category with which you primarily identify.', options: ['White', 'Hispanic or Latino', 'Black or African American', 'Asian', 'Native Hawaiian or Other Pacific Islander', 'Native American or Alaska Native', 'Two or More Races', 'Prefer not to say'] },
  veteran: { title: 'Veteran Status', type: 'menu', options: ['I identify as one or more of the classifications of protected veteran listed above', 'I am not a protected veteran', 'Prefer not to say'] },
};

const pick = async (frame, key, text) => {
  const toggle = await frame.evaluateHandle((k) => document.querySelector(`.dropdown-menu[data-key="${k}"]`).closest('.dropdown').querySelector('.dropdown-toggle'), key);
  await toggle.click();
  const option = await frame.evaluateHandle((k, t) => [...document.querySelectorAll(`.dropdown-menu[data-key="${k}"] a`)].find((a) => a.textContent.trim() === t), key, text);
  await option.click();
};

export default {
  name: 'Comeet — questionnaire with radio lists and link drop-downs',
  url: 'https://www.comeet.com/jobs/acme/A1.00B/senior-data-analyst/E4.55F',
  page: () => comeetPage({ questions }),
  expect: { citizen: 'Yes', authorized: 'Yes', sponsorship: 'No', salary: /110,?000/, source: 'LinkedIn', gender: 'Female', race: 'Asian', veteran: 'I am not a protected veteran' },
  // Tools nobody mentioned, and an opinion.
  blank: ['tools', 'why'],
  /** A question the assistant can't answer must at least be on its list. */
  async steps(tab, { problems }) {
    const a = await tab.answers();
    const { report } = await tab.summary();
    for (const key of ['source', 'gender', 'race', 'veteran']) if (!a[key] && !report.some((r) => r.label.includes(questions[key].title))) problems.push(`assistant: "${questions[key].title}" is unanswered and not listed under "needs you"`);
  },
  async human(page) {
    const frame = await formFrame(page);
    await contact(frame, page);
    for (const [key, text] of [['citizen', 'Yes'], ['authorized', 'Yes'], ['sponsorship', 'No']]) await frame.click(`input[data-key="${key}"][data-option="${text}"]`);
    await frame.click('input[data-key="salary"]');
    await frame.type('input[data-key="salary"]', '$110,000');
    for (const [key, text] of [['source', 'LinkedIn'], ['gender', 'Female'], ['race', 'Asian'], ['veteran', 'I am not a protected veteran']]) await pick(frame, key, text);
  },
};
