/**
 * "Select all that apply". Up to a handful of options the board shows checkboxes in
 * a <fieldset id="question_n[]">, otherwise a multi dropdown with the same id. Every
 * option that is true for the applicant belongs in the answer, not just the first.
 */
import { BASICS, basics, board, choose, services, tick } from './_board.mjs';

const LANGUAGES = ['Arabic', 'English', 'French', 'German', 'Mandarin Chinese', 'Portuguese', 'Spanish'];
const SOURCES = ['Careers website', 'LinkedIn', 'Glassdoor', 'Indeed', 'Company blog', 'Other'];
const both = (v) => [].concat(v ?? []).slice().sort().join() === 'English,Spanish';
Object.assign(both, { toString: () => '["English","Spanish"]' });
const questions = [
  { key: 'languages_boxes', id: 47000001, label: 'Which languages do you speak?', type: 'boxes', required: true, options: LANGUAGES },
  { key: 'languages_menu', id: 47000002, label: 'Please select all languages you speak', type: 'multi', required: true, options: LANGUAGES },
  { key: 'source_boxes', id: 47000003, label: 'How did you hear about Acme?', type: 'boxes', required: true, options: SOURCES },
  { key: 'source_menu', id: 47000004, label: 'How did you hear about this opportunity? (select all that apply)', type: 'multi', required: true, options: SOURCES },
  { key: 'products', id: 47000005, label: 'Which of our products have you used?', type: 'boxes', options: ['Maps', 'Routes', 'Weather', 'None'] },
  { key: 'acknowledge', id: 47000006, label: 'Privacy notice for applicants', type: 'boxes', required: true, options: ['I acknowledge that I have read the privacy notice'] },
];

export default {
  name: 'Greenhouse — select all that apply',
  url: 'https://job-boards.greenhouse.io/acme/jobs/5550111001',
  page: board({ resume: false, questions }), routes: services(),
  expect: { ...BASICS, languages_boxes: both, languages_menu: both, source_boxes: 'LinkedIn', source_menu: 'LinkedIn' },
  blank: ['products', 'acknowledge'],
  human: async (page) => {
    await basics(page);
    await tick(page, '47000001[]_24001');
    await tick(page, '47000001[]_24006');
    await choose(page, '47000002[]', 'English');
    await choose(page, '47000002[]', 'Spanish');
    await tick(page, '47000003[]_24001');
    await choose(page, '47000004[]', 'LinkedIn');
  },
};
