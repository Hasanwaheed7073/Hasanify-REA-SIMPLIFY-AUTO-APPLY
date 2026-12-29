/**
 * Wellfound (formerly AngelList): the apply panel on top of a job list.
 *
 *  Seen live: the list behind it, with its search bar of two react-selects (input without a role, chosen value next to it).
 *  From public scripts (three gists): the radio groups [data-test^="RadioGroup-customQuestionAnswers"], the location block
 *  with input[name="qualification.location.action"] and the react-select #form-input--qualification.location.locationId,
 *  the first enabled <textarea> being the note, button[data-test="JobDescriptionSlideIn--SubmitButton"] (disabled until the
 *  location block is answered) and button[data-test=closeButton]. From Wellfound's own pages: the note's question.
 *  From memory: everything else, above all the wording of the options. The panel itself needs an account.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll } from '../../harness/browser.mjs';

const questions = [
  { key: 'authorized', q: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'] },
  { key: 'sponsorship', q: 'Will you now or in the future require visa sponsorship?', options: ['Yes', 'No'] },
  { key: 'kubernetesLevel', q: 'How would you rate your Kubernetes skills?', options: ['Beginner', 'Intermediate', 'Advanced'] },
];
const CITIES = ['Austin, Texas', 'Boston, Massachusetts', 'New York City', 'Portland, Oregon', 'Remote'];

const APP = `
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select, { components } from 'react-select';
const answers = { authorized: '', sponsorship: '', kubernetesLevel: '', located: '', city: '', note: '', searchRole: 'Data Analyst', searchPlace: 'United States' };
window.__answers = () => ({ ...answers });
// The react-select version Wellfound uses has no ARIA role on its input.
const Input = ({ role, 'aria-expanded': a, 'aria-haspopup': b, 'aria-controls': c, ...p }) => <components.Input {...p} />;
const pick = (key) => (o) => { answers[key] = o?.value ?? ''; };
const opt = (v) => ({ value: v, label: v });

function Panel({ close }) {
  const [state, setState] = useState({ ...answers });
  const set = (k, v) => { answers[k] = v; setState((s) => ({ ...s, [k]: v })); };
  return <div className="slide" role="dialog" aria-modal="true"><button type="button" data-test="closeButton" aria-label="Close" onClick={close}>x</button><h2>Apply to Brindle Robotics</h2><form onSubmit={(e) => e.preventDefault()}>
    <div className="styles_component__loc"><div className="text-md font-medium">Are you located in the United States?</div>
      <div>{['Yes', 'No'].map((o) => <label key={o}><input type="radio" name="qualification.location.action" value={o === 'Yes' ? 'already_located' : 'not_located'} checked={state.located === o} onChange={() => set('located', o)} /><span>{o}</span></label>)}</div>
      {state.located === 'Yes' && <div><label htmlFor="react-select-loc-input">Where are you currently located?</label><div id="form-input--qualification.location.locationId"><Select inputId="react-select-loc-input" classNamePrefix="select" placeholder="Select a city" components={{ Input }} options={CITIES.map(opt)} onChange={(o) => set('city', o?.value ?? '')} /></div></div>}</div>
    {QUESTIONS.map((q, i) => <div key={q.key}><div className="text-md font-medium">{q.q}</div><div data-test={'RadioGroup-customQuestionAnswers[' + i + '].answer'} className="styles_radioGroup__x">{q.options.map((o, k) => <div key={o}><label><input type="radio" name={'customQuestionAnswers[' + i + '].answer'} value={k} checked={state[q.key] === o} onChange={() => set(q.key, o)} /><div>{o}</div></label></div>)}</div></div>)}
    <div><label htmlFor="form-input--userNote">What interests you about working for this company?</label><textarea id="form-input--userNote" name="userNote" rows="5" value={state.note} onChange={(e) => set('note', e.target.value)} /></div>
    <button type="button" data-test="Button" onClick={close}>Cancel</button><button type="submit" data-test="JobDescriptionSlideIn--SubmitButton" disabled={!state.located} onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}>Send application</button></form></div>;
}
function App() {
  const [open, setOpen] = useState(false);
  return <main><form className="m-auto mb-8 w-full"><div data-test="SearchBar"><header>Show me</header><div data-test="RoleKeywordFieldWrapper"><Select classNamePrefix="select" components={{ Input }} defaultValue={opt('Data Analyst')} options={['Data Analyst', 'Engineer'].map(opt)} onChange={pick('searchRole')} /></div><header>roles, hiring in</header><div><Select classNamePrefix="select" components={{ Input }} defaultValue={opt('United States')} options={[...CITIES, 'United States'].map(opt)} onChange={pick('searchPlace')} /></div><button type="submit" data-test="Button" disabled>Search</button></div></form>
    <h1>Data Analyst Jobs in United States</h1><div data-testid="startup-header"><a href="#">Brindle Robotics</a></div><div><a href="#">Data Analyst</a><button type="button" data-test="Button">Save</button><button type="button" data-test="JobApplicationApplyButton" onClick={() => setOpen(true)}>Apply</button></div>{open && <Panel close={() => setOpen(false)} />}</main>;
}
createRoot(document.getElementById('__next')).render(<App />);
`;
const CSS = '<style>body{font-family:sans-serif}.slide{position:fixed;inset:0 0 0 420px;background:#fff;border-left:1px solid #999;overflow:auto;padding:24px;z-index:9}label{display:block;padding:4px}textarea{width:100%}</style>';
const open = async (page) => { await page.click('[data-test="JobApplicationApplyButton"]'); await page.waitForSelector('[data-test="closeButton"]'); };

export default {
  name: 'Wellfound — apply panel over the job list',
  url: 'https://wellfound.com/role/l/data-analyst/united-states',
  page: () => appPage(`const QUESTIONS = ${JSON.stringify(questions)}; const CITIES = ${JSON.stringify(CITIES)};\n${APP}`, { title: 'Data Analyst Jobs in United States | Wellfound', head: CSS, body: '<div id="__next"></div>' }),
  expect: { authorized: 'Yes', sponsorship: 'No', located: /^(Yes)?$/, searchRole: 'Data Analyst', searchPlace: 'United States' },
  blank: ['kubernetesLevel', 'note'],
  before: (tab) => open(tab.page),
  // The applicant opens the city box by saying where they are; the new question must be answered without another button press.
  async steps(tab, { check }) {
    if ((await tab.answers()).located !== 'Yes') await tab.page.click('input[name="qualification.location.action"][value="already_located"]');
    await poll(async () => (await tab.answers()).city, 7000);
    await tab.settle();
    await check({ expect: { city: 'Austin, Texas' } }, 'after "Yes, I am located here"');
  },
  async human(page) {
    await open(page);
    await page.click('input[name="qualification.location.action"][value="already_located"]');
    await page.click('#react-select-loc-input');
    await page.keyboard.type('Austin');
    await page.keyboard.press('Enter');
    for (const [i, o] of [[0, 0], [1, 1]]) await page.click(`input[name="customQuestionAnswers[${i}].answer"][value="${o}"]`);
  },
};
