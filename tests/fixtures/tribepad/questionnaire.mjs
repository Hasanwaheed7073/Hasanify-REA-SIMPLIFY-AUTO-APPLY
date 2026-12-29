import { listed, select, sleep, write } from '../jobylon/_tools.mjs';
import { choice, day, input, radios, step, words } from './_form.mjs';

const url = 'https://kestrelhousing.tribepad.com/members/modules/job/questionnaire.php?job_id=1651';
const NOTICE = ['1 week', '2 weeks', '4 weeks', 'More than 4 weeks'];
const HEARD = ['Council website', 'Friend or colleague', 'Indeed', 'LinkedIn', 'Local newspaper', 'Other'];
const pick = (p, n, i) => p.click(`#q_${n}_${i}`);

/** What only the applicant can say, or what is never typed for them. */
const UK = [
  radios(1, 'Do you have the right to work in the UK?'),
  radios(2, 'Will you require sponsorship to work in the UK, now or in the future?'),
  words(3, 'National Insurance number'),
  radios(4, 'Are you related to any councillor or employee of Kestrel Housing?'),
  radios(5, 'Do you hold a full UK driving licence and have access to a car for work?'),
  radios(6, 'Do you have any unspent criminal convictions?'),
];
const UK_LEFT = ['q_1', 'q_2', 'q_3', 'q_4', 'q_5', 'q_6'];

async function chooseDay(p, d, m, y) { for (const [c, v] of [['day', d], ['month', m], ['year', y]]) await select(p, `.combodate .${c}`, v); }
const START = step({ form: day(1, 'When would you be able to start?') + choice(2, 'What is your notice period?', NOTICE) });

export default [{
  name: 'Tribepad — British questions: right to work, NI number, relatives, licence and convictions are left',
  url, page: step({ form: UK.join('') + choice(8, 'Where did you hear about this vacancy?', HEARD) + choice(9, 'What is your notice period?', NOTICE) }),
  expect: { q_8: 'LinkedIn', q_9: '2 weeks' }, blank: UK_LEFT,
  async human(p) { await select(p, '#q_8', 'LinkedIn'); await select(p, '#q_9', '2 weeks'); },
  steps: (tab, { problems }) => listed(tab, problems, { open: [/right to work/i, /related to any/i, /criminal/i] }),
}, {
  // The scheme gives an interview to disabled people who ask for it. Whether to use it is the applicant's decision, also with "no disability" in the profile.
  name: 'Tribepad — the Disability Confident scheme is left to the applicant; the question about a disability is answered',
  url, page: step({ form: radios(1, 'Do you consider yourself to have a disability as defined by the Equality Act 2010?', ['Yes', 'No', 'Prefer not to say']) + radios(2, 'Are you applying under the Disability Confident scheme (guaranteed interview)?') + radios(3, 'Do you wish to be considered under the Guaranteed Interview Scheme?') }),
  expect: { q_1: 'No' }, blank: ['q_2', 'q_3'], human: (p) => pick(p, 1, 1),
}, {
  // The lists start on the month and the year of today, without a day: nobody has answered yet.
  name: 'Tribepad — a date as three lists that already show this month and this year',
  url, page: START, expect: { q_1: '2027-03-15', q_2: '2 weeks' },
  async human(p) { await chooseDay(p, '15', 'March', '2027'); await select(p, '#q_2', '2 weeks'); },
}, {
  // The box shows "15 Mar 2027" and takes 15/03/2027 too; the site keeps 2027-03-15 in a hidden box, or nothing when it can't read the date.
  name: 'Tribepad — a date box that says nothing about its format on a British page',
  url, page: step({ now: 2, heading: 'Profile Builder', form: input('available_from', 'Available from', { cls: 'iso-date' }) + input('city', 'City') }),
  expect: { available_from: '2027-03-15', city: 'Austin' },
  async human(p) { await write(p, '#available_from', '15/03/2027'); await p.keyboard.press('Escape'); await write(p, '#city', 'Austin'); },
}];

const filled = { q_1: '2027-03-15', q_2: '2 weeks' }, mine = { q_1: '2027-03-18', q_2: '4 weeks' };
async function edit(p) { await select(p, '.combodate .day', '18'); await select(p, '#q_2', '4 weeks'); }
const human = async (p) => { await chooseDay(p, '15', 'March', '2027'); await select(p, '#q_2', '2 weeks'); await edit(p); };
export { START, UK, UK_LEFT, chooseDay, edit, filled, human, mine, pick, sleep, url };
