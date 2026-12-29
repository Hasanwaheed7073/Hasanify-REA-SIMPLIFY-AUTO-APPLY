/**
 * ZipRecruiter: the questions that "1-Click Apply" opens on top of the job list. The site refuses automated visits
 * (HTTP 403), so nothing here was seen live.
 *
 *  Reported by public projects: the overlay class .ScreenModalOverlay (ziprecruiter-1-click-filter), #react-apply-flow-root
 *  and dropdowns that are Downshift <div role=combobox>, open on ArrowDown, ignore scripted mouse events, find their list
 *  through aria-controls and show it with position:fixed, "sms_opt_in" whose only option is "I Agree" (HireDrop PRs 112
 *  and 398), the card's data-testids, the button texts and role=radiogroup (HelpApplyJobBot ziprecruiter.py).
 *  From Downshift 9's source: the dropdown's attributes and keys; leaving an open list picks the highlighted option.
 *  From memory: the questions, their labels, the number of steps, the search form. Whether a scripted click is really ignored
 *  could not be checked, so the same page exists twice: with that behaviour, and with a list that accepts any click.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll } from '../../harness/browser.mjs';

const YES_NO = ['Yes', 'No'];
const steps = [
  { title: 'Answer a few questions', next: 'Continue application', fields: [
    { key: 'authorized', kind: 'list', q: 'Are you legally authorized to work in the United States?', options: YES_NO },
    { key: 'sponsorship', kind: 'list', q: 'Will you now or in the future require sponsorship for a work visa?', options: YES_NO },
    { key: 'years', kind: 'text', q: 'How many years of total work experience do you have?' },
  ] },
  { title: 'Almost done', next: 'Finish applying', fields: [
    { key: 'education', kind: 'list', q: 'What is the highest level of education you have completed?', options: ['High school or GED', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate'] },
    { key: 'over18', kind: 'radio', q: 'Are you at least 18 years old?', options: YES_NO },
    { key: 'salary', kind: 'text', q: 'What is your desired annual salary?' },
    { key: 'sms_opt_in', kind: 'list', q: 'Do you agree to receive text messages about your application?', options: ['I Agree'] },
  ] },
];

const APP = `
import { useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const answers = { search: 'Data Analyst', location: 'Austin, TX' };
window.__answers = () => ({ ...answers });

/** Downshift's useSelect, reduced to what a page visitor can notice. */
function List({ f }) {
  const id = 'downshift-' + useId(), box = useRef(null);
  const [value, setValue] = useState(''), [open, setOpen] = useState(false), [hi, setHi] = useState(-1), [at, setAt] = useState({});
  const show = (from) => { const r = box.current.getBoundingClientRect(); setAt({ left: r.left, top: r.bottom, width: r.width }); setOpen(true); setHi(value ? f.options.indexOf(value) : from); };
  const choose = (o) => { setValue(o); answers[f.key] = o; setOpen(false); setHi(-1); };
  const keys = {
    ArrowDown: () => (open ? setHi(Math.min(hi + 1, f.options.length - 1)) : show(0)), ArrowUp: () => (open ? setHi(Math.max(hi - 1, 0)) : show(f.options.length - 1)),
    Escape: () => { setOpen(false); setHi(-1); }, Enter: () => (!open ? show(-1) : hi >= 0 && choose(f.options[hi])), ' ': () => (!open ? show(-1) : hi >= 0 && choose(f.options[hi])),
  };
  return <div className="field"><label id={id + '-label'} htmlFor={id + '-toggle-button'}>{f.q}</label>
    <div ref={box} className="toggle" role="combobox" tabIndex={0} id={id + '-toggle-button'} aria-labelledby={id + '-label'} aria-haspopup="listbox" aria-expanded={open} aria-controls={id + '-menu'} aria-activedescendant={open && hi > -1 ? id + '-item-' + hi : ''} aria-required="true"
      onClick={(e) => { if (ANY_CLICK || e.isTrusted) (open ? setOpen(false) : show(-1)); }} onKeyDown={(e) => { if (keys[e.key]) { e.preventDefault(); keys[e.key](); } }}
      onBlur={() => { if (open) { if (hi > -1) choose(f.options[hi]); setOpen(false); } }}><span>{value || 'Select an option'}</span><svg width="12" height="12" /></div>
    <ul role="listbox" id={id + '-menu'} aria-labelledby={id + '-label'} className="menu" style={{ ...at, display: open ? 'block' : 'none' }}>
      {open && f.options.map((o, i) => <li key={o} role="option" id={id + '-item-' + i} aria-selected={o === value} aria-disabled="false" className={i === hi ? 'hi' : ''} onMouseMove={() => setHi(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)}>{o}</li>)}</ul></div>;
}
function Text({ f }) {
  const id = useId(), [v, setV] = useState('');
  return <div className="field"><label htmlFor={id}>{f.q}</label><input id={id} type="text" name={f.key} aria-required="true" value={v} onChange={(e) => { setV(e.target.value); answers[f.key] = e.target.value; }} /></div>;
}
function Radios({ f }) {
  const id = useId(), [v, setV] = useState('');
  return <div className="field"><div id={id}>{f.q}</div><div role="radiogroup" aria-labelledby={id}>{f.options.map((o) => <label key={o}><input type="radio" name={f.key} value={o} checked={v === o} onChange={() => { setV(o); answers[f.key] = o; }} /><span>{o}</span></label>)}</div></div>;
}
const KIND = { list: List, text: Text, radio: Radios };

function Apply({ close }) {
  const [n, setN] = useState(0), step = STEPS[n];
  const next = () => { if (STEPS[n + 1]) setN(n + 1); else window.__submitted = (window.__submitted || 0) + 1; };
  return <div className="ScreenModalOverlay"><div role="dialog" aria-modal="true" aria-label="Apply to Larkspur Outfitters"><button type="button" aria-label="Close" onClick={close}>x</button><div id="react-apply-flow-root"><h2>{step.title}</h2>
    <form key={n} noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>{step.fields.map((f) => { const F = KIND[f.kind]; return <F key={f.key} f={f} />; })}<button type="submit" className="next">{step.next}</button></form></div></div></div>;
}
function App() {
  const [open, setOpen] = useState(false), [q, setQ] = useState({ search: 'Data Analyst', location: 'Austin, TX' });
  const typed = (e) => { answers[e.target.name] = e.target.value; setQ({ ...q, [e.target.name]: e.target.value }); };
  return <><header><form role="search" action="/jobs-search"><input type="text" name="search" placeholder="Job title or keyword" aria-label="Job title or keyword" value={q.search} onChange={typed} /><input type="text" name="location" placeholder="City, State or Zip" aria-label="City, State or Zip" value={q.location} onChange={typed} /><button type="submit" aria-label="Search">Search</button></form></header>
    <main><h1>Data Analyst jobs in Austin, TX</h1><article id="job-card-1"><h2><a href="#" data-testid="job-title">Data Analyst</a></h2><a href="#" data-testid="job-card-company">Larkspur Outfitters</a><p data-testid="job-card-location">Austin, TX</p><button type="button" className="quick" onClick={() => setOpen(true)}>1-Click Apply</button></article></main>
    {open && <Apply close={() => setOpen(false)} />}</>;
}
createRoot(document.getElementById('root')).render(<App />);
`;
const CSS = `<style>body{font-family:sans-serif}.ScreenModalOverlay{position:fixed;inset:0;background:#0006;z-index:5}[role=dialog]{background:#fff;width:560px;margin:40px auto;padding:20px;max-height:85vh;overflow:auto}.field{margin:14px 0}.field label,.field>div:first-child{display:block}
.toggle{border:1px solid #888;padding:8px;cursor:pointer}.menu{position:fixed;background:#fff;border:1px solid #888;margin:0;padding:0;list-style:none;z-index:9}.menu li{padding:8px}.hi{background:#dde}</style>`;

const open = async (page) => { await page.click('.quick'); await page.waitForSelector('#react-apply-flow-root form'); };
const next = async (page) => { await page.click('.next'); await poll(() => page.evaluate((t) => document.querySelector('#react-apply-flow-root h2')?.textContent === t, steps[1].title), 5000); };
const wanted = { authorized: 'Yes', sponsorship: 'No', years: '8', education: "Master's degree", over18: 'Yes', salary: /^\$?110,?000$/, search: 'Data Analyst', location: 'Austin, TX' };

const variant = (name, anyClick) => ({
  name: `ZipRecruiter — questions after 1-Click Apply, ${name}`,
  url: 'https://www.ziprecruiter.com/jobs-search?search=Data+Analyst&location=Austin%2C+TX',
  page: () => appPage(`const STEPS = ${JSON.stringify(steps)}, ANY_CLICK = ${anyClick};\n${APP}`, { title: 'Data Analyst Jobs | ZipRecruiter', head: CSS, body: '<div id="root"></div>' }),
  expect: wanted,
  blank: ['sms_opt_in'], // a consent
  before: (tab) => open(tab.page),
  async steps(tab) { await next(tab.page); await tab.waitForRun(); await tab.settle(); },
  async human(page) {
    const pick = async (q, answer) => {
      await page.click(`::-p-aria([name="${q}"][role="combobox"])`);
      await (await page.waitForSelector(`::-p-aria([name="${answer}"][role="option"])`)).click();
    };
    const type = async (key, text) => { await page.click(`input[name="${key}"]`); await page.keyboard.type(text); };
    await open(page);
    await pick(steps[0].fields[0].q, 'Yes');
    await pick(steps[0].fields[1].q, 'No');
    await type('years', '8');
    await next(page);
    await pick(steps[1].fields[0].q, "Master's degree");
    await page.click('input[name=over18][value=Yes]');
    await type('salary', '110000');
  },
});

// The search form behind the dialog holds the current search. It is not a question: nothing of it may be changed or be
// offered as "differs from your profile", where one press on "fix all" would rewrite it.
const searchForm = {
  ...variant('the search form behind the dialog', true),
  expect: { authorized: 'Yes', search: 'Data Analyst', location: 'Austin, TX' },
  blank: [],
  async steps(tab, { problems }) {
    for (const m of (await tab.summary()).mismatches ?? []) problems.push(`searchForm: listed as "differs from your profile": ${m.current} -> ${m.suggested}`);
  },
};

export default [variant('dropdowns that ignore scripted clicks (as reported)', false), variant('dropdowns that accept any click', true), searchForm];
