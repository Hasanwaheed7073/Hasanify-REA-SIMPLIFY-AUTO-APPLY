/**
 * Cornerstone OnDemand's application "player" (React).
 * The markup of the contact, resume and entry parts is that of two real public pages
 * (one of them asks all of it on its first step: kind "all"). The other steps are drawn the
 * way the site's own public script draws them (classes, ids, aria attributes, reactions):
 *  - text boxes of the contact steps have no id: their label's "for" points nowhere;
 *  - a date is read when its box loses focus; text the site can't read is wiped
 *    ("03/2021" where it wants a full date); Enter, arrows or the icon open the calendar;
 *  - the phone box shows "+1" from the start and never lets go of it;
 *  - an uploaded resume is read by the site for a few seconds (under a spinner), and
 *    whatever it finds or doesn't find replaces the contact details and the sections;
 *  - an equal-opportunity list has the same id as the text above it.
 */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const ASTERISK = '<a style="color: #B74743;">*</a>';
const Star = () => <span className="p-t-error50">*</span>;
const Panel = ({ cls = '', children }) => <div className={`p-panel ${cls}`}><div>{children}</div></div>;
const Grid = ({ children }) => <div className="p-gridlayout gutter-horizontal-md-device-none gutter-vertical-sm-device-none">{children}</div>;
const Col = ({ sm = 12, children }) => <div className={`p-gridcol col-12-device-none col-${sm}-device-sm`}>{children}</div>;
const Title = ({ text }) => <Panel cls="p-p-b-sm"><h2 className="p-sectionheader p-f-sz-3x p-t-default" title={text}>{text}</h2></Panel>;
const Html = ({ id = '', html }) => <div id={id} className="p-htmlviewer" dangerouslySetInnerHTML={{ __html: html }} />;
const Wrapped = ({ children }) => <div className="p-viewSF-textboxstatewrapper">{children}</div>;

function TextBox({ id, label = '', value, set, withId, required, type = 'Text', max, area, ariaLabel, labelledBy, autoComplete = '' }) {
  const props = { id: withId ? id : undefined, className: `p-textbox-input p-bc-grey40 p-bg-hv-white p-bc-f-blue50 row-${area ? 3 : 1}`, required, 'aria-disabled': false, 'aria-invalid': false, 'aria-label': ariaLabel, 'aria-labelledby': labelledBy, 'aria-required': !!required, maxLength: max, value: value ?? '', onChange: (e) => set(e.target.value) };
  return <div className={`p-textbox form-row${required ? ' is-required' : ''}`} data-tag={id}><div><label htmlFor={id} className="with-label p-t-grey40 p-m-v-sm">{label}{required && <Star />}</label>
    <div>{area ? <textarea {...props} rows={3} /> : <div className="with-icons"><input {...props} type={type} autoComplete={autoComplete} /></div>}</div></div></div>;
}

function List({ id, label, items, value, set, required, labelledBy }) {
  return <div className={`p-dropdownlist form-row width-block${required ? ' is-required' : ''}`}>{label && <label htmlFor={id}>{label}{required && <Star />}</label>}<div className="p-dropdown-list-wrapper">
    <select id={id} aria-labelledby={label ? undefined : labelledBy} required={required} data-tag={id} value={value ?? items[0][0]} onChange={(e) => set(e.target.value)} className="default p-bc-f-blue50 p-bg-hv-white p-bc-grey40">{items.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><span className="p-icon-down-triangle" aria-hidden /></div></div>;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n) => String(n).padStart(2, '0');
/** What the site makes of typed text: month/year where only those are asked, else a full date. */
function read(text, monthOnly) {
  const s = text.trim(), n = monthOnly && s.match(/^(\d{1,2})\/(\d{4})$/), f = !monthOnly && (s.match(/^(\d{1,2})\/(\d{1,2})\/(\d+)$/) ?? s.match(/^([A-Z][a-z]+)\s+(\d{1,2}),\s+(\d+)$/));
  const [m, d, y] = n ? [n[1], 1, n[2]] : f ? [Number(f[1]) || MONTHS.findIndex((x) => x === f[1] || x.slice(0, 3) === f[1]) + 1, f[2], f[3] < 100 ? 2000 + +f[3] : f[3]] : [];
  return m >= 1 && m <= 12 && d <= 31 ? `${y}-${two(m)}-${two(d)}` : null;
}
const write = (iso, monthOnly) => { const [y, m, d] = iso.split('-'); return monthOnly ? `${m}/${y}` : `${+m}/${+d}/${y}`; };

function DateBox({ id, label = '', value, set, monthOnly, required, labelledBy }) {
  const shown = value ? write(value, monthOnly) : '';
  const [text, setText] = useState(shown), [open, setOpen] = useState(false), [at, setAt] = useState({ y: 2026, m: 12 });
  useEffect(() => setText(shown), [shown]);
  const commit = () => { const iso = read(text, monthOnly); if (!iso) setText(''); set(iso ?? ''); };
  const choose = (iso) => { setOpen(false); setText(write(iso, monthOnly)); set(iso); };
  const turn = (by) => setAt(({ y, m }) => ({ y: y + Math.floor((m - 1 + by) / 12), m: ((m - 1 + by + 1200) % 12) + 1 }));
  return <div className={`p-textbox form-row${required ? ' is-required' : ''}`} data-tag={id}><label htmlFor={id} className="p-t-grey40">{label}{required && <Star />}</label><div className="p-input-wrapper">
    <input className="p-input p-bc-grey40 p-bg-hv-grey80 p-bc-f-blue50 p-ph-grey50 row-1" id={id} type="text" aria-labelledby={labelledBy} required={required} value={text} onKeyDown={(e) => { if ([13, 38, 40].includes(e.keyCode)) setOpen(true); }} onChange={(e) => setText(e.target.value)} onBlur={() => { if (!open) commit(); }} />
    <span className="p-calendar p-icon-calendar" onClick={() => setOpen(true)} />
    {open && <div className="p-calendar-panel p-bc-grey40 p-br-md p-bw-xs p-bs-solid"><div className="DayPicker" role="application"><button type="button" className="DayPicker-NavButton DayPicker-NavButton--prev" aria-label="Previous Month" onClick={() => turn(-1)} /><button type="button" className="DayPicker-NavButton DayPicker-NavButton--next" aria-label="Next Month" onClick={() => turn(1)} /><div className="DayPicker-Caption">{MONTHS[at.m - 1]} {at.y}</div>
      <div className="DayPicker-Body" role="rowgroup">{Array.from({ length: new Date(at.y, at.m, 0).getDate() }, (_, i) => <div key={i} className="DayPicker-Day" role="gridcell" tabIndex={-1} onClick={() => choose(`${at.y}-${two(at.m)}-${two(monthOnly ? 1 : i + 1)}`)}>{i + 1}</div>)}</div></div></div>}
  </div></div>;
}

const CALLING = [['AF', 'Afghanistan', 93], ['AU', 'Australia', 61], ['CA', 'Canada', 1], ['IN', 'India', 91], ['GB', 'United Kingdom', 44], ['US', 'United States', 1]];
/** react-phone-number-input, set to keep the calling code in the box. */
function Phone({ id, label, value, set }) {
  const [country, setCountry] = useState('US'), [digits, setDigits] = useState(value || '+1');
  const codeOf = (c) => `+${CALLING.find(([k]) => k === c)?.[2] ?? 1}`, code = codeOf(country);
  const take = (raw, cc = code) => { let d = raw.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, ''); if (!d.startsWith(cc)) d = d && d[0] !== '+' ? cc + d : cc; setDigits(d); set(d.length > cc.length ? d : ''); };
  useEffect(() => { if (value ? value !== digits : digits !== code) setDigits(value || code); }, [value]);
  const [, a, b, c] = digits.slice(code.length).match(/^(\d{0,3})(\d{0,3})(.*)$/);
  return <div data-tag={id} className="p-textbox form-row is-required"><div><div><label htmlFor={id} className="with-label p-t-grey40 p-m-v-sm">{label}</label><Star /></div><div>
    <div className="PhoneInput phone-number-input "><div className="PhoneInputCountry"><select className="PhoneInputCountrySelect country-select" aria-label="Country selector" value={country} onChange={(e) => { const next = e.target.value; setCountry(next); take(codeOf(next) + digits.slice(code.length), codeOf(next)); }}><option value="ZZ">International</option>{CALLING.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select><div className="PhoneInputCountryIcon" /><div className="PhoneInputCountrySelectArrow" /></div>
      <input type="tel" id={id} autoComplete="tel" className="PhoneInputInput p-textbox-input p-bc-grey40 p-bg-hv-white p-bc-f-blue50 row-1" aria-label="Phone number input box" value={[code, a, b, c].filter(Boolean).join(' ')} onChange={(e) => take(e.target.value)} /></div></div></div></div>;
}

const Check = ({ id, label, value, set }) => <div data-tag={id}><div><label htmlFor={id} className="p-checkbox enabled"><span className="checkbox-label">{label}</span><input type="checkbox" id={id} aria-checked={!!value} readOnly checked={!!value} onClick={() => set(value ? '' : 'yes')} /><div className="checkbox-indicator p-bg-grey80 p-bc-grey40 p-bg-hv-grey70" aria-hidden="true" /></label></div></div>;

function Radios({ labelledBy, items, value, set }) {
  const id = useRef(`radio_${Math.random().toString(16).slice(2)}`).current;
  return <div><div id={id} aria-labelledby={labelledBy} className="p-radio-group desktop" role="radiogroup" aria-required="true">
    {items.map(([v, t]) => <label key={v} className={`p-radio-item p-bg-hv-child-af-primary50 p-rb-align-middle${value === v ? ' checked' : ''}`} htmlFor={`${id}_${v}`}><input type="radio" id={`${id}_${v}`} name={id} value={v} checked={value === v} onChange={() => set(v)} /><span className="p-bg-af-primary50" />{t}</label>)}</div></div>;
}

/** One entry's field, by the kind the employer chose for it. */
function ResumeField({ f, tag, entry, change }) {
  const own = { id: tag, label: f.title, value: entry[f.key], set: (v) => change(f.key, v), required: f.required };
  if (f.type === 'dateRange') return <Col sm={6}><div className="p-field-date-range"><Grid><Col sm={5}><DateBox {...own} id={`${tag}_1`} label="Start Date" value={entry[`${f.key}Start`]} set={(v) => change(`${f.key}Start`, v)} labelledBy={tag} monthOnly={f.monthOnly} /></Col><Col sm={2}><div className="date-divider">-</div></Col><Col sm={5}><DateBox {...own} id={`${tag}_2`} label="End Date" value={entry[`${f.key}End`]} set={(v) => change(`${f.key}End`, v)} labelledBy={tag} monthOnly={f.monthOnly} /></Col></Grid></div></Col>;
  if (f.type === 'date') return <Col sm={3}><DateBox {...own} monthOnly={f.monthOnly} /></Col>;
  if (f.type === 'checkbox') return <Col><Check {...own} /></Col>;
  if (f.type === 'list') return <Col sm={6}><List {...own} items={[['', 'Please Select'], ...f.options.map((t, i) => [String(i + 1), t])]} /></Col>;
  return <Col sm={f.type === 'area' ? 12 : 6}><TextBox {...own} withId max={f.type === 'area' ? 3500 : 100} area={f.type === 'area'} /></Col>;
}

function Section({ s, n, entries, setEntries }) {
  const change = (i) => (key, v) => setEntries(entries.map((e, k) => (k === i ? { ...e, [key]: v } : e)));
  return <Panel cls="p-p-v-md"><Title text={s.title} /><div><div>{entries.map((entry, i) => <div key={i}><Grid>{s.fields.map((f, k) => <ResumeField key={f.key} f={f} tag={`$resume-field_${n}_${i}_${k}`} entry={entry} change={change(i)} />)}</Grid>
    {(i > 0 || s.closed) && <Panel cls="p-p-t-md"><a className="p-link" role="button" onClick={() => setEntries(entries.filter((_, k) => k !== i))}><span className="p-text p-f-sz-md p-t-error50">{s.remove}</span></a></Panel>}<div className="p-divider p-bc-grey50" /></div>)}</div>
    <div><a className="p-link p-link-def" role="button" onClick={() => setEntries([...entries, {}])}>{s.add}</a></div></div></Panel>;
}

const DETAILS = [['addressLine1', 'Address Line 1', 110], ['addressLine2', 'Address Line 2', 55], ['city', 'City', 35], ['state', 'State', 30], ['country', 'Country'], ['zipCode', 'Zip Code', 20], ['phone', 'Phone']];
function Resume({ cfg, site }) {
  const { data, patch, setBusy } = site, d = data.details;
  const set = (key) => (v) => patch('details', (now) => ({ ...now, [key]: v }));
  const upload = async (files) => {
    const post = (path) => fetch(path, { method: 'POST' }).then((r) => r.json());
    setBusy('Parsing resume');
    await post('/uploader/Upload.ashx');
    const found = await post('/Services/API/ATS/Resume/ParseResumeDocument');
    patch('resume', () => files[0].name);
    if (found.contactDetails) { patch('details', () => found.contactDetails); patch('sections', (now) => ({ ...now, ...found.sections })); }
    setBusy('');
  };
  return <div className="p-view-applicationworkflowresumeaction"><Title text={cfg.title ?? 'Resume'} /><Grid><Col>
    {data.resume ? <span className="p-text">{data.resume}</span> : <div className="p-viewSF-uploadviewer"><div data-tag="resumeFileUpload"><label className="p-file-upload" htmlFor="resumeFileUpload"><input type="file" name="resumeFileUpload" id="resumeFileUpload" className="p-file-upload-input hidden" aria-hidden="true" tabIndex={-1} accept=".docx, .doc, .pdf, .rtf, .txt" onChange={(e) => upload([...e.target.files])} /><span className="p-button basic grey" role="button" tabIndex={0}><span className="p-button-text">Upload from Device</span></span></label></div></div>}</Col>
    {cfg.details !== false && <Col><div className="p-viewSL-applicationcontactdetails"><Title text="Contact Details" /><fieldset><legend>Contact Details</legend><Grid>
      {DETAILS.map(([key, title, max]) => <Col key={key} sm={key === 'zipCode' ? 3 : 6}>{key === 'country' ? <List id="contactDetails_country" label={title} items={cfg.countries} value={d.country} set={set('country')} /> : key === 'phone' ? (cfg.plainPhone ? <TextBox id="contactDetails_phone" required label={title} value={d.phone} set={set('phone')} max={30} /> : <Phone id="contactDetails_phone" label={title} value={d.phone} set={set('phone')} />) : <Wrapped><TextBox id={`contactDetails_${key}`} label={title} ariaLabel={title} value={d[key]} set={set(key)} max={max} /></Wrapped>}</Col>)}
      <Col sm={6}><Check id="contactDetails_isUserOptedInTextMessages" label={cfg.optIn ?? 'Send me text messages about this application'} value={d.optIn} set={set('optIn')} /></Col></Grid></fieldset></div></Col>}
    <Col><div className="p-viewSL-applicationrenderersection">{(cfg.sections ?? []).map((s, n) => <Section key={s.key} s={s} n={n} entries={data.sections[s.key] ?? (s.closed ? [] : [{}])} setEntries={(v) => patch('sections', (now) => ({ ...now, [s.key]: v }))} />)}</div></Col>
    {cfg.coverLetter && <Col><div className="p-view-applicationworkflowcoverletter"><Title text="Cover Letter" /><label className="p-file-upload" htmlFor="cover_letter_file_upload"><input name="cover_letter_file_upload" id="cover_letter_file_upload" className="p-file-upload-input hidden" type="file" accept=".docx, .doc, .pdf, .txt" aria-hidden="true" tabIndex={-1} onChange={(e) => patch('letter', () => e.target.files[0]?.name ?? '')} /><span className="p-button basic grey" role="button" tabIndex={0}><span className="p-button-text">Upload Cover Letter</span></span></label>
      <span className="p-text">or</span><button className="p-button basic grey" type="button"><span className="p-button-text">Type it manually</span></button></div></Col>}</Grid></div>;
}

function Question({ q, value, set }) {
  const html = q.text + (q.required === false ? '' : ASTERISK), small = (control) => <Grid><Col sm={6}>{control}</Col></Grid>;
  if (q.type === 'one') return <div className="p-viewSF-psqmultichoicesingleanswer"><Html id={q.id} html={html} /><Radios labelledBy={q.id} items={q.options} value={value} set={set} /></div>;
  if (q.type === 'many') return <div className="psqmultichoicemultianswer"><Html id={`question${q.id}`} html={html} /><fieldset aria-labelledby={q.id}>{q.options.map(([v, t]) => <Panel key={v} cls="p-p-t-sm"><Check id={`option${v}`} label={t} value={value?.includes(v)} set={(on) => set(on ? [...(value ?? []), v] : value.filter((x) => x !== v))} /></Panel>)}</fieldset></div>;
  if (q.type === 'date') return <div className="p-viewSF-psqdate"><Html html={html} />{small(<DateBox id={`date_${q.id}`} value={value} set={set} />)}</div>;
  if (q.type === 'essay') return <div className="p-viewSF-psqfreeformessay"><Html id={q.id} html={html} /><Wrapped><TextBox area id={q.id} labelledBy={q.id} max={23000} value={value} set={set} /></Wrapped></div>;
  return <div className="p-viewSF-psqshorttext"><Html html={html} />{small(<Wrapped><TextBox id={q.id} ariaLabel={html} max={400} value={value} set={set} /></Wrapped>)}</div>;
}

function Equal({ q, value, set, labels }) {
  const tag = `EEOQuestion-${q.id}`, label = q.html ? (labels ? q.label : 'Please select a response') : q.label;
  return <div className="p-view-applicationworkfloweeoquestion">{q.html && <Panel cls="p-p-b-sm"><div className="p-expandable-fade isMinimized" aria-expanded="false"><div className="content" tabIndex={-1} aria-hidden="true" style={{ height: 60, overflow: 'hidden' }}><div className="expanded-content" tabIndex={-1}><Html html={q.html} /></div></div></div></Panel>}
    <Panel cls="p-p-b-sm">{labels ? <label id={tag} htmlFor={tag} className="p-text p-f-sz-md p-t-default p-f-w-n">{label}</label> : <span id={tag} className="p-text p-f-sz-md p-t-default p-f-w-n">{label}</span>}</Panel>
    <Grid><Col sm={6}><Panel><List id={tag} labelledBy={tag} items={[['0', 'Please Select'], ...q.options]} value={value} set={set} /></Panel></Col></Grid></div>;
}

function Player({ cfg }) {
  const [step, setStep] = useState(0), [busy, setBusy] = useState(''), [data, setData] = useState({ contact: {}, details: cfg.known ?? {}, sections: {}, answers: {}, resume: '', letter: '' });
  const latest = useRef(); latest.current = data;
  const patch = (part, f) => setData((now) => ({ ...now, [part]: f(now[part]) }));
  const here = cfg.steps[step], last = step === cfg.steps.length - 1, answer = (id) => (v) => patch('answers', (now) => ({ ...now, [id]: v }));
  window.__answers = () => {
    const { contact, details, sections, answers, resume, letter } = latest.current, out = { ...contact, ...details, resume, letter, step: step + 1 };
    for (const [key, entries] of Object.entries(sections)) entries.forEach((e, i) => { for (const [k, v] of Object.entries(e)) out[`${key}${i + 1}.${k}`] = v; });
    for (const s of cfg.steps) for (const q of s.questions ?? []) if (answers[q.id]?.length) out[q.key] = [answers[q.id]].flat().map((v) => q.options?.find(([k]) => k === v)?.[1] ?? v);
    return out;
  };
  const next = () => { if (last) { window.__submitted = (window.__submitted ?? 0) + 1; return; } setBusy(' '); setTimeout(() => { setBusy(''); setStep(step + 1); location.hash = `#${step + 2}`; }, 500); };
  const contact = (key) => ({ value: data.contact[key], set: (v) => patch('contact', (now) => ({ ...now, [key]: v })), id: `actionItem.${key}.idTag`, labelledBy: `actionItem.${key}.idTag-error`, ariaLabel: '', required: true });
  return <div className="p-page-application"><div><div role="alert">{busy}</div>{busy && <div className="p-loading" data-tag="Loading_spinner_tag" aria-hidden="true"><div className="background" /><div className="content"><div className="text">{busy}</div></div></div>}</div>
    <div className="p-view-pagetemplate"><div className="p-panel p-bg-grey80"><div><div className="p-view-applicationworkflowtemplate"><Grid><Col>
      <Panel cls="p-p-t-xl p-p-b-lg"><Grid><Col><h1 className="p-sectionheader p-f-sz-4x p-t-primary50" title={cfg.job}>{cfg.job}</h1></Col><Col><div className="p-viewSF-applicationworkflowstepprogress"><span className="p-text p-f-sz-lg p-t-muted  p-f-w-n">Step {step + 1} of {cfg.steps.length}</span></div></Col></Grid></Panel>
      <Panel cls="p-bg-white p-p-xl p-bw-xs p-bc-grey40 p-bs-solid rounded-all"><Panel cls="p-p-xl"><Grid><Col><div key={step}>
        {['contact', 'all'].includes(here.kind) && <div className="p-view-applicationcontactinfo"><Title text="Contact Information" /><fieldset><legend>Contact Information</legend><Grid><Col sm={6}><Wrapped><TextBox {...contact('firstName')} label="First Name" max={200} /></Wrapped></Col><Col sm={6}><Wrapped><TextBox {...contact('lastName')} label="Last Name" max={200} /></Wrapped></Col><Col sm={6}><Wrapped><TextBox {...contact('email')} label="Email" type="Email" autoComplete="email" max={120} /></Wrapped></Col></Grid></fieldset></div>}
        {['resume', 'all'].includes(here.kind) && <Resume cfg={here} site={{ data, patch, setBusy }} />}
        {here.kind === 'questions' && <div className="p-viewSF-applicationworkflowpsqaction"><Title text={here.title} /><Panel cls="p-p-v-md">{here.questions.map((q) => <Panel key={q.id} cls="p-p-v-md"><Question q={q} value={data.answers[q.id]} set={answer(q.id)} /></Panel>)}</Panel></div>}
        {here.kind === 'equal' && <div className="p-view-applicationworkfloweeoquestionaction"><Title text={here.title} /><Grid>{here.questions.map((q) => <Col key={q.id}><Equal q={q} labels={here.labels} value={data.answers[q.id]} set={answer(q.id)} /></Col>)}</Grid></div>}
      </div></Col></Grid></Panel></Panel></Col>
      <Col><div className="p-view-applicationworkflowisolationbar"><Panel cls="p-bg-grey20 p-p-h-md p-p-v-sm rounded-all"><a className="p-link p-link-def" role="button"><span className="p-text">Cancel</span></a> <a className="p-link p-link-def" aria-label="Save application to continue later" role="button"><span className="p-text">Save</span></a>
        <button className="p-button basic primary width-auto" title="" type="button" aria-label={last ? undefined : 'Go to next step'} onClick={next}><span className="p-button-text">{last ? 'Submit' : 'Next'}</span></button></Panel></div></Col></Grid></div></div></div></div></div>;
}
export const mount = (cfg) => createRoot(document.getElementById('cs-root')).render(<Player cfg={cfg} />);
