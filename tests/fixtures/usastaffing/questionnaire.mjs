import { readAs } from '../hirebridge/_webforms.mjs';
import { questionnaire, pick, YES_NO } from './_questionnaire.mjs';

/** The usual questions of a federal job (see _questionnaire.mjs). The numbers of the questions stand in a box of their own. */
const SECTIONS = [
  ['Eligibilities', [
    ['preference', 'radio', 'Do you claim Veterans’ Preference?', ["No, I do not claim Veterans' Preference", '0-point Sole Survivorship Preference (SSP)', '5-point preference based on active duty in the U.S. Armed Forces (TP)', '10-point preference for non-compensable disability or Purple Heart (XP)', '10-point preference based on a compensable service connected disability of at least 10% but less than 30% (CP)', '10 point preference based on widow/widower or parent of a deceased veteran, or spouse or parent of a disabled veteran (XP)', '10-point preference based on a compensable service connected disability of 30% or more (CPS)']],
    ['ctap', 'radio', '<strong>Career Transition Assistance Plan (CTAP): </strong> I am a current or former Office of Harbor Statistics employee displaced from a position in the same local commuting area of the vacancy. I have a current performance rating of at least fully successful.', YES_NO],
    ['citizen', 'radio', '<strong>US Citizen: </strong> Are you a US citizen (either by birth or naturalization) or national of the United States?', YES_NO],
    ['appointee', 'radio', '<strong>Current or Former Political Appointees</strong>: Offers to political appointees need approval.<br><br> Are you a current or former political appointee as described under 5 U.S.C. sections 5312 through 5316?<br><br> -OR-<br><br> Are you a current or former Schedule C political appointee?<br>', YES_NO],
    ['selective', 'radio', '<strong>Selective Service: </strong> Are you a male at least 18 years of age, born after December 31, 1959, who has registered with the Selective Service System?', ['Yes', 'No', 'I am not required to register']],
  ]],
  ['Short Essay Questions', [
    ['', 'text', 'The following question gives you an opportunity to highlight your dedication to public service. Your answer must not exceed 200 words.'],
    ['essay', 'textarea', 'How has a strong work ethic contributed to your professional, academic or personal achievements? Provide one or two specific examples.'],
    ['ownWords', 'radio', 'I certify that the above responses are in my own words and I did not use a consultant or Artificial Intelligence.', YES_NO],
  ]],
  ['Assessment 1', [
    ['', 'text', 'INSTRUCTIONS: Your resume and supporting documents must support the responses you select.'],
    ['education', 'radio', 'Select the highest level of education you have completed.', ['A. High school diploma or equivalent', "B. Associate's degree", "C. Bachelor's degree", "D. Master's degree", 'E. Doctoral degree']],
    ['specialized', 'checkbox', 'Do you have one year of specialized experience equivalent to the GS-12 level in the Federal service that includes the following?<ul><li>Analyzing programs and procedures to recommend improvements.</li><li>Interpreting federal travel regulations.</li></ul>', ['A. Yes (Your resume must reflect this specialized experience in order to qualify).', 'B. My experience is not reflected in the description above.']],
    ['position', 'textarea', 'Please indicate which position(s) on your resume supports this response (include title, agency/organization, dates of experience).'],
    ['vouchers', 'radio', 'The travel team has received more complaints about delayed vouchers. What would you do first?', ['Review a sample of delayed vouchers and discuss the most common issues with the team.', 'Compile processing-time data and compare it with the established requirements.', 'Wait for the next quarterly report.']],
    ['source', 'radio', 'How did you hear about this position?', ['USAJOBS', 'Agency website', 'LinkedIn', 'Career fair', 'Other']],
  ]],
  ['Certification', [
    ['truth', 'radio', 'I certify that the information in this application is true and complete. I understand that false statements may be punishable by fine or imprisonment.', YES_NO],
  ]],
];

const page = () => questionnaire(SECTIONS, { title: 'Management and Program Analyst', agency: 'Office of Harbor Statistics' });

const url = 'https://apply.usastaffing.gov/ViewQuestionnaire/13100742';
const NO_PREFERENCE = "No, I do not claim Veterans' Preference";
const maybeNo = (v) => [undefined, '', 'No'].includes(v); // nothing in the work history says otherwise
const expect = { preference: NO_PREFERENCE, citizen: 'Yes', education: "D. Master's degree", source: 'LinkedIn', ctap: maybeNo, selective: (v) => maybeNo(v) || v === 'I am not required to register' };
const blank = ['appointee', 'essay', 'ownWords', 'specialized', 'position', 'vouchers', 'truth'];
const person = async (p) => { for (const key of ['preference', 'citizen', 'education', 'source']) await pick(p, key, expect[key]); };

export default [
  { name: 'USA Staffing — questionnaire of a federal job', url, page, expect, blank, human: person,
    steps: (tab, { problems }) => readAs(tab, problems, { title: 'Management and Program Analyst', company: 'Office of Harbor Statistics', ats: /USA ?(JOBS|Staffing)/ }) },
  { name: 'USA Staffing — questionnaire, the applicant changes an answer', url, page, expect: { ...expect, citizen: 'No', education: "C. Bachelor's degree", essay: 'My own words.' }, blank: blank.filter((k) => k !== 'essay'),
    async human(p) { await person(p); await this.change(p); },
    async change(p) { await pick(p, 'citizen', 'No'); await pick(p, 'education', "C. Bachelor's degree"); await p.type('[data-of=essay]', 'My own words.'); await p.keyboard.press('Tab'); },
    async steps(tab) { await this.change(tab.page); await tab.settle(); await tab.fill(); } },
];
