/**
 * Building blocks of a Workable application page (apply.workable.com/<company>/j/<code>/apply/).
 *
 * The real page is a React app. Nesting, ids, names, data-ui and ARIA attributes follow public Workable forms
 * (December 2026); so does the behaviour, checked by hand on live forms and in Workable's public scripts:
 *  - yes/no answers and checkboxes: the native input is aria-hidden and still UNCHECKED right after a real click, only
 *    the wrapper's aria-checked tells the answer, and the option ids are new after every render;
 *  - dropdown: a read-only input; the list is a <dialog> that only exists while it is open; options react to click;
 *  - phone: intl-tel-input, starting with the country of the visitor's IP address. A typed "+1…" switches the country;
 *  - address: a plain text box the site fills with the city of the visitor's IP address;
 *  - education / experience: "+ Add" opens an editor, only "Update" keeps the entry. Its month boxes are
 *    react-datepickers: they take MM/YYYY and pull the focus back shortly after a date was entered.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

export const url = 'https://apply.workable.com/brightharbor/j/9A1B2C3D4E/apply/';

// ---- form definitions, in the shape Workable's own form API uses (plus `key`: the name used in `expect`) -------------
const text = (key, id, label, more = {}) => ({ key, id, type: 'text', label, required: true, maxLength: 127, ...more });
export const field = {
  text,
  paragraph: (key, id, label, more = {}) => text(key, id, label, { type: 'paragraph', maxLength: undefined, ...more }),
  number: (key, id, label, more = {}) => text(key, id, label, { type: 'number', ...more }),
  boolean: (key, id, label, more = {}) => ({ key, id, type: 'boolean', label, required: true, ...more }),
  dropdown: (key, id, label, options, more = {}) => ({ key, id, type: 'dropdown', label, required: true, options, ...more }),
  multiple: (key, id, label, options, more = {}) => ({ key, id, type: 'multiple', label, required: true, options, ...more }),
  file: (key, id, label, accept, more = {}) => ({ key, id, type: 'file', label, required: true, accept, ...more }),
};
export const PERSONAL = {
  name: 'Personal information',
  fields: [
    text('firstname', 'firstname', 'First name'), text('lastname', 'lastname', 'Last name'), text('email', 'email', 'Email', { type: 'email', maxLength: 255 }),
    { key: 'phone', id: 'phone', type: 'phone', label: 'Phone', required: true, helper: 'The hiring team may use this number to contact you about this job.' },
    text('address', 'address', 'Address', { maxLength: undefined, helper: 'Include your city, region, and country, so that employers can easily manage your application.' }),
    ...['city', 'postcode', 'country'].map((id) => ({ key: id, id, type: 'trap' })), // hidden from people: a box for robots
  ],
};
export const RESUME_FIELD = field.file('resume', 'resume', 'Resume', '.pdf,.doc,.docx,.odt,.rtf,application/pdf,application/msword');
export const EDUCATION = { key: 'education', id: 'education', type: 'group', label: 'Education', fields: [['school', 'School', true], ['field_of_study', 'Field of study'], ['degree', 'Degree'], ['start_date', 'Start date', false, 'date'], ['end_date', 'End date', false, 'date']] };
export const EXPERIENCE = { key: 'experience', id: 'experience', type: 'group', label: 'Experience', fields: [['title', 'Title', true], ['company', 'Company'], ['industry', 'Industry'], ['summary', 'Summary', false, 'paragraph'], ['start_date', 'Start date', false, 'date'], ['end_date', 'End date', false, 'date'], ['current', 'I currently work here', false, 'boolean']] };

const SOURCE = String.raw`
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const uid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
const answers = {};

const Caption = ({ id, label, required }) => <span>{required && <span><strong>*</strong></span>}<span><span id={id + '_label'}><strong>{label}</strong></span>{!required && <span> (Optional)</span>}</span></span>;
const Box = ({ children }) => <div data-role="illustrated-input"><div>{children}</div></div>;
const Helper = ({ f }) => (f.helper ? <div><div><span id={f.id + '_helper'} data-ui="helper">{f.helper}</span></div></div> : null);

function Text({ f, value, set }) {
  const Tag = f.type === 'paragraph' ? 'textarea' : 'input';
  const mask = (v) => (f.type === 'number' ? v.replace(/\D/g, '').replace(/\B(?=(\d{3})+$)/g, ',') : v);
  return <div><label><Caption {...f} /><Box><Tag aria-required={!!f.required} id={f.id} data-ui={f.id} name={f.id} maxLength={f.maxLength} aria-labelledby={f.id + '_label'}
    aria-describedby={f.helper ? f.id + '_helper' : undefined} required={!!f.required} type={f.type === 'email' ? 'email' : 'text'} rows={f.type === 'paragraph' ? 5 : undefined} value={value ?? ''} onChange={(e) => set(mask(e.target.value))} /></Box></label><Helper f={f} /></div>;
}

const Trap = ({ f, value, set }) => <div className="trap"><label><Box><input id={f.id} aria-hidden="true" tabIndex={-1} name={f.id} type="text" value={value ?? ''} onChange={(e) => set(e.target.value)} /></Box></label></div>;

// ---- phone: intl-tel-input with the dial code shown apart ------------------------------------------------------------
const COUNTRIES = [['us', 'United States', '1'], ['gb', 'United Kingdom', '44'], ['ca', 'Canada', '1'], ['de', 'Germany', '49'], ['au', 'Australia', '61'], ['fr', 'France', '33'], ['in', 'India', '91'], ['pk', 'Pakistan', '92'], ['es', 'Spain', '34']];
const pretty = (iso, d) => (d.length > 10 ? d : ['us', 'ca'].includes(iso) ? [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join('-') : [d.slice(0, 2), d.slice(2)].filter(Boolean).join(' '));
function Phone({ f, set, visitor }) {
  const input = useRef(), iso = useRef(visitor.country);
  const [, redraw] = useState(0), [open, setOpen] = useState(false);
  const [, name, dial] = COUNTRIES.find((c) => c[0] === iso.current);
  const report = () => { const d = input.current.value.replace(/\D/g, ''); set(d ? '+' + COUNTRIES.find((c) => c[0] === iso.current)[2] + d : ''); redraw((n) => n + 1); };
  useEffect(() => {
    const el = input.current;
    const typed = () => { // the library listens on the element itself and formats while typing
      if (el.value.startsWith('+')) {
        const d = el.value.replace(/\D/g, ''), hit = COUNTRIES.find((c) => d.startsWith(c[2]));
        if (!hit) return;
        iso.current = hit[0]; el.value = pretty(hit[0], d.slice(hit[2].length));
      } else el.value = pretty(iso.current, el.value.replace(/\D/g, ''));
      report();
    };
    el.addEventListener('input', typed);
    return () => el.removeEventListener('input', typed);
  }, []);
  return <div data-ui="phone"><div><Caption {...f} /><Box><div className="iti iti--input-container iti--has-country-selector iti--show-flags">
    <div className="iti__country-container"><button type="button" className="iti__selected-country" aria-expanded={open} aria-label={'Change country for phone number, currently selected ' + name + ' (+' + dial + ')'} aria-haspopup="dialog" aria-controls="iti-0__country-selector" title={name} onClick={() => setOpen(!open)}>
      <div className="iti__selected-country-primary"><div className={'iti__flag iti__' + iso.current}></div><div className="iti__arrow" aria-hidden="true"></div></div><div className="iti__selected-dial-code">{'+' + dial}</div></button>
      <div id="iti-0__country-selector" className={'iti__country-selector' + (open ? '' : ' iti__hide')} role="dialog" aria-modal="true"><ul id="iti-0__country-listbox" role="listbox" aria-label="List of countries">
        {COUNTRIES.map(([c, n, d], i) => <li key={c} id={'iti-0__item-' + c} className="iti__country" tabIndex={-1} role="option" aria-selected={c === iso.current} data-country-code={c} onClick={() => { iso.current = c; setOpen(false); report(); input.current.focus(); }}><div className={'iti__flag iti__' + c}></div><span className="iti__country-name">{n + ' (+' + d + ')'}</span></li>)}
      </ul></div></div>
    <input ref={input} aria-required="true" aria-labelledby="phone_label" maxLength={255} required id="input_phone" aria-describedby="phone_helper" className="iti__tel-input" name="phone" type="tel" autoComplete="tel" inputMode="tel" />
  </div></Box></div><Helper f={f} /></div>;
}

// ---- yes/no and checkbox groups ----------------------------------------------------------------------------------------
function YesNo({ f, value, set }) {
  const [q] = useState(uid);
  return <div><div><Caption id={q} label={f.label} required={f.required} /><div><fieldset role="radiogroup" data-ui={f.id} aria-labelledby={q + '_label'}>
    {[['true', 'YES'], ['false', 'NO']].map(([v, shown]) => {
      const id = uid();
      return <div key={v} data-ui="option" id={'wrapper_' + id} role="radio" aria-checked={value === v} aria-required={!!f.required && !value} aria-labelledby={q + '_label radio_label_' + id} tabIndex={0}
        onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); e.currentTarget.querySelector('input').click(); } }}>
        <label><input type="radio" id={id} tabIndex={-1} aria-hidden="true" name={f.id} value={v} required={!!f.required && !value} checked={value === v} onChange={(e) => { e.preventDefault(); set(e.currentTarget.value); }} /><div><div><span id={'radio_label_' + id}>{shown}</span></div></div></label></div>;
    })}</fieldset></div></div></div>;
}
function Multiple({ f, value = [], set }) {
  const [q] = useState(uid);
  return <div><div><Caption id={q} label={f.label} required={f.required} /><div role="group" id={'input_' + q} data-ui={f.id} aria-labelledby={q + '_label'}>
    {f.options.map((o, i) => { const id = uid(), on = value.includes(o); return <label key={o} data-checked={on}><div role="checkbox" aria-checked={on} aria-required={!!f.required && !value.length} tabIndex={0} id={id} aria-labelledby={q + '_label checkbox_label_' + id}>
      <input type="checkbox" tabIndex={-1} aria-hidden="true" name={String(6676117 + i)} required={!!f.required && !value.length} checked={on} onChange={(e) => { e.preventDefault(); set(on ? value.filter((x) => x !== o) : [...value, o]); }} /></div><span id={'checkbox_label_' + id}>{o}</span></label>; })}
  </div></div></div>;
}

// ---- dropdown --------------------------------------------------------------------------------------------------------------
function Dropdown({ f, value, set }) {
  const [open, setOpen] = useState(false), wrap = useRef(), id = 'input_' + f.id, list = id + '_listbox';
  useEffect(() => { const out = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', out); return () => document.removeEventListener('mousedown', out); }, []);
  return <div ref={wrap}><div><Caption {...f} /><div data-ui={f.id} data-open={open} data-input-type="select" onClick={() => setOpen(true)}>
    <label><Box><input id={id + '_input'} role="combobox" readOnly aria-haspopup="listbox" aria-expanded={open} aria-owns={list} aria-controls={list} aria-autocomplete="list" autoComplete="off" aria-labelledby={f.id + '_label'} placeholder="Select an option…" type="text" value={value ?? ''} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } if (e.key === 'Escape') setOpen(false); }} /></Box></label>
    <input name={f.id} tabIndex={-1} aria-hidden="true" className="hidden-value" value={value ? String(66918 + f.options.indexOf(value)) : ''} onChange={() => {}} /></div></div>
    {open && <dialog open id={id + '_dialog'}><div><div><ul role="listbox" id={list} aria-labelledby={f.id + '_label'}>{f.options.map((o, i) => <li key={o} value={66918 + i} role="option" aria-selected={value === o} data-visible="true" data-depth-level="0" id={uid() + '_' + (66918 + i)} onClick={(e) => { e.preventDefault(); set(o); setOpen(false); }}>
      <div role="presentation" data-active="false"><div><span><span data-role="option-label">{o}</span></span></div></div></li>)}</ul></div></div></dialog>}</div>;
}

// ---- files: sent to a storage service at once --------------------------------------------------------------------------------
function File({ f, value, set }) {
  const [q] = useState(uid), [busy, setBusy] = useState(false), inp = 'input_files_input_' + q, desc = 'description_input_' + q;
  const send = async (file) => {
    if (!file) return;
    setBusy(true);
    const body = new FormData(); body.append('key', 'uploads/' + uid() + '/' + file.name); body.append('file', file);
    const res = await fetch('https://workable-application-form.s3.us-east-1.amazonaws.com/', { method: 'POST', body });
    setBusy(false); if (res.ok) set(file.name);
  };
  return <div data-ui={f.id}><div><div><Caption id={q} label={f.label} required={f.required} /><div data-role="dropzone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); send(e.dataTransfer.files[0]); }}>
    {value ? <div data-ui="file-preview"><span>{value}</span></div> : <div><label tabIndex={0} role="button" htmlFor={inp} id={desc} aria-describedby={q + '_label'}>Choose file</label> <span>{busy ? 'Uploading…' : 'or drag and drop here'}</span></div>}
    <input tabIndex={-1} id={inp} type="file" className="file" aria-labelledby={q + '_label ' + desc} accept={f.accept} required={!!f.required && !value} onChange={(e) => send(e.target.files[0])} /></div></div></div></div>;
}

// ---- education / experience ------------------------------------------------------------------------------------------------------
function MonthBox({ id, label, value, set, disabled }) {
  const [typed, setTyped] = useState(null), ref = useRef(), [picker, setPicker] = useState(false);
  const shown = typed ?? (value ? value.slice(5) + '/' + value.slice(0, 4) : '');
  const change = (e) => {
    const v = e.target.value.replace(/[^\d/]/g, '').slice(0, 7), m = /^(0?[1-9]|1[0-2])\/(\d{4})$/.exec(v);
    if (v !== e.target.value && v === shown) return; // letters never get in
    setTyped(m ? null : v); if (m) { set(m[2] + '-' + m[1].padStart(2, '0')); setTimeout(() => ref.current?.focus(), 280); } else if (!v) set('');
  };
  return <div><label><Caption id={id} label={label} /><div className="react-datepicker-wrapper"><div className="react-datepicker__input-container"><Box><input ref={ref} type="text" aria-readonly="false" inputMode="tel" id={id} name={id} aria-labelledby={id + '_label'} placeholder="MM/YYYY" disabled={disabled} value={shown}
    onFocus={() => setPicker(true)} onKeyDown={(e) => e.key === 'Escape' && setPicker(false)} onBlur={() => { setPicker(false); setTyped(null); }} onChange={change} /><span data-ui="calendar-icon"></span></Box></div></div></label>{picker && <div className="react-datepicker-popper"><div className="react-datepicker" role="dialog" aria-label="Choose Date">{(value || '2026').slice(0, 4)}</div></div>}</div>;
}
function Editor({ f, save, cancel }) {
  const [d, setD] = useState({}), put = (k) => (v) => setD((o) => ({ ...o, [k]: v }));
  return <div data-ui="editor">{f.fields.map(([id, label, required, type]) => (type === 'date' ? <MonthBox key={id} id={id} label={label} value={d[id]} set={put(id)} disabled={id === 'end_date' && !!d.current} />
    : type === 'boolean' ? <label key={id} data-checked={!!d[id]}><div aria-labelledby={'checkbox_label_' + id} role="checkbox" aria-checked={!!d[id]} aria-disabled="false" aria-required="false" tabIndex={0} id={id}><input tabIndex={-1} aria-hidden="true" type="checkbox" name={id} checked={!!d[id]} onChange={(e) => { e.preventDefault(); setD((o) => ({ ...o, [id]: !o[id], end_date: '' })); }} /></div><span id={'checkbox_label_' + id}>{label}</span></label>
      : <Text key={id} f={{ id, label, required, type: type ?? 'text', maxLength: type ? undefined : 255 }} value={d[id]} set={put(id)} />))}
    <div><button data-ui="save-section" type="button" onClick={() => { if (f.fields.every(([id, , req]) => !req || d[id])) save(d); }}>Update</button><button data-ui="cancel-section" type="button" onClick={cancel}>Cancel</button></div></div>;
}
function Group({ f, value = [], set }) {
  const [editing, setEditing] = useState(false);
  return <div data-ui={f.id}><div><p id={f.id + '_label'}>{f.label} <small>(Optional)</small></p><button data-ui="add-section" aria-label={'Add ' + f.label} type="button" disabled={editing} onClick={() => setEditing(true)}>+ Add</button></div>
    {(value.length > 0 || editing) && <ul>{value.map((d, i) => <li key={i}><div data-ui="group">{f.fields.filter(([id]) => d[id]).map(([id, label]) => <dl key={id}><dt>{label}</dt><dd data-ui={id}><span>{String(d[id])}</span></dd></dl>)}<a tabIndex={0} role="button" data-ui="remove-section" aria-label={'Delete ' + f.label} onClick={() => set(value.filter((x) => x !== d))}>Delete</a></div></li>)}
      {editing && <li><Editor f={f} save={(d) => { set([...value, d]); setEditing(false); }} cancel={() => setEditing(false)} /></li>}</ul>}</div>;
}

// ---- the page -------------------------------------------------------------------------------------------------------------------------
const KINDS = { phone: Phone, boolean: YesNo, multiple: Multiple, dropdown: Dropdown, file: File, group: Group, trap: Trap };
function App({ sections, visitor }) {
  const [state, setState] = useState({ address: visitor.address });
  Object.assign(answers, state);
  return <div lang="en"><header role="banner"><h1 data-ui="job-title">Senior Data Analyst</h1><p><span>Remote</span> <span>Analytics</span> <span>Full time</span></p></header>
    <main role="main"><form data-ui="application-form" onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}><span><span>*</span> <span>Required fields</span></span>
      {sections.map((s, i) => <section key={s.name}><div><h2 id={'section-' + i + '_section_name'}>{s.name}</h2><a tabIndex={0} role="button" aria-label={'Clear ' + s.name}><span>Clear</span></a></div>
        <div>{s.fields.map((f) => { const Kind = KINDS[f.type] ?? Text; return <Kind key={f.key} f={f} visitor={visitor} value={state[f.key]} set={(v) => setState((o) => ({ ...o, [f.key]: v }))} />; })}</div></section>)}
      <button type="submit" data-ui="apply-button">Submit application</button></form></main></div>;
}
window.__answers = () => {
  const out = { ...answers };
  for (const k of ['education', 'experience']) if (out[k]) out[k] = out[k].map((d) => [d.school ?? d.title, d.degree ?? d.company, d.field_of_study, d.start_date, d.current ? 'now' : d.end_date].filter(Boolean).join(', ')).join(' / ');
  return out;
};
const mount = (sections, visitor) => createRoot(document.getElementById('app')).render(<App sections={sections} visitor={visitor} />);
`;

const CSS = `<style>body{font:14px sans-serif;margin:0 auto;width:720px}section>div>div{margin:14px 0}input,textarea{width:320px}[role=radio],[role=checkbox]{position:relative;display:inline-block;border:1px solid #aaa;padding:6px 14px;margin-right:8px}
[role=radio] input,[role=checkbox] input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0}[aria-checked=true]{background:#d7efe9}.hidden-value,.trap{position:absolute;opacity:0;pointer-events:none;height:0;overflow:hidden}
.iti__hide{display:none}.iti__country-selector{position:absolute;background:#fff;border:1px solid #aaa;z-index:2}.react-datepicker-popper{position:absolute;z-index:3;background:#fff;border:1px solid #aaa}.file{position:absolute;opacity:0;width:1px;height:1px}ul{list-style:none;padding:0}dialog{position:absolute;z-index:2;margin:0}dl,dd,dt{display:inline;margin:0 6px}</style>`;

export const US = { country: 'us', address: 'Austin, Texas, United States' };
/** visitor = what the site guesses from the visitor's IP address. */
export const workablePage = (sections, visitor = US) => () => appPage(`${SOURCE}\nmount(${JSON.stringify(sections)}, ${JSON.stringify(visitor)});`, { title: 'Senior Data Analyst - Bright Harbor - Application', head: CSS, body: '<div id="app"></div>' });
export const UPLOADS = { 'https://workable-application-form.s3.us-east-1.amazonaws.com/': { status: 201, body: '', type: 'application/xml', delay: 300 } };

// ---- a person filling the page (real mouse and keyboard), for human() ---------------------------------------------------------------------
export const person = (page) => {
  const labelled = (rootSel, wanted) => page.waitForFunction((s, t) => [...document.querySelectorAll(s)].find((n) => n.textContent.trim() === t), {}, rootSel, wanted);
  const p = {
    async type(id, value) { await page.click(`#${id}`); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.type(value, { delay: 15 }); },
    async yesNo(id, yes) { await (await labelled(`[data-ui="${id}"] [role=radio]`, yes ? 'YES' : 'NO')).click(); },
    async tick(id, option) { await (await labelled(`[data-ui="${id}"] label`, option)).click(); },
    async choose(id, option) { await page.click(`#input_${id}_input`); await (await labelled(`#input_${id}_listbox [role=option]`, option)).click(); await page.waitForSelector(`#input_${id}_dialog`, { hidden: true }); },
    async attach(id) {
      const file = path.join(os.tmpdir(), 'hasanify-person', RESUME.fileName);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
      await (await page.$(`[data-ui="${id}"] input[type=file]`)).uploadFile(file);
      await page.waitForSelector(`[data-ui="${id}"] [data-ui="file-preview"]`);
    },
    async add(group, values) {
      await page.click(`[data-ui="${group}"] [data-ui="add-section"]`); await page.waitForSelector(`[data-ui="${group}"] [data-ui="editor"]`);
      for (const [k, v] of Object.entries(values)) if (v === true) await page.click(`[data-ui="${group}"] #${k}`); else { await p.type(k, v); if (/date/.test(k)) { await new Promise((r) => setTimeout(r, 350)); await page.keyboard.press('Escape'); } }
      await page.click(`[data-ui="${group}"] [data-ui="save-section"]`); await page.waitForSelector(`[data-ui="${group}"] [data-ui="editor"]`, { hidden: true });
    },
    async personal() { await p.type('firstname', 'Jordan'); await p.type('lastname', 'Testwell'); await p.type('email', 'jordan.testwell@example.com'); await p.type('input_phone', '+15125550143'); await p.type('address', 'Austin, Texas, United States'); },
  };
  return p;
};
