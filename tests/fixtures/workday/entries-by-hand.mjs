import { myExperience } from './_pages.mjs';
import { laterLooks, person, URL, workday } from './_site.mjs';

/** The applicant presses "Add Another" to enter something that is not in the profile. The new entry is empty and stays empty. */
const page = workday({ steps: [myExperience()] });
const TWO = ['Work Experience', 'Work Experience', 'Education', 'Education'];
const empty = (entry, ...names) => names.map((n) => `${entry}.${n}`);

export default [
  {
    name: 'Workday — a third job added by hand stays empty, the profile has two',
    url: URL, page,
    async human(p) { const me = person(p); for (const s of [...TWO, 'Work Experience']) await me.add(s); },
    async steps(tab) { await laterLooks(tab); await person(tab.page).add('Work Experience'); await laterLooks(tab); },
    expect: { jobs: 3 }, blank: empty('job3', 'jobTitle', 'companyName', 'location', 'roleDescription', 'currentlyWorkHere', 'startDate', 'endDate'),
  },
  {
    name: 'Workday — an entry deleted and a new one added by hand: the deleted answers do not return',
    url: URL, page,
    async human(p) { const me = person(p); for (const s of TWO) await me.add(s); await me.remove('Work Experience 2'); await me.add('Work Experience'); await me.remove('Education 2'); await me.add('Education'); },
    async steps(tab) {
      const me = person(tab.page);
      await laterLooks(tab);
      await me.remove('Work Experience 2'); await me.remove('Education 2'); await laterLooks(tab);
      await me.add('Work Experience'); await me.add('Education'); await laterLooks(tab);
    },
    expect: { jobs: 2, schools: 2 }, blank: [...empty('job2', 'jobTitle', 'companyName', 'location', 'roleDescription', 'startDate', 'endDate'), ...empty('school2', 'school', 'degree', 'gradeAverage')],
  },
];
