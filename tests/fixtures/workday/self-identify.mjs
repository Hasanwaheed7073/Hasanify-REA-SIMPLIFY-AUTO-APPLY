import { DISABILITY, selfIdentify } from './_pages.mjs';
import { finalState, orBlank, person, URL, workday } from './_site.mjs';

/** The disability form: name, employee number, today's date in three small boxes, and three boxes of which only one can be ticked. */
const localDay = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };

export default {
  name: 'Workday — Self Identify (disability form)',
  url: URL,
  page: workday({ steps: [selfIdentify()] }),
  async human(page) {
    const me = person(page);
    const [y, m, d] = localDay().split('-');
    await me.type('name', 'Jordan Lee Testwell');
    await me.date('dateSignedOn', m + d + y);
    await me.pick('disabilityStatus', DISABILITY[1]);
  },
  ...finalState,
  expect: {
    disability: DISABILITY[1], errors: '',
    signature: orBlank('Jordan Testwell', 'Jordan Lee Testwell'), signedOn: orBlank(localDay()), // signing is the applicant's own act; a wrong name or day would be a mistake
  },
  blank: ['employeeId', 'formLanguage'],
};
