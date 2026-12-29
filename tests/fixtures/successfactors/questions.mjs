/**
 * SuccessFactors application, "Job-Specific Information". Two traps:
 * - radio questions are spans with role=radio, there is no input anywhere;
 * - the first option of every list is the empty "No Selection", which starts
 *   with the word "No" but answers nothing.
 */
import { server, YES_NO, pick } from './_sf.mjs';
import { application, answer, press } from './_application.mjs';
import { act } from '../taleo/_act.mjs';

const TITLE = 'Job-Specific Information';
const url = 'https://career8.successfactors.com/portalcareer?company=acme';

const RIGHT = 'Do you currently have the right to work in the country this position is offered in?', VISA = 'Will you now or in the future require visa sponsorship?';
const radio = {
  name: 'SuccessFactors application — radio questions made of spans, in a section the person opens',
  url, routes: server({}),
  page: application([{ title: TITLE, open: false, fields: [{ key: 'authorized', type: 'radio', label: RIGHT, options: YES_NO, required: true }, { key: 'sponsorship', type: 'radio', label: VISA, options: YES_NO, required: true }, { key: 'salary', type: 'text', name: 'cust_expectedSalary', label: 'Expected salary', required: true }] }]),
  steps: (tab) => act(tab, () => press(tab.page, TITLE)),
  expect: { authorized: 'Yes', sponsorship: 'No', salary: /110,?000/ },
  human: async (p) => { await press(p, TITLE); await answer(p, RIGHT, 'Yes'); await answer(p, VISA, 'No'); await p.type('[name=cust_expectedSalary]', '110000'); await p.keyboard.press('Tab'); },
};

const lists = {
  source: ['Company website', 'Employee referral', 'Glassdoor', 'Indeed', 'LinkedIn', 'Other', 'University'], yesNo: YES_NO,
  disability: ['Yes, I have a disability (or previously had a disability)', 'No, I do not have a disability', 'I do not wish to answer'],
  veteran: ['I am a protected veteran', 'I am not a protected veteran', 'I do not wish to answer'], notice: ['Immediately', '1 week', '2 weeks', '1 month', 'More than 1 month'],
};
const ask = (key, label, list) => ({ key, type: 'picklist', label, list, required: true });
const picks = { source: 'LinkedIn', authorized: 'Yes', sponsorship: 'No', relocate: 'No', notice: '2 weeks', hispanic: 'No', veteran: 'I am not a protected veteran', disability: 'No, I do not have a disability' };
const picklists = {
  name: 'SuccessFactors application — lists whose first option is "No Selection"',
  url, routes: server(lists),
  page: application([{ title: TITLE, fields: [ask('source', 'How did you hear about this position?', 'source'), ask('authorized', 'Are you legally authorized to work in the United States?', 'yesNo'), ask('sponsorship', 'Will you now or in the future require sponsorship for employment visa status?', 'yesNo'), ask('relocate', 'Are you willing to relocate?', 'yesNo'),
    ask('notice', 'What is your notice period?', 'notice'), ask('relatives', 'Do you have relatives working at Acme?', 'yesNo')] },
  { title: 'Equal Employment Opportunity', fields: [ask('hispanic', 'Are you Hispanic or Latino?', 'yesNo'), ask('veteran', 'Protected veteran status', 'veteran'), ask('disability', 'Disability status', 'disability')] }]),
  expect: picks, blank: ['relatives'],
  human: async (p) => { for (const [key, text] of Object.entries(picks)) await pick(p, key, text); },
};

export default [radio, picklists];
