import { STANDARD, UPLOADS, jobvitePage, person, url } from './_jobvite.mjs';

const YES_NO = ['Yes', 'No'];

/** What the applicant answers personally on the self-identification step; the extension leaves these alone. */
const sign = async (me) => { await me.pick('choose', 'I AM NOT A PROTECTED VETERAN'); await me.date('today', '2026-12-29'); };

/**
 * Jobvite numbers the questions of each later step by position. Step 2 has its "Choose One" at f3 and a date at date5;
 * step 3 has other questions in the same places, with the same ids and names. What the applicant did on step 2 must not
 * count for step 3.
 */
export default {
  name: 'Jobvite — next step reuses the ids of questions the applicant answered',
  url,
  page: jobvitePage({
    main: STANDARD,
    ofccp: { name: 'Voluntary Self Identification', sections: [{ fields: [
      [null, 'Heading', 'Equal Opportunity'],
      [null, 'P', 'Bright Harbor considers every applicant regardless of race, color, religion, sex, age or status as a protected veteran.'],
      [null, 'Heading', 'Pre-Employment request for Veteran Classification'],
      ['choose', 'Radio', 'Choose One', ['I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERAN LISTED ABOVE.', 'I AM NOT A PROTECTED VETERAN', 'DECLINE SELF-IDENTIFICATION']], // f3
      ['yourName', 'Name', 'Your Name', undefined, { required: false }], // f4
      ['today', 'Date', "Today's Date"], // date5
    ] }] },
    prescreen: { name: 'Screening', sections: [{ name: 'Position Requirements', fields: [
      ['adult', 'Radio', 'Are you over 18 years of age?', YES_NO], // f0
      ['authorized', 'Radio', 'Are you legally authorized to work in the United States?', YES_NO], // f1
      ['city', 'Name', 'Current City'], // f2
      ['sponsorship', 'Radio', 'Will you now or in the future require sponsorship for employment visa status?', YES_NO], // f3 again
      ['desiredSalary', 'Name', 'Desired salary'], // f4 again
      ['start', 'Date', 'Date Available for Work:'], // date5 again
    ] }] },
  }),
  routes: UPLOADS,
  steps: async (tab) => {
    const me = person(tab.page);
    if (!(await tab.answers()).resume) await me.attach();
    await me.next(); await tab.settle({ quiet: 2600 });
    await sign(me);
    await me.next(); await tab.settle({ quiet: 2600 });
  },
  expect: { step: 'prescreen', choose: 'I AM NOT A PROTECTED VETERAN', today: '2026-12-29', adult: 'Yes', authorized: 'Yes', city: 'Austin', sponsorship: 'No', desiredSalary: /110.?000/, start: '2027-03-15' },
  human: async (page) => {
    const me = person(page);
    await me.standard(); await me.next();
    await sign(me); await me.next();
    await me.pick('adult', 'Yes'); await me.pick('authorized', 'Yes'); await me.type('city', 'Austin'); await me.pick('sponsorship', 'No'); await me.type('desiredSalary', '110000'); await me.date('start', '2027-03-15');
  },
};
