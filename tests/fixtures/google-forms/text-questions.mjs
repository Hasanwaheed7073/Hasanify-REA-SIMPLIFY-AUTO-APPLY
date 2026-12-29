/**
 * Google Forms: small employers ask everything as free text. The questions are short paraphrases of
 * wordings met on four public forms, each of which got a wrong or half answer there.
 */
import { byHand, gform } from './_form.mjs';

const items = [
  { key: 'name', t: 'text', q: 'Name', help: 'First and last name', req: true },
  { key: 'email', t: 'text', q: 'Email', req: true },
  { key: 'phone', t: 'text', q: 'Phone number', req: true },
  { key: 'address', t: 'paragraph', q: 'Address', req: true }, // the only address question: needs the whole address
  { key: 'source', t: 'text', q: 'How did you hear about the position? (Social, job site, website, referral)', req: true },
  { key: 'linkedin', t: 'text', q: 'LinkedIn profile' },
  { key: 'salary', t: 'text', q: 'Desired salary', req: true },
  { key: 'pasteResume', t: 'paragraph', q: 'Paste your resume below. (Bonus: a link to a shared document works too.)', req: true },
  { key: 'whyApply', t: 'paragraph', q: 'Tell us why you are applying and which of your skills fit this team', req: true },
  { key: 'highSchool', t: 'text', q: 'High school attended and dates', req: true },
  { key: 'aboutUs', t: 'paragraph', q: 'Please let us know how you learned about us, why you are interested, and what you want to do next', req: true },
  { key: 'goodFit', t: 'paragraph', q: 'What makes you a good fit for this role?' }, // not from those forms: a question every employer asks
  { key: 'references', t: 'paragraph', q: 'Names and phone numbers of two professional references' },
  { key: 'coverLetter', t: 'paragraph', q: 'Cover letter' },
];
const answers = {
  name: 'Jordan Testwell', email: 'jordan.testwell@example.com', phone: '512-555-0143', address: '1200 Barton Springs Rd, Apt 4B, Austin, TX 78704',
  source: 'LinkedIn', linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', salary: '110000', coverLetter: 'Dear Hiring Team, I would love to help your analytics team grow.',
};

export default {
  name: 'Google Forms — free-text questions that look like something else',
  url: 'https://docs.google.com/forms/d/e/1FAIpQLSdOakridgeCyclesExampleForm0000000000000000000000000/viewform',
  page: gform({ title: 'Oakridge Cycles: customer support application', about: 'Tell us a little about yourself.', items, receipt: false }),
  expect: {
    name: /^Jordan (Lee )?Testwell$/, email: answers.email, phone: /512.*555.*0143/, address: /1200 Barton Springs Rd.*Austin.*(TX|Texas).*78704/,
    source: /LinkedIn$/i, linkedin: answers.linkedin, salary: /110,?000/, coverLetter: /^Dear Hiring Team/,
  },
  blank: ['pasteResume', 'whyApply', 'highSchool', 'aboutUs', 'goodFit', 'references'],
  human: (page) => byHand(page, items, answers),
};
