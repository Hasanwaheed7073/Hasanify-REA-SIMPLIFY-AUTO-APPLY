/**
 * Typeform's form renderer (a React app), rebuilt from the live DOM of three public applications.
 *
 *  • One question at a time. The previous, current and next blocks are mounted; the ones that are
 *    not on screen carry `inert` and opacity 0 (no hidden/display:none anywhere).
 *  • Text questions are <input type="short_text"> (or type="inline_group" on grouped pages):
 *    an unknown type, which the browser treats as a text box.
 *  • Choices are <button role=radio|checkbox>; a dropdown is a button with aria-haspopup="dialog"
 *    whose searchable list is portalled to <body>.
 *  • Every value lives in React state; picking a single choice moves on by itself.
 */
import { appPage } from '../../harness/pages.mjs';
import { poll, sleep } from '../../harness/browser.mjs';

/** blocks: [{ key, type, q, req, options, multi }] or { type: 'inline_group', title, fields: [...] } */
export const typeform = (blocks, { title = 'Application' } = {}) => () => appPage(`const BLOCKS = ${JSON.stringify(blocks)};\n${APP}`, { title, head: CSS });

const CSS = `<style>body{margin:0;font-family:sans-serif}.page{position:relative;height:640px;overflow:hidden}.slot{position:absolute;inset:60px 80px;overflow:auto}
fieldset{border:0;padding:0;margin:0}button{cursor:pointer}input[type]{font-size:20px;border:0;border-bottom:1px solid #999;padding:6px 0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}[role=radio],[role=checkbox]{display:flex;gap:12px;margin:6px 0;padding:8px 14px}[aria-checked=true]{background:#d9e6ff}
[data-radix-popper-content-wrapper]{position:fixed;left:80px;top:220px;background:#fff;border:1px solid #888;z-index:50}[data-qa=combobox-item]{list-style:none;padding:8px}</style>`;

const APP = `
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const answers = {};
let step = 0;
window.__answers = () => ({ ...answers });
window.__step = () => step;

const phone = (v) => { const d = v.replace(/\\D/g, '').replace(/^1(?=\\d{10})/, '').slice(0, 10); return d.length < 4 ? d : d.length < 7 ? '(' + d.slice(0, 3) + ') ' + d.slice(3) : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); };

function Choice({ f, id, value, set, done }) {
  const role = f.multi ? 'checkbox' : 'radio';
  const has = (o) => (f.multi ? (value ?? []).includes(o) : value === o);
  const click = (o) => { if (f.multi) set(has(o) ? value.filter((x) => x !== o) : [...(value ?? []), o]); else { set(o); done?.(); } };
  const items = f.options.map((o, i) => (
    <button key={o} type="button" role={role} aria-checked={has(o)} data-state={has(o) ? 'checked' : 'unchecked'} value={'0000-' + i + '-' + id} id={role + '-' + id + '-' + i} onClick={() => click(o)} {...(f.multi ? {} : { 'data-radix-collection-item': '' })}>
      <div><div aria-hidden="true"><span className="choice-key-inner"><div className="choice-key-hint sr">Key</div>{String.fromCharCode(65 + i)}</span></div></div><span>{o}</span>
    </button>));
  return <fieldset><legend className="sr">{f.q}</legend>{f.multi
    ? <div data-qa="checkboxlist" data-ref={id}><div><span role="status" aria-live="polite">Choose all that apply.</span></div><div>{items}</div></div>
    : <div role="radiogroup" aria-required="false" dir="ltr" tabIndex={0}>{items}</div>}</fieldset>;
}

function Dropdown({ f, value, set, done }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const box = useRef(null), btn = useRef(null);
  useEffect(() => {
    if (!open) return;
    box.current.querySelector('input').focus();
    const away = (e) => { if (!box.current?.contains(e.target) && !btn.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const pick = (o) => { set(o); setOpen(false); setQuery(''); done?.(); };
  return <div><button ref={btn} type="button" data-selected={!!value} data-qa="combobox-trigger" aria-haspopup="dialog" aria-expanded={open} aria-controls={'radix-' + id} data-state={open ? 'open' : 'closed'} onClick={() => setOpen(!open)}><div><span>{value || 'Type or select an option'}</span></div></button>
    {open && createPortal(<div data-radix-popper-content-wrapper="" dir="ltr"><div ref={box} data-side="bottom" data-state="open" role="dialog" id={'radix-' + id} tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <div data-qa="combobox-content" data-drawer="false" id={'downshift-' + id + '-menu'} role="listbox">
        <div><input aria-autocomplete="list" aria-controls={'downshift-' + id + '-menu'} aria-expanded="true" autoComplete="off" id={'downshift-' + id + '-input'} role="combobox" placeholder="Type to search" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div>{f.options.filter((o) => o.toLowerCase().includes(query.toLowerCase())).map((o, i) => <div key={o} data-index={i}><li data-qa="combobox-item" aria-disabled="false" aria-selected={value === o} id={'downshift-' + id + '-item-' + i} role="option" onClick={() => pick(o)}><div>{o}</div></li></div>)}</div>
      </div></div></div>, document.body)}</div>;
}

function DateBox({ id, value, set }) {
  const parts = value ?? { m: '', d: '', y: '' };
  const cell = (k, name, len, hint) => <label key={k}><span className="sr">{name}</span><div><input data-qa={id + '-date-' + name.toLowerCase()} id={id + '-date-' + name.toLowerCase()} tabIndex={0} type="text" size={len} value={parts[k]} onChange={(e) => {
    const v = e.target.value.replace(/\\D/g, '').slice(0, len);
    set({ ...parts, [k]: v });
    if (v.length === len) e.target.closest('label').nextElementSibling?.nextElementSibling?.querySelector('input')?.focus();
  }} /></div><span>{hint}</span></label>;
  return <div style={{ display: 'flex', gap: 12 }}>{cell('m', 'Month', 2, 'MM')}<div><span>/</span></div>{cell('d', 'Day', 2, 'DD')}<div><span>/</span></div>{cell('y', 'Year', 4, 'YYYY')}</div>;
}

const flat = (v) => (v && typeof v === 'object' && 'y' in v ? (v.y && v.m && v.d ? v.y + '-' + v.m.padStart(2, '0') + '-' + v.d.padStart(2, '0') : '') : v ?? '');

function Control({ f, id, label, grouped, done }) {
  const [value, setValue] = useState(answers[f.key + ':raw']);
  const set = (v) => { setValue(v); Object.defineProperty(answers, f.key + ':raw', { value: v, enumerable: false, configurable: true, writable: true }); answers[f.key] = flat(v); };
  const text = { tabIndex: 0, value: value ?? '', onChange: (e) => set(e.target.value), 'aria-required': grouped ? true : undefined };
  const by = grouped ? {} : { 'aria-labelledby': label, 'aria-describedby': id + '-description' };
  if (f.type === 'email') return <input autoComplete="email" maxLength={256} name="email" type="email" placeholder="name@example.com" dir="ltr" id={grouped ? f.slug : ''} {...by} {...text} />;
  if (f.type === 'phone_number') return <div style={{ display: 'flex' }}><button data-selected="true" data-qa="combobox-trigger" aria-label="Country code of phone number: United States 1" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls={'radix-' + id} data-state="closed"><svg width="28" height="20" /></button>
    <input id={'phone_number-' + id} autoComplete="tel-national" data-qa="phone-number-input" placeholder="(201) 555-0123" name="tel" type="tel" aria-label="Phone number input" value={value ?? ''} onChange={(e) => set(phone(e.target.value))} /></div>;
  if (f.type === 'long_text') return <textarea placeholder="Type your answer here..." id={'long_text-' + id} {...by} {...text} />;
  if (f.type === 'multiple_choice') return <Choice f={f} id={grouped ? f.slug : id} value={value} set={set} done={f.multi ? undefined : done} />;
  if (f.type === 'dropdown') return <Dropdown f={f} value={value} set={set} done={done} />;
  if (f.type === 'date') return <DateBox id={grouped ? f.slug : id} value={value} set={set} />;
  return <input type={grouped ? 'inline_group' : 'short_text'} placeholder="Type your answer here..." id={grouped ? f.slug : 'short_text-' + id + '-Kq3'} {...by} {...text} />;
}

const LABELLED = ['short_text', 'email', 'long_text'];
function Block({ b, n, current, ok, last }) {
  const id = b.ref, title = id + '-title', group = b.type === 'inline_group';
  const root = useRef(null);
  const inner = <>
    <div aria-hidden="true" style={{ position: 'absolute', top: 0, height: 32, width: '100%', pointerEvents: 'none' }} />
    {group ? <><span><span id={title} className="sr">{b.title}</span></span><div><div><span>{n + 1}</span></div><div><div id={id + '-description'} data-qa="block-description"><span>{b.about}</span></div></div></div></>
      : <div><div><span id={id + '-prefix'} aria-label={'Question ' + (n + 1) + ' of ' + BLOCKS.length} data-qa="question-header-counter">{n + 1}</span></div>
        {LABELLED.includes(b.type) ? <label id={title} data-qa="block-title" htmlFor={b.type + '-' + id + '-Kq3'}><span>{b.q}</span>{b.req && <span aria-label="This question is required.">*</span>}</label>
          : <legend id={title} data-qa="block-title"><strong>{b.q}</strong>{b.req && <span aria-label="This question is required.">*</span>}</legend>}</div>}
    <div>{group ? b.fields.map((f) => <div data-qa="block" key={f.key}><div aria-hidden="true" /><div><label id={f.slug + '-title'} htmlFor={f.slug}><span>{f.q}</span>{f.req && <span aria-label="Question is required">*</span>}</label></div><div><Control f={f} id={id} grouped /></div></div>)
      : <Control f={b} id={id} label={id + '-prefix ' + title} done={() => setTimeout(() => current && ok(), 700)} />}</div>
    <div data-qa-button-visible="true">{last ? <button kind="primary" data-qa="submit-button" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}><span>Submit</span></button>
      : <button kind="primary" data-qa={group ? 'partial-submission-button' : 'ok-button-visible deep-purple-ok-button-visible'} aria-label="OK Next question" onClick={ok}><div /><span>OK</span></button>}</div></>;
  const attrs = { id, ref: root, 'data-qa-block': 'true', 'data-qa-blockref': id, 'data-qa-focused': String(current), tabIndex: -1 };
  useEffect(() => { if (current) setTimeout(() => root.current?.querySelector('input, textarea')?.focus({ preventScroll: true }), 250); }, [current]);
  return <div className="slot" style={{ pointerEvents: current ? 'auto' : 'none' }}><div data-qa={'blocktype-' + b.type + ' deep-purple-blocktype-' + b.type} inert={!current} style={{ opacity: current ? 1 : 0, zIndex: current ? 1 : 'auto' }} onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') ok(); }}>
    {group || !LABELLED.includes(b.type) ? <fieldset {...attrs} aria-labelledby={id + '-prefix ' + title}>{inner}</fieldset> : <div {...attrs}>{inner}</div>}</div></div>;
}

function App() {
  const [at, setAt] = useState(0);
  step = at;
  const missing = (b) => (b.fields ?? [b]).some((f) => f.req && !flat(answers[f.key + ':raw'])?.length);
  const ok = () => { if (!missing(BLOCKS[at]) && at < BLOCKS.length - 1) setAt(at + 1); };
  return <main className="page"><div role="progressbar" aria-label="Form progress" aria-valuemin="0" aria-valuemax={BLOCKS.length} aria-valuenow={at} />
    {BLOCKS.map((b, i) => (Math.abs(i - at) <= 1 ? <Block key={b.ref} b={b} n={i} current={i === at} ok={ok} last={i === BLOCKS.length - 1} /> : null))}
    <div style={{ position: 'absolute', right: 10, bottom: 10 }}><button aria-label="Navigate to previous question" onClick={() => at && setAt(at - 1)}>^</button><button aria-label="Navigate to next question" onClick={ok}>v</button></div></main>;
}
createRoot(document.getElementById('root')).render(<App />);
`;

const current = '[data-qa-focused="true"]';
/** Answer one question of the block on screen with real mouse and keyboard input. */
export async function answerByHand(page, f, want) {
  const scope = f.slug ? `${current} [data-qa="block"]:has(#${f.slug}-title)` : current;
  if (['multiple_choice'].includes(f.type)) for (const w of [].concat(want)) await (await page.$(`${scope} ::-p-xpath(.//button[@role][span[text()="${w}"]])`)).click();
  else if (f.type === 'dropdown') { await page.click(`${scope} [data-qa=combobox-trigger]`); await page.waitForSelector('[data-qa=combobox-item]'); await page.keyboard.type(want.slice(0, 5)); await page.click('[data-qa=combobox-item]'); } else if (f.type === 'date') { await page.click(`${scope} input`); const [y, m, d] = want.split('-'); await page.keyboard.type(m + d + y); } else { await page.click(`${scope} ${f.type === 'long_text' ? 'textarea' : 'input'}`); await page.keyboard.type(want); }
}

const step = (page) => page.evaluate(() => window.__step());
/** Press OK on the current block unless picking a choice already moved the form on. */
export async function next(page, i) {
  await sleep(850);
  if (await step(page) === i) await page.click(`${current} button[aria-label="OK Next question"]`);
  await poll(async () => await step(page) > i, 3000);
  await sleep(350);
}

/** Go through the form one block at a time: the extension answers, the applicant only presses OK (and types what is still missing, after it was reported). A choice moves the form on by itself, sometimes over several blocks. */
export async function walk(tab, { check, problems }, blocks, { expect, hand }) {
  for (const [i, b] of blocks.entries()) {
    const fields = b.fields ?? [b];
    const want = Object.fromEntries(fields.filter((f) => f.key in expect).map((f) => [f.key, expect[f.key]]));
    await poll(async () => { const a = await tab.answers(); return Object.keys(want).every((k) => a[k]?.length); }, i ? 6000 : 500);
    await tab.settle();
    await check({ expect: want, blank: fields.filter((f) => !(f.key in expect)).map((f) => f.key) }, `question ${i + 1}`);
    if (i === blocks.length - 1) break;
    const have = await tab.answers();
    if (await step(tab.page) === i) for (const f of fields) if (f.key in hand && !have[f.key]?.length) await answerByHand(tab.page, f, hand[f.key]);
    await next(tab.page, i);
    if (await step(tab.page) <= i) { problems.push(`question ${i + 2} was never reached`); return; }
  }
}
