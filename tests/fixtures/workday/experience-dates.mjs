import { myExperience } from './_pages.mjs';
import { finalState, person, URL, workday } from './_site.mjs';

/**
 * Month and year are two tiny boxes, and the site takes the date when the cursor leaves both. If only the month is there at
 * that moment, the date is refused ("Invalid Date: 03/") and the 03 comes back as the year 2003.
 * The number in the ids (workExperience-100) counts everything drawn during the visit. It is not the position of the entry.
 */
const dates = { 'job1.startDate': '2021-03', 'job2.startDate': '2018-06', 'job2.endDate': '2021-02', 'school1.firstYearAttended': '2016', 'school1.lastYearAttended': '2018', 'school2.firstYearAttended': '2012', 'school2.lastYearAttended': '2016', errors: '' };
const variant = (name, uid, uidStep) => ({
  name: `Workday — dates in My Experience, ${name}`,
  url: URL,
  page: workday({ steps: [myExperience()], uid, uidStep }),
  async human(page) {
    const me = person(page);
    await me.add('Work Experience'); await me.tick('currentlyWorkHere'); await me.date('startDate', '032021');
    await me.add('Work Experience'); await me.date('startDate', '062018', 2); await me.date('endDate', '022021', 2);
    await me.add('Education'); await me.date('firstYearAttended', '2016'); await me.date('lastYearAttended', '2018');
    await me.add('Education'); await me.date('firstYearAttended', '2012', 2); await me.date('lastYearAttended', '2016', 2);
  },
  ...finalState,
  expect: dates,
});

export default [
  variant('entry ids 10, 19, 28 …', 10, 9),
  variant('entry ids above 100', 100, 9),
  variant('entry ids 1, 2, 3 …', 1, 1),
];
