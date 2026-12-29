/**
 * ADP MyJobs: the screening questions of an application. One question at a time: the next one is put on
 * the page when the one before it has an answer the site accepts.
 * The step can't be opened without an account. From the site's public scripts: the markup of each kind of
 * question (date, number, yes/no, one of several, list, free text), what stores the answer, and the order
 * of appearance. Invented: the questions themselves.
 */
import { appPage } from '../../harness/pages.mjs';
import { FORM_URL, HEAD, SDF, pick, tick, type } from './_sdf.mjs';

const LEVELS = [['701', 'High school diploma or GED'], ['702', 'Associate degree'], ['703', "Bachelor's degree"], ['704', "Master's degree"], ['705', 'Doctorate']];
const YEARS = [['801', 'Less than 1 year'], ['802', '1 to 5 years'], ['803', '6 to 10 years'], ['804', 'More than 10 years']];
const QUESTIONS = [
  { id: 'start', kind: 'DATE', text: 'When can you start?' },
  { id: 'salary', kind: 'INPUT_NUMBER', text: 'What is your desired annual salary?' },
  { id: 'adult', kind: 'TRUE_FALSE', text: 'Are you at least 18 years old?' },
  { id: 'authorized', kind: 'TRUE_FALSE', text: 'Are you legally authorized to work in the United States?' },
  { id: 'sponsorship', kind: 'TRUE_FALSE', text: 'Will you now or in the future require sponsorship for an employment visa?' },
  { id: 'degree', kind: 'SINGLE_CHOICE', text: 'What is the highest level of education you have completed?', options: LEVELS },
  { id: 'total', kind: 'SINGLE_CHOICE_DROPDOWN', text: 'How many years of professional work experience do you have in total?', options: YEARS },
  { id: 'why', kind: 'FREE_TEXT', text: 'Why would you like to work at Holloway Labs?' },
];

const page = (questions) => () => appPage(`${SDF}
const questions = ${JSON.stringify(questions)}, box = q('form', { id: 'prescreeningForm', class: 'vdl-col-xl-9 no-margin no-padding' }), YES_NO = [['Yes', 'Yes'], ['No', 'No']];
box.addEventListener('submit', (e) => e.preventDefault());
const radios = (f, name, options, set) => { const g = make('sdf-radio-group', { name, direction: 'row', role: 'radiogroup', id: name === 'SINGLE_CHOICE' ? f.id : null }, { label: f.text, direction: 'row' }, { sdfChange: (e) => set(e.detail.value) }); g.append(...options.map(([value, label]) => make('sdf-radio-button', { 'aria-labelledby': f.id + '-error' }, { value, label }))); return g; };
const KINDS = {
  DATE: (f, set) => make('sdf-date-picker', { id: 'cx-declare-event-date-picker', class: 'mt-5', 'aria-labelledby': f.id + '-error' }, { label: f.text, placeholder: 'MM/DD/YYYY' }, { sdfChange: (e) => set(e.detail) }),
  INPUT_NUMBER: (f, set) => make('sdf-textarea', { inputmode: 'numeric', 'aria-labelledby': f.id + '-error' }, { label: f.text, rows: 2 }, { sdfChange: (e) => set(e.detail) }),
  FREE_TEXT: (f, set) => make('sdf-textarea', { 'aria-labelledby': f.id + '-error' }, { label: f.text }, { sdfInput: (e) => set(e.detail) }),
  TRUE_FALSE: (f, set) => radios(f, 'TRUE_FALSE', YES_NO, set),
  SINGLE_CHOICE: (f, set) => radios(f, 'SINGLE_CHOICE', f.options, set),
  SINGLE_CHOICE_DROPDOWN: (f, set) => q('div', { class: 'w-68' }, make('sdf-select-simple', { class: 'min-w-full', 'aria-labelledby': f.id + '-error' }, { label: f.text, placeholder: 'Select', items: f.options.map(([value, label]) => ({ value, label })) }, { sdfChange: (e) => set(e.detail.value) })),
};
function next(at) {
  const f = questions[at]; if (!f) return;
  box.append(q('div', {}, q('div', { class: 'section-row mt-8' }, KINDS[f.kind](f, (v) => { answers[f.id] = v; if (v && !f.done) { f.done = true; next(at + 1); } }))));
}
wizard('A few questions', q('cx-prescreen', {}, q('div', { class: 'prescreening-container min-h-screen' }, q('div', { 'aria-live': 'polite' }), box)));
next(0);`, { title: 'Holloway Labs Careers', head: HEAD, body: '' });

const row = (n) => `#prescreeningForm > div:nth-child(${n})`;
const date = (page) => type(page, `${row(1)} >>> input[placeholder="MM/DD/YYYY"]`, '03/15/2027');
export default [{
  name: 'ADP MyJobs — screening questions, one after the other',
  url: FORM_URL, page: page(QUESTIONS),
  expect: { start: '2027-03-15', salary: '110000', adult: 'Yes', authorized: 'Yes', sponsorship: 'No', degree: '704', total: '803' },
  blank: ['why'],
  async steps(tab) { await tab.settle({ quiet: 5500 }); },
  async human(page) {
    await date(page); await type(page, `${row(2)} >>> textarea`, '110000');
    await tick(page, `${row(3)} sdf-radio-button:nth-of-type(1)`); await tick(page, `${row(4)} sdf-radio-button:nth-of-type(1)`); await tick(page, `${row(5)} sdf-radio-button:nth-of-type(2)`); await tick(page, `${row(6)} sdf-radio-button:nth-of-type(4)`);
    await pick(page, `${row(7)} sdf-select-simple`, '6 to 10 years');
  },
}, {
  name: 'ADP MyJobs — screening question about the start date, worded differently',
  url: FORM_URL, page: page([{ id: 'start', kind: 'DATE', text: 'What is the earliest date you could start?' }]),
  expect: { start: '2027-03-15' },
  async steps(tab) { await tab.settle({ quiet: 5500 }); },
  human: date,
}];
