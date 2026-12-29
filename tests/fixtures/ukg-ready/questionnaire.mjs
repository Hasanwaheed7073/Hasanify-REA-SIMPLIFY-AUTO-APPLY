/**
 * UKG Ready, the employer's questionnaire: a window over the page with "Next", then "Submit" on its second page. Each kind of
 * question gets the control the site's own code gives it: LIST a plain <select>, COMBOBOX the search list (which also takes
 * text that is not in it), YES_NO and lists of round buttons a <fieldset> whose <legend> repeats the question, ticks with no
 * group around them at all, DATE the box that only hears keys, CURRENCY and CHAR plain boxes. All of them stand below their
 * question (an <h3>) and have it as aria-label. A question that depends on another list is drawn only after that answer.
 * The second page answers "is this applicant changing things?": what they change has to stay, also after going back and forth.
 */
import { act } from '../taleo/_act.mjs';
import { app, box, calendar, press, tick, type, url, wait } from './_ukg.mjs';

const YES_NO = [{ value: '1', label: 'Yes' }, { value: '0', label: 'No' }], list = (...l) => l.map((label, i) => ({ value: String(i + 1), label }));
export const Q = {
  authorized: 'Are you legally authorized to work in the United States?', sponsor: 'Will you now or in the future require sponsorship for employment visa status?', felony: 'Have you ever been convicted of a felony?',
  heard: 'How did you hear about this position?', start: 'What date are you available to start?', salary: 'What is your desired annual salary?', employer: 'Who is your current or most recent employer?', why: 'What would you change first about our weekly reports?',
  degree: "Do you have a bachelor's degree or higher?", major: 'What was your field of study?', level: 'What is the highest level of education you have completed?', skills: 'Which of the following skills do you have?', gender: 'Gender', race: 'Race/Ethnicity', adult: 'Are you at least 18 years of age?',
};
const PAGES = [
  [{ id: 'authorized', type: 'MULTI_RADIO', items: YES_NO, required: 1 }, { id: 'sponsor', type: 'MULTI_RADIO', items: YES_NO, required: 1 }, { id: 'heard', type: 'COMBOBOX', items: list('Company Website', 'Employee Referral', 'Indeed', 'LinkedIn', 'Newspaper', 'Other'), required: 1 },
    { id: 'start', type: 'DATE', required: 1 }, { id: 'salary', type: 'CURRENCY', required: 1 }, { id: 'level', type: 'LIST', items: list('High School Diploma', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'), required: 1 }],
  [{ id: 'employer', type: 'CHAR', required: 1, max: 100 }, { id: 'degree', type: 'LIST', items: list('Yes', 'No'), required: 1, then: ['1', 'major'] }, { id: 'major', type: 'CHAR', conditional: 1, required: 1, max: 100 }, { id: 'skills', type: 'MULTI_CHECKBOX', items: list('SQL', 'Python', 'COBOL', 'Tableau', 'SAP') },
    { id: 'adult', type: 'MULTI_RADIO', items: YES_NO, required: 1 }, { id: 'felony', type: 'MULTI_RADIO', items: YES_NO }, { id: 'why', type: 'TEXT_AREA', max: 4000 }, { id: 'gender', type: 'LIST', items: list('Male', 'Female', 'I choose not to disclose') },
    { id: 'race', type: 'LIST', items: list('Hispanic or Latino', 'White (not Hispanic or Latino)', 'Black or African American (not Hispanic or Latino)', 'Asian (not Hispanic or Latino)', 'Two or More Races (not Hispanic or Latino)') }],
];
const SOURCE = `
const Q = ${JSON.stringify(Q)}, PAGES = ${JSON.stringify(PAGES)};
function Answer({ q, value, set }) {
  const p = { shown: false, aria: Q[q.id], label: Q[q.id], required: !!q.required, value, onChange: set };
  if (q.type === 'LIST') return <Select {...p} options={q.items} />;
  if (q.type === 'COMBOBOX') return <Combo {...p} options={q.items} allowNew />;
  if (q.type === 'DATE') return <DateBox {...p} />;
  if (q.type === 'CURRENCY') return <NumberBox {...p} max={20} />;
  if (q.type === 'MULTI_RADIO') return <Radios question={Q[q.id]} name={'qid-' + q.id} required={!!q.required} value={value} options={q.items} onChange={set} />;
  if (q.type === 'MULTI_CHECKBOX') return q.items.map((o) => <div key={o.value} className="legacy-f-do-not-use"><Tick type="checkbox" name={'qid-' + q.id} label={o.label} value={o.value} checked={(value ?? []).includes(o.label)} onChange={(e) => set(e.target.checked ? [...(value ?? []), o.label] : value.filter((x) => x !== o.label))} /></div>);
  return <Text {...p} area={q.type === 'TEXT_AREA'} max={q.max} />;
}
function Question({ q, v, set, tried }) {
  return <><h3 className={'title' + (q.required ? ' ques-required' : '') + (q.conditional ? ' c-questionnaire-wrapper__ques-conditional' : '')}>{Q[q.id]}</h3><div className="l-cols m-form m-cols-3 c-questionnaire-wrapper__question"><ul><li><Answer q={q} value={v[q.id]} set={(x) => set(q.id, x)} /></li></ul></div>{tried && q.required && !v[q.id] ? <div className="c-field-error">This field is required.</div> : null}</>;
}
function App() {
  const [v, setV] = useState({}), [page, setPage] = useState(0), [tried, setTried] = useState(false), [done, setDone] = useState(false), all = PAGES.flat();
  const set = (id, x) => setV((s) => ({ ...s, [id]: x }));
  const said = (q) => { const x = v[q.id]; return q.type === 'LIST' || q.type === 'MULTI_RADIO' ? q.items.find((o) => o.value === x)?.label ?? '' : q.type === 'COMBOBOX' ? q.items.find((o) => o.value === x)?.label ?? x ?? '' : x ?? (q.type === 'MULTI_CHECKBOX' ? [] : ''); };
  useEffect(() => { for (const q of all) window.__site[q.id] = said(q); });
  const shown = PAGES[page].filter((q) => !q.conditional || all.some((o) => o.then?.[1] === q.id && v[o.id] === o.then[0]));
  const go = (to) => { if (to > page && shown.some((q) => q.required && !v[q.id])) { setTried(true); return; } setTried(false); if (to === 2) setDone(true); else setPage(to); };
  if (done) return <h1>Your Application was successfully Submitted. We will review your application.</h1>;
  return <><Frame title="Apply for Job" job="Senior Data Analyst" buttons={null} />{createPortal(<div className="view-popup popup-wrapper"><div className="c-popup m-height-max" role="dialog" tabIndex={0} aria-labelledby="dialog--title"><button type="button" className="c-popup__close" aria-label="Close">x</button><div className="c-popup__header"><h2 id="dialog--title">Questionnaire</h2></div>
    <div className="c-popup__body"><div className="c-questionnaire__popup-content"><div className="c-questionnaire-wrapper"><form className="react-form" onSubmit={(e) => e.preventDefault()}><ol className="c-questionnaire-wrapper__question-list u-medium-font" key={page}>
      {PAGES[page].filter((q) => !q.conditional).map((q) => <li key={q.id} id={'69904' + all.indexOf(q)} className="c-questionnaire-wrapper__question-list-item c-group-section"><Question {...{ q, v, set, tried }} />{q.then && v[q.id] === q.then[0] && <Question q={all.find((o) => o.id === q.then[1])} {...{ v, set, tried }} />}</li>)}</ol></form></div></div></div>
    <div className="c-popup__footer"><button type="button" className="btn btn-secondary">Cancel</button>{page > 0 && <button type="button" className="btn btn-secondary" onClick={() => go(0)}>Back</button>}<button type="button" className="btn btn-primary" onClick={() => go(page + 1)}>{page ? 'Submit' : 'Next'}</button></div></div></div>, document.getElementById('_popup_portal'))}</>;
}
`;
const page = () => app(SOURCE), open = (page) => page.waitForSelector('ol.c-questionnaire-wrapper__question-list');
const has = (...l) => (v) => Array.isArray(v) && v.length === l.length && l.every((x) => v.includes(x));
const first = { authorized: 'Yes', sponsor: 'No', heard: 'LinkedIn', start: '03/15/2027', salary: '110000', level: "Master's Degree" };
const second = { employer: 'Northwind Analytics', degree: 'Yes', major: /^(Statistics|Mathematics)$/, skills: has('SQL', 'Python', 'Tableau'), adult: 'Yes', gender: 'Female', race: 'Asian (not Hispanic or Latino)' };

const li = (id) => `[id="69904${PAGES.flat().findIndex((q) => q.id === id)}"]`;
/** A plain list, with the keyboard. */
async function list1(page, id, text) { const el = await box(page, Q[id]); await el.focus(); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
async function byHand(page, a) {
  if (a.authorized) await tick(page, a.authorized, li('authorized')); if (a.sponsor) await tick(page, a.sponsor, li('sponsor'));
  if (a.heard) { const el = await box(page, Q.heard); await el.click({ count: 3 }); await page.keyboard.type(a.heard.slice(0, 4)); await wait(60); const rows = await page.$$('#_control_portal [role=option]'); for (const r of rows) if (await r.evaluate((n) => n.textContent) === a.heard) { await r.click(); break; } await wait(160); }
  if (a.start) await type(page, Q.start, a.start); if ('salary' in a) await type(page, Q.salary, a.salary); if (a.level) await list1(page, 'level', a.level);
}

export default [{
  name: 'UKG Ready — two pages of questions in a window', url, page, before: (tab) => open(tab.page), settings: { preSubmitCheck: false },
  expect: { ...first, ...second }, blank: ['felony', 'why'],
  async steps(tab, { check, problems }) {
    await check({ expect: first }, 'page 1');
    await act(tab, () => press(tab.page, 'Next'));
    if (!(await tab.page.$(li('employer')))) problems.push(`the site refused page 1: ${await tab.page.$$eval('.c-field-error', (l) => l.map((x) => x.closest('li')?.querySelector('h3')?.textContent).join(' | '))}`);
  },
  async human(page) {
    await open(page); await byHand(page, { ...first, start: '' }); await calendar(page, Q.start, 'Mar 2027', '15'); await press(page, 'Next');
    await type(page, Q.employer, 'Northwind Analytics'); await list1(page, 'degree', 'Yes'); await type(page, Q.major, 'Statistics');
    for (const s of ['SQL', 'Python', 'Tableau']) await tick(page, s, li('skills'));
    await tick(page, 'Yes', li('adult')); await list1(page, 'gender', 'Female'); await list1(page, 'race', 'Asian');
  },
}, {
  name: 'UKG Ready — answers changed by the applicant stay', url, page, before: (tab) => open(tab.page), settings: { preSubmitCheck: false },
  expect: { authorized: 'Yes', sponsor: 'Yes', heard: 'Indeed', start: '04/01/2027', salary: '', level: 'Doctorate' },
  async steps(tab, { check }) {
    const changed = { sponsor: 'Yes', heard: 'Indeed', start: '04/01/2027', salary: '', level: 'Doctorate' };
    await tab.settle({ quiet: 1500 });
    await byHand(tab.page, changed); await check({ expect: changed }, 'just changed');
    await wait(4500); await check({ expect: changed }, 'a moment later');
    await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  async human(page) { await open(page); await byHand(page, first); await byHand(page, { sponsor: 'Yes', heard: 'Indeed', start: '04/01/2027', salary: '', level: 'Doctorate' }); },
}];
