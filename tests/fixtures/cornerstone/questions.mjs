/**
 * Cornerstone, screening questions. The question's text stands above the control;
 * radios point at it with aria-labelledby, one-line answers carry it (with its
 * markup) in aria-label, dates and checkbox lists only stand below it.
 */
import { player, reader, next, fillIn, choose, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const YES_NO = (n) => [[`${n}1`, 'Yes'], [`${n}2`, 'No']];
const questions = [
  { key: 'authorized', id: '4101', type: 'one', text: 'Are you legally authorized to work in the United States?', options: YES_NO(910) },
  { key: 'sponsorship', id: '4102', type: 'one', text: '<p>Will you now or in the future require sponsorship for employment visa status?</p>', options: YES_NO(920) },
  { key: 'over18', id: '4103', type: 'one', text: 'Are you at least 18 years of age?', options: YES_NO(930) },
  { key: 'education', id: '4104', type: 'one', text: 'What is your highest level of education?', options: [['9401', 'High school or equivalent'], ['9402', "Bachelor's degree"], ['9403', "Master's degree"], ['9404', 'Doctorate']] },
  { key: 'source', id: '4105', type: 'one', text: 'How did you hear about us?', options: [['9501', 'Company website'], ['9502', 'Employee referral'], ['9503', 'LinkedIn'], ['9504', 'Other']] },
  { key: 'salary', id: '4106', type: 'text', text: 'What is your desired annual salary?' },
  { key: 'start', id: '4107', type: 'date', text: 'What is the earliest date you could start?' },
  { key: 'relatives', id: '4108', type: 'one', text: 'Do you have any relatives working for Acme?', options: YES_NO(980) },
  { key: 'agree', id: '4109', type: 'many', text: 'Please confirm that you have read each statement:', options: [['9901', 'I agree that my answers are true and complete'], ['9902', 'I agree to be contacted about other jobs']] },
  { key: 'why', id: '4110', type: 'essay', required: false, text: 'Why would you like to work at Acme?' },
];
export default {
  name: 'Cornerstone — screening questions below their text',
  url: URL_, page: player({ job: 'Data Analyst', steps: [{ kind: 'contact' }, { kind: 'questions', title: 'Additional Questions', questions }, { kind: 'questions', title: 'Review', questions: [] }] }), routes: reader(),
  steps: (tab) => act(tab, () => next(tab.page)),
  expect: { step: '2', authorized: 'Yes', sponsorship: 'No', over18: 'Yes', education: "Master's degree", source: 'LinkedIn', salary: /110,?000/, start: '2027-03-15' },
  blank: ['relatives', 'agree', 'why'],
  human: async (p) => {
    await fillIn(p, { 'First Name': 'Jordan', 'Last Name': 'Testwell', Email: 'jordan.testwell@example.com' }); await next(p);
    for (const [id, text] of [['4101', 'Yes'], ['4102', 'No'], ['4103', 'Yes'], ['4104', "Master's degree"], ['4105', 'LinkedIn']]) await choose(p, id, text);
    await p.type('.p-viewSF-psqshorttext input', '110000');
    await p.type('.p-viewSF-psqdate input', '3/15/2027'); await p.keyboard.press('Tab');
  },
};
