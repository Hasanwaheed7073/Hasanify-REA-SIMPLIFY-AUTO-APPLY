/** Typeform: one question per screen, filled step after step while the applicant only presses OK. */
import { answerByHand, next, typeform, walk } from './_renderer.mjs';

const blocks = [
  { ref: 'a3651332e7fa6c9e', key: 'firstName', type: 'short_text', q: 'Before we start, what is your first name?', req: true },
  { ref: '567a2e02f18fd3e2', key: 'lastName', type: 'short_text', q: 'And your last name?', req: true },
  { ref: '4150e35efbf41b8a', key: 'email', type: 'email', q: 'What is your email address?', req: true },
  { ref: 'ce68e641-06d2-40c8-8dcd-8bfd97c57e7a', key: 'phone', type: 'phone_number', q: 'Phone number', req: true },
  { ref: 'd6b6724b54f245f8', key: 'zip', type: 'short_text', q: 'Zip code', req: true },
  { ref: '0b2f7c1e-1111-4c11-8b11-0a0a0a0a0a01', key: 'authorized', type: 'multiple_choice', q: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'], req: true },
  { ref: '0b2f7c1e-1111-4c11-8b11-0a0a0a0a0a02', key: 'sponsorship', type: 'multiple_choice', q: 'Will you now or in the future require visa sponsorship?', options: ['Yes', 'No'], req: true },
  { ref: '0b2f7c1e-1111-4c11-8b11-0a0a0a0a0a03', key: 'source', type: 'dropdown', q: 'How did you hear about us?', options: ['Google search', 'Instagram', 'LinkedIn', 'Friend'], req: true },
  { ref: '0b2f7c1e-1111-4c11-8b11-0a0a0a0a0a04', key: 'linkedin', type: 'short_text', q: 'What is your LinkedIn profile URL?' },
  { ref: '0b2f7c1e-1111-4c11-8b11-0a0a0a0a0a05', key: 'whyUs', type: 'long_text', q: 'Why do you want to work with us?', req: true },
];
const expect = {
  firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '(512) 555-0143', zip: '78704',
  authorized: 'Yes', sponsorship: 'No', source: 'LinkedIn', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example',
};
const hand = { ...expect, phone: '5125550143' };

export default {
  name: 'Typeform — one question at a time',
  url: 'https://harborline.typeform.com/to/Xy7ExAmp',
  page: typeform(blocks, { title: 'Harborline: analyst application' }),
  expect,
  blank: ['whyUs'],
  steps: (tab, api) => walk(tab, api, blocks, { expect, hand }),
  async human(page) {
    for (const [i, b] of blocks.entries()) {
      if (b.key in hand) await answerByHand(page, b, hand[b.key]);
      if (i < blocks.length - 1) await next(page, i);
    }
  },
};
