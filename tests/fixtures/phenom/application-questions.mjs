/**
 * Phenom, step 3 "Application Questions": the questions of a real form in its
 * order, all in one column. "What date are you available" is a day calendar
 * that takes no typing; the agreement question is about restrictions only the
 * applicant can judge.
 */
import { wizard, server, fillIn, URL_ } from './_page.mjs';

const SOURCES = ['Academic Institution', 'Advertisement-Print', 'Career Builder.com', "Craig's List", 'Employee Referral', 'Glassdoor', 'Indeed', 'Job Fair', 'LinkedIn', 'Other', 'Social Media'];
const list = (id, label, options, o = {}) => ({ id, label, kind: 'select', required: true, md: 12, options, ...o });

export default {
  name: 'Phenom step 3 — application questions',
  url: URL_(3, 'additionalInformation'),
  page: wizard({ job: 'Data Analyst', start: 1, steps: [
    { id: 'personalInformation', label: 'My Information', fields: [] },
    { id: 'additionalInformation', label: 'Application Questions', fields: [
      list('willingnessNav', 'Are you willing to relocate?', ['Limited', 'No', 'Yes'], { required: false }), list('applicationSource', 'How Did You Hear About This Position', SOURCES, { placeholder: 'Please Select' }), { id: 'referrerName', label: 'If you were referred to us by an employee, please indicate who:', md: 12 },
      { id: 'DesiredSalary', label: 'Desired Salary', required: true, md: 12 }, list('noticePeriod', 'What is the resignation notice period you are required to give your current employer?', ['No notice required', '1 week', '2 weeks', '3 weeks', '1 month', '2 months', '3 or more months']),
      { id: 'DateAvailable', label: 'What date are you available to start work if hired?', kind: 'date', day: true, required: true, md: 12 },
      list('app_agreementYesNo', 'Have you entered any agreement with any person or company which would prevent you from working for Acme?', ['Yes', 'No'], { placeholder: 'Please Select' }), list('app_priorWorkYesNo', 'Have you ever worked at Acme or a subsidiary of Acme?', ['Yes', 'No'], { placeholder: 'Please Select' })] },
    { id: 'EEO', label: 'Voluntary Information', fields: [] }] }),
  routes: server,
  expect: { willingnessNav: 'No', applicationSource: 'LinkedIn', DesiredSalary: /110,?000/, noticePeriod: '2 weeks', DateAvailable: '03/15/2027', app_priorWorkYesNo: /^(No)?$/ },
  blank: ['referrerName', 'app_agreementYesNo'],
  human: (p) => fillIn(p, { willingnessNav: 'No', applicationSource: 'LinkedIn', DesiredSalary: '110000', noticePeriod: '2 weeks', DateAvailable: '03/15/2027' }),
};
