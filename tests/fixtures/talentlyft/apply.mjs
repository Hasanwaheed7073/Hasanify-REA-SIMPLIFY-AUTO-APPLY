/** TalentLyft's form with the question types its employers use: yes/no as a tick and a cross, lists, tick boxes, a Dropzone, dates. */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { RESUME } from '../../harness/profile.mjs';
import { ADDRESSES, by, talentlyft } from './_form.mjs';

const resume = () => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tl-')), RESUME.fileName); fs.writeFileSync(f, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64')); return f; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NO_YES = ['Yes', 'No'];

const questions = [
  { key: 'authorized', type: 'yesno', label: 'Are you legally authorized to work in the United States?', required: true },
  { key: 'sponsor', type: 'yesno', label: 'Will you now or in the future require visa sponsorship?', required: true },
  { key: 'years', type: 'radio', label: 'How many years of professional experience do you have?', required: true, options: ['Less than 2', '3 - 5', '6 - 8', 'More than 8'] },
  { key: 'salary', type: 'decimal', label: 'What is your yearly salary expectation in USD?', required: true },
  { key: 'english', type: 'checkbox', label: 'What is your level of proficiency in English?', required: true, options: ['B1 or lower', 'B2', 'C1', 'C2 / native'] },
  { key: 'source', type: 'select', label: 'How did you hear about us?', options: ['Facebook', 'LinkedIn', 'Our website', 'A friend'] },
  { key: 'start', type: 'date', label: 'What is your earliest possible start date?' },
  { key: 'why', type: 'textarea', label: 'Why would you like to work here?', required: true },
  { key: 'referrer', type: 'text', label: 'Referred by (full name)' },
];
const page = talentlyft({
  company: 'Acme Analytics', title: 'Senior Data Analyst', place: 'Austin, United States (Hybrid)',
  personal: [{ key: 'phone', name: 'Phone', type: 'phone', label: 'Phone number', required: true }, { key: 'address', name: 'Address', type: 'address', label: 'Address' }, { key: 'linkedin', name: 'Linkedin', type: 'url', label: 'LinkedIn profile' }],
  professional: [{ key: 'employee', type: 'yesno', label: 'Active Acme employee/contractor', required: true }], questions,
});
const url = 'https://acme-analytics.talentlyft.com/jobs/senior-data-analyst-c8Kx/new';
const expect = {
  first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', phone: /^\+?1?\D*512\D*555\D*0143$/, address: /^1200 Barton Springs R(?:d|oad)/, linkedin: /linkedin\.com\/in\/jordan-testwell-example/, resume: 'Jordan_Testwell_Resume.pdf',
  authorized: 'Yes', sponsor: 'No', years: (v) => ['6 - 8', 'More than 8'].includes(v), salary: '110000', english: ['C2 / native'], source: 'LinkedIn', start: '2027-03-15', employee: (v) => !v || v === 'No',
};
const blank = ['why', 'referrer', 'privacy', 'retention'];

async function human(p) {
  for (const [n, v] of Object.entries({ FirstName: 'Jordan', LastName: 'Testwell', Email: 'jordan.testwell@example.com', Phone: '+1 512 555 0143', Address: '1200 Barton Springs Rd', Linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', 'Answers[3].Body': '110000' })) await by.type(p, n, v);
  await by.file(p, resume());
  await by.yesNo(p, 'authorized', true); await by.yesNo(p, 'sponsor', false); await by.yesNo(p, 'employee', false);
  await by.choose(p, 'years', '6 - 8'); await by.choose(p, 'english', 'C2 / native');
  await p.select('[name="Answers[5].Choices"]', '9001');
  // The date box: open it, go to March 2027, click the 15th.
  await p.click('[data-key=start] input.form-control:not([type=hidden])');
  const cal = '.flatpickr-calendar.open';
  await p.waitForSelector(cal);
  const shown = () => p.$eval(cal, (c) => `${c.querySelector('.cur-year').value}-${c.querySelector('.flatpickr-monthDropdown-months').value}`);
  for (let i = 0; i < 9 && (await shown()) !== '2027-2'; i++) await p.click(`${cal} .flatpickr-next-month`);
  await p.click(`${cal} .flatpickr-day[aria-label="March 15, 2027"]`);
  await wait(300);
}

export default [
  {
    name: 'TalentLyft — yes/no as a tick and a cross, lists, a Dropzone, a date',
    url, page, routes: ADDRESSES, expect, blank, human,
    async steps(tab, { problems }) {
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (info.company !== 'Acme Analytics' || info.title !== 'Senior Data Analyst') problems.push(`read as "${info.title}" at "${info.company}"`);
      // The words of a yes/no question stand behind its boxes in the page (above them on the screen).
      const listed = (await tab.summary()).report.map((r) => r.label);
      if (!(await tab.answers()).employee && !listed.some((t) => /Active Acme employee/.test(t))) problems.push(`the yes/no question "Active Acme employee/contractor" is neither answered nor listed under its own name (listed: ${listed.join(' / ')})`);
      // On this page the star is hidden and "(Optional)" stands on the others: a required answer left alone has to count as open.
      const open = (await tab.summary()).report.find((r) => /Why would you like/.test(r.label));
      if (!open) problems.push('the required "Why would you like to work here?" is not on the applicant\'s list');
      else if (!open.required) problems.push('the required "Why would you like to work here?" is listed as if it could stay empty');
    },
  },
  {
    name: 'TalentLyft — what the applicant changed or emptied stays that way',
    url,
    page: talentlyft({
      company: 'Acme Analytics', title: 'Senior Data Analyst', place: 'Austin, United States', personal: [{ key: 'phone', name: 'Phone', type: 'phone', label: 'Phone number', required: true }],
      questions: [
        { key: 'authorized', type: 'radio', label: 'Are you legally authorized to work in the United States?', required: true, options: NO_YES },
        { key: 'salary', type: 'decimal', label: 'What is your yearly salary expectation in USD?' },
        { key: 'english', type: 'checkbox', label: 'What is your level of proficiency in English?', options: ['B1 or lower', 'B2', 'C1', 'C2 / native'] },
      ],
    }),
    expect: { first: 'Jo', last: 'Testwell', email: 'jordan.testwell@example.com', authorized: 'No', english: ['C1'] },
    blank: ['phone', 'salary', 'privacy', 'retention'],
    async steps(tab, { check }) {
      const p = tab.page;
      await check({ expect: { first: 'Jordan', phone: /555\D?0143/, authorized: 'Yes', salary: '110000', english: ['C2 / native'] } }, 'first fill');
      const retype = async (name, text) => { await p.click(`[name="${name}"]`); await p.keyboard.press('End'); await p.keyboard.down('Shift'); await p.keyboard.press('Home'); await p.keyboard.up('Shift'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
      await retype('FirstName', 'Jo'); await retype('Phone', ''); await retype('Answers[1].Body', '');
      await by.choose(p, 'authorized', 'No'); await by.choose(p, 'english', 'C2 / native'); await by.choose(p, 'english', 'C1');
      await wait(1500);
      await tab.fill();
    },
    async human(p) {
      await by.type(p, 'FirstName', 'Jo'); await by.type(p, 'LastName', 'Testwell'); await by.type(p, 'Email', 'jordan.testwell@example.com');
      await by.choose(p, 'authorized', 'No'); await by.choose(p, 'english', 'C1');
    },
  },
  {
    name: 'TalentLyft — jobs and schools behind "+ Add", months from a picker, "I am currently working there"',
    url: 'https://acme-analytics.talentlyft.com/jobs/data-analyst-c9Rt/new',
    page: talentlyft({ company: 'Acme Analytics', title: 'Data Analyst', place: 'Remote', entries: ['Educations', 'Experiences', 'Languages'], consent: false }),
    expect: {
      first: 'Jordan', resume: 'Jordan_Testwell_Resume.pdf',
      Experiences: ['Senior Data Analyst | Northwind Analytics | 2021-03 -> now', 'Data Analyst | Contoso Retail | 2018-06 -> 2021-02'],
      Educations: (v) => [].concat(v).length === 2 && /University of Texas at Austin \| .*Master.* \| 2016-08 -> 2018-05/.test(String(v)) && /Texas State University \| .*Bachelor.* \| 2012-08 -> 2016-05/.test(String(v)),
    },
    async human(p) {
      await by.type(p, 'FirstName', 'Jordan'); await by.file(p, resume());
      const add = async (list, i, fields, from, to) => {
        await p.click(`[data-entries=${list}] .add-application-entry button`);
        for (const [n, v] of Object.entries(fields)) await by.type(p, `${list}[${i}].${n}`, v);
        const entry = (await p.$$(`[data-entries=${list}] .application-entry:not(.template)`))[i];
        const boxes = await entry.$$('.datepicker-date input.form-control:not([type=hidden])');
        await by.month(p, boxes[0], from);
        if (to) await by.month(p, boxes[1], to); else await (await entry.$('.container-checkbox')).click();
      };
      await add('Experiences', 0, { Title: 'Senior Data Analyst', Company: 'Northwind Analytics' }, '2021-03');
      await add('Experiences', 1, { Title: 'Data Analyst', Company: 'Contoso Retail' }, '2018-06', '2021-02');
      await add('Educations', 0, { Institution: 'University of Texas at Austin', Degree: 'Master of Science' }, '2016-08', '2018-05');
      await add('Educations', 1, { Institution: 'Texas State University', Degree: 'Bachelor of Science' }, '2012-08', '2016-05');
    },
  },
];
