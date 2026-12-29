/**
 * TalentReef, steps "General Questions" and "Schedule": what restaurants ask, one after the other. Facts get answered; experience,
 * lifting, dismissals, shifts, days and everything about the applicant's wishes stay open, the applicant fills them in and goes on.
 */
import { app, at, next, press, radio, sleep, CONTACT } from './_app.mjs';

const YN = [['1', 'Yes'], ['2', 'No']];
const general = [
  { key: 'eligible', id: '15776', text: 'Are you legally eligible to work in the country you wish to work in?', options: YN },
  { key: 'eighteen', id: '10660', text: 'Are you 18 years of age or older?', options: YN },
  { key: 'before', id: '10661', text: 'Have you ever worked for this concept or franchise before?', options: YN },
  { key: 'position_years', id: '10662', text: 'How many years of experience do you have in the position you are applying for?', options: [['1', 'No experience'], ['2', 'Less than one year'], ['3', 'At least 1 to 3 years'], ['4', 'At least 4 or more years']] },
  { key: 'resigned', id: '10664', text: 'Have you ever been terminated or asked to resign from a job?', options: YN },
  { key: 'english', id: '10665', text: 'Can you speak, read and write English fluently?', options: YN },
  { key: 'lift', id: '10666', text: 'Can you lift up to 50 lbs?', options: YN },
  { key: 'beyond_hours', id: '10669', text: 'What are your thoughts on working beyond your normal scheduled hours?', options: [['1', 'I am happy to help when I am needed'], ['2', 'It depends on the day'], ['3', 'I work scheduled hours only']] },
  { key: 'flexible', id: '11513', text: 'Are you willing to work a flexible schedule including nights, weekends, and holidays?', options: YN },
  { key: 'in_school', id: '11514', text: 'Are you currently in school?', options: YN },
  { key: 'certified', id: '11515', text: 'Are you ServSafe Certified?', options: YN },
  { key: 'team', id: '11516', text: 'Please give details of any team building experience you have.', options: null },
];
const OPEN = ['position_years', 'resigned', 'lift', 'beyond_hours', 'flexible', 'certified', 'team'], DAYS = ['profile-scheduleType1', 'profile-scheduleType2', 'profile-scheduleShift1', 'profile-scheduleShift2', 'days', 'profile-changingSchedule'];
const facts = { eligible: 'Yes', eighteen: 'Yes', english: 'Yes', in_school: 'No' };

/** Everything the assistant left, answered by the applicant. */
async function byApplicant(page) {
  for (const q of general) if (q.options) { if (!await page.$(`input[name="select-${q.id}"]:checked`)) await radio(page, `select-${q.id}`, q.key in facts ? { Yes: 1, No: 2 }[facts[q.key]] : 2); } else if (!await page.$eval(`#select-${q.id}`, (e) => e.value)) { await page.click(`#select-${q.id}`); await page.keyboard.type('A relay team.'); }
}
export default {
  name: 'TalentReef — general questions and schedule', url: at('general-questions'),
  ...app({ employer: 'Sunny Side Diner', job: 'Full-Time Crew Member', place: 'Austin, TX', step: 'general-questions', general }),
  steps: async (tab, { check }) => {
    await check({ expect: { ...facts, before: (v) => !v || v === 'No' }, blank: OPEN }, 'general questions');
    await byApplicant(tab.page);
    await next(tab.page, 'schedule'); await sleep(1200); await tab.settle();
  },
  expect: { ...facts, position_years: 'Less than one year', team: 'A relay team.', 'profile-scheduleStart': 'Over 3 weeks' }, blank: DAYS,
  human: async (page) => { await byApplicant(page); await next(page, 'schedule'); await radio(page, 'profile-scheduleStart', 3); await sleep(50); },
};
