import { application, SECTIONS } from './_birddog.mjs';
import { pickResume } from '../bamboohr/_person.mjs';
import { act } from '../taleo/_act.mjs';

/** BirdDogHR: see _birddog.mjs for the page. The steps are those of a live job; the answers below are what the site keeps. */
const url = 'https://jobs.ourcareerpages.com/jobapplication/4100200?appsource=HALDENBOARD';
const routes = { '/jobapplication/ParseResume': { body: '{"ok":true}', type: 'application/json', delay: 700 } };
const JOB = 'Data Analyst', EMPLOYER = 'Halden Grid';
const contact = { email: 'jordan.testwell@example.com', first: 'Jordan', last: 'Testwell', street: /^1200 Barton Springs Rd,? (?:Apt|Unit|#) ?4B$/i, city: 'Austin', state: 'TX', zip: '78704', phone: /512\D*555\D*0143/, linkedin: /linkedin\.com\/in\/jordan-testwell-example/ };
const contactBlank = ['altPhone', 'workedWhen', 'texts', 'facebook', 'skype', 'more', 'jobOther', 'job3', 'school3'];
const month = (m, name, y) => `(?:0?${m}\\/(?:\\d{1,2}\\/)?${y}|${name}\\w* ${y}|${y}-0?${m}(?:-\\d\\d)?)`;
// The end date is required and free text. What the site wants there for the job they still have, only the applicant can say: a person writes "Present".
const job1 = new RegExp(`^Senior Data Analyst \\/ Northwind Analytics \\/ ${month(3, 'Mar', 2021)} \\/ (?:Present|Current)$`, 'i');
const ended1 = new RegExp(`^Senior Data Analyst \\/ Northwind Analytics \\/ ${month(3, 'Mar', 2021)} \\/ ${month(10, 'Oct', 2026)}$`, 'i');
const job2 = new RegExp(`^Data Analyst \\/ Contoso Retail \\/ ${month(6, 'Jun', 2018)} \\/ ${month(2, 'Feb', 2021)}$`, 'i');
const filled2 = new RegExp(job2.source.replace('^', '^(?:open: )?'), 'i'); // saved or not
const school1 = new RegExp(`^University of Texas at Austin \\/ Statistics \\/ (?:${month(8, 'Aug', 2016)})? \\/ ${month(5, 'May', 2018)}$`, 'i');
const school2 = new RegExp(`^Texas State University \\/ Mathematics \\/ (?:${month(8, 'Aug', 2012)})? \\/ ${month(5, 'May', 2016)}$`, 'i');
const either = (...list) => Object.assign((v) => list.includes(v ?? ''), { toString: () => list.map((x) => `"${x}"`).join(' or ') });
const page1 = { expect: { ...contact, workedHere: either('NO', ''), job1: new RegExp(`^open: Senior Data Analyst \\/ Northwind Analytics \\/ ${month(3, 'Mar', 2021)} \\/ ?$`, 'i'), school1, school2, jobText: /^open: .*dashboards/i }, blank: [...contactBlank, 'job2'] };
const LISTED = ['End Date: Your present job has no end date. What does this site want here?', '1 more job to add: Save the open job. Then the next one is added.'];
const answersOnly = { authorized: 'Yes', sponsorship: 'No' };
const surveys = { race: 'Asian', sex: 'Female', veteran: 'Non-Veteran' };

const box = (section, key, nth = 1) => { const n = SECTIONS.findIndex((s) => s.id === section), i = SECTIONS[n].fields.findIndex((f) => f.key === key), many = SECTIONS[n].many; return `#${section} ${many ? `.singleItemEnclosure:nth-child(${nth}) .addEditTemplate ` : '> '}.displayFieldGroup[index="${i}"] .inputField`; };
const type = async (page, at, text) => { await page.click(at, { count: 3 }); if (text) await page.keyboard.type(text); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); };
const choose = async (page, at, text) => { await page.focus(at); await page.keyboard.type(text); await page.keyboard.press('Tab'); };
const manual = (page) => page.click('#entryTypeManualEntry');
const proceed = async (page) => page.click((await page.evaluate(() => ['page1', 'page2', 'eeocSurvey', 'agreements'].find((id) => document.getElementById(id).style.display !== 'none') )).replace(/^/, '#') + ' .btn-next');
const said = (page) => page.evaluate(() => (window.__said ?? []).splice(0));

async function addEntry(page, section, nth, values) {
  await page.click(`#${section} .add-entry`);
  for (const [key, text] of Object.entries(values)) await type(page, box(section, key, nth), text);
  await page.click(`#${section} .singleItemEnclosure:nth-child(${nth}) .btnItemOK`);
}
async function byHand(page) {
  for (const [key, text] of [['email', 'jordan.testwell@example.com'], ['first', 'Jordan'], ['last', 'Testwell'], ['street', '1200 Barton Springs Rd, Apt 4B'], ['city', 'Austin'], ['zip', '78704'], ['phone', '(512) 555-0143']]) await type(page, box('contactInfo', key), text);
  await choose(page, box('contactInfo', 'state'), 'Texas'); await choose(page, box('contactInfo', 'workedHere'), 'NO');
  await addEntry(page, 'workExp', 1, { title: 'Senior Data Analyst', company: 'Northwind Analytics', start: '03/2021', end: 'Present', text: 'Built dashboards and forecasting models for the retail team.' });
  await addEntry(page, 'workExp', 2, { title: 'Data Analyst', company: 'Contoso Retail', start: '06/2018', end: '02/2021', text: 'Owned weekly sales reporting and A/B test analysis.' });
  await addEntry(page, 'education', 1, { school: 'University of Texas at Austin', major: 'Statistics', start: '08/2016', end: '05/2018' });
  await addEntry(page, 'education', 2, { school: 'Texas State University', major: 'Mathematics', start: '08/2012', end: '05/2016' });
  await type(page, box('socialMedia', 'linkedin'), 'https://www.linkedin.com/in/jordan-testwell-example');
}
const press = (page, name, value) => page.click(`input[name="${name}"][value="${value}"]`);

/** What the applicant does with an entry that was left open: writes the end date if it is missing and presses "Save Work Experience". */
async function finishOpenJob(page, end) {
  const open = await page.evaluate(() => [...document.querySelectorAll('#workExp .singleItemEnclosure')].findIndex((i) => i.querySelector('.addEditTemplate .inputField')) + 1);
  if (!open) return;
  if (!(await page.$eval(box('workExp', 'end', open), (e) => e.value))) await type(page, box('workExp', 'end', open), end);
  await page.click(`#workExp .singleItemEnclosure:nth-child(${open}) .btnItemOK`);
}

export default [
  {
    name: 'BirdDogHR — manual entry: contact, jobs and schools, questions, surveys', url, page: application(), routes,
    before: async (tab) => { await manual(tab.page); },
    steps: async (tab, { check, problems }) => {
      const { page } = tab;
      const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
      if (info.company !== EMPLOYER) problems.push(`company: expected "${EMPLOYER}", got "${info.company}"`);
      if (info.title !== JOB) problems.push(`job title: expected "${JOB}", got "${info.title}"`);
      await tab.settle({ quiet: 3000 }); await check(page1, 'as filled');
      const listed = (await tab.summary()).report.filter((r) => r.action).map((r) => `${r.label}: ${r.reason}`);
      for (const row of LISTED) if (!listed.includes(row)) problems.push(`"${row}" is not listed (${listed.join(' · ')})`);
      // The rest of the application must be reachable: the applicant finishes what was left open, and the assistant goes on with the next job.
      await finishOpenJob(page, 'Present'); await tab.settle({ quiet: 3000 }); await tab.fill(); await tab.settle({ quiet: 3000 }); await check({ expect: { job2: filled2 } }, 'second job, after the first was finished by hand');
      await finishOpenJob(page, '02/2021'); await tab.settle({ quiet: 1500 }); await check({ expect: { job1, job2, school1, school2 } }, 'both jobs finished by hand');
      if (!(await page.$eval(box('contactInfo', 'workedHere'), (e) => e.value))) await choose(page, box('contactInfo', 'workedHere'), 'NO');
      await act(tab, () => proceed(page)); for (const text of await said(page)) if (/required/.test(text)) problems.push(`can't go on: ${text}`);
      await check({ expect: answersOnly, blank: ['machines', 'referred'] }, 'questions');
      await act(tab, () => proceed(page)); await check({ expect: surveys }, 'surveys');
      await act(tab, () => proceed(page));
    },
    expect: { step: 'agreements', ...answersOnly, ...surveys }, blank: ['agrees', 'signature', 'pasted', ...contactBlank, 'machines', 'referred'],
    async human(page) {
      await manual(page); await byHand(page); await proceed(page);
      await press(page, 'rbStatusYesNo7207981', 'Yes'); await press(page, 'rbStatusYesNo7207984', 'No'); await proceed(page);
      await press(page, 'eeo_ethnicity', 'Asian'); await press(page, 'eeo_gender', 'Female'); await press(page, 'eeo_vet_status', 'Non-Veteran'); await proceed(page);
    },
  },
  {
    name: 'BirdDogHR — changed answers, an edited and a removed entry stay as the applicant left them', url, page: application(), routes,
    before: async (tab) => { await manual(tab.page); },
    steps: async (tab, { check }) => {
      const { page } = tab; await tab.settle({ quiet: 3000 });
      await type(page, box('contactInfo', 'city'), 'Round Rock'); await type(page, box('socialMedia', 'linkedin'), '');
      await page.click('#education .singleItemEnclosure:nth-child(1) .item-edit'); await type(page, box('education', 'major', 1), 'Applied Statistics'); await page.click('#education .singleItemEnclosure:nth-child(1) .btnItemOK');
      await page.click('#education .singleItemEnclosure:nth-child(2) .item-remove');
      await tab.settle({ quiet: 5000 }); await check({ expect: { city: 'Round Rock', school1: /Applied Statistics/ }, blank: ['linkedin', 'school2'] }, 'changed by hand');
      await tab.fill(); await tab.settle({ quiet: 4000 });
    },
    expect: { city: 'Round Rock', school1: /^University of Texas at Austin \/ Applied Statistics \//, email: contact.email }, blank: ['linkedin', 'school2', 'school3'],
    async human(page) {
      await manual(page); await byHand(page); await type(page, box('contactInfo', 'city'), 'Round Rock'); await type(page, box('socialMedia', 'linkedin'), '');
      await page.click('#education .singleItemEnclosure:nth-child(1) .item-edit'); await type(page, box('education', 'major', 1), 'Applied Statistics'); await page.click('#education .singleItemEnclosure:nth-child(1) .btnItemOK');
      await page.click('#education .singleItemEnclosure:nth-child(2) .item-remove');
    },
  },
  {
    // Nobody works here "Present": every required box can be filled, so both jobs can be saved with "Save Work Experience".
    name: 'BirdDogHR — both jobs have ended: each one is saved with its own button', url, page: application(), routes,
    profile: { experience: [
      { company: 'Northwind Analytics', title: 'Senior Data Analyst', location: 'Austin, TX', employmentType: 'Full-time', startDate: '2021-03', endDate: '2026-10', current: false, description: 'Built dashboards and forecasting models for the retail team.' },
      { company: 'Contoso Retail', title: 'Data Analyst', location: 'Dallas, TX', employmentType: 'Full-time', startDate: '2018-06', endDate: '2021-02', current: false, description: 'Owned weekly sales reporting and A/B test analysis.' },
    ] },
    before: async (tab) => { await manual(tab.page); },
    steps: async (tab, { check }) => {
      const { page } = tab; await tab.settle({ quiet: 3000 }); await check({ expect: { job1: ended1 } }, 'first job, nothing touched');
      // The applicant presses the button if the assistant didn't; the form for the next job must not count as answered by hand.
      if (await page.$('#workExp .addEditTemplate .inputField')) await page.click('#workExp .btnItemOK');
      await tab.settle({ quiet: 3000 }); await tab.fill(); await tab.settle({ quiet: 3000 });
    },
    expect: { job1: ended1, job2, school1, school2 }, blank: ['job3', 'school3'],
    async human(page) {
      await manual(page);
      await addEntry(page, 'workExp', 1, { title: 'Senior Data Analyst', company: 'Northwind Analytics', start: '03/2021', end: '10/2026', text: 'Built dashboards and forecasting models for the retail team.' });
      await addEntry(page, 'workExp', 2, { title: 'Data Analyst', company: 'Contoso Retail', start: '06/2018', end: '02/2021', text: 'Owned weekly sales reporting and A/B test analysis.' });
      await addEntry(page, 'education', 1, { school: 'University of Texas at Austin', major: 'Statistics', start: '08/2016', end: '05/2018' });
      await addEntry(page, 'education', 2, { school: 'Texas State University', major: 'Mathematics', start: '08/2012', end: '05/2016' });
    },
  },
  {
    name: 'BirdDogHR — the site reads the resume: entries it found are not added twice', url, routes,
    // What the reader returns is made up; that it draws the entries like saved ones is in the site's script.
    page: application({ parsed: { contactInfo: { email: contact.email, first: 'Jordan', last: 'Testwell', phone: '5125550143' }, workExp: [{ title: 'Senior Data Analyst', company: 'Northwind Analytics', start: '3/1/2021', end: 'Current', text: 'Built dashboards and forecasting models for the retail team.' }, { title: 'Data Analyst', company: 'Contoso Retail', start: '6/1/2018', end: '2/28/2021', text: 'Owned weekly sales reporting.' }], education: [{ school: 'University of Texas at Austin', major: 'Statistics', start: '8/1/2016', end: '5/1/2018' }, { school: 'Texas State University', major: 'Mathematics', start: '8/1/2012', end: '5/1/2016' }] } }),
    steps: async (tab) => {
      if (await tab.page.evaluate(() => document.getElementById('page1').style.display === 'none')) { await pickResume(tab.page, '#resumeUpload'); await tab.page.waitForFunction(() => document.getElementById('page1').style.display !== 'none'); await tab.fill(); }
      await tab.settle({ quiet: 5000 });
    },
    expect: { ...contact, resume: 'Jordan_Testwell_Resume.pdf', step: 'page1', job1, job2, school1, school2 }, blank: contactBlank,
    async human(page) {
      await pickResume(page, '#resumeUpload'); await page.waitForFunction(() => document.getElementById('page1').style.display !== 'none');
      for (const [key, text] of [['street', '1200 Barton Springs Rd, Apt 4B'], ['city', 'Austin'], ['zip', '78704']]) await type(page, box('contactInfo', key), text);
      await choose(page, box('contactInfo', 'state'), 'Texas'); await type(page, box('socialMedia', 'linkedin'), 'https://www.linkedin.com/in/jordan-testwell-example');
    },
  },
];
