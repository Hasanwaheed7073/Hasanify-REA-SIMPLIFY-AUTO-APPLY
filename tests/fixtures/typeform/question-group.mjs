/** Typeform "question group": several questions on one screen, text boxes are <input type="inline_group">. */
import { answerByHand, next, typeform, walk } from './_renderer.mjs';

const blocks = [
  { ref: 'bdf2849d-4047-41a3-ba52-45e5ae6794e5', type: 'inline_group', title: 'Question group 1', about: 'You must currently live in the United States to be eligible.', fields: [
    { key: 'firstName', slug: 'first_name', type: 'short_text', q: 'What is your first name?', req: true },
    { key: 'lastName', slug: 'last_name', type: 'short_text', q: 'What is your last name?', req: true },
    { key: 'email', slug: 'email_address', type: 'email', q: 'What is your email address?', req: true },
    { key: 'zip', slug: 'zip_code', type: 'short_text', q: 'What is your ZIP code?', req: true },
  ] },
  { ref: '746fbd52-4050-46ac-b70b-b26058b0b348', type: 'inline_group', title: 'Question group 2', about: 'A few questions about the role.', fields: [
    { key: 'sponsorship', slug: 'sponsorship', type: 'multiple_choice', q: 'Do you need sponsorship to work in the United States?', options: ['Yes', 'No'], req: true },
    { key: 'startDate', slug: 'start_date', type: 'date', q: 'What is your earliest start date?', req: true },
    { key: 'languages', slug: 'languages', type: 'multiple_choice', multi: true, q: 'Which languages do you speak?', options: ['English', 'French', 'Spanish'], req: true },
    { key: 'source', slug: 'source', type: 'dropdown', q: 'How did you hear about us?', options: ['Newsletter', 'LinkedIn', 'School'] },
    { key: 'whyUs', slug: 'why_us', type: 'short_text', q: 'In one sentence, why do you want to join?' },
  ] },
];
const expect = {
  firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', zip: '78704',
  sponsorship: 'No', startDate: '2027-03-15', languages: ['English', 'Spanish'], source: 'LinkedIn',
};

export default {
  name: 'Typeform — question groups (several questions per screen)',
  url: 'https://form.typeform.com/to/Gr0upEx1',
  page: typeform(blocks, { title: 'Larkfield fellowship application' }),
  expect,
  blank: ['whyUs'],
  steps: (tab, api) => walk(tab, api, blocks, { expect, hand: expect }),
  async human(page) {
    for (const f of blocks[0].fields) await answerByHand(page, f, expect[f.key]);
    await next(page, 0);
    for (const f of blocks[1].fields) if (f.key in expect) await answerByHand(page, f, expect[f.key]);
  },
};
