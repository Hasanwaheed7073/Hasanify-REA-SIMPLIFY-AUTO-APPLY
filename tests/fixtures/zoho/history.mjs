import { zohoPage, typeInto, pickFrom } from './_zoho.mjs';

/**
 * Zoho Recruit's education and work history: entries that open with "Add".
 * Each has text boxes, four menus for the months and years ("Month" and "Year"
 * are what an empty menu shows) and a tick box that switches the end date off.
 */
const JOBS = [
  { title: 'Senior Data Analyst', company: 'Northwind Analytics', summary: /dashboards/i, from: '2021-3', to: '', now: true },
  { title: 'Data Analyst', company: 'Contoso Retail', summary: /./, from: '2018-6', to: '2021-2', now: (v) => !v },
];
const SCHOOLS = [
  { school: 'University of Texas at Austin', major: 'Statistics', degree: /Master/, from: '2016-8', to: '2018-5', now: (v) => !v },
  { school: 'Texas State University', major: 'Mathematics', degree: /Bachelor/, from: '2012-8', to: '2016-5', now: (v) => !v },
];
const flat = (name, list) => Object.fromEntries(list.flatMap((entry, i) => Object.entries(entry).filter(([, v]) => v !== '').map(([k, v]) => [`${name}${i + 1}.${k}`, v])));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function addRow(page, title) { await (await page.$(`[aria-label="${title}"] .tabular-group-add`)).click(); }
async function dates(page, label, nth, from, to) {
  for (const [i, when] of [from, to].entries()) {
    if (!when) continue;
    const [y, m] = when.split('-');
    await pickFrom(page, label, MONTHS[m - 1], { nth, menu: i * 2 });
    await pickFrom(page, label, y, { nth, menu: i * 2 + 1 });
  }
}

const variant = (name, count, opened) => ({
  name,
  url: 'https://kestrel-office.zohorecruit.com/jobs/careers/731122000000099003/Data-Analyst',
  page: () => zohoPage({
    sections: [
      { title: 'Candidate Basic Info', fields: [{ key: 'Email', label: 'Email', kind: 'email', required: true }] },
      { title: 'Educational Details', rows: 'school' },
      { title: 'Experience Details', rows: 'job' },
    ],
    opened: opened ? { school: count, job: count } : {},
  }),
  expect: { ...flat('school', SCHOOLS.slice(0, count)), ...flat('job', JOBS.slice(0, count)) },
  // The current job has no end date. (Email is the subject of apply.mjs.)
  blank: ['job1.to'],
  async human(page) {
    for (let i = 0; i < count; i++) {
      if (!opened) await addRow(page, 'Educational Details');
      const s = SCHOOLS[i], j = JOBS[i];
      await typeInto(page, 'Institute / School', s.school, { nth: i });
      await typeInto(page, 'Major / Department', s.major, { nth: i });
      await typeInto(page, 'Degree', ['Master of Science', 'Bachelor of Science'][i], { nth: i });
      await dates(page, 'Duration', i, s.from, s.to);
      if (!opened) await addRow(page, 'Experience Details');
      await typeInto(page, 'Occupation / Title', j.title, { nth: i });
      await typeInto(page, 'Company', j.company, { nth: i });
      await typeInto(page, 'Summary', 'Built dashboards for the retail team.', { nth: i, sel: 'textarea' });
      await dates(page, 'Work Duration', i, j.from, j.to);
      if (j.now === true) await (await page.$('[aria-label="Experience Details"] .tabular-main-div input[type=checkbox]')).click();
    }
  },
});

export default [
  variant('Zoho Recruit — work history and education, one entry each already opened', 1, true),
  variant('Zoho Recruit — work history and education, two entries each already opened', 2, true),
  variant('Zoho Recruit — work history and education, nothing opened yet', 1, false),
];
