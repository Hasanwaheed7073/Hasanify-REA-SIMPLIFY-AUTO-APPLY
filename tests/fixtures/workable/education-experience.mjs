import { EDUCATION, EXPERIENCE, PERSONAL, RESUME_FIELD, UPLOADS, person, url, workablePage } from './_workable.mjs';

/**
 * Education and work history hide behind "+ Add": an editor opens, "Update" keeps the entry, then "+ Add" again.
 * window.__answers() joins an entry as: school, degree, field, start, end  or  title, company, start, end.
 */
const sections = [PERSONAL, { name: 'Profile', fields: [EDUCATION, EXPERIENCE, RESUME_FIELD] }];
const UT = { school: 'University of Texas at Austin', field_of_study: 'Statistics', degree: 'Master of Science', start_date: '08/2016', end_date: '05/2018' };
const TEXAS_STATE = { school: 'Texas State University', field_of_study: 'Mathematics', degree: 'Bachelor of Science', start_date: '08/2012', end_date: '05/2016' };
const NORTHWIND = { title: 'Senior Data Analyst', company: 'Northwind Analytics', start_date: '03/2021', current: true };
const CONTOSO = { title: 'Data Analyst', company: 'Contoso Retail', start_date: '06/2018', end_date: '02/2021' };
const both = {
  education: 'University of Texas at Austin, Master of Science, Statistics, 2016-08, 2018-05 / Texas State University, Bachelor of Science, Mathematics, 2012-08, 2016-05',
  experience: 'Senior Data Analyst, Northwind Analytics, 2021-03, now / Data Analyst, Contoso Retail, 2018-06, 2021-02',
};
const first = { education: both.education.split(' / ')[0], experience: both.experience.split(' / ')[0] };
const who = { firstname: 'Jordan', phone: '+15125550143' };

/** The applicant opens an editor, waits until the extension has filled it, and keeps the entry. */
async function addWithHelp(tab, group) {
  const box = `[data-ui="${group}"]`;
  await tab.page.click(`${box} [data-ui="add-section"]`);
  await new Promise((r) => setTimeout(r, 1500)); // the extension notices new fields within half a second
  await tab.settle({ quiet: 1200 });
  await tab.page.click(`${box} [data-ui="save-section"]`);
  await tab.page.waitForSelector(`${box} [data-ui="editor"]`, { hidden: true, timeout: 4000 }).catch(() => {}); // stays open when the school or title is missing
}

export default [
  {
    name: 'Workable — the applicant opens one more entry than the profile has',
    url, page: workablePage(sections), routes: UPLOADS,
    expect: { ...who, ...both }, // Autofill added all of them; nothing is entered twice
    steps: async (tab) => { await addWithHelp(tab, 'education'); await addWithHelp(tab, 'experience'); },
    human: async (page) => { const me = person(page); await me.personal(); await me.add('education', UT); await me.add('experience', NORTHWIND); },
  },
  {
    name: 'Workable — an entry the applicant deletes stays deleted',
    url, page: workablePage(sections), routes: UPLOADS,
    expect: { ...who, education: both.education, experience: both.experience.split(' / ')[1] }, // what was deleted doesn't come back
    steps: async (tab) => {
      await tab.page.click('[data-ui="experience"] [data-ui="remove-section"]');
      await new Promise((r) => setTimeout(r, 4000));
      await tab.settle({ quiet: 1200 });
    },
    human: async (page) => { const me = person(page); await me.personal(); await me.add('education', UT); await me.add('education', TEXAS_STATE); await me.add('experience', NORTHWIND); await me.add('experience', CONTOSO); },
  },
  {
    name: 'Workable — Autofill alone, with closed education and work sections',
    url, page: workablePage(sections), routes: UPLOADS,
    expect: { ...who, ...both },
    human: async (page) => { const me = person(page); await me.personal(); await me.add('education', UT); await me.add('experience', NORTHWIND); },
  },
];
