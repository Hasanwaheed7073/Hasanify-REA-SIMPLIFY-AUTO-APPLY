/**
 * Dayforce, step 2 "Questionnaire". Built from the components in the site's own public
 * script (this step can't be reached without sending step 1). Single-choice questions
 * are a <fieldset> whose <legend> is EMPTY (it points to the visible text through
 * aria-labelledby); the visible text is the form item's label; list questions use a
 * list without a search box, i.e. a read-only input.
 */
import { appPage } from '../../harness/pages.mjs';
import { ANT, url, type, choose, tick } from './_ant.mjs';

const page = () => appPage(`${ANT}
const yn = [{ value: '901', label: 'Yes' }, { value: '902', label: 'No' }];
const opts = (list, from) => list.map((label, i) => ({ value: String(from + i), label }));
const QUESTIONS = [
  ['authorized', 'Are you legally authorized to work in the United States?', 'radio', yn, true],
  ['sponsorship', 'Will you now or in the future require sponsorship for employment visa status (e.g. H-1B)?', 'radio', yn, true],
  ['adult', 'Are you at least 18 years of age?', 'radio', yn, true],
  ['years', 'How many years of professional work experience do you have?', 'dropdown', opts(['Less than 1 year', '1 - 3 years', '4 - 6 years', '7 - 10 years', 'More than 10 years'], 910), true],
  ['education', 'What is the highest level of education you have completed?', 'dropdown', opts(['High School', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'], 920), true],
  ['salary', 'What is your desired annual salary?', 'text', [], true],
  ['start', 'When can you start?', 'date', []],
  ['languages', 'Which languages do you speak?', 'multi', opts(['English', 'French', 'German', 'Spanish'], 930)],
  ['why', 'Why are you interested in this role?', 'area', []],
  ['felony', 'Have you ever been convicted of a felony?', 'radio', yn, true],
];
const FIELD = { radio: 'selectedOption', dropdown: 'selectedOption', multi: 'selectedOptionIds', text: 'answerText', date: 'answerText', area: 'answerText' };
const nameOf = (i) => 'sections.0.questionnaire.questions.' + i + '.' + FIELD[QUESTIONS[i][2]];
// Report the answers under the short question names, choices by their text.
const raw = window.__answers;
window.__answers = () => { const all = raw(), out = {}; QUESTIONS.forEach(([key, , , o], i) => { const v = all[nameOf(i)]; if (v?.length) out[key] = o.length ? [].concat(v).map((x) => o.find((y) => y.value === x).label).join(', ') : v; }); return out; };
mount(<Page step="Questionnaire"><div className="ant-row css-8opsn3">
  <div className="ant-col ant-col-24 flex flex-col mb-5 css-8opsn3"><span className="ant-typography css-8opsn3" test-id="questionnaire-progress">Questionnaire 1 of 2</span><h2 className="ant-typography mt-0 css-8opsn3" test-id="application-questions-title">Application Questions</h2></div>
  <div className="ant-col ant-col-24 css-8opsn3"><form onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
    <input type="hidden" id={PRE + 'sections_0_sectionId'} value="77" readOnly /><input type="hidden" id={PRE + 'sections_0_questionnaire_questionnaireId'} value="12" readOnly />
    <ol type="1" className="list-decimal ml-5">{QUESTIONS.map(([key, text, kind, options, required], i) => {
      const p = { name: nameOf(i), required, testId: 'questionnaire-' + text.replaceAll(' ', '').toLowerCase(), label: <div>{text}</div>, options };
      return <li test-id="question-item" key={key}><input type="hidden" id={PRE + 'sections_0_questionnaire_questions_' + i + '_questionId'} value={300 + i} readOnly />
        {kind === 'radio' ? <Choice {...p} /> : kind === 'multi' ? <Choice {...p} multi /> : kind === 'dropdown' ? <Dropdown {...p} /> : <Text {...p} options={undefined} type={kind === 'date' ? 'date' : 'text'} area={kind === 'area'} />}</li>;
    })}</ol></form></div></div></Page>);`, { title: 'Senior Data Analyst | Dayforce Jobs' });

const q = (i, f = 'selectedOption') => `sections.0.questionnaire.questions.${i}.${f}`;
export default {
  name: 'Dayforce — questionnaire', url, page,
  expect: {
    authorized: 'Yes', sponsorship: 'No', adult: 'Yes', years: '7 - 10 years', education: "Master's Degree", salary: /^\$?110,?000/, start: '2027-03-15',
    languages: (v) => String(v).split(', ').sort().join() === 'English,Spanish',
  },
  blank: ['why', 'felony'],
  async human(page) {
    await tick(page, q(0), 'Yes'); await tick(page, q(1), 'No'); await tick(page, q(2), 'Yes');
    await choose(page, q(3), '7 - 10 years'); await choose(page, q(4), "Master's Degree");
    await type(page, q(5, 'answerText'), '110000');
    await page.focus(`[id="jobPostingApplication_sections_0_questionnaire_questions_6_answerText"]`); await page.keyboard.type('03152027');
    await tick(page, q(7, 'selectedOptionIds'), 'English'); await tick(page, q(7, 'selectedOptionIds'), 'Spanish');
  },
};
