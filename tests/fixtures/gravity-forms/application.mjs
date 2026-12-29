/**
 * Gravity Forms: personal data, a phone mask, a question with an "Other" box, follow-ups that appear only after a "Yes",
 * two schools with one box for the years, headings that are not the job ("Professional Licenses or Membership").
 */
import { byHand, cv, mustKnow, retype, sends } from '../wordpress/_site.mjs';
import { gravity } from './_form.mjs';

const YN = ['Yes', 'No'];
const school = (n) => [{ n, t: 'text', q: 'School Name' }, { n: n + 1, t: 'text', q: 'School Location' }, { n: n + 2, t: 'text', q: 'Years Attended' }, { n: n + 3, t: 'text', q: 'Degree Received' }, { n: n + 4, t: 'text', q: 'Major' }];
const items = [
  { n: 149, t: 'honeypot' },
  { n: 89, t: 'html', q: 'Applicant Data' },
  { n: 3, t: 'radio', q: 'How were you referred to us?', options: ['Our website', 'LinkedIn', 'Employee referral', 'Other'], other: true },
  { n: 4, t: 'text', q: 'Position Applied for:', req: true },
  { n: 6, t: 'name', q: 'Full Name', req: true },
  { n: 7, t: 'address', q: 'Address', req: true },
  { n: 8, t: 'phone', q: 'Phone', req: true },
  { n: 9, t: 'email', q: 'Email', req: true },
  { n: 11, t: 'date', q: 'Date Available to Start' },
  { n: 12, t: 'text', q: 'Salary Requirements', req: true },
  { n: 143, t: 'radio', q: 'If you are under 18 years of age, can you provide a work permit?', options: YN },
  { n: 15, t: 'radio', q: 'Have you ever worked for this company?', options: YN },
  { n: 16, t: 'text', q: 'If yes, when?', hidden: true },
  { n: 144, t: 'radio', q: 'Are you a citizen of the United States?', options: YN },
  { n: 145, t: 'radio', q: 'If no, are you legally allowed to work in the United States?', options: YN, hidden: true },
  { n: 146, t: 'radio', q: 'Have you ever pleaded guilty, no contest, or been convicted of a crime?', options: YN, req: true },
  { n: 24, t: 'textarea', q: 'If yes, give dates and details:', hidden: true },
  { n: 26, t: 'textarea', q: 'Summarize Your Skills and Experience', req: true },
  { n: 29, t: 'html', q: 'Education' },
  ...school(30), ...school(35),
  { n: 40, t: 'html', q: 'Professional Licenses or Membership' },
  { n: 86, t: 'text', q: 'State License Number' },
  { n: 101, t: 'fileupload', q: 'Resume Upload' },
];
const map = {
  source: 'input_3', sourceOther: 'input_3_other', position: 'input_4', first: 'input_6.3', last: 'input_6.6', street: 'input_7.1', apt: 'input_7.2', city: 'input_7.3', state: 'input_7.4', zip: 'input_7.5',
  phone: 'input_8', email: 'input_9', start: 'input_11', salary: 'input_12', permit: 'input_143', workedHere: 'input_15', workedWhen: 'input_16', citizen: 'input_144', allowed: 'input_145', crime: 'input_146', crimeDetails: 'input_24', essay: 'input_26',
  school1: 'input_30', place1: 'input_31', years1: 'input_32', degree1: 'input_33', major1: 'input_34', school2: 'input_35', place2: 'input_36', years2: 'input_37', degree2: 'input_38', major2: 'input_39',
  licence: 'input_86', resume: 'input_101', trap: 'input_149', akismet: 'ak_hp_textarea',
};

export default {
  name: 'Gravity Forms — application of a landscaping company',
  url: 'https://www.marlowfinchgardens.com/employment-application/',
  page: gravity({ site: 'Marlow &amp; Finch Gardens', title: 'Employment Application', intro: '<p>We plant, prune and pave. Tell us about yourself.</p>', items, rules: { 16: [15, 'Yes'], 145: [144, 'No'], 24: [146, 'Yes'] }, foot: sends(map, '#gform_7') }),
  expect: {
    source: 'LinkedIn', first: 'Jordan', last: 'Testwell', street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: 'Texas', zip: '78704', phone: '(512) 555-0143', email: 'jordan.testwell@example.com',
    start: '03/15/2027', salary: /110,?000/, workedHere: /^(No)?$/, citizen: 'Yes', resume: 'Jordan_Testwell_Resume.pdf',
    school1: 'University of Texas at Austin', place1: /Austin/, years1: /2016\D+2018/, degree1: /Master/, major1: 'Statistics', school2: 'Texas State University', place2: /San Marcos/, years2: /2012\D+2016/, degree2: /Bachelor/, major2: 'Mathematics',
  },
  blank: ['sourceOther', 'position', 'permit', 'workedWhen', 'allowed', 'crime', 'crimeDetails', 'essay', 'licence', 'trap', 'akismet'],
  async steps(tab, { check, problems }) {
    await mustKnow(tab, problems, { company: /^Marlow (&|and) Finch Gardens$/, title: '' });
    await retype(tab.page, '#input_7_7_3', 'Round Rock');
    await retype(tab.page, '#input_7_12', '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { city: 'Round Rock', salary: '', zip: '78704' } }, 'corrected and emptied answers, Autofill pressed again');
    await retype(tab.page, '#input_7_7_3', 'Austin');
    await retype(tab.page, '#input_7_12', '110000');
  },
  human: (page) => byHand(page, {
    '#choice_7_3_1': true, '#input_7_6_3': 'Jordan', '#input_7_6_6': 'Testwell', '#input_7_7_1': '1200 Barton Springs Rd', '#input_7_7_2': 'Apt 4B', '#input_7_7_3': 'Austin', '#input_7_7_4': 'Texas', '#input_7_7_5': '78704',
    '#input_7_8': '5125550143', '#input_7_9': 'jordan.testwell@example.com', '#input_7_11': '03/15/2027', '#input_7_12': '110000', '#choice_7_15_1': true, '#choice_7_144_0': true,
    '#input_7_30': 'University of Texas at Austin', '#input_7_31': 'Austin, TX', '#input_7_32': '2016 - 2018', '#input_7_33': 'Master of Science', '#input_7_34': 'Statistics',
    '#input_7_35': 'Texas State University', '#input_7_36': 'San Marcos, TX', '#input_7_37': '2012 - 2016', '#input_7_38': 'Bachelor of Science', '#input_7_39': 'Mathematics', '#input_7_101': cv(),
  }),
};
