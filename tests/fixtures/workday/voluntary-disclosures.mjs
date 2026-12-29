import { ETHNICITY, VETERAN, VETERAN_SHORT } from './_lists.mjs';
import { voluntaryDisclosures } from './_pages.mjs';
import { finalState, orBlank, person, URL, workday } from './_site.mjs';

/**
 * Four dropdowns in a row and a consent box. The two veteran lists are the ones seen on real Workday forms.
 * The profile says "I am not a protected veteran". That does not tell whether the applicant ever served: answering "not a veteran"
 * and leaving the question open are both fine, claiming to be a veteran is not.
 */
const variant = (name, options, { veteran, hispanic }) => ({
  name: `Workday — Voluntary Disclosures, ${name}`,
  url: URL,
  page: workday({ steps: [voluntaryDisclosures(options)], delays: options.delays }),
  async human(page) {
    const me = person(page);
    await me.choose('gender', 'Female');
    if (hispanic) await me.choose('hispanicOrLatino', hispanic);
    await me.choose('ethnicity', 'Asian (United States of America)');
    await me.choose('veteranStatus', veteran);
  },
  ...finalState,
  expect: { gender: 'Female', ...(hispanic && { hispanicOrLatino: hispanic }), ethnicity: 'Asian (United States of America)', veteranStatus: orBlank(veteran), errors: '' },
  blank: ['acceptTermsAndAgreements'], // consent is the applicant's to give
});

export default [
  variant('long veteran list', { veteran: VETERAN }, { veteran: 'I am not a veteran', hispanic: 'No' }),
  variant('short veteran list', { veteran: VETERAN_SHORT, hispanic: false, ethnicity: ETHNICITY }, { veteran: 'I am not a Veteran' }),
  // The server takes 3.5 seconds for the options. Until then every list holds only "Select One".
  variant('options arrive late', { veteran: VETERAN_SHORT, delays: { options: 3500 } }, { veteran: 'I am not a Veteran', hispanic: 'No' }),
];
