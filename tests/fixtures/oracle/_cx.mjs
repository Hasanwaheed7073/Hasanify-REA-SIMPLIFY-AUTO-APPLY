/**
 * Oracle Recruiting Cloud, candidate site (…/hcmUI/CandidateExperience/…/apply). The e-mail
 * step was seen on two live sites; the steps behind it need a real address, so their controls
 * are rebuilt from the templates and components in the site's public script: Knockout rows
 * ("input-row"), the site's own list box (cx-select), pills for lists of one or two options.
 * Control ids are "<name>-<running number>", so they change every time a form is opened.
 */
export const CX = `
import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
const store = { data: {}, listeners: new Set() };
const put = (o) => { store.data = { ...store.data, ...o }; store.listeners.forEach((f) => f()); };
const set = (k, v) => put({ [k]: v });
const useStore = () => { const [, tick] = useState(0); useEffect(() => { const f = () => tick((n) => n + 1); store.listeners.add(f); return () => store.listeners.delete(f); }, []); return store.data; };
window.__answers = () => Object.fromEntries(Object.entries(store.data).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let serial = 1;
const useId = (name) => useState(() => name + '-' + serial++)[0];

const Label = ({ id, target = id, own, text, required }) => <form-element-label><label className={'input-row__label' + (required ? ' input-row__label--required' : '')} htmlFor={target} id={own} aria-labelledby={'labelText-' + id + ' instructionsText-' + id}><span className="input-row__linebreak" id={'labelText-' + id}>{text}</span>{required && <span className="input-row__label--required-star" aria-hidden="true"></span>}</label></form-element-label>;
const Mark = () => <div className="input-row__control-decorator"></div>;
const Block = ({ title, note, children }) => <div className="apply-flow-block"><div className="apply-flow-block__header"><h2 className="apply-flow-block__title" aria-label={title}>{title}</h2>{note && <p className="apply-flow-block__instructions">{note}</p>}</div>{children}</div>;
const Page = ({ children }) => <div className="app"><div className="app__content"><main className="apply-flow"><form-builder><div className="apply-flow-page">{children}</div></form-builder></main></div></div>;

/** Knockout "value" binding: the site takes the text over on "change", not while typing. */
function Text({ name, k = name, label, required, type = 'text', auto, area, aria }) {
  const id = useId(name), box = useRef();
  useEffect(() => { const el = box.current, f = () => set(k, el.value); el.value = store.data[k] ?? ''; el.addEventListener('change', f); return () => el.removeEventListener('change', f); }, []);
  const p = { ref: box, id, name, className: 'input-row__control', autoComplete: auto, 'aria-label': aria, 'aria-required': !!required, 'aria-describedby': id + '-error', 'aria-invalid': false };
  return <div className="input-row input-row--text"><Label id={id} text={label} required={required} /><div className="input-row__control-container">{area ? <textarea {...p} /> : <input type={type} {...p} />}<Mark /></div></div>;
}

/**
 * cx-select. A click opens it; typing filters what is shown (own lists at once, lists that live
 * on the server after half a second), and only while the box has the focus. Leaving the box
 * without choosing puts the chosen text back, or empties it. "free" boxes keep what was typed.
 */
const words = (o) => o.list ?? o.label;
function Cx({ id, name, label, labelledBy, hint, required, options, find, starts, free, loading, value, onPick }) {
  const [text, setText] = useState(value?.label ?? ''), [open, setOpen] = useState(false), [rows, setRows] = useState([]), [busy, setBusy] = useState(false), box = useRef(), timer = useRef(), now = useRef();
  now.current = { text, value };
  useEffect(() => { setText(value?.label ?? ''); }, [value?.value, value?.label]);
  const ask = async (t) => { if (!find) return options.filter((o) => { const a = words(o).toLowerCase(), b = t.toLowerCase(); return starts ? a.startsWith(b) : a.includes(b); }); setBusy(true); const got = await find(t); setBusy(false); return got; };
  const query = async (t) => { if (document.activeElement !== box.current) return; setOpen(true); const got = await ask(t); setRows(got); if (free && !got.length) setOpen(false); };
  const type = (e) => { const t = e.target.value; setText(t); if (free) onPick(t ? { value: t, label: t } : undefined); clearTimeout(timer.current); timer.current = setTimeout(() => query(t), find ? 500 : 0); };
  const show = async () => { if (open || free) return; setOpen(true); const all = await ask(''), cur = now.current.value; setRows([...(cur ? [cur] : []), ...all.filter((o) => o.value !== cur?.value)]); };
  const pick = (o) => { setOpen(false); setText(o.label); if (o.value !== now.current.value?.value || (free && o.row)) onPick(o); box.current?.focus(); };
  const clear = () => { setText(''); onPick(undefined); };
  const leave = () => setTimeout(() => {
    if (!box.current || document.activeElement?.matches('.cx-select__list-item, [id="' + id + '-toggle-button"], [id="' + id + '-reset-button"]')) return;
    const { text: t, value: v } = now.current;
    if (t !== (v?.label ?? '')) { if (free) onPick(t ? { value: t, label: t } : undefined); else if (t && v) setText(v.label); else clear(); }
    setOpen(false);
  }, 0);
  const keys = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const one = open && (rows.length === 1 ? rows[0] : rows.find((o) => o.label.toLowerCase() === text.toLowerCase())); if (one) pick(one); }
    else if (e.key === 'Escape') { if (!open && value) clear(); setOpen(false); }
  };
  const mark = (o) => { const w = words(o), i = w.toLowerCase().indexOf(text.toLowerCase()); return (starts ? i === 0 : i > -1) ? <span className="cx-select__list-item--content">{w.slice(0, i)}<span className="highlight">{w.slice(i, i + text.length)}</span><span>{w.slice(i + text.length)}</span></span> : <span className="cx-select__list-item--content">{w}</span>; };
  if (loading) return <div className="cx-select-container "><div role="progressbar" className="skeleton cx-select--loading" tabIndex="0" aria-busy="true" aria-label={label + ' Loading'}></div></div>;
  return <><div className="cx-select-container "><div className="input-field-container" style={{ position: 'relative' }}><div className="input-field-container__left">{(text || labelledBy) && <span className="input-field__label" id={'inputFieldLabel-' + id}>{hint}</span>}
    <input ref={box} autoComplete={free ? undefined : 'none'} name={name} id={id} className={'cx-select-input ' + (free ? 'cx-select-input--auto-suggest' : '')} type="text" value={text} onChange={type} onClick={show} onBlur={leave} onKeyDown={keys} role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-controls={id + '-listbox'} aria-expanded={open} aria-invalid={false} aria-required={!!required} aria-labelledby={labelledBy} /></div>
    {!free && <div className="input-field-container__right">{text && <button id={id + '-reset-button'} type="button" className="icon-clear focused-tooltip " aria-label={'Remove ' + (hint ?? label)} title={'Remove ' + (hint ?? label)} onClick={() => { clear(); box.current.focus(); }}>x</button>}<button type="button" className="icon-dropdown-arrow " id={id + '-toggle-button'} tabIndex="-1" aria-label={'Open list ' + (hint ?? label)} aria-expanded={open} aria-controls={id + '-listbox'} onClick={() => { box.current.focus(); open ? setOpen(false) : show(); }}>v</button></div>}
    {open && <div className="cx-select__options" id={id + '-cx-select__modal'} style={{ position: 'absolute', top: '100%', left: 0, zIndex: 9, background: '#fff', border: '1px solid #ccc' }}><div className="cx-select-container cx-select-dropdown--open"><div className="cx-select__listbox" id={id + '-listbox-container'}><div className="cx-select__list" role={!busy && rows.length ? 'listbox' : 'status'} id={id + '-listbox'} aria-label={label} aria-busy={busy} tabIndex="-1" style={{ maxHeight: 340, overflow: 'auto' }} onMouseDown={(e) => e.preventDefault()}>
      {busy && <div className="cx-select__list-item--loading"><span></span><span></span></div>}{!free && !busy && !rows.length && <div className="cx-select__list-item--no-results">There are no results matching your search.</div>}
      {!busy && rows.map((o, i) => <div key={o.value + words(o)} tabIndex="-1" role="option" id={id + '-listitem-' + i} aria-selected={o.value === value?.value} className="cx-select__list-item" onClick={() => pick(o)}><div className="cx-select__list-item-container">{mark(o)}</div></div>)}</div></div></div></div>}
  </div></div>{open && <div className="ui-helper-hidden-accessible" role="status">{rows.length} results</div>}</>;
}
const items = (list) => list.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
/** One or two options: buttons. */
function Pills({ label, options, value, onPick }) {
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  return <ul className="cx-select-pills-container" role="radiogroup" aria-label={label}>{options.map((o, i) => <li key={o.value} role="presentation"><button type="button" className={'cx-select-pill-section ' + (o.value === value ? 'cx-select-pill-section--selected' : '')} role="radio" aria-checked={o.value === value} aria-disabled={false} tabIndex={i === at ? 0 : -1} onClick={() => onPick(o)}><span className="cx-select-pill-name"> {o.label}</span></button></li>)}</ul>;
}
function Select({ name, k = name, label, required, options, initial }) {
  const id = useId(name), data = useStore(), all = items(options), p = { label, options: all, onPick: (o) => set(k, o?.value) };
  useEffect(() => { if (initial && store.data[k] == null) set(k, initial); }, []);
  return <div className="input-row input-row--has-picker"><Label id={id} text={label} required={required} /><div className="input-row__control-container reset-z-index" id={id + '-container'} data-qa={name}><div>{all.length <= 2 ? <Pills {...p} value={data[k]} /> : <Cx {...p} id={id} name={name} required={required} value={all.find((o) => o.value === data[k])} />}</div><Mark /></div></div>;
}
/** Month and year are two lists; the site has a date only once both are chosen. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => ({ value: String(i + 1).padStart(2, '0'), label: m }));
const YEARS = items(Array.from({ length: 80 }, (_, i) => String(2026 - i)));
function MonthYear({ name, k = name, label, required }) {
  const id = useId(name), [d, setD] = useState({}), change = (part, o) => { const n = { ...d, [part]: o }; setD(n); set(k, n.month && n.year ? n.year.value + '-' + n.month.value : null); };
  return <div className="datepicker-row quick-apply-flow-datepicker-row input-row input-row--with-placeholder input-row--has-picker" aria-label={label}><Label id={id} text={label} required={required} /><div className="input-row__control-container tooltip-trigger reset-z-index"><div className="input-row-composite__inputs">
    {[['month', 'Month', MONTHS], ['year', 'Year', YEARS]].map(([part, words, options]) => <div key={part} className={'input-row-composite__input datepicker-row__input datepicker-row__input--' + part + ' datepicker-row__listbox--'}><div><Cx id={part + '-' + id} name={name} label={words} hint={words} labelledBy={'labelText-' + id + ' inputFieldLabel-' + part + '-' + id} options={options} value={d[part]} onPick={(o) => change(part, o)} /></div><Mark /></div>)}</div></div></div>;
}
/** Questions with buttons in front: the real inputs are only visually hidden, the label draws the button. */
const HIDDEN = { position: 'absolute', opacity: 0, width: 24, height: 24, margin: 0 };
function Radios({ name, k = name, label, required, options }) {
  const id = useId(name), data = useStore();
  return <div className="input-row input-row--radiogroup" role="radiogroup" aria-labelledby={id + '-label'}><Label id={id} own={id + '-label'} text={label} required={required} /><div className="input-row__control-container">{options.map((o, i) => <div key={o} className="input-row__control-item"><input type="radio" className="input-row__hidden-control apply-flow-input-radio-control" style={HIDDEN} id={id + '-' + i} name={id} value={i} aria-labelledby={'label-' + id + '-' + i} checked={data[k] === o} onChange={() => set(k, o)} /><label className="apply-flow-input-radio" htmlFor={id + '-' + i}><span className="apply-flow-input-radio__button" aria-hidden="true"></span><span aria-hidden="true" className="apply-flow-input-radio__label" id={'label-' + id + '-' + i}>{o}</span></label></div>)}</div></div>;
}
function Checks({ name, k = name, label, required, options }) {
  const id = useId(name), got = useStore()[k] ?? [];
  return <div className="input-row input-row--radiogroup" role="group" aria-labelledby={id + '-label'}><Label id={id} own={id + '-label'} text={label} required={required} /><div className="input-row__control-container">{options.map((o, i) => { const own = 'dq-option-' + id.split('-').pop() + '00' + i; return <div key={o} className="input-row__control-item"><input type="checkbox" className="input-row__hidden-control" style={HIDDEN} id={own} value={i} aria-labelledby={'label-' + own} checked={got.includes(o)} onChange={(e) => set(k, e.target.checked ? [...got, o] : got.filter((x) => x !== o))} /><label className="apply-flow-input-checkbox" htmlFor={own}><span className="apply-flow-input-checkbox__button"></span><span className="apply-flow-input-checkbox__label">{o}</span></label></div>; })}</div></div>;
}
function Tick({ name, k = name, label }) {
  const id = useId(name), data = useStore();
  return <div className="input-row input-row--checkbox"><input type="checkbox" className="input-row__hidden-control" style={HIDDEN} id={'af-checkbox-' + id} aria-labelledby={id + '-label'} checked={data[k] === 'Y'} onChange={(e) => set(k, e.target.checked ? 'Y' : null)} /><div className="input-row__control-container"><label role="status" aria-live="assertive" className="apply-flow-input-checkbox" htmlFor={'af-checkbox-' + id}><span className="apply-flow-input-checkbox__button"></span><span className="apply-flow-input-checkbox__label" id={id + '-label'}>{label}</span></label></div></div>;
}
const mount = (el) => createRoot(document.getElementById('root')).render(el);
`;

const site = 'https://eabc.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/210099999/apply';
export const url = (step) => `${site}/${step}`;

/** What a person does. Controls are found by the words next to them, because ids change. */
const row = (words) => `//*[contains(@class,"input-row__label")][normalize-space(.)=${JSON.stringify(words)} or normalize-space(.)=${JSON.stringify(words + '*')}]/ancestor::div[contains(@class,"input-row ") or contains(@class,"input-row__")][1]`;
const within = (page, words, rest) => page.waitForSelector(`::-p-xpath((${row(words)})${rest})`, { visible: true });
export async function write(page, words, text) { await (await within(page, words, '//*[self::input or self::textarea]')).click(); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
export async function press(page, words, option) { await (await within(page, words, `//button[normalize-space(.)=${JSON.stringify(option)}]`)).click(); }
export async function mark(page, words, option) { await (await within(page, words, `//label[normalize-space(.)=${JSON.stringify(option)}]`)).click(); }
/** Open a list, type a few letters, click the row. `nth` picks the second list of a pair (month, year). */
export async function choose(page, words, typed, option = typed, nth = 1) {
  const box = await within(page, words, `/descendant::input[@role="combobox"][${nth}]`), id = await box.evaluate((el) => el.id);
  await box.click(); await page.keyboard.type(typed);
  await (await page.waitForSelector(`::-p-xpath(//*[@id="${id}-listbox"]/div[@role="option"][normalize-space(.)=${JSON.stringify(option)}])`, { visible: true })).click();
}
