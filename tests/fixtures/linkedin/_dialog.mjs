/**
 * LinkedIn Easy Apply, the redesigned dialog (React; hashed class names, a native <dialog>), as opened by an "Easy Apply" button.
 *
 * LinkedIn needs an account and refused the visit, so nothing here was seen live. Taken from one project's notes on the
 * measured markup (shbernal/linkedin-mcp-server, docs/easy-apply-markup.md) and from a dialog another project captured
 * (tmwclaxton/autoapplycv, linkedin-sdui-react-radio-step):
 *  • <dialog open data-testid="dialog"> opened as a modal, no <form>; each page's title is a <p>; footer buttons without attributes.
 *  • A question's text is a <p> before the control. A text box, select or textarea repeats it as aria-label, some boxes
 *    have a <label for>, "Location (city)" has nothing but the <p>.
 *  • Radios, shape A: <div role=radio aria-label="THE QUESTION"> around a native radio without value or name of its own, an
 *    EMPTY <label for> and <p>Yes</p>. Shape B: no wrapper, the native radio itself has aria-label="THE QUESTION".
 *    "Yes"/"No" is only ever a <p>. A click gives the input a new id (it is mounted again).
 *  • Required questions end in "*"; radios and checkboxes carry no attribute for it.
 *  • The résumé last used is preselected; "Upload resume" creates its file input on click, at the end of <body>.
 * From memory or assumed: the order of the pages, the suggestions of the city box (nobody has described them; here they
 * are role=option next to the box, the friendliest case) and what a box listens to.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll, sleep } from '../../harness/browser.mjs';

/** pages: [{ title, items: [{ key, t: text|tel|select|long|radioA|radioB|consent|city|resume, q, label: 'for'|'aria'|'p', req, options, value }] }] */
export const dialogPage = ({ company, job, pages, places = [] }) => () => appPage(`const CFG = ${JSON.stringify({ company, job, pages, places })};\n${APP}`, { title: `${job} | ${company} | LinkedIn`, head: CSS });

const CSS = `<style>body{font-family:sans-serif;margin:0}dialog{width:640px;height:820px;overflow:auto;padding:20px}.q{margin:18px 0}input:not([type]),input[type=text],input[type=tel],select,textarea{width:100%;padding:6px;box-sizing:border-box}
.r{display:flex;align-items:center;padding:6px 0}.r input{width:0;height:0;margin:0;opacity:0;pointer-events:none}.r label{width:24px;height:20px;border:1px solid #666;border-radius:12px;display:inline-block}.r input:checked+label{background:#0a66c2}[role=option]{padding:8px;cursor:pointer;border:1px solid #ddd}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}</style>`;

const APP = `
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const answers = { follow: true, resumeUploads: 0 };
let page = -1, ids = 0;
for (const p of CFG.pages) for (const q of p.items) answers[q.key] = q.value ?? '';
window.__answers = () => ({ ...answers, navSearch: document.querySelector('[data-nav]').value });
window.__step = () => page;
const nextId = () => '_r_' + (++ids).toString(36) + '_';
const star = (q) => q.q + (q.req ? '*' : '');

/** One option. "round" is what the eye sees; the text next to it is a plain <p>. */
function Choice({ type, name, on, pick, text, inputLabel, required }) {
  const [id] = useState(nextId);
  return <><input id={id} type={type} name={name} checked={on} onChange={pick} tabIndex={inputLabel ? 0 : -1} aria-label={inputLabel} /><label htmlFor={id} /><div><p>{text}</p></div></>;
}

function Radios({ q, value, set }) {
  const [group] = useState(nextId);
  const [round, again] = useState(0); // a click mounts the inputs again, with new ids
  const pick = (o) => { set(o); again((n) => n + 1); };
  return <fieldset role="radiogroup" aria-describedby={'error-message-' + group}><div>{q.options.map((o) => q.t === 'radioA'
    ? <div key={o + round} role="radio" tabIndex={0} aria-label={q.q} aria-checked={value === o} data-option={o} onClick={() => value !== o && pick(o)}><div><div className="r"><Choice type="radio" name={'radio-group-' + group} on={value === o} pick={() => pick(o)} text={o} /></div></div></div>
    : <div key={o + round} className="r" data-option={o}><Choice type="radio" name={'radio-group-' + group} on={value === o} pick={() => pick(o)} text={o} inputLabel={q.q} /></div>)}</div></fieldset>;
}

function Tick({ label, text, on, set }) {
  const [round, again] = useState(0);
  const pick = () => { set(!on); again((n) => n + 1); };
  return <fieldset><div key={round} role="checkbox" tabIndex={0} aria-label={label} aria-checked={on} onClick={(e) => e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL' && pick()}><div className="r"><Choice type="checkbox" on={on} pick={pick} text={text} /></div></div></fieldset>;
}

function City({ q, value, set }) {
  const [text, setText] = useState(value);
  const [hits, setHits] = useState([]);
  const timer = useRef(0);
  const type = (e) => { const t = e.target.value; setText(t); set(''); clearTimeout(timer.current); timer.current = setTimeout(() => setHits(t.trim() ? CFG.places.filter((p) => p.toLowerCase().includes(t.trim().toLowerCase())) : []), 300); };
  return <div><div><input data-testid="typeahead-input" aria-autocomplete="list" autoComplete="off" placeholder="Enter a city" value={text} onChange={type} onBlur={() => setTimeout(() => setHits([]), 200)} /></div>
    {hits.length > 0 && <div role="listbox">{hits.map((h) => <div key={h} role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => { setText(h); set(h); setHits([]); }}><p>{h}</p></div>)}</div>}</div>;
}

function Resume({ q, value, set }) {
  const [cards, setCards] = useState(q.saved);
  const [group] = useState(nextId);
  const upload = () => {
    const input = document.body.appendChild(Object.assign(document.createElement('input'), { type: 'file', multiple: true, hidden: true }));
    input.addEventListener('change', () => { const f = input.files[0]; if (!f) return; answers.resumeUploads++; setCards([f.name, ...cards.filter((c) => c !== f.name)]); set(f.name); });
    input.click();
  };
  return <div><fieldset role="radiogroup"><div>{cards.map((c) => <div key={c}><div role="button" tabIndex={0}><p>{c}</p><p>Last used on 12/14/2026</p></div><div role="radio" aria-label={c} aria-checked={value === c} onClick={() => set(c)}><div className="r"><Choice type="radio" name={'radio-group-' + group} on={value === c} pick={() => set(c)} text="" inputLabel={c} /></div></div></div>)}</div></fieldset><button type="button" onClick={upload}>Upload resume</button></div>;
}

function Question({ q, wrong }) {
  const [id] = useState(nextId);
  const [value, setValue] = useState(answers[q.key]);
  const set = (v) => { answers[q.key] = v; setValue(v); };
  const box = { id, required: !!q.req, 'aria-describedby': id + '-info', value, onChange: (e) => set(e.target.value), ...(q.label === 'aria' ? { 'aria-label': q.q } : {}) };
  const own = { radioA: Radios, radioB: Radios, city: City, resume: Resume }[q.t];
  const C = own;
  const control = C ? <C q={q} value={value} set={set} /> : q.t === 'consent' ? <Tick label={q.q} text={q.text} on={value === true} set={set} />
    : q.t === 'select' ? <select {...box}><option value="">Select an option</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
    : q.t === 'long' ? <textarea {...box} /> : <div><div><input type={q.t} dir="auto" {...box} /></div><div data-testid="text-input-helper-text" id={id + '-info'}><div><p aria-live="polite" aria-atomic="true"><span aria-hidden="true">{value.length}/{q.max ?? 100}</span><span className="sr">{value.length} of {q.max ?? 100} characters</span></p></div></div></div>;
  return <div className="q" data-item={q.key}>{q.label === 'for' ? <label htmlFor={id}><div>{star(q)}</div></label> : <p>{star(q)}</p>}<div componentkey={'easyApplyFieldFocus_ea_validation_' + q.key}>{control}</div>{wrong && <p>This field is required</p>}</div>;
}

function Dialog({ close }) {
  const ref = useRef(null);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState([]);
  const [asked, setAsked] = useState(false);
  page = at;
  useEffect(() => { ref.current.showModal(); }, []);
  const p = CFG.pages[at], last = at === CFG.pages.length, done = Math.round(((at + 1) / (CFG.pages.length + 1)) * 100);
  const forward = () => {
    if (last) { window.__submitted = (window.__submitted || 0) + 1; return; }
    const missing = p.items.filter((q) => q.req && !String(answers[q.key]).trim() ).map((q) => q.key);
    setOpen(missing);
    if (!missing.length) setTimeout(() => setAt(at + 1), 250);
  };
  return <dialog ref={ref} data-testid="dialog" aria-labelledby="dialog-header" onCancel={(e) => { e.preventDefault(); answers.popup = 'Save this application?'; setAsked(true); }}><button type="button" aria-label="Dismiss"><span><svg aria-hidden="true" width="12" height="12" /></span></button><div><header id="dialog-header"><h2>Apply to {CFG.company}</h2></header>
    <div data-testid="dialog-content"><div data-sdui-screen="com.linkedin.sdui.flagshipnav.jobs.easyapply.EasyApply"><div data-display-contents="true"><div><div><div><div className="sr" id="bar-label">{done} percent complete</div></div><div aria-labelledby="bar-label"><svg role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={done} width="100" height="4" /></div><p>{at + 1}/{CFG.pages.length + 1} pages</p></div>
      <div><div data-testid="lazy-column" data-component-type="LazyColumn">{last
        ? <><h3>Review your application</h3><p>The employer will also receive a copy of your profile.</p><Tick label={'Follow ' + CFG.company + ' to stay up to date with their page.'} text={'Follow ' + CFG.company + ' to stay up to date with their page.'} on={answers.follow} set={(v) => { answers.follow = v; }} /></>
        : <><div><p>{p.title}</p></div><div><div key={at}>{p.items.map((q) => <Question key={q.key} q={q} wrong={open.includes(q.key)} />)}</div></div></>}</div></div></div>
    <div><div><hr role="presentation" /><footer>{at > 0 && !last && <button type="button" onClick={() => setAt(at - 1)}><span><span>Back</span></span></button>}<button type="button" onClick={forward}><span><span>{last ? 'Submit application' : at === CFG.pages.length - 1 ? 'Review' : 'Next'}</span></span></button></footer></div></div></div></div></div></div>
    {asked && <div role="alert">Save this application?</div>}</dialog>;
}

function App() {
  const [open, setOpen] = useState(false);
  return <><header><a href="#">Home</a><div><input type="text" data-nav="" placeholder="I’m looking for…" autoComplete="off" /></div></header><main><div><p>{CFG.company}</p><h1>{CFG.job}</h1><p>Austin, TX (Hybrid)</p><button type="button" aria-label="Easy Apply to this job" onClick={() => setTimeout(() => setOpen(true), 200)}><span>Easy Apply</span></button></div></main>{open && <Dialog />}</>;
}
createRoot(document.getElementById('root')).render(<App />);
`;

export async function open(page) {
  await page.click('[aria-label="Easy Apply to this job"]');
  await page.waitForSelector('dialog[open] [data-item]');
}

/** Real mouse and keyboard, reading the page like a person: the option is the circle in front of its text. */
export async function byHand(page, q, want) {
  const box = await page.waitForSelector(`[data-item="${q.key}"]`);
  if (q.t === 'radioA' || q.t === 'radioB') { await (await box.$(`[data-option="${want}"] label`)).click(); await sleep(50); return; }
  if (q.t === 'consent') { await (await box.$('label:empty')).click(); return; }
  const el = await box.$('input, select, textarea');
  if (q.t === 'select') { await el.focus(); await page.keyboard.type(want); return; }
  await el.click();
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.type(q.t === 'city' ? want.split(',')[0] : want);
  if (q.t !== 'city') return;
  const hit = await poll(async () => { for (const o of await box.$$('[role=option]')) if (await o.evaluate((e) => e.textContent) === want) return o; return null; }, 3000);
  if (!hit) throw new Error(`"${want}" was never suggested`);
  await hit.click();
}

export async function next(page) {
  const at = await page.evaluate(() => window.__step());
  await (await page.$('dialog footer button:last-child')).click();
  if (!await poll(() => page.evaluate((n) => window.__step() > n, at), 3000)) throw new Error('the dialog refused to go on: a required question is still open');
  await sleep(150);
}
