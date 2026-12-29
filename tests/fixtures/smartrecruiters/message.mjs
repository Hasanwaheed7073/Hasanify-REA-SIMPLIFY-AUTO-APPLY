import { applyUrl, oneclick, type } from './_oneclick.mjs';

/** A saved answer that names the employer. The company is in the address ("AcmeOutdoor") and in the page title. */
export default {
  name: 'SmartRecruiters — message to the hiring team from a saved answer: {company} is the employer',
  url: applyUrl(),
  page: oneclick(),
  profile: { customAnswers: [{ question: 'know about your interest working there', answer: 'I have followed {company} for years and would love to help your analytics team.', isRegex: false }] },
  expect: { message: 'I have followed Acme Outdoor for years and would love to help your analytics team.' },
  human: (page) => type(page, '#hiring-manager-message-input >>> textarea', 'I have followed Acme Outdoor for years and would love to help your analytics team.'),
};
