import { applyUrl, choose, oneclick, press, type } from './_oneclick.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const JOBS = ['Senior Data Analyst / Northwind Analytics / 2021-03 / present', 'Data Analyst / Contoso Retail / 2018-06 / 2021-02'];
const DEGREES = ['University of Texas at Austin / Master of Science, Statistics / 2016-08 / 2018-05', 'Texas State University / Bachelor of Science, Mathematics / 2012-08 / 2016-05'];
const sorted = (want) => (got) => JSON.stringify([...(got ?? [])].sort()) === JSON.stringify([...want].sort());

const field = (test) => `[data-test="${test}"]`;
async function job(page, title, company, from, to) {
  await type(page, `${field('job-title-autocomplete')} >>> input`, title);
  await type(page, `${field('company-autocomplete')} >>> input`, company);
  await type(page, `${field('experience-date-from')} spl-date-field >>> input`, from);
  if (to) await type(page, `${field('experience-date-to')} spl-date-field >>> input`, to);
  else await (await page.$(`${field('experience-current')} spl-checkbox >>> input`)).click();
  await page.keyboard.press('Tab');
  await sleep(300);
}
async function degree(page, school, title, major, from, to) {
  await choose(page, field('institution-autocomplete'), school, school);
  await type(page, `${field('education-major')} >>> input`, major);
  await type(page, `${field('education-degree')} >>> input`, title);
  await type(page, `${field('education-date-from')} spl-date-field >>> input`, from);
  await type(page, `${field('education-date-to')} spl-date-field >>> input`, to);
  await page.keyboard.press('Tab');
  await sleep(300);
}

/** The applicant opened the editor: what is typed into it has to be right, and Save has to accept it. */
const opened = {
  name: 'SmartRecruiters — experience editor the applicant opened: title and company searches, month pickers, "I currently work here"',
  url: applyUrl(),
  page: oneclick(),
  before: async (tab) => { await press(tab.page, 'add-experience'); await sleep(300); },
  expect: { experience: JOBS[0] },
  async steps(tab, { check }) {
    await check({
      expect: { job_title: 'Senior Data Analyst', job_company: 'Northwind Analytics', job_from: '2021-03', job_current: 'true', job_description: /^(Built dashboards.*)?$/ },
      blank: ['job_to'], // a current job has no end
    }, 'before Save');
    await press(tab.page, 'experience-save');
    await sleep(300);
  },
  async human(page) {
    await press(page, 'add-experience');
    await job(page, 'Senior Data Analyst', 'Northwind Analytics', '2021-03-01');
    await press(page, 'experience-save');
    await sleep(300);
  },
};

/** The same editor opened a second time: the first job is saved and its editor is gone, so this one is for the next job. */
const second = {
  name: 'SmartRecruiters — experience editor opened again after the first job was saved: the second job',
  url: applyUrl(),
  page: oneclick(),
  expect: { experience: [JOBS[0]], job_from: '2018-06', job_to: '2021-02', job_title: 'Data Analyst', job_company: 'Contoso Retail', job_description: /^(Owned weekly.*)?$/ },
  blank: ['job_current'],
  async before(tab) { // the first job entered by hand
    await press(tab.page, 'add-experience');
    await job(tab.page, 'Senior Data Analyst', 'Northwind Analytics', '2021-03-01');
  },
  async steps(tab) {
    await press(tab.page, 'experience-save');
    await sleep(300);
    await press(tab.page, 'add-experience');
    await sleep(3000); // the assistant looks again after a click on a button
    await tab.settle();
  },
  async human(page) {
    await press(page, 'add-experience');
    await job(page, 'Senior Data Analyst', 'Northwind Analytics', '2021-03-01');
    await press(page, 'experience-save');
    await sleep(300);
    await press(page, 'add-experience');
    await job(page, 'Data Analyst', 'Contoso Retail', '2018-06-01', '2021-02-01');
  },
};

/** Both sections start empty with an "Add" button; an entry only exists once its editor was saved. */
const all = {
  name: 'SmartRecruiters — jobs and degrees: "Add" opens an editor, "Save" keeps the entry',
  url: applyUrl(),
  page: oneclick(),
  expect: { experience: sorted(JOBS), education: sorted(DEGREES) },
  async human(page) {
    for (const [title, company, from, to] of [['Senior Data Analyst', 'Northwind Analytics', '2021-03-01'], ['Data Analyst', 'Contoso Retail', '2018-06-01', '2021-02-01']]) {
      await press(page, 'add-experience');
      await job(page, title, company, from, to);
      await press(page, 'experience-save');
      await sleep(300);
    }
    for (const entry of [['University of Texas at Austin', 'Master of Science', 'Statistics', '2016-08-01', '2018-05-01'], ['Texas State University', 'Bachelor of Science', 'Mathematics', '2012-08-01', '2016-05-01']]) {
      await press(page, 'add-education');
      await degree(page, ...entry);
      await press(page, 'education-save');
      await sleep(300);
    }
  },
};

export default [opened, second, all];
