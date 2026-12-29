import { sleep } from '../../harness/browser.mjs';
import { myExperience } from './_pages.mjs';
import { laterLooks, orBlank, person, URL, workday } from './_site.mjs';

/**
 * "Remember what I type" is switched on. The applicant enters one missing date by hand; its boxes carry the hints "MM" and "YYYY".
 * The next application, at another company, has many year boxes. That one year is not the answer to all of them.
 */
const NEXT = 'https://globex.wd1.myworkdayjobs.com/en-US/Jobs/job/Austin-TX/Data-Analyst_R-77/apply/applyManually';
const page = workday({ steps: [myExperience()] });

export default {
  name: 'Workday — a year typed once is not reused for every date',
  url: URL,
  page,
  routes: { [NEXT]: async () => (await page()).html },
  settings: { learningMode: 'auto' },
  async human(p) {
    const me = person(p);
    await me.add('Work Experience'); await me.date('startDate', '032021');
    await p.goto(NEXT, { waitUntil: 'load' });
    await me.add('Work Experience'); await me.date('startDate', '032021');
    await me.add('Work Experience'); await me.date('startDate', '062018', 2);
    await me.add('Education'); await me.date('firstYearAttended', '2016');
  },
  async steps(tab) {
    await laterLooks(tab);
    await person(tab.page).date('startDate', '032021');
    await sleep(1500);
    await tab.page.goto(NEXT, { waitUntil: 'load' });
    await tab.waitForEngine();
    await tab.fill();
    await laterLooks(tab);
  },
  expect: {
    'job1.startDate': orBlank('2021-03'), 'job2.startDate': orBlank('2018-06'), 'job2.endDate': orBlank('2021-02'),
    'school1.firstYearAttended': orBlank('2016'), 'school1.lastYearAttended': orBlank('2018'), 'school2.firstYearAttended': orBlank('2012'), 'school2.lastYearAttended': orBlank('2016'),
  },
};
