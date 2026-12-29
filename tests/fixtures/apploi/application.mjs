/**
 * Apploi, the long application of jobs with questions of their own. Everything but the personal block lies in closed accordions; the
 * applicant presses "EXPAND ALL" once the personal block is filled. (From the site's public script; what the server fills in from an
 * uploaded resume is left out.)
 */
import { at, full, pick, press, sleep, write } from './_form.mjs';

const YN = ['Yes', 'No'];
const questions = [
  { key: 'authorized', id: 7001, type: 'single', text: 'Are you legally authorized to work in the United States?', options: YN },
  { key: 'heard', id: 7002, type: 'single', text: 'How did you hear about this position?', options: ['Indeed', 'LinkedIn', 'Job fair', 'A current employee'] },
  { key: 'shifts', id: 7003, type: 'multi', text: 'Which shifts are you able to work?', options: ['7 am - 3 pm', '3 pm - 11 pm', '11 pm - 7 am'] },
  { key: 'start', id: 7004, type: 'date', text: 'What is the earliest date you can start?' },
  { key: 'availability', id: 7005, type: 'times', text: 'When are you available to work?', optional: true },
  { key: 'why', id: 7006, type: 'text', text: 'Why do you enjoy caring for older people?', optional: true },
];
const PERSON = { first: 'Jordan', last: 'Testwell', address: /^1200 Barton Springs R(oa)?d\b/, city: 'Austin', state: 'Texas', zip: '78704', country: 'United States', phone: '5125550143' };
const SCHOOLS = [
  { school: /University of Texas at Austin/, major: 'Statistics', level: /Master/, from: /^2016-08/, to: /^2018-05/, graduated: 'yes' },
  { school: /Texas State/, major: 'Mathematics', level: /Bachelor/, from: /^2012-08/, to: /^2016-05/, graduated: 'yes' },
];
const JOBS = [
  { employer: 'Northwind Analytics', title: 'Senior Data Analyst', description: /dashboards/, from: /^2021-03/, current: 'yes' },
  { employer: 'Contoso Retail', title: 'Data Analyst', description: /sales reporting/, from: /^2018-06/, to: /^2021-02/ },
];
const flat = (name, list) => Object.assign({}, ...list.map((r, i) => Object.fromEntries(Object.entries(r).map(([k, v]) => [`${name}${i + 1}_${k}`, v]))));
const EXPANDED = { ...flat('edu', SCHOOLS), ...flat('work', JOBS), authorized: 'Yes', heard: 'LinkedIn', start: '2027-03-15' };

/** The month arrows until the month is there, then the day. */
async function calendar(page, date) {
  const [y, m, d] = date.split('-').map(Number), want = y * 12 + m - 1;
  await page.waitForSelector('.react-datepicker');
  for (let i = 0; i < 260; i++) {
    const now = await page.$eval('.react-datepicker__current-month', (e) => { const t = new Date(`${e.textContent} 1`); return t.getFullYear() * 12 + t.getMonth(); });
    if (now === want) break;
    await page.click(`.react-datepicker__navigation--${now > want ? 'previous' : 'next'}`);
  }
  await page.click(`.react-datepicker__day--0${String(d).padStart(2, '0')}:not(.react-datepicker__day--outside-month)`);
  await sleep(40);
}

export default {
  name: 'Apploi — long application in accordions', url: at('apply/10001748896'), page: full({ job: 'Certified Nursing Assistant (CNA)', company: 'Willow Creek Care Center', questions }),
  steps: async (tab, { check }) => {
    await check({ expect: PERSON }, 'personal block');
    await tab.page.click('#all'); await sleep(1500); await tab.settle({ timeout: 60000 });
  },
  expect: { ...PERSON, ...EXPANDED }, blank: ['shifts', 'availability', 'why'],
  human: async (page) => {
    for (const [k, v] of [['Address', '1200 Barton Springs Rd Apt 4B'], ['City', 'Austin'], ['Postal Code', '78704'], ['e.g. +1-555-555-5555', '512-555-0143']]) await write(page, `input[placeholder="${k}"]`, v);
    await pick(page, 'State', 'Texas'); await pick(page, 'Country', 'United States');
    await page.click('#all'); await sleep(100);
    await press(page, '.ui.button', '+ Add more education'); await press(page, '.ui.button', '+ Add more experience'); await sleep(60);
    const nth = async (list, i, box) => (await page.$$(`${list} ${box}`))[i];
    const type = async (list, i, box, v) => { await (await nth(list, i, box)).click(); await page.keyboard.type(v); };
    const day = async (list, i, words, date) => { await (await nth(list, i, `input[placeholder="${words}"]`)).click(); await calendar(page, date); };
    for (const [i, r] of [['The University of Texas at Austin', 'Statistics', 'Master of Science'], ['Texas State University', 'Mathematics', 'Bachelor of Science']].entries()) for (const [n, box] of ['School', 'Major (Optional)', 'Education Level'].entries()) await type('.EducationItem', i, `[placeholder="${box}"]`, r[n]);
    for (const [i, r] of [['Northwind Analytics', 'Senior Data Analyst', 'Built dashboards.'], ['Contoso Retail', 'Data Analyst', 'Owned sales reporting.']].entries()) for (const [n, box] of ['[placeholder="Employer"]', '[placeholder="Title"]', 'textarea'].entries()) await type('.ExperienceItem', i, box, r[n]);
    for (const label of await page.$$('.EducationItem .checkbox label')) await label.click();
    await (await page.$('.ExperienceItem .checkbox label')).click();
    await day('.EducationItem', 0, 'Start Date', '2016-08-01'); await day('.EducationItem', 0, 'End Date', '2018-05-01');
    await day('.EducationItem', 1, 'Start Date', '2012-08-01'); await day('.EducationItem', 1, 'End Date', '2016-05-01');
    await day('.ExperienceItem', 0, 'Start Date', '2021-03-01'); await day('.ExperienceItem', 1, 'Start Date', '2018-06-01'); await day('.ExperienceItem', 0, 'End Date', '2021-02-01');
    await page.click('input[placeholder="Select a date"]'); await calendar(page, '2027-03-15');
    for (const t of ['Yes', 'LinkedIn']) await press(page, '.radio.checkbox label', t);
  },
};
