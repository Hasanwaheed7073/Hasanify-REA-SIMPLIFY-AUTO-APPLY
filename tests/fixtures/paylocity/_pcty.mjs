/**
 * The controls of Paylocity's public application (recruiting.paylocity.com), rebuilt from
 * two live forms and the site's public script. Two generations of controls are mixed:
 * plain boxes whose <label> is not connected to them, react-widgets lists, and the newer
 * "citrus" boxes with a proper label and a list drawn at the end of <body>.
 */
export const PCTY = `
import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
const store = { data: {}, listeners: new Set() };
const set = (k, v) => { store.data = { ...store.data, [k]: v }; store.listeners.forEach((f) => f()); };
const useStore = () => { const [, tick] = useState(0); useEffect(() => { const f = () => tick((n) => n + 1); store.listeners.add(f); return () => store.listeners.delete(f); }, []); return store.data; };
window.__answers = () => Object.fromEntries(Object.entries(store.data).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)));
const auto = (id) => id.split('.').map((p, i) => (i ? p[0].toUpperCase() + p.slice(1) : p)).join('');
const Req = ({ on }) => (on ? <span><em> (required)</em></span> : null);
const Half = ({ children }) => <div className="col-sm-6 col-xs-12">{children}</div>;
const Full = ({ children }) => <div className="col-xs-12">{children}</div>;
const Heading = ({ children }) => <div className="col-xs-12" style={{ marginBottom: 14 }}><div className="section-heading">{children}</div></div>;
const Group = ({ label, required, className = '', children }) => <div className={'form-group' + (required ? ' form-required' : '') + className}>{label && <label>{label}<Req on={required} /></label>}{children}<div className="type-footnote hidden"></div></div>;

function Text({ id, label, required, disabled, area }) {
  const data = useStore(), p = { id, disabled, value: data[id] ?? '', onChange: (e) => set(id, e.target.value) };
  return <Group label={label} required={required}>{area ? <textarea rows="4" type="text" style={{ width: '100%' }} {...p} /> : <input data-automation-id={auto(id)} placeholder="" type="text" {...p} />}</Group>;
}
/** react-widgets DropdownList: no search box; once opened, its options stay in the page, inside the control. */
function List({ id, label, required, narrow, options, initial }) {
  const data = useStore(), all = ['--', ...options], value = data[id] ?? initial ?? '--', [open, setOpen] = useState(false), [seen, setSeen] = useState(false), root = useRef();
  useEffect(() => { if (initial && data[id] == null) set(id, initial); }, []);
  const toggle = (v) => { setSeen(true); setOpen(v); };
  const pick = (t) => { set(id, t === '--' ? null : t); setOpen(false); };
  return <Group label={label} required={required}><div className="" style={narrow ? { maxWidth: 100 } : undefined}>
    <div ref={root} id={id} data-for={label} role="combobox" aria-owns={id + '__listbox'} aria-expanded={open} aria-haspopup="true" aria-busy="false" aria-live="polite" aria-autocomplete="list" aria-disabled="false" aria-readonly="false" tabIndex="0" className={'rw-dropdownlist rw-widget' + (open ? ' rw-open rw-state-focus' : '')}
      onClick={() => toggle(!open)} onBlur={(e) => { if (!root.current.contains(e.relatedTarget)) setOpen(false); }}>
      <span tabIndex="-1" title="open dropdown" aria-label="open dropdown" className="rw-dropdownlist-picker rw-select rw-btn"><span aria-hidden="true" className="rw-i rw-i-caret-down"></span></span>
      <div className="rw-input">{value}</div>
      {seen && <div className="rw-popup-container" style={{ display: open ? 'block' : 'none', overflow: 'visible' }}><div className="rw-popup rw-widget"><ul id={id + '__listbox'} tabIndex="-1" className="rw-list" role="listbox" aria-live="polite" aria-labelledby={id} aria-hidden={!open}>
        {all.map((t, i) => <li key={t} role="option" tabIndex="-1" aria-selected={t === value} className={'rw-list-option' + (t === value ? ' rw-state-focus rw-state-selected' : '')} id={id + '__listbox__option__' + i} onClick={(e) => { e.stopPropagation(); pick(t); }}>{t}</li>)}</ul></div></div>}
    </div></div></Group>;
}
const YesNo = (p) => <List narrow options={['Yes', 'No']} {...p} />;
/** Month box: free text while typing, tidied up when it loses the focus. */
function Month({ id, name, label, required, disabled }) {
  const data = useStore(), [text, setText] = useState('');
  const tidy = () => { const m = /^(\\d{1,2})[/-](\\d{4})$/.exec(text.trim()) ?? /^(\\d{1,2})\\/\\d{1,2}\\/(\\d{4})$/.exec(text.trim()); const ok = m && +m[1] > 0 && +m[1] < 13 ? m[1].padStart(2, '0') + '/' + m[2] : null; set(name, ok); if (ok) setText(ok); };
  return <Group label={label} required={required}><div style={{ width: '100%', marginTop: 5 }}><div style={{ width: 'calc(100% - 35px)', float: 'left', height: 35 }}><input data-automation-id={id} id={id} placeholder="MM/YYYY" type="text" disabled={disabled} value={text} onChange={(e) => setText(e.target.value)} onBlur={tidy} /></div>
    <div style={{ float: 'right' }}><button className="css-1lsl3bv" type="button" id={name + '.picker-button'} aria-controls={name + '.picker-flyout'} aria-haspopup="dialog" aria-expanded="false"><i aria-label="Calendar" aria-hidden="true" className="pcty-icon icon-calendar size-xsmall" role="img"></i></button></div></div></Group>;
}
/** Date box: a text box that turns into a native date box while it has the focus. */
function DateBox({ id, label }) {
  const [focus, setFocus] = useState(false), [iso, setIso] = useState('');
  const us = /^\\d{4}-\\d\\d-\\d\\d$/.test(iso) ? iso.slice(5, 7) + '/' + iso.slice(8) + '/' + iso.slice(0, 4) : '';
  return <Group label={label}><div className="" format="MM/dd/yyyy"><div className="css-c7hftu"><div className="css-13msyne"><input className="css-f64xn5" id={id} max="" min="1920-01-01" placeholder={focus ? 'mm/dd/yyyy' : 'MM/DD/YYYY'} type={focus ? 'date' : 'text'} value={focus ? iso : us}
      onFocus={() => setFocus(true)} onChange={(e) => setIso(e.target.value)} onBlur={() => { setFocus(false); set(id, us || null); }} /></div>
    <div className="css-k008qs"><button className="css-1900ohk" type="button" id={id + '-button'} aria-controls={id + '-flyout'} aria-haspopup="dialog" aria-expanded="false"><i aria-label="Calendar" aria-hidden="true" className="pcty-icon icon-calendar size-xsmall" role="img"></i></button></div></div></div></Group>;
}
/** react-tagsinput: Enter, Tab or leaving the box turns the typed text into ONE tag. */
function Tags({ id, label, placeholder = 'Type a skill and press enter' }) {
  const data = useStore(), tags = data[id] ?? [], [text, setText] = useState('');
  const add = () => { if (text.trim()) { set(id, [...tags, text.trim()]); setText(''); return true; } };
  return <Group label={label}><div className="react-tagsinput"><span>{tags.map((t, i) => <span key={i} className="react-tagsinput-tag">{t}<a className="react-tagsinput-remove" onClick={() => set(id, tags.filter((_, j) => j !== i))}></a></span>)}
    <input type="text" className="react-tagsinput-input" placeholder={placeholder} id={id} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if ([9, 13, 124, 220].includes(e.keyCode) && add()) e.preventDefault(); }} onBlur={add} /></span></div></Group>;
}
/** "citrus" text box: a real label around it. */
const Citrus = ({ id, label, children }) => <div className="css-1tc2zle"><div className=""><div className="css-1pzfyih"><label className="css-asocq5" htmlFor={id} data-automation-id={id + '-label'}><span className="css-kg1nd9" data-automation-id={id + '-label-span'}>{label}</span><div className="css-1jke4yk">{children}</div></label></div></div></div>;
function Box({ id, label, required, max = 50, onText, suggestions, onPick, onLeave }) {
  const data = useStore(), text = (a) => a.address1 + ', ' + a.city + ', ' + a.state + ' ' + a.zip;
  const aria = suggestions ? { 'aria-autocomplete': 'list', 'aria-controls': id + '-autocomplete-list', 'aria-expanded': suggestions.length > 0, role: 'combobox' } : {};
  return <Citrus id={id} label={label}><input className="css-1knz7bw" autoComplete="off" id={id} data-automation-id={id} maxLength={max} placeholder="" required={required} type="text" value={data[id] ?? ''} onChange={(e) => (onText ?? ((v) => set(id, v)))(e.target.value)} onBlur={onLeave} {...aria} />
    {suggestions?.length > 0 && <div id={id + '-autocomplete-list'} data-automation-id={id + '-input-select-dropdown-list-container'} role="listbox" onMouseDown={(e) => e.preventDefault()} style={{ position: 'absolute', zIndex: 9, background: '#fff', border: '1px solid #ccc' }}>{suggestions.map((a, i) => <div key={i} id={id + '-autocomplete-item-' + i} role="option" tabIndex="-1" aria-selected="false" aria-posinset={i + 1} aria-setsize={suggestions.length} style={{ padding: 6 }} onClick={() => onPick(a)}>{text(a)}</div>)}</div>}</Citrus>;
}
/** "citrus" list: opens on mouse press; typing filters; rows live at the end of <body> and are chosen on mouse press. */
function Choice({ id, label, options, placeholder, initial }) {
  const data = useStore(), value = data[id] ?? initial ?? '', [open, setOpen] = useState(false), [focus, setFocus] = useState(false), [q, setQ] = useState(''), box = useRef(), menu = useRef(), input = useRef();
  useEffect(() => { if (initial) set(id, initial); }, []);
  useEffect(() => { if (!open) return; const out = (e) => { if (!box.current.contains(e.target) && !menu.current?.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', out); return () => document.removeEventListener('mousedown', out); }, [open]);
  const rows = options.filter((o) => o.toLowerCase().includes(q.trim().toLowerCase())), r = box.current?.getBoundingClientRect();
  const pick = (o) => { set(id, o); setQ(''); setOpen(false); };
  return <Citrus id={id} label={label}><div ref={box} className="pcty-input-select-full-container css-gyv93q" aria-expanded={open} aria-haspopup="listbox" aria-owns={id + '-dropdown-list-container'} id={id + '-select-wrapper'} data-automation-id={id + '-input-select-main-container'} onMouseDown={(e) => { if (e.target !== input.current) { e.preventDefault(); input.current.focus(); } setOpen(true); }}>
    <div className="pcty-input-select-input-container css-cw0yvh"><div className="css-6jkhxl" id={id + '-input-action-area'}></div><div className="css-n6sh4p">{!focus && <div className="input-select-input-single-value css-rve0pv">{value || placeholder}</div>}
      <div className="pcty-input-select__input css-1je6tb3"><input ref={input} aria-autocomplete="list" autoCapitalize="none" autoCorrect="off" className="css-8nrzws" id={id} data-automation-id={id + '-input-base'} maxLength="250" required spellCheck="false" tabIndex="0" type="text" value={q} onFocus={() => setFocus(true)} onBlur={() => { setFocus(false); setQ(''); }} onChange={(e) => { setQ(e.target.value); setOpen(true); }} /></div></div></div>
    <div className="css-1mj2ldx" aria-hidden="true"><span className="pcty-input-select__indicator-separator css-1spm4lq"></span><div className="pcty-input-select__dropdown-icon css-ykb01c" aria-hidden="true" tabIndex="0"><i aria-label="expand" aria-hidden="true" className="pcty-icon icon-expand size-small" role="img" style={{ display: 'inline-block', width: 12, height: 12, background: '#999' }}></i></div></div></div>
    {open && createPortal(<div ref={menu} className="css-12uoxsz" id={id + '-dropdown-list-container'} data-automation-id={id + '-input-select-dropdown-list-container'} role="list" tabIndex="-1" style={{ position: 'absolute', background: '#fff', border: '1px solid #ccc', width: 300, zIndex: 9999, left: r.left + scrollX, top: r.bottom + scrollY }}><div className="css-1ftq1i8 pcty-input-select__menu-list" style={{ maxHeight: 245, overflow: 'auto' }}>
      {rows.map((o, i) => <div key={o} className={i % 2 ? 'ListItemOdd css-1yg4hrs' : 'ListItemEven css-1duv7c3'} id={id + '-select-row-' + i} role="listitem" title={o} onMouseDown={(e) => { e.preventDefault(); pick(o); }}>{o}</div>)}</div></div>, document.body)}</Citrus>;
}
/**
 * Address block. Typing a street asks a lookup service for suggestions (at most once a second).
 * Picking one makes the site verify the address and then write city, county, state and zip itself.
 */
const KNOWN = [{ address1: '1200 Barton Springs Rd', city: 'Austin', county: 'Travis', state: 'TX', zip: '78704' }, { address1: '1200 Barton Hills Dr', city: 'Austin', county: 'Travis', state: 'TX', zip: '78704' }];
function Address({ base, known = KNOWN }) {
  const [found, setFound] = useState([]), marker = useRef(0), line = base + '-address-1';
  const onText = (v) => {
    set(line, v); setFound([]);
    if (Date.now() - marker.current < 1000) return;
    marker.current = Date.now();
    setTimeout(() => setFound(v.trim().length < 3 ? [] : known.filter((a) => a.address1.toLowerCase().startsWith(v.trim().toLowerCase()))), 250);
  };
  const onPick = (a) => { setFound([]); setTimeout(() => { for (const [k, v] of [['address-1', a.address1], ['address-2', ''], ['city', a.city], ['county', a.county], ['us-state', a.state], ['zip', a.zip]]) set(base + '-' + k, v); }, 600); };
  return <div className="css-ihq2o3"><Choice id={base + '-country'} label="Country" options={['Canada', 'Mexico', 'United Kingdom', 'United States']} initial="United States" /><Box id={line} label="Address Line 1" required onText={onText} suggestions={found} onPick={onPick} onLeave={() => setFound([])} />
    <Box id={base + '-address-2'} label={<>Address Line 2<em className="css-15fzge">(optional)</em></>} /><Box id={base + '-city'} label="City" required /><Box id={base + '-county'} label="County" required />
    <Choice id={base + '-us-state'} label="State" placeholder="Select a state" options={['AL', 'AK', 'AR', 'CA', 'CO', 'FL', 'KS', 'NM', 'NY', 'TN', 'TX', 'UT', 'WA']} /><Box id={base + '-zip'} label="Zip Code" required max={20} /></div>;
}
/** Where-did-you-hear buttons: every option is a label that is itself named by the text inside it. */
function Source({ id = 'info.howDidYouHearAboutUs', options }) {
  const data = useStore();
  return <div className="form-group radio-select-with-other"><div className="radio"><div className="css-1pzfyih"><label className="css-asocq5" htmlFor={id}><span className="radio css-kg1nd9">How did you hear about us?<em className="css-15fzge">(optional)</em></span><div className="css-q7kq23" aria-required="false" role="radiogroup" data-automation-id={id}>
    {options.map((o, i) => <label key={o} className="css-1hpmm7n" aria-labelledby={o + '-for-labelledby'} id={'howDidYouHearAboutUs-' + i}><div className="css-k008qs"><div className="css-1v994a0"><input className="css-ingxr6" aria-checked={data[id] === o} label={o} name={id} type="radio" value={o} checked={data[id] === o} onChange={() => set(id, o)} /></div><div className="css-0" id={o + '-for-labelledby'}>{o}</div></div></label>)}</div></label></div></div></div>;
}
const Next = ({ onClick }) => <div className="col-xs-12"><button id="btnNext" type="button" className="button form-button branding-button-color" onClick={onClick}>Next Step</button></div>;
const mount = (el) => createRoot(document.getElementById('root')).render(el);
`;

export const url = 'https://recruiting.paylocity.com/Recruiting/Jobs/Apply/1234567';

/** What a person does. */
const at = (id) => `[id="${id}"]`;
export const type = async (page, id, text) => { await page.click(at(id)); await page.keyboard.type(text); await page.keyboard.press('Tab'); };
export async function pick(page, id, text) {
  await page.click(`${at(id)} .rw-input`);
  await (await page.waitForSelector(`::-p-xpath(//*[@id="${id}__listbox"]/li[normalize-space(.)=${JSON.stringify(text)}])`, { visible: true })).click();
}
export async function choose(page, id, text) {
  await page.click(at(id)); await page.keyboard.type(text);
  await (await page.waitForSelector(`[id="${id}-dropdown-list-container"] [title="${text}"]`, { visible: true })).click();
}
/** Type a street and take the site's first suggestion for it; wait until the site has completed the address. */
export async function suggest(page, base, street) {
  await page.click(at(base + '-address-1')); await page.keyboard.type(street.slice(0, -1)); await new Promise((r) => setTimeout(r, 1100)); await page.keyboard.type(street.slice(-1));
  await (await page.waitForSelector(`[id="${base}-address-1-autocomplete-list"] [role="option"]`, { visible: true })).click();
  await page.waitForFunction((id) => document.getElementById(id).value, {}, base + '-county');
}
export const tick = async (page, name, value) => { await page.click(`input[name="${name}"][value="${value}"]`); };
