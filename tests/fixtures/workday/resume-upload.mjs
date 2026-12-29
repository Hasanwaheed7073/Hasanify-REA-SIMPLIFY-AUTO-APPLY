import { applicationQuestions1, myExperience } from './_pages.mjs';
import { experience, laterLooks, person, stepFilled, URL, workday } from './_site.mjs';

/**
 * The upload box takes up to five files, also the same one twice, and empties its file input after every upload: whether a
 * resume is there can only be seen in the list below the box. One resume, however often the step is opened; none after Delete.
 */
const RESUME = 'Jordan_Testwell_Resume.pdf';

export default {
  name: 'Workday — the resume is attached exactly once, and stays away once deleted',
  url: URL,
  page: workday({ steps: [myExperience(), applicationQuestions1()] }),
  async human(page) {
    const me = person(page);
    await me.upload(); await me.next(); await me.back();
    await me.removeFile(RESUME); await me.next(); await me.back();
  },
  async steps(tab, { check }) {
    const me = person(tab.page);
    await laterLooks(tab);
    await check({ expect: { resume: RESUME } }, 'after filling');
    await me.complete({ ...experience(me), resume: () => me.upload() });
    await me.next(); await stepFilled(tab);
    await me.back(); await laterLooks(tab);
    await check({ expect: { resume: RESUME } }, 'after Back');
    for (const _ of (await tab.answers()).resume) await me.removeFile(RESUME);
    await laterLooks(tab);
    await check({ blank: ['resume'] }, 'deleted');
    await me.next(); await stepFilled(tab);
    await me.back(); await laterLooks(tab);
  },
  blank: ['resume'],
};
