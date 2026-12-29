/**
 * Cornerstone, equal-opportunity step. Each list has the same id as the text
 * above it. For the disability and veteran forms that text is, depending on a
 * site setting, "Please select a response" (the question is only in the form
 * folded in above) or the form's own title.
 */
import { player, reader, next, fillIn, URL_ } from './_page.mjs';
import { act } from '../taleo/_act.mjs';

const o = (n, list) => list.map((t, i) => [String(n + i), t]);
const DISABILITY = '<h3>Voluntary Self-Identification of Disability</h3><p>We are asking whether you have a disability. Completing this form is voluntary.</p><p><b>How do you know if you have a disability?</b> A disability is a condition that substantially limits one or more of your major life activities.</p>';
const VETERAN = '<h3>Protected Veterans</h3><p>We are asking whether you belong to one of the groups of protected veterans listed here. Answering is voluntary.</p>';
const questions = [
  { key: 'gender', id: 1, label: 'Gender', options: o(11, ['Female', 'Male', 'I do not wish to answer']) },
  { key: 'race', id: 2, label: 'Race/Ethnicity', options: o(21, ['American Indian or Alaska Native (Not Hispanic or Latino)', 'Asian (Not Hispanic or Latino)', 'Black or African American (Not Hispanic or Latino)', 'Hispanic or Latino', 'White (Not Hispanic or Latino)', 'Two or More Races (Not Hispanic or Latino)', 'I do not wish to answer']) },
  { key: 'veteran', id: 7, html: VETERAN, label: 'Please select your Veteran Status (Part 60-300):', options: o(71, ['I identify as one or more of the classifications of protected veteran listed above', 'I am not a protected veteran', 'I do not wish to answer']) },
  { key: 'disability', id: -3, html: DISABILITY, label: 'Voluntary Self-Identification of Disability:', options: o(31, ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer']) }];

const kind = (name, labels) => ({
  name: `Cornerstone — equal-opportunity lists, ${name}`,
  url: URL_, page: player({ job: 'Data Analyst', steps: [{ kind: 'contact' }, { kind: 'equal', title: 'Equal Employment Opportunity', labels, questions }, { kind: 'questions', title: 'Review', questions: [] }] }), routes: reader(),
  steps: (tab) => act(tab, () => next(tab.page)),
  expect: { step: '2', gender: 'Female', race: /^Asian/, veteran: 'I am not a protected veteran', disability: /^No, I do not have a disability/ },
  human: async (p) => {
    await fillIn(p, { 'First Name': 'Jordan', 'Last Name': 'Testwell', Email: 'jordan.testwell@example.com' }); await next(p);
    for (const [id, v] of [[1, '11'], [2, '22'], [7, '72'], [-3, '32']]) await p.select(`select[id="EEOQuestion-${id}"]`, v);
  },
});
export default [kind('"Please select a response"', false), kind('with the form\'s title', true)];
