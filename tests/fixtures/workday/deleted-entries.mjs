import { applicationQuestions1, myExperience } from './_pages.mjs';
import { experience, laterLooks, person, stepFilled, URL, workday } from './_site.mjs';

/**
 * The applicant deletes entries the extension added. Whatever happens afterwards, nothing may bring them back:
 * not on the same step, not after "Save and Continue" and Back, not after the page is loaded again.
 */
const page = workday({ steps: [myExperience(), applicationQuestions1()] });
const human = process.argv.includes('--human');

async function twoOfEach(me) {
  for (const section of ['Work Experience', 'Work Experience', 'Education', 'Education']) await me.add(section);
  await me.complete(experience(me));
}

const last = { jobs: 1, schools: 1, 'job1.jobTitle': 'Senior Data Analyst', 'school1.degree': "Bachelor's Degree" };
const first = { jobs: 1, 'job1.jobTitle': 'Data Analyst', 'job1.companyName': 'Contoso Retail', 'job1.startDate': '2018-06', 'job1.endDate': '2021-02', 'job1.currentlyWorkHere': /^(false)?$/ };

export default [
  {
    name: 'Workday — deleted entries stay deleted, also after Back and forward',
    url: URL, page,
    async human(p) {
      const me = person(p);
      await twoOfEach(me);
      await me.remove('Work Experience 2'); await me.remove('Education 1');
      await me.next(); await me.back();
    },
    async steps(tab, { check }) {
      const me = person(tab.page);
      await check({ expect: { jobs: 2, schools: 2 } }, 'after filling');
      await me.remove('Work Experience 2'); await me.remove('Education 1');
      await me.choose('degree', "Bachelor's Degree"); // in case the remaining school was filled with the other one's degree
      await laterLooks(tab);
      await check({ expect: last }, 'same step');
      await me.complete(experience(me, { jobs: [0], schools: [1] }));
      await me.next(); await stepFilled(tab);
      await me.back(); await laterLooks(tab);
      await check({ expect: last }, 'after Back');
      await me.next(); await stepFilled(tab);
      await me.back(); await stepFilled(tab);
    },
    expect: last,
  },
  {
    // The current job goes, the older one moves up to "Work Experience 1" and loses its place and its description.
    name: 'Workday — first entry deleted: the remaining one does not inherit its answers',
    url: URL, page,
    async human(p) {
      const me = person(p);
      await twoOfEach(me);
      await me.remove('Work Experience 1');
      await me.next(); await me.back();
    },
    async steps(tab, { check }) {
      const me = person(tab.page);
      await laterLooks(tab);
      await me.remove('Work Experience 1');
      // The applicant puts the remaining entry right by hand and leaves place and description out.
      await me.type('jobTitle', 'Data Analyst'); await me.type('companyName', 'Contoso Retail'); await me.type('location', '');
      await me.type('roleDescription', ''); await me.date('startDate', '062018'); await me.date('endDate', '022021');
      await laterLooks(tab);
      await check({ expect: first, blank: ['job1.location', 'job1.roleDescription'] }, 'same step');
      await me.complete(experience(me, { jobs: [1] }));
      await me.next(); await stepFilled(tab);
      await me.back(); await laterLooks(tab);
    },
    expect: first, blank: ['job1.location', 'job1.roleDescription'],
  },
  {
    // The applicant comes back to the saved application later: same address, new page load, filling starts by itself.
    name: 'Workday — deleted entries stay deleted when the saved application is opened again',
    url: URL, page, auto: !human,
    async human(p) {
      const me = person(p);
      await twoOfEach(me);
      await me.remove('Work Experience 2'); await me.remove('Education 1');
      await me.next(); await me.back(); await p.reload({ waitUntil: 'load' });
    },
    async steps(tab, { check }) {
      const me = person(tab.page);
      await check({ expect: { jobs: 2, schools: 2 } }, 'after filling');
      await me.remove('Work Experience 2'); await me.remove('Education 1');
      await me.choose('degree', "Bachelor's Degree");
      await me.complete(experience(me, { jobs: [0], schools: [1] }));
      await me.next(); await stepFilled(tab);
      await me.back(); await stepFilled(tab);
      await check({ expect: last }, 'after Back');
      await tab.page.reload({ waitUntil: 'load' });
      await tab.waitForEngine(); await laterLooks(tab);
    },
    expect: last,
  },
];
