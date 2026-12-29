import { STANDARD, UPLOADS, jobvitePage, person, url } from './_jobvite.mjs';

const RACES = ['White', 'Black or African American', 'Native Hawaiian or Other Pacific Islander', 'Asian', 'American Indian or Alaska Native', 'Two or More Races'];
const ORIGIN = { Asian: 'the Far East, Southeast Asia or the Indian subcontinent', White: 'Europe, the Middle East or North Africa' };

/** Attach the resume if it is still missing (apply.mjs is about that), then "Next": the next step fills on its own. */
const toNextStep = async (tab) => {
  const me = person(tab.page);
  if (!(await tab.answers()).resume) await me.attach();
  await me.next();
  await tab.settle({ quiet: 2600 });
};
const byHand = (choices) => async (page) => { const me = person(page); await me.standard(); await me.next(); await choices(me); };

export default [
  {
    name: 'Jobvite — equal opportunity questions on the second step',
    url,
    page: jobvitePage({ eeo: [ // stored as numbers, in this order, whatever the text says
      ['gender', 'Radio', 'Gender', [['1', 'Male'], ['2', 'Female'], ['3', 'Decline To Self Identify']], { required: false }],
      ['race', 'DropDown', 'Race', [['1', 'American Indian or Alaskan Native'], ['2', 'Asian'], ['4', 'Black or African American'], ['8', 'Hispanic or Latino'], ['16', 'White'], ['32', 'Native Hawaiian Or Pacific Islander'], ['64', 'Two or more races'], ['128', 'Decline to Self Identify']], { required: false }],
      ['veteranStatus', 'DropDown', 'Veteran Status', [['1', 'Special Disabled Veteran'], ['2', 'Vietnam Era Veteran'], ['4', 'Newly Separated Veteran'], ['8', 'Other Protected Veteran'], ['16', 'Not a Veteran'], ['32', 'Decline To Self Identify'], ['64', 'Veteran'], ['128', 'Disabled veteran'], ['256', 'Veteran Other'], ['512', 'Armed Forces service medal veteran'], ['1024', 'Recently separated veteran']], { required: false }],
    ] }),
    routes: UPLOADS,
    steps: toNextStep,
    expect: { step: 'eeo', gender: 'Female', race: 'Asian', veteranStatus: 'Not a Veteran' },
    human: byHand(async (me) => { await me.pick('gender', 'Female'); await me.choose('race', 'Asian'); await me.choose('veteranStatus', 'Not a Veteran'); }),
  },
  {
    name: 'Jobvite — self-identification form of federal contractors',
    url,
    page: jobvitePage({ ofccp: { name: 'Voluntary Self Identification', sections: [{ fields: [
      [null, 'Heading', 'Equal Opportunity'],
      [null, 'P', 'Bright Harbor considers every applicant regardless of race, color, religion, sex, age or status as a protected veteran.'],
      [null, 'P', 'The answers below are voluntary and are kept apart from your application.'],
      ['gender', 'Radio', 'Gender', ['Male', 'Female', 'Decline to Self Identify'], { required: false }],
      ['hispanic', 'Radio', 'Are you Hispanic or Latino (a person of Spanish culture or origin, regardless of race)?', ['Yes', 'No', 'Decline to Self Identify'], { required: false }],
      ['race', 'Radio', 'If no, what race do you most closely associate with?', [...RACES.map((r) => `${r} - Origins in ${ORIGIN[r] ?? 'the peoples listed in the guide'} (Not Hispanic or Latino)`), 'Decline to Self Identify'], { required: false }],
      ['yourName', 'Name', 'Your Name'],
      ['today', 'Date', "Today's Date"],
      [null, 'Heading', 'Pre-Employment request for Veteran Classification'],
      [null, 'P', 'As a government contractor we ask whether you are a protected veteran.'],
      ['choose', 'Radio', 'Choose One', ['I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERAN LISTED ABOVE.', 'I AM NOT A PROTECTED VETERAN', 'DECLINE SELF-IDENTIFICATION'], { required: false }],
    ] }] } }),
    routes: UPLOADS,
    steps: toNextStep,
    expect: {
      step: 'ofccp', gender: 'Female', hispanic: 'No', race: /^Asian - /, choose: 'I AM NOT A PROTECTED VETERAN',
      // Name and date sign the form: fine to leave, but whatever is entered has to be true.
      yourName: /^$|^Jordan (Lee )?Testwell$/, today: (v) => !v || v === new Date().toLocaleDateString('sv'),
    },
    human: byHand(async (me) => { await me.pick('gender', 'Female'); await me.pick('hispanic', 'No'); await me.pick('race', `Asian - Origins in ${ORIGIN.Asian} (Not Hispanic or Latino)`); await me.pick('choose', 'I AM NOT A PROTECTED VETERAN'); }),
  },
];
