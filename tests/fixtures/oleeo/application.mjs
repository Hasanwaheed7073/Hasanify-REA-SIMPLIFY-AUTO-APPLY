/** British questions on an Oleeo address. Everything from memory (see _form.mjs). */
import { readAs, select, sleep, write } from '../jobylon/_tools.mjs';
import { address, list, oleeo, radios, text } from './_form.mjs';

const url = 'https://harbours.tal.net/vx/lang-en-GB/mobile-0/appcentre-ext/brand-2/candidate/application/20417/en-GB';
const box = (n) => `[name="datafield_${n}_1_1"]`;
const person = list(5001, 'Title', ['Mr', 'Mrs', 'Miss', 'Ms', 'Mx', 'Dr', 'Other']) + text(5002, 'First name(s)') + text(5003, 'Surname') + text(5004, 'Preferred name') + text(5005, 'Email address', { type: 'email' }) + text(5006, 'Confirm email address', { type: 'email' }) + text(5007, 'Mobile telephone number', { type: 'tel' }) + text(5008, 'National Insurance number', { hint: 'It is on your payslip or P60, for example QQ 12 34 56 C.' });
const work = text(5201, 'Notice period') + text(5202, 'Current salary (£)') + text(5203, 'Salary expectation') + list(5204, 'Where did you see this vacancy advertised?', ['Civil Service Jobs', 'Employer website', 'LinkedIn', 'National newspaper', 'Other'])
  + radios(5205, 'Do you have the right to work in the UK?') + radios(5206, 'Do you wish to be considered under the Disability Confident Scheme?', ['Yes', 'No'], 'The scheme offers an interview to disabled applicants who meet the minimum criteria.') + text(5207, 'Do you need any reasonable adjustments for the interview?');

const ME = { 5002: 'Jordan', 5003: 'Testwell', 5004: 'Jo', 5005: 'jordan.testwell@example.com', 5006: 'jordan.testwell@example.com', 5007: /^(?:\+?1)?5125550143$/ };
const HOME = { 5101: /1200 Barton Springs Rd/, 5103: 'Austin', 5105: '78704', 5106: 'United States of America' };
const details = async (page) => { for (const [k, v] of Object.entries({ ...ME, 5007: '+15125550143' })) await write(page, box(k), v); };
const lines = async (page) => { await page.click('#manual'); await page.waitForSelector('#lines', { visible: true }); };
const edit = async (page) => { await write(page, box(5002), 'Jo'); await write(page, box(5004), ''); await select(page, box(5001), 'Mx'); };
const MINE = { 5001: 'Mx', 5002: 'Jo', 5003: 'Testwell' };

export default [{
  name: 'Oleeo — British personal details; title and National Insurance number are left',
  url, page: oleeo({ form: person }), expect: ME, blank: ['5001', '5008'], human: details,
}, {
  name: 'Oleeo — an American address after "Enter address manually"; the postcode search is not pressed',
  url, page: oleeo({ step: 'Address', form: address() }), expect: HOME,
  async steps(tab, { problems }) {
    await lines(tab.page); await tab.settle({ quiet: 1500 }); await tab.fill();
    if (await tab.page.evaluate(() => window.__searched)) problems.push('the search for British postcodes was pressed for an American address');
  },
  async human(page) { await lines(page); await write(page, box(5101), '1200 Barton Springs Rd'); await write(page, box(5103), 'Austin'); await write(page, box(5105), '78704'); await select(page, box(5106), 'United States'); },
}, {
  name: 'Oleeo — notice period and source; pay in pounds, right to work, Disability Confident and adjustments are left',
  url, page: oleeo({ step: 'About your application', form: work }),
  expect: { 5201: /^2 weeks$/i, 5203: (v) => !v || /110[ .,]?000/.test(v), 5204: 'LinkedIn' }, blank: ['5202', '5205', '5206', '5207'],
  async human(page) { await write(page, box(5201), '2 weeks'); await select(page, box(5204), 'LinkedIn'); },
}, {
  name: 'Oleeo — job title, employer and job board',
  url, page: oleeo({ form: text(5002, 'First name(s)') + text(5003, 'Surname') }), expect: { 5002: 'Jordan', 5003: 'Testwell' },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Data Analyst', company: /Harbours$/, ats: true }),
  human: async (page) => { await write(page, box(5002), 'Jordan'); await write(page, box(5003), 'Testwell'); },
}, {
  name: 'Oleeo — changed and cleared answers stay that way, also after pressing Autofill again',
  url, page: oleeo({ form: person }), expect: MINE, blank: ['5004', '5008'],
  async steps(tab, { check }) {
    await check({ expect: { 5002: 'Jordan', 5004: 'Jo' } }, 'filled');
    await edit(tab.page); await sleep(10500); await tab.settle();
    await check({ expect: MINE, blank: ['5004'] }, 'after the re-checks');
    await tab.fill();
  },
  human: async (page) => { await details(page); await edit(page); },
}];
