/**
 * SilkRoad, three middle steps, each a new page after "Next": job preferences, work authorization, education.
 * As on the real portal, "Current Job Type", "Desired Job Type" and "Level of Education" open with the entry
 * "Unknown" already picked (value 0), not with an empty one. The date box takes digits, "/" and "." only.
 * "Additional countries …" is a multiple list nobody said anything about: it stays empty.
 */
import { act } from '../taleo/_act.mjs';
import { date, next, portal, put, radios, select, text, url } from './_silkroad.mjs';

const JOB_TYPES = [['0', 'Unknown'], ['1', 'Full-Time/Regular'], ['2', 'Part-Time'], ['3', 'Consulting'], ['4', 'Temporary'], ['5', 'Temp-To-Hire'], ['6', 'Co-op'], ['7', 'Intern'], ['8', 'PRN']];
const steps = [
  { title: '', body: text('FirstName', 'First Name', { required: 1 }) },
  { title: 'Job Preferences', body: [
    select('CurrentJobTypeCode', 'Current Job Type', JOB_TYPES, { first: '', selected: '0' }), date('DateAvailable', 'Date available', { ph: 'm/d/yy' }), select('DesiredJobTypeCode', 'Desired Job Type', JOB_TYPES, { first: '', selected: '0' }),
    text('RelevantWorkExperience', 'Years of Relevant Work Experience', { type: 'number', max: 3 }), text('Salary', 'Desired Salary', { max: 255 })].join('') },
  { title: 'Work Authorization Status', body: [
    radios('Citizenship', 'Are you authorized to work in United States', [[1, 'I am authorized to work in this country for any employer.'], [2, 'I am authorized to work in this country for my present employer only.'], [3, 'I require sponsorship to work in this country.'], [4, 'My status to work in this country is unknown.']], { required: 1 }),
    select('AlternateAuthorizedCountriesToWork', 'Additional countries the Candidate is authorized to work in', [['AF', 'Afghanistan'], ['AU', 'Australia'], ['CA', 'Canada'], ['FR', 'France'], ['DE', 'Germany'], ['GB', 'United Kingdom'], ['UM', 'United States Minor Outlying Islands']], { multiple: 1 })].join('') },
  { title: 'Education', body: [
    select('CurrentLevelOfEducationCode', 'Level of Education', [['0', 'Unknown'], ['1', 'High School/Equivalent'], ['6', 'Some College-No Degree'], ['2', '2 Year Degree'], ['7', '3 Year Degree'], ['3', '4 Year University/College Degree'], ['8', 'Masters Degree'], ['4', 'Post Graduate Degree'], ['5', 'Doctoral Degree']], { first: '', selected: '0' }),
    text('CollegiateMajors', 'University/College Degrees', { max: 500 }), text('Certifications', 'Professional Certificates', { max: 500 })].join('') },
];
const AUTHORIZED = 'I am authorized to work in this country for any employer.';

export default {
  name: 'SilkRoad — job preferences, work authorization and education, a new page each', url, page: () => portal(steps, { first: 1 }),
  settings: { preSubmitCheck: false },
  expect: {
    DateAvailable: /^0?3\/15\/(20)?27$/, Salary: /^\$?110,?000/, CurrentJobTypeCode: /^(Unknown|Full-Time\/Regular)$/, DesiredJobTypeCode: /^(Unknown|Full-Time\/Regular)$/, RelevantWorkExperience: /^8?$/,
    Citizenship: AUTHORIZED, CurrentLevelOfEducationCode: 'Masters Degree', Certifications: /^AWS Certified Data Analytics$/, CollegiateMajors: /^$|Master.*Bachelor|Statistics.*Mathematics/,
  },
  blank: ['AlternateAuthorizedCountriesToWork'],
  async steps(tab, { check }) {
    await check({ expect: { Salary: /^\$?110,?000/ } }, 'step 2');
    await act(tab, () => next(tab.page, 3));
    await check({ expect: { Citizenship: AUTHORIZED } }, 'step 3');
    await act(tab, () => next(tab.page, 4));
  },
  async human(page) {
    await put(page, 'DateAvailable', '3/15/2027'); await put(page, 'Salary', '110000');
    await next(page, 3);
    await put(page, 'Citizenship', AUTHORIZED);
    await next(page, 4);
    await put(page, 'CurrentLevelOfEducationCode', 'Masters Degree'); await put(page, 'Certifications', 'AWS Certified Data Analytics');
  },
};
