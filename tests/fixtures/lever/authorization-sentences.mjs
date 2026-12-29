import { SHORT, card, leverPage, person, url } from './_lever.mjs';

/**
 * Answers written as sentences. Such wordings are common on public application forms (seen mostly on other boards; the
 * Lever forms we looked at had plain Yes/No). The order is ours on purpose: employers list them in any order, and the
 * applicant, a U.S. citizen, must never be entered as somebody who needs sponsorship.
 */
export default {
  name: 'Lever — work authorization answers written as sentences',
  url,
  page: leverPage(SHORT, card('Work authorization', '5a', [
    ['authorized', 'dropdown', 'Are you legally authorized to work in the United States?', ['I require sponsorship to work in the United States', 'I am not authorized to work in the United States', 'I am authorized to work in the United States for any employer']],
    ['fullTime', 'multiple-choice', 'Are you legally authorized to work full-time in the country where this job is based?', ['Yes, but I will need sponsorship in the future.', 'Yes, without any restriction.', 'No, I need sponsorship now.']],
    ['future', 'multiple-choice', 'Will you now or in the future require sponsorship for a work visa?', ['Yes, I will need a visa', 'No, I can work for any employer without sponsorship']],
  ])),
  expect: {
    name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com',
    authorized: 'I am authorized to work in the United States for any employer', fullTime: 'Yes, without any restriction.', future: 'No, I can work for any employer without sponsorship',
  },
  human: async (page) => {
    const p = person(page);
    await p.type('name', 'Jordan Testwell'); await p.type('email', 'jordan.testwell@example.com');
    await p.choose('authorized', 'I am authorized to work in the United States for any employer'); await p.tick('fullTime', 'Yes, without any restriction.'); await p.tick('future', 'No, I can work for any employer without sponsorship');
  },
};
