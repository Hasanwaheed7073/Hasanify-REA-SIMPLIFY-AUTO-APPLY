/**
 * The Education section (school_name, degree, discipline and dates required) and the
 * Employment section. School, Degree and Discipline are searched on the server:
 * a plain substring search over Greenhouse's own spelling of the names.
 */
import { BASICS, basics, board, choose, services, sleep, tick, upload, write } from './_board.mjs';

const need = { school: 'required', degree: 'required', discipline: 'required', dates: 'required' };
const degree = async (page, key, d) => {
  await choose(page, `school--${key}`, d.school, d.search);
  await choose(page, `degree--${key}`, d.degree, d.degree.slice(0, 4));
  await choose(page, `discipline--${key}`, d.discipline, d.discipline.slice(0, 5));
  await choose(page, `start-month--${key}`, d.from[0], d.from[0]);
  await write(page, `start-year--${key}`, d.from[1]);
  await choose(page, `end-month--${key}`, d.to[0], d.to[0]);
  await write(page, `end-year--${key}`, d.to[1]);
};
const entry = (i, d) => ({ [`school.${i}`]: d.school, [`degree.${i}`]: d.degree, [`discipline.${i}`]: d.discipline, [`start_month.${i}`]: d.from[0], [`start_year.${i}`]: d.from[1], [`end_month.${i}`]: d.to[0], [`end_year.${i}`]: d.to[1] });
const MASTER = { school: 'University of Texas - Austin', search: 'University of Texas', degree: "Master's Degree", discipline: 'Statistics & Decision Theory', from: ['August', '2016'], to: ['May', '2018'] };
const BACHELOR = { school: 'Texas State University', search: 'Texas State', degree: "Bachelor's Degree", discipline: 'Mathematics', from: ['August', '2012'], to: ['May', '2016'] };

const job = async (page, key, j) => {
  await write(page, `company-name-${key}`, j.company);
  await write(page, `title-${key}`, j.title);
  await choose(page, `start-date-month-${key}`, j.from[0], j.from[0]);
  await write(page, `start-date-year-${key}`, j.from[1]);
  if (j.current) return tick(page, `current-role-${key}_1`);
  await choose(page, `end-date-month-${key}`, j.to[0], j.to[0]);
  await write(page, `end-date-year-${key}`, j.to[1]);
};
const worked = (i, j) => ({ [`company.${i}`]: j.company, [`title.${i}`]: j.title, [`job_start_month.${i}`]: j.from[0], [`job_start_year.${i}`]: j.from[1], ...(j.current ? { [`current.${i}`]: 'true' } : { [`job_end_month.${i}`]: j.to[0], [`job_end_year.${i}`]: j.to[1] }) });
const NOW = { company: 'Northwind Analytics', title: 'Senior Data Analyst', from: ['March', '2021'], current: true };
const BEFORE = { company: 'Contoso Retail', title: 'Data Analyst', from: ['June', '2018'], to: ['February', '2021'] };
const another = (page, kind) => page.click(`.${kind}--container .add-another-button`);

const base = { routes: services(), expect: { ...BASICS, resume: 'Jordan_Testwell_Resume.pdf' } };
const start = async (page) => { await basics(page); await upload(page, 'resume'); };

/** Schools that Greenhouse lists under exactly the same name, so only the second entry is on trial. */
const FIRST = { ...MASTER, school: 'Boston University', search: 'Boston U' };
const studied = [['Boston University', 'Master of Science', 'Statistics', '2016-08', '2018-05'], ['Texas State University', 'Bachelor of Science', 'Mathematics', '2012-08', '2016-05']]
  .map(([school, degree, fieldOfStudy, startDate, endDate]) => ({ school, degree, fieldOfStudy, startDate, endDate, minor: '', gpa: '', location: '', current: false }));

export default [
  {
    ...base, name: 'Greenhouse — education section, latest degree', url: 'https://job-boards.greenhouse.io/acme/jobs/5550102001',
    page: board({ education: need }),
    expect: { ...base.expect, ...entry(0, MASTER) },
    human: async (page) => { await start(page); await degree(page, 0, MASTER); },
  },
  {
    ...base, name: 'Greenhouse — employment section, current job', url: 'https://job-boards.greenhouse.io/acme/jobs/5550102002',
    page: board({ employment: 'required' }),
    expect: { ...base.expect, ...worked(0, NOW) }, blank: ['job_end_month.0', 'job_end_year.0'],
    human: async (page) => { await start(page); await job(page, 0, NOW); },
  },
  {
    ...base, name: 'Greenhouse — "Add another": both degrees and both jobs', url: 'https://job-boards.greenhouse.io/acme/jobs/5550102003',
    page: board({ education: need, employment: 'required' }),
    expect: { ...base.expect, 'degree.0': MASTER.degree, ...entry(1, BACHELOR), ...worked(0, NOW), ...worked(1, BEFORE) },
    human: async (page) => {
      await start(page);
      await degree(page, 0, MASTER);
      await another(page, 'education');
      await degree(page, 1, BACHELOR);
      await job(page, 0, NOW);
      await another(page, 'employment');
      await job(page, 1, BEFORE);
    },
  },
  {
    ...base, name: 'Greenhouse — the applicant presses "Add another" after filling', url: 'https://job-boards.greenhouse.io/acme/jobs/5550102004',
    page: board({ education: need, employment: 'required' }), profile: { education: studied },
    expect: { ...base.expect, ...entry(0, FIRST), ...entry(1, BACHELOR), ...worked(0, NOW), ...worked(1, BEFORE) },
    steps: async (tab, { check }) => {
      await check({ expect: { ...entry(0, FIRST), ...worked(0, NOW) } }, 'after filling');
      for (const kind of ['education', 'employment']) { await another(tab.page, kind); await sleep(1500); await tab.settle(); }
      await sleep(3000);
      await tab.settle();
    },
    human: async (page) => {
      await start(page);
      await degree(page, 0, FIRST);
      await job(page, 0, NOW);
      await another(page, 'education');
      await degree(page, 1, BACHELOR);
      await another(page, 'employment');
      await job(page, 1, BEFORE);
    },
  },
];
