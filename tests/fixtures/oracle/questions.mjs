/**
 * Oracle Recruiting Cloud, questions step: every question with one or two answers is a pair of
 * buttons (role="radio" inside role="radiogroup"), longer lists are the site's own list box or
 * round buttons. Below them the diversity questions and the signature. Rebuilt from the public
 * script; the questions themselves are the employer's and made up here.
 */
import { appPage } from '../../harness/pages.mjs';
import { CX, url, write, press, mark, choose } from './_cx.mjs';

const YN = "options={['Yes', 'No']}";
const page = () => appPage(`${CX}
mount(<Page>
  <Block title="Job Application Questions">
    <Select name="300000201" label="Are you legally authorized to work in the United States?" required ${YN} />
    <Select name="300000202" label="Will you now or in the future require sponsorship for employment visa status?" required ${YN} />
    <Select name="300000203" label="Are you at least 18 years of age?" required ${YN} />
    <Select name="300000204" label="Have you ever been employed by Acme Freight Systems?" ${YN} />
    <Select name="300000205" label="Are you willing to undergo a background check as a condition of employment?" ${YN} />
    <Select name="300000206" label="How did you hear about this position?" required options={['Company Website', 'Employee Referral', 'Indeed', 'Job Fair', 'LinkedIn', 'Other']} />
    <Select name="300000207" label="What is the highest level of education you have completed?" options={['High School Diploma or Equivalent', 'Associate Degree', "Bachelor's Degree", "Master's Degree", 'Doctorate']} />
    <Radios name="300000208" label="How many years of professional experience do you have?" options={['Less than 2 years', '2 to 5 years', '6 to 10 years', 'More than 10 years']} />
    <Checks name="300000209" label="Which of these tools have you used? Select all that apply." options={['Python', 'SAS', 'SQL', 'Stata']} />
    <Text name="300000210" label="What is your desired annual salary in US dollars?" area />
    <Text name="300000211" label="Why are you interested in this role?" area /></Block>
  <Block title="Diversity Information" note="Completing this section is voluntary."><Select name="gender" label="Gender" options={['Female', 'Male', 'I choose not to disclose']} />
    <Select name="ethnicity" label="Race or Ethnicity" options={['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander', 'White', 'Two or More Races', 'I choose not to disclose']} />
    <Select name="veteran" label="Veteran Status" options={['I am a protected veteran', 'I am not a protected veteran', 'I choose not to disclose']} />
    <Radios name="disability" label="Disability Status" options={['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer']} /></Block>
  <Block title="E-Signature" note="By typing your name below you confirm that everything in this application is true and complete."><Text name="fullName" label="Full Name" required /></Block></Page>);`, { title: 'Senior Data Analyst - Apply | Acme Careers' });

const q = (n) => `300000${n}`;
export default {
  name: 'Oracle — questions, diversity and signature', url: url('section/2'), page,
  expect: {
    [q(201)]: 'Yes', [q(202)]: 'No', [q(203)]: 'Yes', [q(204)]: (v) => !v || v === 'No', [q(206)]: 'LinkedIn', [q(207)]: "Master's Degree", [q(208)]: '6 to 10 years',
    [q(209)]: (v) => !v?.length || v.every((x) => ['Python', 'SQL'].includes(x)), [q(210)]: /110,?000/,
    gender: 'Female', ethnicity: 'Asian', veteran: 'I am not a protected veteran', disability: /^No, I do not have/,
  },
  blank: [q(205), q(211), 'fullName'],
  steps: (tab) => tab.settle({ quiet: 5500 }),
  async human(page) {
    await press(page, 'Are you legally authorized to work in the United States?', 'Yes');
    await press(page, 'Will you now or in the future require sponsorship for employment visa status?', 'No');
    await press(page, 'Are you at least 18 years of age?', 'Yes');
    await press(page, 'Have you ever been employed by Acme Freight Systems?', 'No');
    await choose(page, 'How did you hear about this position?', 'LinkedIn');
    await choose(page, 'What is the highest level of education you have completed?', 'Master', "Master's Degree");
    await mark(page, 'How many years of professional experience do you have?', '6 to 10 years');
    await mark(page, 'Which of these tools have you used? Select all that apply.', 'SQL');
    await write(page, 'What is your desired annual salary in US dollars?', '110000');
    await choose(page, 'Gender', 'Female'); await choose(page, 'Race or Ethnicity', 'Asian'); await choose(page, 'Veteran Status', 'I am not', 'I am not a protected veteran');
    await mark(page, 'Disability Status', 'No, I do not have a disability and have not had one in the past');
  },
};
