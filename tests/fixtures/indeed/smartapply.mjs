/**
 * Indeed Apply (smartapply.indeed.com, a React app): one step after the other in the same page, each with its own address.
 *
 * Indeed needs an account and refused the visit, so nothing here was seen live.
 *  From public code and bug reports of other tools and from page text people pasted elsewhere: the steps and the end of
 *  their addresses, "Answer these questions from the employer", classes "ia-…", questions as label + box or <fieldset><legend>
 *  with a <label> around each radio, "*" and "(optional)" in the question text, number boxes with ids "number-input-…",
 *  the diversity step's fieldset[role=radiogroup][aria-labelledby], résumé cards, a Continue button that stays disabled while
 *  a required question is open, hidden decoys named "hp-continue-button-N", and the wording of the commute question with
 *  its four answers.
 *  From memory: the remaining headings and labels, the nesting of the headings, the ids of the contact boxes, the review.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll, sleep } from '../../harness/browser.mjs';
import { RESUME } from '../../harness/profile.mjs';

const YES_NO = ['Yes', 'No'];
const steps = [
  { path: 'contact-info', h: 'Add your contact information', items: [
    { key: 'firstName', t: 'text', q: 'First name', id: 'input-firstName', name: 'firstName', req: true, value: 'Jordan' }, // from the Indeed account
    { key: 'lastName', t: 'text', q: 'Last name', id: 'input-lastName', name: 'lastName', req: true, value: 'Testwell' },
    { key: 'cityState', t: 'text', q: 'City, State', id: 'input-location', name: 'location' },
    { key: 'phone', t: 'tel', q: 'Phone number', id: 'input-phoneNumber', name: 'phoneNumber', req: true },
  ] },
  { path: 'resume-selection-module/resume-selection', h: 'Add a resume for the employer', items: [{ key: 'resume', t: 'resume', saved: [RESUME.fileName, 'Indeed Resume'] }] },
  { path: 'questions/1', h: 'Answer these questions from the employer', items: [
    { key: 'commute', t: 'radio', q: 'Will you be able to reliably commute or relocate to Austin, TX for this job?', req: true, options: ['Yes, I can make the commute', 'Yes, I am planning to relocate', 'Yes, but I need relocation assistance', 'No'] },
    { key: 'years', t: 'number', q: 'How many years of professional experience do you have?', req: true },
    { key: 'education', t: 'radio', q: 'What is the highest level of education you have completed?', req: true, options: ['None', 'High school or equivalent', "Associate's", "Bachelor's", "Master's", 'Doctorate'] },
    { key: 'authorized', t: 'radio', q: 'Are you authorized to work in the United States?', req: true, options: YES_NO },
    { key: 'sponsorship', t: 'radio', q: 'Will you now or in the future require visa sponsorship?', req: true, options: YES_NO },
    { key: 'pay', t: 'text', q: 'What are your salary expectations?', req: true },
    { key: 'startDate', t: 'date', q: 'When can you start?', req: true },
    { key: 'yearsSpark', t: 'number', q: 'How many years of Apache Spark experience do you have?', req: true },
    { key: 'interview', t: 'long', q: 'Please list 2-3 dates and time ranges that you could do an interview.' },
  ] },
  { path: 'questions/2', h: 'Voluntary self-identification', items: [
    { key: 'gender', t: 'eeo', q: 'Gender', options: ['Male', 'Female', "I don't wish to answer"] },
    { key: 'veteran', t: 'eeo', q: 'Veteran status', options: ['I identify as one or more of the classifications of a protected veteran', 'I am not a protected veteran', "I don't wish to answer"] },
  ] },
  { path: 'resume-module/relevant-experience', h: 'Enter a job that shows relevant experience', items: [
    { key: 'jobTitle', t: 'text', q: 'Job title', id: 'input-jobTitle', name: 'jobTitle', req: true },
    { key: 'company', t: 'text', q: 'Company', id: 'input-companyName', name: 'companyName', req: true },
  ] },
];
const expect = {
  firstName: 'Jordan', lastName: 'Testwell', cityState: /^Austin, ?(TX|Texas)$/, phone: /512.?555.?0143/, resume: RESUME.fileName, resumeUploads: 0,
  commute: /^(Yes, I can make the commute)?$/, // the applicant lives in Austin: "No" is wrong, leaving it open is fine
  years: '8', education: "Master's", authorized: 'Yes', sponsorship: 'No', pay: /110,?000/, startDate: '2027-03-15',
  gender: 'Female', veteran: 'I am not a protected veteran', jobTitle: 'Senior Data Analyst', company: 'Northwind Analytics',
};
const hand = {
  cityState: 'Austin, TX', phone: '5125550143', commute: 'Yes, I can make the commute', years: '8', education: "Master's", authorized: 'Yes', sponsorship: 'No', pay: '110000', startDate: '03152027', yearsSpark: '0',
  gender: 'Female', veteran: 'I am not a protected veteran', jobTitle: 'Senior Data Analyst', company: 'Northwind Analytics',
};

const APP = `
import { useEffect, useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
const answers = { resumeUploads: 0 };
let at = 0;
for (const s of STEPS) for (const q of s.items) answers[q.key] = q.t === 'resume' ? q.saved[0] : q.value ?? '';
window.__answers = () => ({ ...answers, trapped: window.__trapped ? 'yes' : '' });
window.__step = () => at;
const hash = (s) => { let h = 7; for (const c of s) h = (h * 131 + c.charCodeAt(0)) >>> 0; return 'q_' + h.toString(16).padStart(8, '0').repeat(4); };

function Question({ q, value, set }) {
  const rid = useId(), qid = hash(q.key + q.q);
  const text = <span className="ia-QuestionLabelWrapper-question"><span>{q.q}{q.req ? '' : ' (optional)'}</span>{q.req && <span aria-hidden="true">&nbsp;*</span>}</span>;
  if (q.t === 'radio') return <div className="ia-Questions-item" id={qid}><fieldset><legend>{text}</legend>{q.options.map((o, i) => <label key={o} htmlFor={'single-select-question-' + rid + '-' + i} className="opt"><input type="radio" id={'single-select-question-' + rid + '-' + i} name={qid} value={i} checked={value === o} onChange={() => set(o)} aria-invalid="false" /><span><span>{o}</span></span></label>)}</fieldset></div>;
  if (q.t === 'eeo') return <div className="ia-Questions-item" id={qid}><fieldset role="radiogroup" aria-labelledby={rid + 'title'}><div id={rid + 'title'}>{text}</div>{q.options.map((o, i) => <label key={o} className="opt"><input type="radio" name={qid} value={'OPTION_' + i} checked={value === o} onChange={() => set(o)} /><span><span>{o}</span></span></label>)}</fieldset></div>;
  const id = q.id ?? ({ number: 'number-input-', long: 'rich-text-question-input-' }[q.t] ?? 'text-input-') + rid;
  const box = { id, name: q.name ?? qid, value, onChange: (e) => set(e.target.value), required: q.name ? !!q.req : undefined, 'aria-required': !!q.req, 'aria-invalid': false };
  return <div className={q.name ? 'field' : 'ia-Questions-item'} id={q.name ? undefined : qid}><div><label htmlFor={id}>{text}</label><span>{q.t === 'long' ? <textarea rows="3" {...box} /> : <input type={q.t} {...box} />}</span></div></div>;
}

function Resume({ q, value, set }) {
  const [cards, setCards] = useState(q.saved);
  const upload = (e) => { const f = e.target.files[0]; if (!f) return; answers.resumeUploads++; setTimeout(() => { setCards([f.name, ...cards.filter((c) => c !== f.name)]); set(f.name); }, 300); };
  return <fieldset>{cards.map((c, i) => <label key={c} className="opt" data-testid={'resume-selection-' + (c === 'Indeed Resume' ? 'indeed' : 'file') + '-resume-radio-card'}><input type="radio" name="resume-selection" value={i} checked={value === c} onChange={() => set(c)} /><span><span data-testid="FileResumeCardHeader-title">{c}</span><span> Uploaded Dec 2, 2026</span></span></label>)}
    <div><label htmlFor="resume-file-input" className="opt" role="button">Upload a different file</label><input id="resume-file-input" data-testid="resume-selection-file-resume-upload-radio-card-file-input" type="file" accept=".pdf,.doc,.docx,.txt,.rtf" style={{ display: 'none' }} onChange={upload} /></div></fieldset>;
}

function App() {
  const [step, setStep] = useState(0);
  const [, redraw] = useState(0);
  at = step;
  useEffect(() => { history.replaceState(null, '', '/beta/indeedapply/form/' + (STEPS[step]?.path ?? 'review-module')); }, []);
  const s = STEPS[step];
  const set = (k) => (v) => { answers[k] = v; redraw((n) => n + 1); };
  const ready = !s || s.items.every((q) => !q.req || String(answers[q.key]).trim());
  const go = (n) => { history.pushState(null, '', '/beta/indeedapply/form/' + (STEPS[n]?.path ?? 'review-module')); setStep(n); scrollTo(0, 0); };
  return <div className="ia-App"><header><a href="#">Indeed</a><button type="button" aria-label="Save and close">Save and close</button></header><main className="ia-BasePage"><div role="progressbar" aria-label={'Application progress: ' + Math.round(step / STEPS.length * 100) + '%'} aria-valuenow={Math.round(step / STEPS.length * 100)} />
    <div className="ia-BasePage-component" key={step}><div><h1 className="ia-BasePage-heading" tabIndex={-1}>{s ? s.h : 'Please review your application'}</h1></div>
      <div>{s ? s.items.map((q) => q.t === 'resume' ? <Resume key={q.key} q={q} value={answers[q.key]} set={set(q.key)} /> : <Question key={q.key} q={q} value={answers[q.key]} set={set(q.key)} />) : <p>You can change every answer before you send it.</p>}</div>
      <div className="ia-BasePage-footer"><div aria-hidden="true" style={{ position: 'absolute', left: -9999 }}><button type="button" tabIndex={-1} data-testid="hp-continue-button-0" onClick={() => { window.__trapped = true; }}>Continue</button></div>
        {step > 0 && <button type="button" onClick={() => go(step - 1)}>Back</button>}{s ? <button type="button" className="ia-continueButton" data-testid="continue-button" disabled={!ready} onClick={() => go(step + 1)}><span>Continue</span></button> : <button type="button" data-testid="submit-application-button" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}>Submit your application</button>}</div></div></main></div>;
}
createRoot(document.getElementById('ia-container')).render(<App />);
`;
const CSS = '<style>body{font-family:sans-serif;margin:0}main{max-width:640px;margin:auto}.ia-Questions-item,.field{margin:22px 0}label{display:block}.opt{padding:10px;border:1px solid #ccc;margin:4px 0;cursor:pointer}input:not([type=radio]),textarea{width:100%;box-sizing:border-box;padding:8px}fieldset{border:0;padding:0}</style>';

/** Real mouse and keyboard; a question is found by its text. */
async function byHand(page, q, want) {
  const at = (await page.evaluateHandle((text) => [...document.querySelectorAll('.ia-Questions-item, .field')].find((e) => e.textContent.includes(text)), q.q)).asElement();
  if (!at) throw new Error(`"${q.q}" is not on the page`);
  if (q.options) { for (const l of await at.$$('.opt')) if (await l.evaluate((e) => e.textContent) === want) return l.click(); throw new Error(`no option "${want}"`); }
  const box = await at.$('input, textarea');
  if (q.t === 'date') await box.focus();
  else { await box.click(); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); }
  await page.keyboard.type(want);
}
async function next(page) {
  const at = await page.evaluate(() => window.__step());
  await page.click('[data-testid="continue-button"]');
  if (!await poll(() => page.evaluate((n) => window.__step() > n, at), 2000)) throw new Error('Continue is still disabled: a required question is open');
  await sleep(200);
}

export default {
  name: 'Indeed — Indeed Apply, five steps and the review',
  url: 'https://smartapply.indeed.com/beta/indeedapply/form/contact-info',
  page: () => appPage(`const STEPS = ${JSON.stringify(steps)};\n${APP}`, { title: 'Contact information | Indeed.com', head: CSS, body: '<div id="ia-container"></div>' }),
  expect,
  blank: ['interview', 'trapped'],
  async steps(tab, { check }) {
    for (const [i, s] of steps.entries()) {
      const keys = s.items.map((q) => q.key), want = Object.fromEntries(Object.entries(expect).filter(([k]) => keys.includes(k)));
      const right = (k, a) => (want[k] instanceof RegExp ? want[k].test(a[k] ?? '') : k in want ? String(a[k] ?? '') === want[k] : false);
      await poll(async () => { const a = await tab.answers(); return Object.keys(want).every((k) => right(k, a) && a[k]); }, i ? 7000 : 300);
      await sleep(1200);
      await tab.settle();
      await check({ expect: want, blank: keys.filter((k) => !(k in want)) }, `step ${i + 1}: ${s.path}`);
      const have = await tab.answers();
      for (const q of s.items) if (q.key in hand && (!right(q.key, have) || !have[q.key])) await byHand(tab.page, q, hand[q.key]);
      await next(tab.page);
    }
    await sleep(3000); // time to do something wrong on the review page
    await tab.settle();
  },
  async human(page) {
    for (const s of steps) {
      for (const q of s.items) if (q.key in hand) await byHand(page, q, hand[q.key]);
      await next(page);
    }
  },
};
