/**
 * Shared parts of a simulated UKG Ready (formerly Kronos Workforce Ready) application, secure<n>.saashr.com/ta/<number>.careers,
 * for an invented company. The first step was seen on a real page (December 2026) and is copied from it. Everything after
 * the picture code on that step is out of reach, so the other pages are put together from the site's own scripts, which it
 * serves to every visitor. Taken over from them:
 *  - every box sits in span.c-form-control, its id is a new random word each time, and it says aria-label="" when its label
 *    is on the page. A question that stands above its box as <h3> reaches the box only through aria-label;
 *  - the search list (role=combobox): typing or the arrow button opens it, a click into the box does not. Its rows appear in
 *    #_control_portal at the end of the page; a row counts 100 ms after the click. Text that was not picked is thrown away
 *    when the list closes, unless the list takes new values (then the text itself is the answer). Scrolling closes it;
 *  - the date box hears key presses, pasting and its own calendar only. A value written into it from outside is gone after
 *    the "input" event. The calendar opens with the button in the box and closes by itself when the page scrolls;
 *  - round buttons and ticks are transparent inputs that take no clicks themselves (pointer-events: none) inside their label;
 *  - the address: with five digits of the zip the site asks its server and sets city and state by itself.
 * Not known: how the pages after the first step are laid out as a whole, and which of them an employer shows.
 */
import { appPage } from '../../harness/pages.mjs';

export const NUMBER = 6990417, JOB = 654990417, TITLE = 'Senior Data Analyst', COMPANY = 'Larkspur Foods';
export const url = `https://secure7.saashr.com/ta/${NUMBER}.careers?ShowJob=${JOB}&lang=en-US`;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const CSS = `body{margin:0;font:14px/20px "DM Sans",sans-serif;color:#222}.layout__header{height:120px;border-bottom:1px solid #ccc}main{max-width:760px;margin:0 auto;padding:16px 16px 320px}ul,ol{margin:0;padding:0;list-style:none}ol{padding-left:30px}ol>li{list-style:decimal;padding-top:24px}
.l-page-layout-header__row{display:flex;gap:16px;align-items:center}.c-form-control{display:block;margin:0 0 16px;outline:0}.c-form-control__label--T25fFY{display:block;color:#0009}.m-required--9nk\\+qc label::after,.ques-required::after{content:"*";color:#c00}
.c-form-control__field--zgYl4G{display:flex;border:1px solid #757575;border-radius:8px;background:#fff}.c-form-control__area--MtrJbA{flex:1;position:relative;min-height:40px;display:block}.c-form-control__area--MtrJbA>:is(input,select,textarea){position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;border:0;background:none;font:inherit;padding:0 10px}
.c-form-control__area--MtrJbA:has(textarea){min-height:90px}.m-input--Yxm9Hy .c-form-control__value--uC6xTb,.m-select--1u4fXc .c-form-control__value--uC6xTb{width:130px;visibility:hidden}.m-error--rB9Dvw{color:#b00}
.combobox-options-container{z-index:11000;position:absolute;overflow:auto;max-height:300px;border:1px solid #757575;background:#fff}.combobox-options>div{padding:10px;cursor:pointer}.combobox-options>.selected{background:#cfe9fc}.combobox-options>.highlighted{background:#eee}
.c-date-picker{position:absolute;z-index:11000;top:0;width:320px;min-height:320px;visibility:hidden;background:#fff;border:1px solid #757575}.c-date-picker.visible{visibility:visible}.c-date-picker__header{display:flex;justify-content:space-between}.icon-previous::before{content:"<"}.icon-next::before{content:">"}.c-date-picker__day-button{width:100%;min-width:32px;height:28px;border:0;background:none;cursor:pointer}.c-date-picker__day.m-selected{background:#cfe9fc}
.c-base-checkbox{display:inline-block;position:relative;cursor:pointer}.c-base-checkbox__content{display:flex;position:relative}.c-base-checkbox__input{z-index:1;position:absolute;top:0;left:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:none}.c-base-checkbox__label{padding:8px 8px 8px 30px;position:relative}.c-base-checkbox__label::before{content:"";position:absolute;left:6px;top:10px;width:14px;height:14px;border:2px solid #555;border-radius:50%}.m-checkbox .c-base-checkbox__label::before{border-radius:3px}.c-base-checkbox__input:checked~.c-base-checkbox__label::before{background:#005151}
.upload-form-input input[type=file].upload-file-input{display:none}.action-btn{cursor:pointer;padding:8px 10px}
fieldset{border:0;margin:0;padding:0}.popup-wrapper{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#0006;z-index:10000}.c-popup{display:flex;flex-direction:column;position:relative;width:560px;max-height:95vh;background:#fff;border-radius:16px}.c-popup__header,.c-popup__footer{flex-shrink:0;padding:16px 24px}.c-popup__body{flex:1 1 auto;position:relative;overflow:auto;min-height:100px;padding:24px;box-sizing:border-box}.c-popup__close{position:absolute;right:16px;top:16px}.c-button,.btn{padding:8px 20px}`;

/** The site's controls. `App` has to be defined by the page. */
const KIT = `
import React, { useState, useRef, useId, useEffect } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
const random = () => Array.from({ length: 20 }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[Math.random() * 62 | 0]).join('');
const useRandomId = () => useRef(random()).current;
const attrs = (required, aria) => ({ autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'off', spellCheck: 'false', 'aria-required': !!required, 'aria-labelledby': '', 'aria-label': aria ?? '' });
const Control = ({ id, label, shown = true, required, error, kind = 'm-input--Yxm9Hy', text = '', icon, children }) => (
  <span className={'c-form-control m-full-width--ht0CvY m-rounded' + (required ? ' m-required--9nk+qc' : '') + (error ? ' m-error--rB9Dvw' : '')} tabIndex={-1}>
    {label && shown && <label className="c-form-control__label--T25fFY" data-form-control-label="true" htmlFor={id}><span title={label} className="c-form-control__label-text--mmoQv2">{label}</span></label>}
    <span className={'c-form-control__field--zgYl4G ' + kind}><span className="c-form-control__area--MtrJbA" aria-hidden="false"><span className="c-form-control__value--uC6xTb" aria-hidden="true">{text}</span>{children}</span>{icon}</span>
    <span className="c-form-control__underneath-text--Z6GKSI" aria-live="polite">{error}</span>
  </span>);
const Icon = ({ label, icon, onClick }) => <span className="c-form-control__item--CRt+0i m-button--F64N3q"><button aria-label={label} type="button" className="c-icon-button m-only-icons m-one-icon m-compact" onClick={(e) => { e.stopPropagation(); onClick(e); }}><i className={'c-icon-button__icon ' + icon} aria-hidden="true">v</i></button></span>;

function Text({ label, shown, aria, name, type = 'text', required, max = 10000000, value, onChange, area, error }) {
  const id = useRandomId(), Tag = area ? 'textarea' : 'input';
  return <Control {...{ id, label, shown, required, error }}><Tag id={id} {...attrs(required, aria)} type={area ? undefined : type} maxLength={max} placeholder="" name={name} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></Control>;
}
/** "00000-0000": only digits get in. */
const Zip = (p) => <Text {...p} onChange={(v) => { const d = v.replace(/\\D/g, '').slice(0, 9); p.onChange(d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d); }} />;
const NumberBox = (p) => <Text {...p} value={p.value} onChange={(v) => p.onChange(v.replace(/[^\\d.]/g, ''))} />;
function Select({ label, shown, aria, name, required, value, options, onChange, error }) {
  const id = useRandomId();
  return <Control {...{ id, label, shown, required, error }} kind="m-select--1u4fXc" text={options.find((o) => o.value === value)?.label ?? ''}><select id={id} {...attrs(required, aria)} name={name ?? ''} value={value ?? ''} onClick={(e) => { e.stopPropagation(); e.preventDefault(); }} onChange={(e) => onChange(e.target.value)}>
    <option hidden disabled style={{ display: 'none' }} value=""></option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Control>;
}

const EMPTY = '__/__/____', PARTS = [[0, 2], [3, 2], [6, 4]], digit = (c) => /\\d/.test(c), tidy = (t) => (t.some(digit) ? t.join('') : '');
function addChars(pos, chars, text) {
  const t = [...(text || EMPTY)];
  for (const c of chars) {
    if (pos >= 10) break;
    if (digit(c)) { while (t[pos] === '/') pos++; t[pos++] = c; continue; }
    if (!'.-/'.includes(c)) continue;
    const [at, n] = PARTS.find(([a, l]) => pos >= a && pos <= a + l), before = t.slice(at, pos), after = t.slice(pos, at + n);
    if (before.length && before.every(digit) && !after.some(digit)) { t.splice(at, n, ...before.join('').padStart(n, '0')); pos = at + n + 1; }
  }
  return { pos: Math.min(pos, 10), text: tidy(t) };
}
function cut(from, to, text, back) {
  if (from === 0 && to >= text.length) return { pos: 0, text: '' };
  const t = [...text];
  if (from === to) { const i = back ? from - 1 : from; if (i >= 0 && i < t.length && t[i] !== '/') t[i] = '_'; return { pos: Math.max(0, back ? from - 1 : from + 1), text: tidy(t) }; }
  for (let i = from; i < to; i++) if (t[i] !== '/') t[i] = '_';
  return { pos: back ? from : to, text: tidy(t) };
}
const isDate = (t) => { const m = /^(\\d\\d)\\/(\\d\\d)\\/(\\d{4})$/.exec(t), d = m && new Date(+m[3], m[1] - 1, +m[2]); return !!d && d.getMonth() === m[1] - 1 && d.getDate() === +m[2]; };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], two = (n) => String(n).padStart(2, '0');
/** The calendar behind the date box's button: days first, a click on its title shows the months, another one the years. */
function Calendar({ id, value, onPick, onClose }) {
  const today = new Date(), chosen = isDate(value) ? new Date(value) : null, start = chosen ?? today, same = (d, o) => !!o && d.toDateString() === o.toDateString();
  const [s, set] = useState({ view: 'days', year: start.getFullYear(), month: start.getMonth() }), [at, setAt] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const go = (view, year, month = 0) => { set({ view, year, month }); setAt({ y: view === 'years' ? 2010 + Math.floor((year - 2010) / 9) * 9 : year, m: month }); };
  const move = (n) => { const d = new Date(at.y + (s.view === 'years' ? 9 * n : s.view === 'months' ? n : 0), at.m + (s.view === 'days' ? n : 0), 1); setAt({ y: d.getFullYear(), m: d.getMonth() }); };
  const cell = (i, n, kind, text, name, more, onClick) => <td key={i} className={'c-date-picker__day ' + kind}>{text && <button type="button" title="" className="c-date-picker__day-button" aria-label={name} data-row={Math.floor(i / n)} data-column={i % n} {...more} onClick={onClick}>{text}</button>}</td>;
  let title, ask, cells, n = 7;
  if (s.view === 'days') {
    const lead = new Date(at.y, at.m, 1).getDay(), last = new Date(at.y, at.m + 1, 0).getDate(); title = MONTHS[at.m].slice(0, 3) + ' ' + at.y; ask = MONTHS[at.m] + ' ' + at.y + ' choose month';
    cells = Array.from({ length: Math.ceil((lead + last) / 7) * 7 }, (_, i) => { const d = new Date(at.y, at.m, 1 - lead + i), out = d.getMonth() !== at.m;
      return cell(i, 7, out ? 'out-of-period' : (same(d, today) ? 'today ' : '') + (same(d, chosen) ? 'm-selected' : ''), out ? '' : String(d.getDate()), two(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + (same(d, today) ? ' Today' : '') + (same(d, chosen) ? ' selected' : ''),
        { 'data-calendar-date': d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) }, () => onPick(d)); });
  } else if (s.view === 'months') { n = 4; title = String(at.y); ask = at.y + ' choose year'; cells = MONTHS.map((m, i) => cell(i, 4, 'm-month', m.slice(0, 3), m + ' ' + at.y, {}, () => go('days', at.y, i)));
  } else { n = 3; title = at.y + ' - ' + (at.y + 8); cells = Array.from({ length: 9 }, (_, i) => cell(i, 3, 'm-year', String(at.y + i), String(at.y + i), {}, () => go('months', at.y + i))); }
  const plain = (name, cls, onClick, text) => <button type="button" title="" className={cls} aria-label={name} onClick={onClick}>{text}</button>;
  return <div className="c-date-picker"><div id={id} tabIndex={-1} role="application" aria-labelledby="_calendar_title" className="c-date-picker__wrapper">
    <div className="c-date-picker__header">{plain('Show previous period', 'icon-previous', () => move(-1))}{ask ? <span id="_calendar_title">{plain(ask, 'c-date-picker__switcher', () => (s.view === 'days' ? go('months', s.year) : go('years', at.y)), title)}</span> : <span id="_calendar_title" className="c-date-picker__switcher m-not-available">{title}</span>}{plain('Show next period', 'icon-next', () => move(1))}</div>
    <table className="c-date-picker__table"><tbody>{s.view === 'days' && <tr>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((w) => <th key={w} className="c-date-picker__weekday" aria-label={w}><span aria-hidden="true">{w.slice(0, 3)}</span></th>)}</tr>}
      {Array.from({ length: cells.length / n }, (_, i) => <tr key={i}>{cells.slice(i * n, i * n + n)}</tr>)}</tbody></table>
    {plain(undefined, 'btn-ctrl c-date-picker__today', () => onPick(today), 'Today')}<button type="button" title="Close" aria-label="Close" className="c-icon-button m-close-button m-small-icon" onClick={onClose}>x</button></div></div>;
}
let calendars = 0;
/** The date box. What it hears on a computer: key presses, Backspace/Delete, pasting and its calendar. Its "change" handler returns at once. */
function DateBox({ label, shown, aria, name, required, value, onChange }) {
  const id = useRandomId(), [text, setText] = useState(value ?? ''), [open, setOpen] = useState(false), mine = useRef('_calendar_' + ++calendars).current, field = () => document.getElementById(id).closest('.c-form-control');
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false), outside = (e) => { if (!e.target.closest?.('#' + mine) && !field().contains(e.target)) setTimeout(close, 0); };
    // Where it is drawn: below the box, else above it, beside it, or in the middle of the window.
    const c = document.getElementById(mine).parentElement, a = field().getBoundingClientRect(), h = c.offsetHeight, w = c.offsetWidth;
    const [top, left] = innerHeight - a.bottom > h + 10 ? [a.bottom, a.right - w] : a.top > h + 10 ? [a.top - h, a.right - w] : innerWidth - a.right > w + 10 ? [a.top, a.right] : a.left > w + 10 ? [a.top, a.left - w] : [(innerHeight - h) / 2, (innerWidth - w) / 2];
    Object.assign(c.style, { top: top + scrollY + 'px', left: Math.max(10, left) + scrollX + 'px' }); c.classList.add('visible');
    const focus = setTimeout(() => (c.querySelector('.m-selected button') ?? c.querySelector('.today button') ?? c.querySelector('.c-date-picker__day-button')).focus(), 0);
    let scroller = field().parentElement; while (scroller !== document.body && !/auto|scroll/.test(getComputedStyle(scroller).overflow)) scroller = scroller.parentElement;
    document.addEventListener('click', outside, true); scroller.addEventListener('scroll', close); addEventListener('resize', close); addEventListener('blur', close);
    return () => { clearTimeout(focus); document.removeEventListener('click', outside, true); scroller.removeEventListener('scroll', close); removeEventListener('resize', close); removeEventListener('blur', close); };
  }, [open]);
  const choose = (d) => { const v = two(d.getMonth() + 1) + '/' + two(d.getDate()) + '/' + d.getFullYear(); setText(v); onChange(v); setOpen(false); field().querySelector('button').focus(); };
  const put = (e, r) => { e.target.value = r.text; e.target.setSelectionRange(r.pos, r.pos); setText(r.text); onChange(isDate(r.text) ? r.text : ''); };
  const write = (e, chars) => { const { selectionStart: a, selectionEnd: b, value: v } = e.target; put(e, addChars(a, chars, a === b ? v : cut(a, b, v).text)); };
  return <><Control {...{ id, label, shown, required }} error={text && !isDate(text) ? (label ?? aria) + ' has incorrect date format. Date Format is MM/DD/YYYY.' : ''} icon={<Icon label="Open calendar date picker" icon="icon-calendar" onClick={() => setOpen(!open)} />}>
    <input id={id} {...attrs(required, aria)} aria-expanded={open} aria-controls={mine} type="text" placeholder="MM/DD/YYYY" name={name ?? ''} value={text} onChange={() => {}}
      onKeyPress={(e) => { e.preventDefault(); if (e.which >= 32 && e.charCode) write(e, String.fromCharCode(e.which)); }} onPaste={(e) => { e.preventDefault(); write(e, e.clipboardData.getData('text')); }}
      onKeyDown={(e) => { if (e.which === 32 || e.which === 13) e.preventDefault(); if (e.which === 8 || e.which === 46) { e.preventDefault(); put(e, cut(e.target.selectionStart, e.target.selectionEnd, e.target.value, e.which === 8)); } }} /></Control>
    {open && createPortal(<Calendar id={mine} value={text} onPick={choose} onClose={() => setOpen(false)} />, document.getElementById('_control_portal'))}</>;
}

/** The search list. \`value\` is an option's value; with \`allowNew\` also any text. */
class Combo extends React.Component {
  constructor(p) { super(p); this.id = random(); this.listId = 'combobox-options-' + (Math.random() * 1000).toFixed(0); this.input = React.createRef(); this.list = React.createRef(); this.state = { open: false, hi: -1, options: p.options, ...this.from(p) }; }
  find(v, p = this.props) { return p.options.find((o) => String(o.value) === String(v)) ?? (p.allowNew ? { label: v, value: v } : undefined); }
  from(p) { const o = this.find(p.value, p); return { value: p.value, text: o?.label ?? '', picked: o }; }
  filter(text, p = this.props) { return text ? p.options.filter((o) => o.label.toLowerCase().includes(text.toLowerCase())) : p.options.slice(); }
  componentDidUpdate(was, had) {
    const other = this.props.options !== was.options;
    if (this.props.value !== was.value || other) { const now = this.from(this.props); this.setState((s) => ({ ...now, options: other ? this.filter(now.text) : s.options })); }
    if (this.state.open && !had.open) { document.addEventListener('scroll', this.scrolled, true); addEventListener('blur', this.close); addEventListener('resize', this.close); }
    if (!this.state.open && had.open) this.quiet();
  }
  componentWillUnmount() { this.quiet(); }
  quiet() { document.removeEventListener('scroll', this.scrolled, true); removeEventListener('blur', this.close); removeEventListener('resize', this.close); }
  scrolled = (e) => { if (e.target !== this.input.current && !e.target.contains?.(this.list.current)) this.close(); };
  close = () => { if (!this.state.open) return; const { value, text, picked } = this.state, { allowNew } = this.props;
    const next = allowNew || text === '' ? { value: text, text } : { value, text: picked?.label ?? '' };
    this.setState({ open: false, hi: -1, ...next }); if (next.value !== value) this.props.onChange(next.value); };
  typed = (e) => { const text = e.target.value, options = this.filter(text); if (this.props.allowNew) this.props.onChange(text); this.setState({ text, options, open: options.length > 0 }); };
  pick = (v) => { setTimeout(() => { const o = this.find(v); this.setState({ open: false, hi: -1, text: o.label, value: o.value, picked: o }); this.props.onChange(o.value); }, 100); this.input.current.focus(); };
  left = (e) => { if (document.getElementById('_control_portal').contains(e.relatedTarget)) return; const { text } = this.state; this.close(); if (!this.props.allowNew && !this.props.options.some((o) => o.label === text)) this.props.onChange(''); };
  keys = (e) => { const { hi, open, options } = this.state;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.setState(open ? { hi: Math.min(hi + 1, options.length - 1) } : { open: true, hi: -1 }); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (open) this.setState({ hi: Math.max(hi - 1, 0) }); }
    else if ((e.key === 'Enter' || e.key === ' ') && hi >= 0 && options[hi]) { e.preventDefault(); this.pick(options[hi].value); } else if (e.key === 'Escape') this.close(); else if (e.key === 'Tab') this.close(); };
  render() {
    const { label, shown, aria, name, required, max, error } = this.props, { open, hi, options, text } = this.state, box = this.input.current?.closest('.c-form-control__field--zgYl4G').getBoundingClientRect();
    return <><Control id={this.id} {...{ label, shown, required, error }} icon={<Icon label={'toggle dropdown ' + (label ?? '')} icon="icon-field-dpd" onClick={() => { if (this.props.options.length) this.setState({ open: !open, options: this.filter('') }); this.input.current.focus(); }} />}>
      <input id={this.id} ref={this.input} {...attrs(required, aria)} role="combobox" aria-controls={this.listId} aria-owns={this.listId} aria-invalid={!!error} aria-autocomplete="list" {...(open ? { 'aria-expanded': true } : {})} {...(open && hi >= 0 ? { 'aria-activedescendant': 'opt_' + hi } : {})} maxLength={max} type="text" name={name} value={text} onChange={this.typed} onKeyDown={this.keys} onBlur={this.left} onFocus={(e) => e.currentTarget.setSelectionRange(0, e.currentTarget.value.length)} /></Control>
      {open && options.length > 0 && createPortal(<span className="combobox-options-container" tabIndex={0} ref={this.list} style={{ left: box.left + scrollX, top: box.bottom + scrollY, width: box.width }}><div className="combobox-options" role="listbox" id={this.listId}>
        {options.map((o, i) => <div key={o.value} id={'opt_' + i} role="option" className={(i === hi ? 'highlighted ' : '') + (o.value === this.state.value ? 'selected' : '')} onClick={(e) => { e.preventDefault(); this.pick(o.value); }}>{o.label}</div>)}</div></span>, document.getElementById('_control_portal'))}</>;
  }
}
const Tick = ({ type, name, label, value, checked, onChange }) => <label className={'c-base-checkbox m-' + type}><span className="c-base-checkbox__content"><input type={type} className="c-base-checkbox__input" aria-required="false" aria-label={label} name={name} value={value} checked={checked} onChange={onChange} /><span className="c-base-checkbox__focus-outline"></span><span className="c-base-checkbox__label" title={label}>{label}</span></span></label>;
function Radios({ question, name, required, value, options, onChange }) {
  const group = useId() + '_' + name;
  return <fieldset className={'c-inputs-group' + (required ? ' m-required' : '')}><legend className="c-inputs-group__legend"><span className="c-inputs-group__label">{question}</span></legend><ul className="c-inputs-group__list">{options.map((o) => <li key={o.value} className="c-inputs-group__item"><Tick type="radio" name={group} label={o.label} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} /></li>)}</ul></fieldset>;
}
const Button = ({ label, onClick, disabled }) => <button type="button" className="c-button m-rounded m-primary" title="" aria-label={label} disabled={disabled} onClick={onClick}><span className="c-button__label">{label}</span></button>;
const say = (k, v) => { window.__site[k] = v; };
`;

/** The page around a step: header, back arrow, h1, the buttons on top and once more below, the job in a line of its own. */
export const FRAME = `
const Frame = ({ title, job, buttons, children }) => <div className="l-page-layout m-styling-light-gray"><div className="l-page-layout-header"><div className="l-page-layout-header__row"><div className="l-page-layout-header__back-button"><button aria-label="back" type="button" className="c-icon-button m-only-icons m-one-icon"><i className="c-icon-button__icon icon-back" aria-hidden="true">&lt;</i></button></div>
  <h1 id="feature-title" className="l-page-layout-header__title m-display-mobile">{title}</h1><div className="l-page-layout-header__actions"><div className="c-collapsible-group m-has-spaces m-right-alignment">{buttons}</div></div></div></div>
  {job && <div className="l-page-layout-sub-header"><div className="c-profile-view-layout-subheader"><div className="c-profile-view-layout-subheader__title"><div className="c-profile-view-layout-subheader__icon"><i className="c-icon icon-career" aria-hidden="true"></i></div>{job}</div></div></div>}
  <div className="l-page-layout-content">{children}<div className="c-full-apply-footer">{buttons}</div></div></div>;
`;

export const app = (source) => appPage(`${KIT}${FRAME}${source}
createRoot(document.getElementById('_feature')).render(<App />);`, {
  title: `${NUMBER}:Career Search`,
  head: `<style>${CSS}</style><script>window.__site = {}; window.__answers = () => ({ ...window.__site });</script>`,
  body: `<div id="_app" class="app"><div class="context"><div id="_layout" class="layout c-dynamic-footer-container"><div id="_skip-to-main-content"><div class="c-skip-to-main-content"><a href="#" class="c-link"><span class="c-link__label">Skip to Main Content</span></a></div></div>
  <header id="_header" class="layout__header"><div id="public-applicant-header" class="c-public-header"><div class="c-applicant-header m-sticky m-public-page"><div class="c-applicant-header-logo"></div><div class="c-applicant-header__actions"><a class="c-applicant-header-login-link" href="/ta/${NUMBER}.careers?LanguageOverride=EN" target="_blank" rel="noopener noreferrer">Log in</a></div></div></div></header>
  <main id="_main"><div id="_feature" class="feature"></div></main></div></div><div id="_global-panel_portal"></div><div id="_popup_portal"></div><div id="_popover_portal" class="c-popover-portal"></div><div id="_tooltip_portal" class="c-tooltip-portal"></div><div id="_control_portal"></div></div>`,
});

// ---- What a person does -------------------------------------------------------------------------------------------
/** The box that belongs to a label, or to a question above it. */
export const box = async (page, label) => (await page.evaluateHandle((label) => { const l = [...document.querySelectorAll('label.c-form-control__label--T25fFY')].find((n) => n.textContent === label); return l ? document.getElementById(l.htmlFor) : document.querySelector(`[aria-label="${label}"]`); }, label)).asElement();
export async function type(page, label, text) { const el = await box(page, label); await el.click({ count: 3 }); await page.keyboard.press('Backspace'); await page.keyboard.type(text); await page.keyboard.press('Tab'); }
export async function pick(page, label, row, text = row.slice(0, 3)) {
  const el = await box(page, label); await el.click({ count: 3 }); await page.keyboard.type(text); await wait(60);
  const at = await page.$$eval('#_control_portal [role=option]', (l, row) => l.findIndex((n) => n.textContent === row), row);
  await (await page.$$('#_control_portal [role=option]'))[at].click(); await wait(160);
}
/** Choose a day in the calendar behind the box: title "Mar 2027", day "15". */
export async function calendar(page, label, title, day) {
  const field = await box(page, label), shown = () => page.$eval('#_calendar_title', (n) => n.textContent), month = (t) => new Date(`1 ${t}`).getTime();
  const button = await field.evaluateHandle((n) => n.closest('.c-form-control').querySelector('button'));
  await button.click(); await wait(60);
  for (let i = 0; i < 60 && (await shown()) !== title; i++) { await page.click(month(await shown()) > month(title) ? '.icon-previous' : '.icon-next'); await wait(30); }
  for (const n of await page.$$('.c-date-picker__day-button')) if (await n.evaluate((x) => x.textContent) === day) { await n.click(); return wait(60); }
  throw new Error(`no ${day} in ${title}`);
}
/** Tick by the words beside it, inside the question (a list item, a fieldset or the page). */
export async function tick(page, words, within = 'body') { const l = await page.$$(`${within} .c-base-checkbox__label`); for (const n of l) if (await n.evaluate((x) => x.textContent) === words) return n.click(); throw new Error(`no "${words}" in ${within}`); }
export async function press(page, label) { const l = await page.$$(`button[aria-label="${label}"], button.btn`); for (const b of l.reverse()) if ((await b.evaluate((x) => x.getAttribute('aria-label') || x.textContent)) === label) { await b.click(); return wait(150); } throw new Error(`no button ${label}`); }
