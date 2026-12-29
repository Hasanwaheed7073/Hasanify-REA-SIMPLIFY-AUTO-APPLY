/**
 * JOIN's application wizard (React, Chakra UI): join.com/companies/<company>/<job>/apply/<step>.
 * One question per page. Choice questions are drawn as cards: <div role="radio"> or
 * <div role="checkbox"> with aria-checked, no <input> anywhere, and the first pick of a
 * single choice moves on by itself after half a second. The dropdowns are react-select
 * without recognisable class names. Every upload is on the page twice (phone and desktop).
 * The phone box keeps national digits; the country in front of it comes from the visitor's address.
 *
 *   join({ lang, ip, t: {labels}, steps: [{ key, kind, path, label, options, multi, required, type }] })
 *   kinds: upload | person | links | choice | integer | amount | date | text | review
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sleep } from '../../harness/browser.mjs';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const ENGLISH = {
  first: 'First name', last: 'Last name', person: 'Personal information', picture: 'Upload profile picture', pictureHint: 'PNG or JPEG, at least 256 × 256 px, maximum 10 MB', country: 'Country of residence', countryHint: 'Select country', city: 'City', cityHint: 'Select city',
  cityError: 'Please pick a city from the suggestions.', phone: 'Phone number', phoneError: 'This phone number format is not recognised. Please check the country and number.', links: 'Enter your professional links', url: 'Enter a URL', addLink: 'Add link', number: 'Please provide a number', amount: 'Please enter an amount',
  multi: 'You can select multiple options', upload: 'Upload file', uploadHint: 'Choose a file or drag and drop it here.', limit: 'The file size limit is 10 MB.', remove: 'Remove file', back: 'Back', next: 'Continue', send: 'Confirm & apply', review: 'Review your application', keep: 'Use this CV as my default for future applications',
};

const APP = String.raw`
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select from 'react-select';
import AsyncSelect from 'react-select/async';
const { t, steps, ip, lang, title, company } = CFG;
const store = {}, digits = (s) => [...s].filter((c) => c >= '0' && c <= '9').join('');
const LANDS = 'at43 au61 be32 br55 ca1 ch41 cn86 cz420 de49 dk45 es34 fi358 fr33 gb44 ie353 in91 it39 li423 lu352 mx52 nl31 no47 pe51 pk92 pl48 pt351 ro40 se46 tr90 us1 za27'.split(' ').map((x) => ({ iso: x.slice(0, 2), dial: x.slice(2), name: new Intl.DisplayNames([lang], { type: 'region' }).of(x.slice(0, 2).toUpperCase()) })).sort((a, b) => a.name.localeCompare(b.name, lang));
const land = (iso) => LANDS.find((l) => l.iso === iso);
const api = (operationName, variables) => fetch('/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operationName, variables }) }).then((r) => r.json()).then((r) => r.data);
const hidden = { border: 0, clip: 'rect(0 0 0 0)', height: 1, margin: -1, overflow: 'hidden', padding: 0, position: 'absolute', width: 1, whiteSpace: 'nowrap' };

// ---- Chakra's drawing of react-select: plain boxes with hashed classes only ----
const box = (cls, extra) => ({ children, innerRef, innerProps }) => <div ref={innerRef} className={cls} {...extra} {...innerProps}>{children}</div>;
const bare = ({ className, clearValue, cx, getStyles, getClassNames, getValue, hasValue, isMulti, isRtl, options, selectOption, selectProps, setValue, theme, innerRef, isDisabled, isHidden, inputClassName, value, ...rest }) => rest;
const parts = {
  SelectContainer: box('css-xm3nd8'), ValueContainer: box('css-1n0ra6r'), Placeholder: box('css-7qg2dh'), IndicatorSeparator: () => null, LoadingIndicator: box('css-u0z7ab'), LoadingMessage: box('css-1m7p4ow'), NoOptionsMessage: box('css-1m7p4ow'), Menu: box('css-13q9wss'), MenuList: box('css-v5oilk'),
  Control: (p) => <div ref={p.innerRef} className="css-18gk5bw" data-testid={p.selectProps['data-testid'] ?? 'SelectControlContainer'} {...p.innerProps}>{p.children}</div>,
  SingleValue: (p) => <div className="css-1b5vjcx" {...p.innerProps}><p className="css-f0k7z1">{p.children}</p></div>,
  IndicatorsContainer: (p) => <div className="css-70qvj9" data-testid="IndicatorsContainer">{p.children}</div>, DropdownIndicator: box('css-1xc3v61'),
  Input: (p) => <div className="css-6j8wv5" data-value={p.value || ''}><input className="css-15dmrlu" ref={p.innerRef} disabled={p.isDisabled} value={p.value} {...bare(p)} /></div>,
  Option: (p) => <div ref={p.innerRef} className="css-1yhq5t2" {...p.innerProps}><div className="css-k008qs"><p className="css-f0k7z1">{p.children}</p></div></div>,
};
const fromStart = ({ label }, input) => label.toLowerCase().startsWith(input.trim().toLowerCase());

const Field = ({ id, label, need, error, children }) => <div id={'position-' + id} role="group" data-scope="field" data-part="root" className="chakra-field__root css-1kf6v1l">
  {label && <label data-scope="field" data-part="label" id={'field::' + id + '::label'} htmlFor={id} className="chakra-field__label css-1onawxy">{label}{need && <span className="css-hs1x4p"> *</span>}</label>}{children}{error && <span className="chakra-field__errorText css-1gx5t6u" aria-live="polite">{error}</span>}</div>;
const Text = ({ id, label, need, value, put, ...rest }) => <Field id={id} label={label} need={need}><div className="chakra-group css-15wzrkt"><input id={id} data-scope="field" data-part="input" className="chakra-input css-rjvmhk" name={id} value={value ?? ''} onChange={(e) => put(e.target.value)} {...rest} /></div></Field>;

/** Uncontrolled box: digits only; a pasted "+49…" picks the country and loses its code. */
function Phone({ need, put }) {
  const [iso, setIso] = useState(ip), [open, setOpen] = useState(false), el = useRef(null);
  const send = (l, n) => put({ phone: n.length >= 7 ? '+' + land(l).dial + n : n });
  const change = (e) => {
    const raw = e.target.value, d = digits(raw), plusOnly = e.nativeEvent.inputType === 'insertText' && e.nativeEvent.data === '+';
    const hit = raw.trim().startsWith('+') && !plusOnly ? LANDS.filter((l) => d.startsWith(l.dial)).sort((a, b) => b.dial.length - a.dial.length || (b.iso === iso) - (a.iso === iso) || (b.iso === 'us') - (a.iso === 'us'))[0] : null;
    const to = hit && d.length > hit.dial.length ? hit : null, n = to ? d.slice(to.dial.length) : d;
    el.current.value = n; if (to) setIso(to.iso); send(to?.iso ?? iso, n);
  };
  return <div className="css-1h1ezpw"><p className="css-9vv6z4">{t.phone}{need && <span className="css-hs1x4p"> *</span>}</p><div className="css-1a7wv0z"><Field id="candidate.phoneNumber">
    <div className="chakra-group css-15wzrkt" data-group="" data-phone-input="true"><div className="chakra-input__startElement css-1ut1yq3"><button type="button" data-scope="popover" data-part="trigger" aria-haspopup="dialog" aria-expanded={open} className="chakra-button css-1qdqszt" onClick={() => setOpen(!open)}><span data-button-label="true">{'+' + land(iso).dial}</span></button></div>
      <input ref={el} data-scope="field" data-part="input" type="tel" name="candidate.phoneNumber" autoComplete="tel" className="chakra-input css-rjvmhk" onChange={change} /></div>
    {open && <div data-scope="popover" data-part="content" role="dialog" className="css-1xq2r8c"><div data-testid="FiltersMultiSelect"><Select autoFocus classNamePrefix="phoneInputSelect" menuIsOpen controlShouldRenderValue={false} options={LANDS.map((l) => ({ value: l.iso, label: l.name + ' (+' + l.dial + ')' }))} onChange={(o) => { setIso(o.value); send(o.value, el.current.value); setOpen(false); }} /></div></div>}
  </Field></div></div>;
}

function Person({ v, put, lock }) {
  const all = LANDS.map((l) => ({ value: l.iso, label: l.name })), [loose, setLoose] = useState(false), timer = useRef(0), found = useRef(new Map());
  const load = (q) => new Promise((done) => { clearTimeout(timer.current); if (q.trim().length < 2) return done([]); timer.current = setTimeout(async () => {
    const { placesAutocomplete: list } = await api('GetPlacesAutocomplete', { input: { query: q.trim(), language: lang, limit: 5, countryCode: v.country?.toUpperCase() } });
    list.forEach((p) => found.current.set(p.googlePlaceId, p)); done(list.map((p) => ({ type: 'default', value: p.googlePlaceId, label: p.mainText }))); }, 300); });
  const pickCity = async (o) => { setLoose(false); if (!o) return put({ city: '', cityName: '' }); const p = found.current.get(o.value); put({ cityName: o.label, city: o.label, country: p.countryCode.toLowerCase() }); };
  return <div className="css-1h1ezpw">
    <Field id="candidate.pictureId"><div data-scope="file-upload" data-part="root" className="css-0"><input id="candidate.pictureId" tabIndex={-1} type="file" accept="image/png,.png,image/jpeg,.jpg,.jpeg" aria-hidden="true" style={hidden} onInput={(e) => { store.picture = e.target.files[0]?.name ?? ''; }} />
      <button type="button" className="chakra-button css-1f2vqx7" onClick={() => document.getElementById('candidate.pictureId').click()}>{t.picture}</button></div><p className="css-z7n099">{t.pictureHint}</p></Field>
    <div className="css-1d1fmr6"><Text id="candidate.firstName" label={t.first} need autoFocus autoCapitalize="on" autoComplete="given-name" maxLength={30} placeholder={t.first} value={v.first} put={(x) => put({ first: x })} /><Text id="candidate.lastName" label={t.last} need autoCapitalize="on" autoComplete="family-name" maxLength={30} placeholder={t.last} value={v.last} put={(x) => put({ last: x })} /></div>
    <div className="css-1d1fmr6"><div className="css-1h1ezpw"><Field id="candidate.countryId" label={t.country} need><Select components={parts} unstyled inputId="candidate.countryId" options={all} filterOption={fromStart} placeholder={t.countryHint} value={all.find((o) => o.value === v.country) ?? null} onMenuOpen={() => lock(true)} onMenuClose={() => lock(false)} onChange={(o) => { if (o.value !== v.country) put({ country: o.value, city: '', cityName: '' }); }} /></Field></div>
      <div className="css-1h1ezpw"><Field id="candidate.city" label={t.city} error={loose ? t.cityError : ''}><AsyncSelect components={parts} unstyled inputId="candidate.city" data-testid="CityName" defaultOptions loadOptions={load} filterOption={() => true} placeholder={t.cityHint} value={v.cityName ? { value: v.cityName, label: v.cityName } : null} onChange={pickCity} onInputChange={(x, m) => { if (m.action === 'input-blur') setLoose(!!m.prevInputValue && !v.cityName); }} /></Field></div></div>
    <Phone need put={put} /></div>;
}

/** Cards: a letter key, a click or the space bar toggles; the first pick of a single choice goes on after 500 ms. */
function Choice({ s, picked = [], put, next }) {
  const toggle = (x) => { const on = picked.includes(x), list = s.multi ? (on ? picked.filter((y) => y !== x) : [...picked, x]) : on ? (s.required ? picked : []) : [x]; put(list); if (!s.multi && !picked.length && list.length) setTimeout(next, 500); };
  useEffect(() => { const key = (e) => { const o = e.key?.length === 1 && s.options[e.key.charCodeAt(0) - 97]; if (o) toggle(o.value); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  return <>{s.multi && <p className="css-1sgzxy1">{t.multi}</p>}<div className="css-1umcw8d">{s.options.map((o, i) => { const on = picked.includes(o.value); return <div key={o.value} className="css-0"><div className="css-1x6p8vw" role={s.multi ? 'checkbox' : 'radio'} aria-checked={on} tabIndex={0} onClick={() => toggle(o.value)} onKeyDown={(e) => { if (e.key === ' ') toggle(o.value); }}>
    <div className="css-1yjc8m7"><p className="css-12kx9qv">{String.fromCharCode(97 + i)}</p></div>{o.description ? <div className="css-qnbe1x"><p className="css-0">{o.label}</p><p className="css-0">{o.description}</p></div> : <p className="css-1qv8c2n">{o.label}</p>}<div className="css-6bd6xk" style={{ opacity: +on }}><svg width="16" height="16" /></div></div></div>; })}</div></>;
}

/** Whole numbers, shown with separators once the box is left. */
function Amount({ s, value, put }) {
  const [text, setText] = useState(''), [away, setAway] = useState(true), group = new Intl.NumberFormat(lang).format(1000).replace(/\d/g, '');
  const parse = (x) => { const c = x.trim(); return c && [...c].every((ch) => (ch >= '0' && ch <= '9') || ' .,\u202f\u00a0’\''.includes(ch)) ? digits(c) : ''; };
  return <Field id=""><div className="chakra-group css-15wzrkt"><input autoFocus type="text" className="chakra-input css-rjvmhk" inputMode={s.kind === 'integer' ? 'numeric' : 'decimal'} name={s.kind === 'integer' ? 'screeningQuestions.' + s.id : 'salaryExpectationAmount'} placeholder={s.kind === 'integer' ? t.number : t.amount}
    value={away && value ? [...value].reverse().map((d, i) => (i && i % 3 === 0 ? d + group : d)).reverse().join('') : text} onFocus={() => { setAway(false); setText(value ?? ''); }} onBlur={() => setAway(true)} onChange={(e) => { setText(e.target.value); put(parse(e.target.value)); }} /></div></Field>;
}

/** Always open; the text of a day is only its number, the full date is in aria-label. */
function Calendar({ value, put }) {
  const now = new Date(), [at, setAt] = useState({ y: now.getFullYear(), m: now.getMonth() }), iso = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const go = (n) => setAt((a) => { const d = new Date(a.y, a.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; }), first = new Date(at.y, at.m, 1), lead = (first.getDay() + 6) % 7;
  const weeks = [0, 1, 2, 3, 4, 5].map((w) => [0, 1, 2, 3, 4, 5, 6].map((d) => new Date(at.y, at.m, 1 - lead + w * 7 + d))), long = new Intl.DateTimeFormat(lang, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const months = [...Array(12).keys()].map((m) => ({ value: m, label: new Intl.DateTimeFormat(lang, { month: 'long' }).format(new Date(2027, m, 1)) })), years = [...Array(201).keys()].map((n) => ({ value: 2100 - n, label: String(2100 - n) }));
  return <div data-scope="date-picker" data-part="root" data-testid="DatePickerInput" data-state="open"><div data-scope="date-picker" data-part="content" role="application" aria-label="datepicker"><div className="css-1h1ezpw"><div className="css-1d1fmr6">
    <button type="button" data-scope="date-picker" data-part="prev-trigger" aria-label="Switch to previous month" onClick={() => go(-1)}><span data-testid="DatePickerInputMonthPrev"><svg width="16" height="16" /></span></button>
    <div className="css-1d1fmr6"><Select components={parts} unstyled options={months} value={months[at.m]} onChange={(o) => setAt({ ...at, m: o.value })} /><Select components={parts} unstyled options={years} value={years.find((y) => y.value === at.y)} onChange={(o) => setAt({ ...at, y: o.value })} /></div>
    <button type="button" data-scope="date-picker" data-part="next-trigger" aria-label="Switch to next month" onClick={() => go(1)}><span data-testid="DatePickerInputMonthNext"><svg width="16" height="16" /></span></button></div>
    <table role="grid" data-scope="date-picker" data-part="table"><tbody>{weeks.map((w, i) => <tr key={i}>{w.map((d) => <td key={+d} role="gridcell" data-part="table-cell"><div role="button" tabIndex={iso(d) === value ? 0 : -1} data-scope="date-picker" data-part="table-cell-trigger" data-value={iso(d)} data-outside-range={d.getMonth() !== at.m ? '' : undefined} aria-label={(iso(d) === value ? 'Selected date. ' : 'Choose ') + long.format(d)} onClick={() => put(iso(d))}>{d.getDate()}</div></td>)}</tr>)}</tbody></table></div></div></div>;
}

function Upload({ s, value, put }) {
  const [name, setName] = useState('');
  const start = (e) => { const f = e.target.files?.[0]; if (!f || !f.name.toLowerCase().endsWith('.pdf')) return; store[s.key + '_uploads'] = (store[s.key + '_uploads'] ?? 0) + 1; setName(f.name); setTimeout(() => put(f.name), 400); };
  if (value || name) return <div className="css-1p0sjhy"><p>{value || name}</p></div>;
  const file = (n) => <input id={'file:' + s.key + n + ':input'} tabIndex={-1} type="file" accept="application/pdf,.pdf" aria-hidden="true" style={hidden} onInput={start} />, open = (n) => () => document.getElementById('file:' + s.key + n + ':input').click();
  return <><div className="phone-only" data-testid={s.kind === 'upload' && s.key === 'cv' ? 'ResumeField' : 'step-file-uploader'}><div data-scope="file-upload" data-part="root">{file(1)}<button type="button" onClick={open(1)}>{t.upload}</button></div></div>
    <div className="css-1c1kq07"><div data-scope="file-upload" data-part="root">{file(2)}<div data-scope="file-upload" data-part="dropzone" role="button" tabIndex={0} aria-label="dropzone" className="css-1lgx4b9" onClick={open(2)}><p>{t.upload}</p><p>{t.uploadHint}<br />{t.limit}</p></div></div></div></>;
}

function App() {
  const [i, setI] = useState(0), [v, setV] = useState(CFG.saved ?? {}), [locked, lock] = useState(false), s = steps[i], at = useRef(0); at.current = i;
  Object.assign(store, v); delete store.cityName;
  const put = (part) => setV((old) => ({ ...old, ...part })), one = (x) => put({ [s.key]: x });
  const ok = s.kind === 'person' ? !!(v.first && v.last && v.country && v.phone) : !s.required || !!(v[s.key]?.length);
  const go = (n) => { if (steps[n]) { history.pushState({}, '', CFG.base + steps[n].path); setI(n); } };
  const next = () => { if (at.current === i) go(i + 1); };
  window.__step = () => steps[at.current].key; window.__answers = () => ({ ...store });
  useEffect(() => { const key = (e) => { if (e.key !== 'Enter' || locked) return; e.preventDefault(); if (ok && !e.shiftKey) next(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  const body = { upload: () => <Upload s={s} value={v[s.key]} put={one} />, person: () => <Person v={v} put={put} lock={lock} />, choice: () => <Choice s={s} picked={v[s.key]} put={one} next={next} />, integer: () => <Amount s={s} value={v[s.key]} put={one} />, amount: () => <Amount s={s} value={v[s.key]} put={one} />,
    date: () => <Calendar value={v[s.key]} put={one} />, text: () => <Field id=""><textarea autoFocus className="chakra-textarea css-1sd2c1w" name={'screeningQuestions.' + s.id} value={v[s.key] ?? ''} onChange={(e) => one(e.target.value)} style={{ minHeight: 176 }} /></Field>,
    links: () => <div className="css-1h1ezpw"><div className="css-1d1fmr6" data-testid="ProfessionalLink_LINKEDIN"><Text id="professionalLinks.LINKEDIN" label="LinkedIn" autoFocus placeholder={t.url} value={v.linkedin} put={(x) => put({ linkedin: x })} /></div><button type="button" aria-haspopup="menu" data-scope="menu" data-part="trigger" className="chakra-button">{t.addLink}</button></div>,
    review: () => <div className="css-1h1ezpw"><p>{v.cv}</p><p>{v.first} {v.last}</p><label data-scope="checkbox" data-part="root" className="chakra-checkbox__root"><input type="checkbox" style={hidden} onChange={(e) => { store.default_cv = e.target.checked ? 'yes' : ''; }} /><span data-scope="checkbox" data-part="control" className="chakra-checkbox__control" aria-hidden="true" /><span data-scope="checkbox" data-part="label">{t.keep}</span></label></div> }[s.kind];
  return <><header className="css-bi2k0n"><p className="css-9vv6z4">{company}</p><p className="css-9vv6z4">{title}</p></header><main className="css-1kxonj9"><div key={s.key} className="css-u3k1rz"><h2 className="chakra-heading css-u881l">{s.label ?? t[s.kind === 'person' ? 'person' : s.kind]}</h2><div className="css-5o2mfa">{body()}</div></div></main>
    <footer className="css-1ysx7rt"><div data-scope="progress" data-part="root" role="progressbar" aria-valuenow={i} aria-valuemax={steps.length} />{i > 0 && <button type="button" className="chakra-button css-15pes3u" onClick={() => go(i - 1)}><span data-button-label="true">{t.back}</span></button>}
      {s.kind === 'review' ? <button type="submit" className="chakra-button css-t1zfjg" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}><span data-button-label="true">{t.send}</span></button> : <button type="button" className="chakra-button css-t1zfjg" disabled={!ok} onClick={next}><span data-button-label="true">{t.next}</span></button>}</footer></>;
}
createRoot(document.getElementById('root')).render(<App />);
`;

const CSS = `body{margin:0;font:16px sans-serif}main{max-width:640px;margin:auto;padding:24px 24px 120px}footer{position:fixed;bottom:0;left:0;right:0;padding:16px;display:flex;justify-content:space-between;background:#fff}.css-1h1ezpw,.css-1umcw8d{display:flex;flex-direction:column;gap:12px}.css-1d1fmr6{display:flex;gap:16px}
  .css-1x6p8vw{display:flex;gap:12px;border:1px solid #ccc;border-radius:8px;padding:9px;cursor:pointer}.css-1x6p8vw p,.css-7qg2dh,.css-1b5vjcx p{margin:0}.css-18gk5bw{display:flex;border:1px solid #ccc;min-height:44px;min-width:180px}.css-1n0ra6r{display:grid;flex:1}.css-7qg2dh,.css-1b5vjcx,.css-6j8wv5{grid-area:1/1/2/3}.css-6j8wv5 input{border:0;width:100%;height:40px;background:none}
  .css-1yhq5t2{padding:8px}.css-v5oilk{max-height:240px;overflow:auto}.chakra-input{height:40px}.phone-only{display:none}.css-1lgx4b9{border:1px dashed;padding:40px}.chakra-checkbox__control{display:inline-block;width:18px;height:18px;border:1px solid}[data-part=table-cell-trigger]{padding:8px;cursor:pointer}`;

/** Suggestions of the city box: the site asks its own server, which asks Google. */
const PLACES = [['Austin', 'TX', 'Texas USA United States', 'US'], ['Austintown', 'OH', 'Ohio USA United States', 'US'], ['Berlin', 'BE', 'Deutschland Germany', 'DE'], ['Leipzig', 'SN', 'Deutschland Germany', 'DE']];
function graphql(req) {
  const { operationName, variables } = JSON.parse(req.postData() || '{}');
  if (operationName !== 'GetPlacesAutocomplete') return { status: 400, type: 'application/json', body: '{}' };
  const words = variables.input.query.toLowerCase().split(/[\s,]+/).filter(Boolean), land = variables.input.countryCode;
  const hits = PLACES.filter(([name, state, more, cc]) => (!land || cc === land) && words.every((w, i) => (i ? `${name} ${state} ${more}` : name).toLowerCase().split(' ').some((x) => x.startsWith(w))));
  return { delay: 120, type: 'application/json', body: JSON.stringify({ data: { placesAutocomplete: hits.map(([name, state,, cc]) => ({ cityId: null, countryCode: cc, googlePlaceId: `place-${name}-${state}`, mainText: name, secondaryText: state })) } }) };
}

/** Titles as on the site: "<company>: <job>"; no og:site_name and no JSON-LD on these pages. */
export function join({ lang = 'en', ip = 'us', t = {}, title = 'Senior Data Analyst', company = 'Acme Outdoor', steps, saved }) {
  const base = '/companies/acmeoutdoor/16967914/apply/', list = steps.map((s, i) => ({ id: 90210 + i, path: s.path ?? `screeningQuestion/${90210 + i}`, ...s }));
  return async () => {
    const page = await appPage(`const CFG = ${JSON.stringify({ lang, ip, title, company, base, saved, steps: list, t: { ...ENGLISH, ...t } })};\n${APP}`, { title: `${company}: ${title}`, head: `<meta property="og:title" content="${company}: ${title}"><style>${CSS}</style>` });
    return { html: page.html.replace('<html lang="en">', `<html lang="${lang}">`), routes: { ...page.routes, '/graphql': graphql } };
  };
}

// ---- What a person does --------------------------------------------------------

const cardOf = (page, text) => page.evaluateHandle((x) => [...document.querySelectorAll('[role=radio], [role=checkbox]')].find((c) => c.innerText.split('\n').map((l) => l.trim()).includes(x)), text);
async function pickFrom(page, id, text) {
  await page.click(`[id="position-${id}"] [data-testid]`);
  await page.keyboard.type(text);
  await page.waitForFunction((x) => [...document.querySelectorAll('[role=option]')].some((o) => o.innerText.trim() === x), { timeout: 5000 }, text);
  await (await page.evaluateHandle((x) => [...document.querySelectorAll('[role=option]')].find((o) => o.innerText.trim() === x), text)).click();
}

/** Answer the open step by hand, but only what is still empty. `value`: text, card text(s), a date, or the parts of the person step. */
export async function answer(page, key, value) {
  const now = await page.evaluate(() => window.__answers());
  if (value === undefined || (key !== 'person' && now[key]?.length)) return;
  if (key === 'cv') {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
    fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
    const [dialog] = await Promise.all([page.waitForFileChooser(), page.click('[aria-label=dropzone]')]);
    await dialog.accept([file]);
    await page.waitForFunction(() => window.__answers().cv, { timeout: 5000 });
  } else if (key === 'person') {
    if (!now.first) await page.type('[name="candidate.firstName"]', value.first);
    if (!now.last) await page.type('[name="candidate.lastName"]', value.last);
    if (!now.country) await pickFrom(page, 'candidate.countryId', value.country);
    if (!now.city) await pickFrom(page, 'candidate.city', value.city);
    if (now.phone) return;
    if (value.dial) { await page.click('[data-phone-input] button'); await page.keyboard.type(value.dial); await sleep(200); await page.click('.phoneInputSelect__option'); }
    await page.type('[name="candidate.phoneNumber"]', value.phone);
  } else if (/^\d{4}-\d\d-\d\d$/.test(value)) {
    for (let i = 0; i < 48 && !(await page.$(`[data-value="${value}"]:not([data-outside-range])`)); i++) await page.click(`[data-part=${await page.$eval('[data-part=table-cell-trigger]:not([data-outside-range])', (e, v) => (e.dataset.value.slice(0, 7) < v.slice(0, 7) ? 'next' : 'prev'), value)}-trigger]`);
    await page.click(`[data-value="${value}"]`);
  } else if (await page.$('[role=radio], [role=checkbox]')) {
    for (const text of [].concat(value)) await (await cardOf(page, text)).click();
  } else await page.type('main input:not([type=file]), main textarea', value);
}

/** Press Continue (or let a single choice move on by itself) and wait for the next page. */
export async function next(page, key) {
  await sleep(700);
  if (await page.evaluate((k) => window.__step() === k, key)) await page.click('footer .css-t1zfjg');
  await page.waitForFunction((k) => window.__step() !== k, { timeout: 5000 }, key);
}

/** The whole wizard by hand. */
export async function byHand(page, hand) {
  for (const [key, value] of Object.entries(hand)) { await answer(page, key, value); await next(page, key); }
}

/**
 * The wizard with the extension: on every page wait for it, compare that page's answers
 * (`plan[key]`: { expect, blank }), answer by hand what is still empty, and press Continue.
 */
export async function walk(tab, { check }, plan, hand) {
  for (const [key, spec] of Object.entries(plan)) {
    if (await tab.page.evaluate((k) => window.__step() === k, key)) { await sleep(1300); await tab.settle(); }
    await check(spec, `on the page "${key}"`);
    if (!(await tab.page.evaluate((k) => window.__step() === k, key))) continue;
    await answer(tab.page, key, hand[key]);
    await next(tab.page, key);
  }
}
