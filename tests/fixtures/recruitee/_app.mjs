/**
 * Recruitee's application form (React): the markup of <company>.recruitee.com/o/<job>/c/new
 * with its behaviour. The phone box starts with the company's own dial code and
 * works out the country from whatever number it holds; the country list opens
 * on click and only draws the rows in view; radios and checkboxes are hidden
 * and drawn by their labels; values live in React state.
 *
 *   recruitee({ lang, dial, t: {labels}, questions: [{ key, kind, label, options, currency, required }] })
 *   kinds: text | longtext | number | date | yesno | single | multi | legal | file
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const ENGLISH = {
  info: 'My information', infoHint: 'Fill out the information below', title: 'General title', titles: ['Mr.', 'Ms.', 'None'], select: 'Select', name: 'Full name', email: 'Email address', emailHint: 'Your email address',
  phone: 'Phone number', phoneHint: 'Your phone number', code: 'Select country calling code', cv: 'CV or resume', cvHint: 'Upload your CV or resume file', cover: 'Cover letter', coverHint: 'Upload your cover letter',
  drop: 'Upload a file', orDrop: 'or drag and drop here', write: 'Write it here instead', change: 'Change file', remove: 'Remove', questions: 'Questions', questionsHint: 'Please fill in additional questions',
  legal: 'Legal Agreements', yes: 'Yes', no: 'No', send: 'Send', needed: 'This field is required and can not be left empty.', intl: 'International', clear: 'Clear',
};

const APP = String.raw`
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const { t, questions, dial, salutation, sms } = CFG;
const store = { phone: '' };
const LANDNAME = new Intl.DisplayNames([CFG.lang], { type: 'region' });
const LAND = 'AF93 AR54 AU61 AT43 BE32 BR55 CA1 CZ420 DK45 FI358 FR33 DE49 IN91 IE353 IT39 MX52 NL31 NG234 NO47 PK92 PE51 PH63 PL48 PT351 RO40 ZA27 ES34 SE46 CH41 TR90 GB44 US1'.split(' ').map((x) => ({ iso: x.slice(0, 2), code: x.slice(2), name: LANDNAME.of(x.slice(0, 2)) })).sort((a, b) => a.name.localeCompare(b.name, CFG.lang));
const landOf = (d) => LAND.filter((l) => d.startsWith(l.code)).sort((a, b) => b.code.length - a.code.length || (b.iso === 'US') - (a.iso === 'US'))[0];
const pretty = (d) => { const l = landOf(d); if (!l) return '+' + d; const n = d.slice(l.code.length); return ('+' + l.code + ' ' + (l.code === '1' ? n.replace(/^(\d{3})(\d{0,3})(\d*)$/, '$1 $2 $3') : n)).trim(); };
const Star = () => <span aria-hidden="true"> <span title={t.needed} className="kBVimM">*</span></span>;
const Alert = ({ id }) => <div role="alert" id={id + '-error'} className="dVgnJX" />;

/** downshift useSelect: opens on click, type-ahead, closes when focus leaves. */
function Pick({ id, menu, label, shown, items, render, onPick, virtual }) {
  const [open, setOpen] = useState(false), [hot, setHot] = useState(-1), [top, setTop] = useState(0), inside = useRef(false), typed = useRef('');
  const ROW = 58, from = virtual ? Math.max(0, Math.floor(top / ROW) - 1) : 0, rows = virtual ? items.slice(from, from + 7) : items;
  const close = () => { setOpen(false); setHot(-1); setTop(0); };
  const key = (e) => {
    if (e.key === 'Escape') return close();
    if (e.key === 'Enter' && open) { e.preventDefault(); if (hot >= 0) onPick(items[hot]); return close(); }
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); return setHot(Math.min(hot + 1, items.length - 1)); }
    if (e.key.length === 1) { typed.current += e.key.toLowerCase(); clearTimeout(key.t); key.t = setTimeout(() => { typed.current = ''; }, 500); setOpen(true); setHot(items.findIndex((i) => i.toLowerCase().startsWith(typed.current))); }
  };
  return <div>
    <button aria-live="polite" type="button" aria-activedescendant={open && hot >= 0 ? menu + '-item-' + hot : ''} aria-controls={menu + '-menu'} aria-expanded={open} aria-haspopup="listbox" id={id} role="combobox" tabIndex="0" aria-label={label}
      onClick={() => (open ? close() : setOpen(true))} onKeyDown={key} onBlur={() => { if (!inside.current) close(); }}><div className="bsgook"><div className="jfeVkj">{shown}</div><span aria-hidden="true" className="rwtyk" /></div></button>
    <div aria-multiselectable="false" aria-expanded={open} id={menu + '-menu'} role="listbox" aria-labelledby={id} onMouseDown={() => { inside.current = true; }} onMouseUp={() => { inside.current = false; }}>
      <div className="menu" style={{ maxHeight: 300, overflow: 'auto' }} onScroll={(e) => setTop(e.currentTarget.scrollTop)}><ul style={open ? { height: virtual ? items.length * ROW : 'auto', position: 'relative' } : {}}>
        {open && rows.map((name, i) => { const n = from + i; return <li key={name} style={virtual ? { position: 'absolute', top: n * ROW, height: ROW, width: '100%' } : {}}>
          <div aria-disabled="false" aria-selected={hot === n} id={menu + '-item-' + n} role="option" aria-label={name} onMouseMove={() => setHot(n)} onClick={() => { onPick(name); close(); }}>{render ? render(name) : <div>{name}</div>}</div></li>; })}
      </ul></div></div></div>;
}

function Phone() {
  const id = 'input-candidate.phone-radix-:R1p7l9r6l:';
  const [text, setText] = useState('+' + dial), [land, setLand] = useState(LAND.find((l) => l.code === dial));
  const change = (raw) => { const d = raw.replace(/\D/g, ''); const l = d && landOf(d); setLand(l || null); setText(d ? pretty(d) : ''); store.phone = d && (!l || d !== l.code) ? '+' + d : ''; };
  const pick = (name) => { const l = LAND.find((x) => x.name === name), d = text.replace(/\D/g, ''), n = land ? d.slice(land.code.length) : d; change('+' + l.code + n); setLand(l); };
  store.phone_country = land?.iso ?? '';
  return <div className="TFxLU"><label htmlFor={id}>{t.phone}<Star /></label><div className="iCtBKK PhoneInput">
    <Pick virtual id={'country-select-' + id} menu="downshift-:R2lp7l9r6l:" label={t.code + ': ' + (land?.name ?? t.intl)} items={LAND.map((l) => l.name)} onPick={pick}
      shown={<span className="rwtyk"><div className="PhoneInputCountryIcon PhoneInputCountryIcon--border" aria-hidden="true"><svg viewBox="0 0 3 2" width="18"><title>{land?.name}</title></svg></div>{land?.name ?? t.intl}</span>}
      render={(name) => <div className="flag"><svg viewBox="0 0 3 2" width="18"><title>{name}</title></svg>{name}</div>} />
    <input aria-invalid="false" aria-describedby={id + '-error'} type="tel" autoComplete="tel" required name="candidate.phone" placeholder={t.phoneHint} id={id} className="PhoneInputInput" value={text} onChange={(e) => change(e.target.value)} /></div><Alert id={id} />
    {sms && <fieldset><div className="gFtFnV"><Tick id="candidateTextingConsent" name="candidate.textingConsent" set={(on) => { store.sms_consent = on ? 'agreed' : ''; }} text={sms} /></div></fieldset>}</div>;
}

const Tick = ({ id, name, value, set, text, required }) => { const [on, setOn] = useState(false); return <div className="eQFcgS"><input className="hqKsLL" type="checkbox" id={id} name={name} value={value} required={required} checked={on} aria-invalid="false" onChange={(e) => { setOn(e.target.checked); set(e.target.checked); }} /><label htmlFor={id}><span className="tick" aria-hidden="true" /><span>{text}</span></label></div>; };

function Text({ id, name, label, k, type = 'text', auto = 'on', hint, required, long, suffix }) {
  const [v, setV] = useState(''); store[k] ??= '';
  const p = { id, name, required, 'aria-invalid': 'false', 'aria-describedby': id + '-error', autoComplete: auto, placeholder: hint, value: v, onChange: (e) => { setV(e.target.value); store[k] = e.target.value; } };
  const box = long ? <textarea {...p} maxLength="5000" /> : type === 'number' ? <input {...p} type="number" step="any" inputMode="decimal" autoComplete={undefined} /> : <input {...p} type={type} maxLength={type === 'date' ? undefined : 255} />;
  return <div><label htmlFor={id}>{label}{required && <Star />}</label>{suffix ? <div className="eUocFN">{box}<span id={'input-currency-' + id}>{suffix}</span></div> : box}{type === 'date' && <button type="button" onClick={() => { setV(''); store[k] = ''; }}>{t.clear}</button>}<Alert id={id} /></div>;
}

function File_({ id, name, label, hint, k, required, write }) {
  const [file, setFile] = useState(null), [text, setText] = useState(null); store[k] = file?.name ?? '';
  return <section className="jSeuyc"><label htmlFor={id}>{label}{required && <Star />}</label><p>{hint}</p>
    {text === null ? <div><div tabIndex="-1" role="presentation" className="AQOIZ"><input type="file" autoComplete="off" tabIndex="0" accept="application/msword, application/pdf, image/jpeg, image/png" name={name} id={id} aria-invalid="false" aria-labelledby={id + '-btn'} onChange={(e) => setFile(e.target.files[0] ?? null)} />
      {file ? <><div title={file.name}>{file.name}</div><div><button type="button">{t.change}</button><button type="button" aria-label={t.remove} onClick={() => { setFile(null); document.getElementById(id).value = ''; }} /></div></> : <><div aria-hidden="true"><span id={id + '-btn'}>{t.drop}</span> {t.orDrop}</div><div>PDF, DOC, DOCX, JPEG, PNG (50MB)</div></>}</div><Alert id={id} /></div>
      : <textarea name={name.replace('File', '')} value={text} aria-label={label} onChange={(e) => { setText(e.target.value); store[k + '_text'] = e.target.value; }} />}
    {write && text === null && <button type="button" onClick={() => setText('')}>{t.write}</button>}</section>;
}

function Question({ q, i }) {
  const n = 7674858 + i, base = 'candidate.openQuestionAnswers.' + n, part = { yesno: 'flag', legal: 'flag', multi: 'multiContent', file: 'file' }[q.kind] ?? 'content', id = 'input-' + base + '.' + part + '-radix-:R2' + i.toString(36) + 'qnl9r6l:', need = q.required !== false;
  const [v, setV] = useState(''); const picked = useRef(new Set());
  const hidden = <input type="hidden" name={base + '.openQuestionId'} value={n} />;
  const legend = <legend className="ekxuGh">{q.label}{need && <Star />}</legend>;
  if (q.kind === 'legal') return <div className="TFxLU">{hidden}<div className="ngDvM"><input className="hqKsLL" required={need} type="checkbox" aria-invalid="false" aria-labelledby={id} name={base + '.flag'} value={v || 'false'} checked={!!v} onChange={(e) => { setV(e.target.checked ? 'true' : ''); store[q.key] = e.target.checked ? 'agreed' : ''; }} />
    <div id={id} onClick={(e) => { if (e.target.tagName !== 'A') e.currentTarget.previousSibling.click(); }}><div className="kKgUGI"><span className="tick" aria-hidden="true" /><div><p>{q.label} <a href="/privacy">Privacy policy</a></p></div></div></div><Alert id={id} /></div></div>;
  if (q.kind === 'yesno' || q.kind === 'single') return <div>{hidden}<div><fieldset className="dCqWii">{legend}<div>{(q.kind === 'yesno' ? [['true', t.yes], ['false', t.no]] : q.options.map((o) => [o, o])).map(([value, text], j) => <div key={value} className="cZcAMv">
    <input className="dkpfar" required={need} type="radio" aria-invalid="false" id={id + '-' + j} name={base + '.' + part} value={value} checked={v === value} onChange={() => { setV(value); store[q.key] = value; }} /><label htmlFor={id + '-' + j}><span className="dot" /><span>{text}</span></label></div>)}</div></fieldset><Alert id={id} /></div></div>;
  if (q.kind === 'multi') return <div>{hidden}<div><fieldset className="hqvIQz">{legend}<div>{q.options.map((o, j) => <Tick key={o} id={id + '-' + j} name={base + '.multiContent'} value={o} text={o} required={need} set={(on) => { picked.current[on ? 'add' : 'delete'](o); store[q.key] = [...picked.current]; }} />)}</div></fieldset><Alert id={id} /></div></div>;
  if (q.kind === 'file') return <div>{hidden}<File_ id={id} name={base + '.file'} k={q.key} label={q.label} hint="" required={need} /></div>;
  return <div>{hidden}<Text id={id} name={base + '.content'} k={q.key} label={q.label} required={need} long={q.kind === 'longtext'} type={q.kind === 'number' || q.kind === 'date' ? q.kind : 'text'} suffix={q.currency} /></div>;
}

function App() {
  const [title, setTitle] = useState(''); store.salutation = title;
  const legal = questions.filter((q) => q.kind === 'legal'), open = questions.filter((q) => q.kind !== 'legal');
  return <div role="tabpanel" id="radix-:Rl9r6l:-content-offer-application-form" tabIndex="0"><form id="offer-application-form" autoComplete="on" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}>
    <section className="jSeuyc"><fieldset><legend>{t.info}</legend><p>{t.infoHint}</p>
      {salutation && <div className="TFxLU"><label htmlFor="input-candidate.salutation-radix-:Rp7l9r6l:">{t.title}<Star /></label><Pick id="input-candidate.salutation-radix-:Rp7l9r6l:" menu="downshift-:Rp7l9r6lH1:" label={t.title} shown={title || t.select} items={t.titles} onPick={setTitle} /></div>}
      <div className="TFxLU"><Text id="input-candidate.name-radix-:R197l9r6l:" name="candidate.name" k="name" label={t.name} hint={t.name} auto="name" required /></div>
      <div className="TFxLU"><Text id="input-candidate.email-radix-:R1h7l9r6l:" name="candidate.email" k="email" label={t.email} hint={t.emailHint} auto="email" type="email" required /></div>
      <Phone /></fieldset></section>
    <File_ id="input-candidate.cv-radix-:R1nl9r6l:" name="candidate.cv" k="cv" label={t.cv} hint={t.cvHint} required />
    <File_ id="input-candidate.coverLetterFile-radix-:R27l9r6lH1:" name="candidate.coverLetterFile" k="cover_letter_file" label={t.cover} hint={t.coverHint} write />
    <section className="jSeuyc"><fieldset><legend>{t.questions}</legend><p>{t.questionsHint}</p><div className="fnXgYE">{open.map((q, i) => <Question key={q.key} q={q} i={i} />)}</div></fieldset></section>
    {legal.length > 0 && <section className="jSeuyc"><fieldset><legend>{t.legal}</legend><div>{legal.map((q, i) => <Question key={q.key} q={q} i={open.length + i} />)}</div></fieldset></section>}
    <div className="TFxLU"><button type="submit">{t.send}</button></div></form></div>;
}
window.__answers = () => ({ ...store });
createRoot(document.getElementById('root')).render(<App />);
`;

const CSS = `form{max-width:640px;margin:auto}fieldset{border:0}.hqKsLL,.dkpfar{position:absolute;opacity:0;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.tick,.dot{display:inline-block;width:18px;height:18px;border:1px solid #888;margin-right:8px}
  input:checked+label .tick,input:checked+label .dot,input:checked+div .tick{background:#06c}.eQFcgS,.cZcAMv,.ngDvM{position:relative;padding:6px 0}.PhoneInput{display:flex}.AQOIZ{position:relative;border:1px dashed;height:90px}.AQOIZ input{position:absolute;inset:0;opacity:0;width:100%;height:100%}.AQOIZ button{position:relative}`;

export function recruitee({ lang = 'en', t = {}, title = 'Senior Data Analyst', ...cfg }) {
  const all = { lang, salutation: false, sms: '', dial: '49', ...cfg, t: { ...ENGLISH, ...t } };
  return async () => {
    const page = await appPage(`const CFG = ${JSON.stringify(all)};\n${APP}`, {
      title: `Acme - ${title} - Application`,
      head: `<meta property="og:site_name" content="Acme"><style>${CSS}</style>`,
      body: `<div role="dialog" aria-label="Cookies" hidden><input type="checkbox" id="radix-:r8:"><label for="radix-:r8:">Indeed</label><input type="checkbox" id="radix-:ra:"><label for="radix-:ra:">LinkedIn</label></div><h1>${title}</h1><div id="root"></div>`,
    });
    return { ...page, html: page.html.replace('<html lang="en">', `<html lang="${lang}">`) };
  };
}

// ---- What a person does (for the fairness checks) ----------------------------

export async function person(page) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  await page.type('[name="candidate.name"]', 'Jordan Testwell');
  await page.type('[name="candidate.email"]', 'jordan.testwell@example.com');
  await page.click('[name="candidate.phone"]', { count: 3 });
  await page.keyboard.type('+15125550143');
  const [dialog] = await Promise.all([page.waitForFileChooser(), page.click('[name="candidate.cv"]')]);
  await dialog.accept([file]);
}

/** Type into, or click the visible label of, the question whose text starts with `start`. */
export async function answer(page, start, value) {
  const box = await page.evaluateHandle((s) => [...document.querySelectorAll('.fnXgYE label, .fnXgYE legend')].find((l) => l.textContent.trim().startsWith(s)), start);
  const option = await box.evaluateHandle((l, v) => (l.tagName === 'LEGEND' ? [...l.parentElement.querySelectorAll('label')].find((x) => x.textContent.trim() === v) : document.getElementById(l.htmlFor)), value);
  await option.click({ offset: { x: 8, y: 8 } }); // in a date box: its first part
  if (await option.evaluate((e) => e.tagName !== 'LABEL')) await page.keyboard.type(value);
}
