import { applyUrl, choose, oneclick, type } from './_oneclick.mjs';

const questions = [
  { key: 'notice', kind: 'text', label: 'What is your notice period?' },
  { key: 'authorized', kind: 'radio', label: 'Are you legally authorized to work in the United States?' },
  { key: 'sponsorship', kind: 'radio', label: 'Will you now or in the future require sponsorship for employment visa status?' },
  { key: 'source', kind: 'select', label: 'How did you hear about this job?', options: ['Company website', 'Employee referral', 'Indeed', 'LinkedIn', 'Other'] },
  { key: 'salary', kind: 'number', label: 'What is your expected annual base salary in USD?' },
  { key: 'years', kind: 'select', label: 'How many years of professional experience do you have?', options: ['Less than 2 years', '2 to 5 years', '6 to 9 years', '10 years or more'], required: false },
  { key: 'worked_here', kind: 'radio', label: 'Have you worked for Acme Outdoor before?', required: false },
  { key: 'why', kind: 'textarea', label: 'Why do you want to work at Acme Outdoor?', required: false },
  { key: 'certify', kind: 'checkbox', label: 'I certify that the information I have provided is true and accurate.' },
];
const consents = [
  { key: 'privacy', label: 'I have read and agree to the Acme Outdoor privacy policy', required: true },
  { key: 'talent_pool', label: 'I agree to be contacted about future job opportunities' },
];
const expect = { notice: /2 weeks/i, authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', salary: '110000', years: '6 to 9 years', worked_here: (v) => !v || v === 'No' };
const blank = ['why', 'certify', 'privacy', 'talent_pool'];

const human = (radio) => async (page) => {
  const q = (key) => `sr-screening-questions-form >>> [data-fixture="${key}"] > *`;
  await type(page, `${q('notice')} >>> input`, '2 weeks');
  await type(page, `${q('salary')} >>> input`, '110000');
  await choose(page, `${q('source')} >>> spl-autocomplete`, '', 'LinkedIn');
  await choose(page, `${q('years')} >>> spl-autocomplete`, '', '6 to 9 years');
  for (const [key, option] of [['authorized', 'Yes'], ['sponsorship', 'No']]) await (await page.$(`${q(key)} >>> spl-radio[label="${option}"]${radio === 'input' ? ' >>> input' : ''}`)).click();
};

const variant = (radio, note) => ({
  name: `SmartRecruiters — preliminary questions (second page), ${note}`,
  url: applyUrl('/screening'),
  page: oneclick({ questions, consents, radio }),
  expect, blank,
  human: human(radio),
});

export default [
  variant('', 'radios are <spl-radio role="radio"> elements'),
  variant('input', 'older radios with an input in a shadow root of their own'),
];
