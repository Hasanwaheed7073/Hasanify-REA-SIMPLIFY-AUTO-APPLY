import { apply, routes, url, COMPANY, JOB, at, option } from './_clearcompany.mjs';
import { pickResume } from '../bamboohr/_person.mjs';
import { act } from '../taleo/_act.mjs';

/** ClearCompany, the pages after the first step: see _clearcompany.mjs for what is known about them (templates and scripts are real, the questions are made up). */
const type = async (page, where, text) => { await page.click(where, { count: 3 }); if (text) await page.keyboard.type(text); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); await page.mouse.click(3, 3); }; // the last click closes the calendar
const choose = async (page, where, text) => { await page.focus(where); await page.keyboard.type(text); await page.keyboard.press('Tab'); };
const pick = (page, key, text, nth = 1) => page.click(option(key, text, nth));
const present = (nth) => `.fieldItem:has(${at('to', nth)}) .present-date-option`;
const either = (...list) => Object.assign((v) => list.includes([v ?? ''].flat().join(' | ')), { toString: () => list.map((x) => `"${x}"`).join(' or ') });
const month = (m, name, y) => new RegExp(`^(?:0?${m}\\/\\d{1,2}\\/${y}|${name}\\w* \\d{1,2},? ${y})$`, 'i');

const contact = { street: /^1200 Barton Springs R(?:oa)?d(?:,? (?:Apt|Unit|#) ?4B)?$/i, city: 'Austin', state: 'Texas', zip: '78704', country: 'United States', phone: /^(?:\+?1?\D*512\D*555\D*0143)?$/ };
const jobs = { employer: 'Northwind Analytics', position: 'Senior Data Analyst', from: month(3, 'Mar', 2021), to: 'Present', duties: /dashboards/, employer1: 'Contoso Retail', position1: 'Data Analyst', from1: month(6, 'Jun', 2018), to1: month(2, 'Feb', 2021), duties1: /weekly sales/ };
const schools = { school: 'University of Texas at Austin', major: 'Statistics', degree: "Master's Degree", graduated: 'Yes', school1: 'Texas State University', major1: 'Mathematics', degree1: "Bachelor's Degree", graduated1: 'Yes' };
const jobBlank = ['why', 'contact', 'why1', 'contact1', 'employer2', 'from2', 'school2'];
const questions = { adult: 'Yes', authorized: 'Yes', sponsorship: 'No', before: either('No', ''), source: 'LinkedIn', pay: /110[,.]?000/, payPer: 'Salary', start: month(3, 'Mar', 2027) };
const questionsBlank = ['beforeWhen', 'crime', 'crimeWhat', 'hours', 'refName', 'refHow', 'refPhone', 'refMail', 'signature'];
const survey = { gender: 'Female', race: 'Asian', veteran: 'I am not a protected veteran' };

const JOBS = [['Northwind Analytics', 'Senior Data Analyst', '03/01/2021', '', 'Built dashboards and forecasting models for the retail team.'], ['Contoso Retail', 'Data Analyst', '06/01/2018', '02/28/2021', 'Owned weekly sales reporting and A/B test analysis.']];
const SCHOOLS = [['University of Texas at Austin', 'Statistics', "Master's Degree"], ['Texas State University', 'Mathematics', "Bachelor's Degree"]];
const addRow = (page, key) => page.evaluate((s) => { const view = document.querySelector(s).closest('.section-container').parentElement; view.querySelector('.add-row-button').id = 'add-now'; }, at(key)).then(() => page.click('#add-now')).then(() => page.evaluate(() => document.getElementById('add-now').removeAttribute('id')));
/** The applicant fills what is still empty on the first page. */
async function firstPage(page) {
  const empty = (where) => page.$eval(where, (n) => !n.value && !!n.offsetParent).catch(() => false);
  for (const [k, v] of [['street', '1200 Barton Springs Rd'], ['unit', 'Apt 4B'], ['city', 'Austin'], ['zip', '78704']]) if (await empty(at(k))) await type(page, at(k), v);
  if (await empty(at('country'))) await choose(page, at('country'), 'United States'); // empties the list of states
  if (await empty(at('state'))) await choose(page, at('state'), 'Texas');
  for (const [i, [employer, position, from, to, duties]] of JOBS.entries()) {
    if (!(await page.$(at('employer', i + 1)))) await addRow(page, 'employer');
    for (const [k, v] of [['employer', employer], ['position', position], ['from', from], ['to', to], ['duties', duties]]) if (v && await empty(at(k, i + 1))) await type(page, at(k, i + 1), v);
    if (!to && await empty(at('to', i + 1))) await page.click(present(i + 1));
  }
  for (const [i, [school, major, degree]] of SCHOOLS.entries()) {
    if (!(await page.$(at('school', i + 1)))) await addRow(page, 'school');
    for (const [k, v] of [['school', school], ['major', major]]) if (await empty(at(k, i + 1))) await type(page, at(k, i + 1), v);
    if (await empty(at('degree', i + 1))) await choose(page, at('degree', i + 1), degree);
    if (!(await page.$(`${option('graduated', 'Yes', i + 1)}:checked`))) await pick(page, 'graduated', 'Yes', i + 1);
  }
}
async function resume(page) { // "Upload" → "Upload File"
  if (await page.$('.qa-resume-upload .file-row')) return;
  await page.click('.qa-resume-upload button.file-upload'); await pickResume(page, '.qa-resume-upload .open input[type=file]');
  await page.waitForSelector('.qa-resume-upload .file-row[data-id="f1"]'); await page.click('.qa-resume-upload button.file-upload');
}
const next = async (page, step) => { await page.click('.submit-button'); await page.waitForFunction((n) => document.querySelector('.form-progress-holder .active')?.textContent === n, { timeout: 5000 }, step); };

/** Another city, no zip code, and the second school goes away. */
async function changes(page) {
  await type(page, at('city'), 'Round Rock'); await type(page, at('zip'), '');
  await page.evaluate((w) => { document.querySelector(w).closest('.section-repeatable').querySelector('.remove-row-button').id = 'remove-now'; }, at('school', 2)); await page.click('#remove-now'); await page.click('.bootbox [data-ask="confirm"]');
}
const changed = { expect: { city: 'Round Rock', state: 'Texas', employer: 'Northwind Analytics', employer1: 'Contoso Retail', school: 'University of Texas at Austin' }, blank: ['zip', 'school1', 'school2', 'employer2', 'from2'] };
/** The 19th of the month the calendar shows. → the date it wrote */
async function pickDay(page) {
  const box = at('start'); await page.click(box); await page.waitForSelector(`${box} + .datepicker .day`, { visible: true });
  await page.evaluate((w) => { [...document.querySelectorAll(`${w} + .datepicker .day`)].find((d) => d.textContent === '19').id = 'day-19'; }, box); await page.click('#day-19');
  return page.$eval(box, (n) => n.value);
}

export default [
  {
    name: 'ClearCompany — jobs and schools in rows, questions, availability grid, self-identification', url, page: apply({ page: 0 }), routes,
    steps: async (tab, { check, problems }) => {
      const { page } = tab;
      const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
      if (info.title !== JOB) problems.push(`job title: expected "${JOB}", got "${info.title}"`);
      if (info.company !== COMPANY && info.company !== 'Haldengrid') problems.push(`company: expected "${COMPANY}", got "${info.company}"`);
      await tab.settle({ quiet: 3000 }); await new Promise((r) => setTimeout(r, 1200)); // the site sends the file at once
      await check({ expect: { ...contact, resume: 'Jordan_Testwell_Resume.pdf', ...jobs, ...schools }, blank: jobBlank }, 'page 1');
      await firstPage(page); await resume(page); await act(tab, () => next(page, 'Page 2'));
      await check({ expect: questions, blank: questionsBlank }, 'page 2');
      for (const [key, text] of [['adult', 'Yes'], ['authorized', 'Yes'], ['sponsorship', 'No']]) if (!(await page.$(`${option(key, text)}:checked`))) await pick(page, key, text);
      for (const [key, text] of [['source', 'LinkedIn'], ['payPer', 'Salary']]) if (!(await page.$eval(at(key), (n) => n.value))) await choose(page, at(key), text);
      for (const [key, text] of [['pay', '110000'], ['start', '03/15/2027'], ['signature', 'Jordan Testwell']]) if (!(await page.$eval(at(key), (n) => n.value))) await type(page, at(key), text);
      await act(tab, () => next(page, 'Page 3'));
    },
    expect: { step: 'page 3', ...survey, tools: either('Tableau', '') },
    async human(page) {
      await firstPage(page); await resume(page); await next(page, 'Page 2');
      for (const [key, text] of [['adult', 'Yes'], ['authorized', 'Yes'], ['sponsorship', 'No'], ['before', 'No']]) await pick(page, key, text);
      await choose(page, at('source'), 'LinkedIn'); await type(page, at('pay'), '110000'); await choose(page, at('payPer'), 'Salary'); await type(page, at('start'), '03/15/2027'); await type(page, at('signature'), 'Jordan Testwell');
      await next(page, 'Page 3'); await choose(page, at('gender'), 'Female'); await choose(page, at('race'), 'Asian'); await choose(page, at('veteran'), 'I am not a protected veteran');
    },
  },
  {
    name: 'ClearCompany — a changed box, an emptied box and a removed row stay', url, page: apply({ page: 0 }), routes,
    steps: async (tab, { check }) => {
      const { page } = tab; await tab.settle({ quiet: 3000 }); await changes(page);
      await tab.settle({ quiet: 5000 }); await check(changed, 'changed by hand');
      await tab.fill(); await tab.settle({ quiet: 3000 });
    },
    ...changed,
    async human(page) { await firstPage(page); await changes(page); },
  },
  {
    // No key is pressed: the calendar writes the date by script, and the page gets no event for it.
    name: 'ClearCompany — a date picked in the calendar stays', url, page: apply({ page: 1 }), routes,
    steps: async (tab, { check, problems }) => {
      const { page } = tab; await tab.settle({ quiet: 2500 }); await check({ expect: { start: questions.start } }, 'as filled');
      const picked = await pickDay(page); if (!/\/19\//.test(picked)) problems.push(`the calendar did not work: "${picked}"`);
      await tab.settle({ quiet: 5000 }); await check({ expect: { start: picked } }, 'five seconds after the choice');
      await tab.fill(); await tab.settle({ quiet: 3000 }); await check({ expect: { start: picked } }, 'filled again');
    },
    expect: { start: /^\d\d\/19\/\d{4}$/ },
    async human(page) { await type(page, at('start'), '03/15/2027'); await pickDay(page); },
  },
];
