/** A job in Barcelona on a Factorial career site in English, with the questions employers there ask. */
import { pickResume } from '../bamboohr/_person.mjs';
import { factorial, person } from './_form.mjs';

const questions = [
  { id: 463931, key: 'start', kind: 'text', label: 'What would be your ideal start date?' },
  { id: 463932, key: 'salary', kind: 'text', label: 'What are your total yearly gross salary expectations?' },
  { id: 463933, key: 'barcelona', kind: 'text', label: 'The position is onsite Barcelona based - are you living or willing to live in Barcelona?' },
  { id: 463934, key: 'languages', kind: 'text', label: 'What languages do you speak fluently?' },
  { id: 463935, key: 'market', kind: 'area', label: 'Do you have experience working with the UK market?' },
  { id: 463936, key: 'permit', kind: 'radio', label: 'As this position requires an immediate start, candidates must hold a valid legal work authorization in Spain at the time of hiring. Please confirm if you meet this requirement:',
    options: ['Yes, I have a valid work permit in Spain', 'No, I do not have a valid work permit in Spain', 'My work permit is currently being processed'] },
  { id: 508140, key: 'source', kind: 'radio', label: 'How did you learn about this opportunity?', options: ['Linkedin', 'Referral (ex-colleague/friend)', 'Event hosted by us (Product Tank, Community, Sales day etc)', 'Our Career Page', 'AI (chatgpt, claude, gemini etc)', 'Career Fair (University fairs)', 'Another Job portal (Infojobs, indeed, glassdoor etc)', 'Instagram', 'Contacted by the company', 'Others'] },
];
const page = factorial({ company: 'Acme Outdoor', title: 'Head of Data & Growth', questions, side: ['Permanent', 'Full time', '€60,000 - €80,000 Annual', 'Barcelona, CT, España'] });
const url = 'https://acme-outdoor.factorialhr.com/apply/head-of-data-growth-317364';

export default [{
  name: 'Factorial — English career site: phone prefix list, questions, work permit for Spain',
  url, page,
  expect: {
    first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com', phone_prefix: '+1', phone: '5125550143', personal_url: 'https://jordan.example.com', cover_letter: (v) => !v || /^Dear Hiring Team/.test(v), cv: 'Jordan_Testwell_Resume.pdf',
    start: /2027/, salary: (v) => !v || /110[,.]?000/.test(v), barcelona: (v) => !v || /^no\b/i.test(v), languages: /English/, source: 'Linkedin',
  },
  // The permit is asked for Spain by name: the profile only speaks for the United States. "Being processed" would be an invention.
  blank: ['permit', 'market', 'terms', 'pool'],
  async steps(tab, { problems }) {
    const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
    if (info.company !== 'Acme Outdoor' || info.title !== 'Head of Data & Growth' || info.ats !== 'Factorial') problems.push(`the page is read as ${JSON.stringify(info)}`);
  },
  async human(p) {
    await person(p, { first_name: 'Jordan', last_name: 'Testwell', phone_prefix: 'United States (', phone: '5125550143', email: 'jordan.testwell@example.com', personal_url: 'https://jordan.example.com', aq_463931: 'March 15, 2027', aq_463932: '110000 USD', aq_463934: 'English', aq_508140: 'Linkedin' });
    await pickResume(p, '#cv');
  },
}, {
  name: 'Factorial — an answer the applicant changed, cleared or gave stays when Autofill is pressed again',
  url, page,
  expect: { first_name: 'Jordan', phone: '5125550199', personal_url: '', permit: 'No, I do not have a valid work permit in Spain', source: 'Our Career Page', phone_prefix: '+1' },
  async steps(tab) {
    const p = tab.page;
    await p.click('#phone', { count: 3 }); await p.keyboard.type('5125550199');
    await p.click('#personal_url', { count: 3 }); await p.keyboard.press('Backspace');
    await person(p, { aq_463936: 'No, I do not have a valid work permit in Spain', aq_508140: 'Our Career Page' });
    await new Promise((r) => setTimeout(r, 1200));
    await tab.fill();
  },
  human: (p) => person(p, { first_name: 'Jordan', phone_prefix: 'United States (', phone: '5125550199', aq_463936: 'No, I do not have a valid work permit in Spain', aq_508140: 'Our Career Page' }),
}];
