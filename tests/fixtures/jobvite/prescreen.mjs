import { STANDARD, UPLOADS, jobvitePage, person, url } from './_jobvite.mjs';

const YES_NO = ['Yes', 'No'];
const toNextStep = async (tab) => {
  const me = person(tab.page);
  if (!(await tab.answers()).resume) await me.attach(); // apply.mjs is about the resume
  await me.next();
  await tab.settle({ quiet: 2600 });
};

/** The screening questions employers write themselves; they always come last, after "Next". */
export default [
  {
    name: 'Jobvite — screening questions as buttons and text boxes',
    url,
    page: jobvitePage({ prescreen: { name: 'Senior Data Analyst Screening', sections: [
      { name: 'Contact Details', fields: [
        ['adult', 'Radio', 'Are you over 18 years of age?', YES_NO],
        ['sponsorship', 'Radio', 'Will you now, or in the future, require sponsorship for employment in the US?', YES_NO],
        ['livesIn', 'Name', 'What city and state do you currently live in?'],
        ['start', 'Date', 'Date Available for Work:'],
        ['degree', 'Radio', 'What is your highest level of education?', ['HS Diploma or Equivalent', "Associate's Degree", "Bachelor's Degree", "Master's Degree or Above"]],
        ['years', 'Radio', 'How many years of relevant work experience do you have?', ['0 -2 years', '2-5 years', '5-10 years', '10+ years']],
        ['employed', 'Radio', 'Are you currently employed?', YES_NO],
        ['mayContact', 'Radio', 'May we contact your employer?', YES_NO],
        ['disclaimer', 'Name', 'Bright Harbor Disclaimer. Please read carefully and confirm: I authorize the Company or its agents to contact my former employers for complete information about my work history.'],
      ] },
      { name: 'Experience', fields: [
        ['project', 'Text', 'Describe a report you built from scratch.'],
      ] },
    ] } }),
    routes: UPLOADS,
    steps: toNextStep,
    expect: { step: 'prescreen', adult: 'Yes', sponsorship: 'No', livesIn: /^Austin,? (TX|Texas)\b/i, start: '2027-03-15', degree: "Master's Degree or Above", years: '5-10 years', employed: 'Yes' },
    blank: ['mayContact', 'disclaimer', 'project'], // permissions and essays are the applicant's own
    human: async (page) => {
      const me = person(page);
      await me.standard(); await me.next();
      await me.pick('adult', 'Yes'); await me.pick('sponsorship', 'No'); await me.type('livesIn', 'Austin, Texas'); await me.date('start', '2027-03-15');
      await me.pick('degree', "Master's Degree or Above"); await me.pick('years', '5-10 years'); await me.pick('employed', 'Yes');
    },
  },
  {
    name: 'Jobvite — screening questions as dropdowns',
    url,
    page: jobvitePage({ prescreen: { name: 'Pre-Screening', sections: [{ name: '', fields: [
      ['citizenship', 'DropDown', 'Citizenship Status', ['U.S. Citizen', 'Green Card Holder', 'Protected Individual as defined by 8 U.S.C. 1324b(a)(3)', 'None of the above']],
      ['clearance', 'DropDown', 'What is your current security clearance level?', ['No Security Clearance', 'Public Trust', 'Secret', 'Top Secret', 'TS/SCI', 'TS/SCI with CI Polygraph']],
      ['former', 'DropDown', 'Are you a former employee of Bright Harbor or HarborTec?', YES_NO],
      ['salary', 'Name', 'What salary are you seeking for this position?'],
      [null, 'Heading', 'Pre-Employment request for Veteran Classification'],
      [null, 'P', 'As a government contractor we ask whether you are a protected veteran. Answering is voluntary.'],
      ['veteran', 'DropDown', 'Choose One', ['I AM NOT A PROTECTED VETERAN', 'I IDENTIFY AS ONE OR MORE OF THE CLASSIFICATIONS OF PROTECTED VETERAN LISTED ABOVE'], { required: false }],
    ] }] } }),
    routes: UPLOADS,
    steps: toNextStep,
    expect: { step: 'prescreen', citizenship: 'U.S. Citizen', clearance: 'No Security Clearance', former: /^$|^No$/, salary: /110.?000/, veteran: 'I AM NOT A PROTECTED VETERAN' },
    human: async (page) => {
      const me = person(page);
      await me.standard(); await me.next();
      await me.choose('citizenship', 'U.S. Citizen'); await me.choose('clearance', 'No Security Clearance'); await me.choose('former', 'No'); await me.type('salary', '110,000'); await me.choose('veteran', 'I AM NOT A PROTECTED VETERAN');
    },
  },
];
