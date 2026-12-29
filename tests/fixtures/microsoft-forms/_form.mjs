/**
 * Microsoft Forms (forms.cloud.microsoft, a React app), rebuilt from the live DOM of two public applications.
 *
 *  • A box has no name, id or type. Its question is aria-labelledby="QuestionId_… QuestionInfo_…", so the text a
 *    program reads is "2.NameSingle line text. Single line text."; its aria-label is just "Single line text".
 *  • Radios and checkboxes are native. "Required" is a note next to the title, not an attribute.
 *  • A dropdown is <div role=button aria-haspopup=listbox>; the list is portalled to <body>.
 *  • The date box (Fluent DatePicker) takes M/d/yyyy only: anything else is wiped when it loses focus. When the box
 *    was empty, a date typed and left within the same tick is wiped too. A click opens a calendar and moves the
 *    focus into it. (All of this was tried on a live form.)
 *  • "Next" swaps the section without a page load and refuses while required questions are open.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll, sleep } from '../../harness/browser.mjs';

/** sections: [[{ key, t: text|long|radio|checkbox|dropdown|date|likert, q, req, options, rows }]] */
export const msForm = (sections, { title, about = '' }) => () => appPage(`const FORM = ${JSON.stringify({ title, about, sections })};\n${APP}`, { title, head: CSS, body: '<div id="content-root"><div id="RuntimeRoot" dir="ltr"><div id="RuntimeContainer"></div></div></div>' });

const CSS = `<style>body{font-family:sans-serif;margin:0}#form-main-content1{max-width:720px;margin:auto}[data-automation-id=questionItem]{margin:26px 0}[data-automation-id=requiredStar]::after{content:" *";color:#a00}
[id^=QuestionInfo_]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}[data-automation-id=textInput]{width:100%;box-sizing:border-box;font:inherit}
[aria-haspopup=listbox]{border:1px solid #999;padding:8px;cursor:pointer}[role=listbox]{background:#fff;border:1px solid #888;overflow:auto;z-index:9}[role=option]{padding:8px;cursor:pointer}[role=dialog]{position:absolute;background:#fff;border:1px solid #888;z-index:9;padding:8px}</style>`;

const APP = `
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const answers = {};
let section = -1;
window.__answers = () => ({ ...answers });
window.__section = () => section;
const hex = (s) => { let h = 7; for (const c of s) h = (h * 131 + c.charCodeAt(0)) >>> 0; return 'r' + h.toString(16).padStart(8, '0').repeat(4); };
const INFO = { text: 'Single line text. ', long: 'Multi Line Text. ', radio: 'Single choice. ', dropdown: 'Single choice. ', checkbox: 'Multiple choice. ', date: 'Date. ', likert: 'Likert. ' };
let optionId = 0;

function Choices({ q, id, by, value, set }) {
  const type = q.t, first = useRef(optionId);
  useState(() => { first.current = optionId; optionId += q.options.length * 2; });
  const on = (o) => (type === 'radio' ? value === o : (value ?? []).includes(o));
  const change = (o) => set(type === 'radio' ? o : on(o) ? value.filter((x) => x !== o) : [...(value ?? []), o]);
  return <div role={type === 'radio' ? 'radiogroup' : 'group'} aria-labelledby={by}><div>{q.options.map((o, i) => { const oid = 'QuestionChoiceOption' + (first.current + i * 2 + 1); return (
    <div data-automation-id="choiceItem" key={o}><div><label><span data-automation-id={type} data-automation-value={o}><input name={id} aria-labelledby={oid} aria-checked={on(o)} role={type} type={type} value={o} checked={on(o)} onChange={() => change(o)} /><span aria-hidden="true"><svg width="2" height="2" /></span></span><span aria-label={o} id={oid}>{o}</span></label></div></div>); })}</div></div>;
}

function Dropdown({ q, id, by, value, set }) {
  const [at, setAt] = useState(null);
  const btn = useRef(null), list = useRef(null);
  useEffect(() => {
    if (!at) return;
    const away = (e) => { if (!list.current?.contains(e.target) && !btn.current.contains(e.target)) setAt(null); };
    const key = (e) => e.key === 'Escape' && setAt(null);
    document.addEventListener('mousedown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key); };
  }, [at]);
  const toggle = () => { const r = btn.current.getBoundingClientRect(); setAt(at ? null : { position: 'fixed', left: 0, top: 0, width: r.width, maxHeight: 256, transform: 'translate(' + r.left + 'px,' + r.bottom + 'px)' }); };
  return <div><div ref={btn} aria-labelledby={by} aria-describedby={id + '_placeholder_content'} aria-expanded={!!at} role="button" aria-haspopup="listbox" tabIndex={0} aria-live={at ? 'off' : 'polite'} onClick={toggle}><span id={id + '_placeholder_content'}>{value ? <span aria-label={value}>{value}</span> : 'Select your answer'}</span><span aria-hidden="true"><svg width="12" height="12" /></span></div>
    {at && createPortal(<div><div role="listbox" ref={list} style={at}>{q.options.map((o, i) => <div key={o} aria-selected={value === o} aria-setsize={q.options.length} aria-posinset={i + 1} role="option" data-is-focusable="true" tabIndex={0} onClick={() => { set(o); setAt(null); }}><span aria-hidden="true"><svg width="2" height="2" /></span><span><span aria-label={o}>{o}</span></span></div>)}</div></div>, document.body)}</div>;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function DateBox({ by, set }) {
  const [text, setText] = useState('');
  const [month, setMonth] = useState(null);
  const box = useRef(null), cell = useRef(null), seen = useRef('');
  const parse = (t) => { const m = /^\\s*(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})\\s*$/.exec(t); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31 ? { y: +m[3], m: +m[1], d: +m[2] } : null; };
  const save = (d) => set(d ? d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0') : '');
  const open = () => { const d = parse(seen.current) ?? { y: 2026, m: 12 }; setMonth([d.y, d.m]); };
  useEffect(() => { if (month) cell.current?.focus(); }, [month]);
  const type = (e) => { const v = e.target.value; setText(v); setMonth(null); queueMicrotask(() => { seen.current = v; }); };
  const blur = () => { if (month) return; const d = parse(seen.current); if (!d) { setText(''); seen.current = ''; } save(d); };
  const pick = (d) => { const t = month[1] + '/' + d + '/' + month[0]; setText(t); seen.current = t; save(parse(t)); setMonth(null); box.current.focus(); };
  const go = (n) => { const i = month[0] * 12 + month[1] - 1 + n; setMonth([Math.floor(i / 12), i % 12 + 1]); };
  return <div data-automation-id="dateContainer"><div><div><div><div><input ref={box} type="text" id="DatePicker0-label" role="combobox" aria-expanded={!!month} aria-required="false" aria-haspopup="dialog" placeholder="Please input date (M/d/yyyy)" aria-labelledby={by} data-is-focusable="true" aria-label="Date picker" aria-invalid="false" autoComplete="off"
    value={text} onChange={type} onBlur={blur} onClick={() => (month ? setMonth(null) : open())} onKeyDown={(e) => { if (e.key === 'Enter') open(); if (e.key === 'Escape') setMonth(null); }} /><i data-icon-name="Calendar" role="button" aria-label="Date picker" aria-labelledby={by} onClick={open} /></div></div></div></div>
    {month && createPortal(<div role="dialog" aria-label="Date picker" style={{ left: 300, top: scrollY + 200 }} onKeyDown={(e) => { if (e.key === 'Escape') setMonth(null); }}><button type="button">{MONTHS[month[1] - 1]} {month[0]}</button><button type="button" title="Go to previous month" onClick={() => go(-1)}>^</button><button type="button" title="Go to next month" onClick={() => go(1)}>v</button>
      <table role="grid"><tbody>{[0, 1, 2, 3, 4].map((w) => <tr key={w} role="presentation">{[1, 2, 3, 4, 5, 6, 7].map((n) => { const d = w * 7 + n; return d > new Date(month[0], month[1], 0).getDate() ? <td key={n} /> : <td key={n} role="gridcell" tabIndex={-1} ref={d === 1 ? cell : null}><button type="button" tabIndex={-1} aria-label={d + ', ' + MONTHS[month[1] - 1] + ', ' + month[0]} onClick={() => pick(d)}><span aria-hidden="true">{d}</span></button></td>; })}</tr>)}</tbody></table></div>, document.body)}</div>;
}

function Likert({ q, id, value, set }) {
  return <table cellSpacing="0" aria-labelledby={'QuestionId_' + id} role="group"><thead><tr data-automation-id="likerTableHeadTr"><th><div /></th>{q.options.map((o) => <th key={o} data-automation-id="likerTableTh"><div><div><span>{o}</span></div></div></th>)}</tr></thead>
    <tbody>{q.rows.map((r) => <tr key={r} role="radiogroup" data-automation-id="likerTableTr"><th data-automation-id="likerStatementTd"><div /><div><div><span>{r}</span></div></div></th>{q.options.map((o, i) => <td key={o} data-automation-id="likerRadioTd"><div><label><span data-automation-value={i} data-automation-id="radio"><input aria-label={r + ' ' + o} name={'row_' + hex(r)} aria-checked={value?.[r] === o} role="radio" type="radio" value={i} checked={value?.[r] === o} onChange={() => set({ ...value, [r]: o })} /><span><svg width="2" height="2" /></span></span></label></div></td>)}</tr>)}</tbody></table>;
}

function Question({ q, n, error }) {
  const id = hex(q.key + q.q), by = 'QuestionId_' + id + ' QuestionInfo_' + id, text = q.t === 'text' || q.t === 'long';
  const [value, setValue] = useState(answers[q.key]);
  const set = (v) => { setValue(v); answers[q.key] = v; };
  const box = { maxLength: 4000, placeholder: 'Enter your answer', 'aria-labelledby': by, 'aria-required': !!q.req, spellCheck: true, 'data-automation-id': 'textInput', value: value ?? '', onChange: (e) => set(e.target.value) };
  const C = { radio: Choices, checkbox: Choices, dropdown: Dropdown, date: DateBox, likert: Likert }[q.t];
  return <div data-automation-id="questionItem"><div id={'QuestionId_' + id}><div><span data-automation-id="questionTitle"><span aria-level="2" role="heading"><span data-automation-id="questionOrdinal" aria-hidden="false">{n}.</span><span className="text-format-content ">{q.q}</span>
      {q.req && (text ? <span aria-hidden="true" data-automation-id="requiredStar" /> : <span aria-hidden="false" role="note" aria-label="Required to answer" data-automation-id="requiredStar" />)}</span><span><span id={'QuestionInfo_' + id} aria-hidden="true">{INFO[q.t]}</span></span><span role="log" aria-live="polite" /></span></div><div /></div>
    <div>{q.t === 'text' ? <div><span><input aria-label="Single line text" {...box} /></span></div> : q.t === 'long' ? <div><span><textarea aria-label="Multi Line Text" {...box} style={{ height: 80 }} /></span></div> : <C q={q} id={id} by={by} value={value} set={set} />}</div>
    {error && <div role="alert" data-automation-id="validationError">This question is required.</div>}</div>;
}

function App() {
  const [at, setAt] = useState(-1);
  const [errors, setErrors] = useState([]);
  section = at;
  const empty = (q) => (q.t === 'likert' ? Object.keys(answers[q.key] ?? {}).length < q.rows.length : !answers[q.key]?.length);
  const next = () => { const open = FORM.sections[at].filter((q) => q.req && empty(q)).map((q) => q.key); setErrors(open); if (!open.length) { setAt(at + 1); scrollTo(0, 0); } };
  let n = FORM.sections.slice(0, Math.max(at, 0)).flat().length;
  return <div id="form-main-content1"><div><div aria-labelledby="FormTitleId_titleAriaId" role="main">
    <div><div aria-labelledby="FormTitleId_titleAriaId" tabIndex={-1}><div><div /><div><div><div><button aria-label="Form Menu" aria-expanded="false" role="button" aria-haspopup="true" tabIndex={0} aria-controls="ImmersiveReaderMenu"><span><svg width="12" height="12" /></span></button></div></div>
      <div id="FormTitleId_titleAriaId"><div role="heading" aria-level="1" data-automation-id="formTitle"><span>{FORM.title}</span></div></div></div></div></div></div>
    {at < 0 ? <div><div data-automation-id="formSubTitle">{FORM.about}</div><button aria-label="Start now" onClick={() => setAt(0)}>Start now</button></div> : <div>
      <div data-automation-id="noticeContainer"><span>* </span><span>Required</span></div>
      <div role="region" id="question-list">{FORM.sections[at].map((q) => <Question key={q.key} q={q} n={++n} error={errors.includes(q.key)} />)}</div>
      <div><div>{at < FORM.sections.length - 1 ? <button aria-label="Next" data-automation-id="nextButton" onClick={next}>Next</button> : <button aria-label="Submit" data-automation-id="submitButton" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}>Submit</button>}</div></div>
      <div>Never give out your password.</div></div>}</div></div></div>;
}
createRoot(document.getElementById('RuntimeContainer')).render(<App />);
`;

const item = async (page, q) => (await page.$$('[data-automation-id="questionItem"]')).find.call(await Promise.all((await page.$$('[data-automation-id="questionItem"]')).map(async (h) => ({ h, t: await h.$eval('.text-format-content', (e) => e.textContent) }))), (x) => x.t === q.q)?.h;

/** Real mouse and keyboard. Only the questions named in `values` are answered. */
export async function byHand(page, questions, values) {
  for (const q of questions) {
    const want = values[q.key];
    if (want == null) continue;
    const box = await item(page, q);
    if (q.t === 'radio' || q.t === 'checkbox') for (const w of [].concat(want)) await (await box.$(`label:has(input[value="${w}"])`)).click();
    else if (q.t === 'dropdown') { await (await box.$('[aria-haspopup=listbox]')).click(); await (await page.waitForSelector(`[role=option]:has([aria-label="${want}"])`)).click(); } else if (q.t === 'date') { await (await box.$('input')).focus(); await page.keyboard.type(want); await page.keyboard.press('Tab'); } else { await (await box.$('input, textarea')).click(); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.type(want); }
  }
}

export const start = async (page) => { await page.click('[aria-label="Start now"]'); await page.waitForSelector('[data-automation-id="questionItem"]'); };

/** Press "Next" and wait for the following section. */
export async function next(page) {
  const at = await page.evaluate(() => window.__section());
  await page.click('[data-automation-id="nextButton"]');
  if (!await poll(() => page.evaluate((n) => window.__section() > n, at), 3000)) throw new Error('"Next" was refused: a required question is still open');
  await sleep(200);
}
