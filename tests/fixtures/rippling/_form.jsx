/**
 * Rippling's application form (ats.rippling.com/<company>/jobs/<id>/apply?step=application).
 *
 * The site answers automated visits with a bot check, so this page was rebuilt from publicly saved copies of real
 * forms (tags, ids, data-testid, ARIA) and from public write-ups of how the controls behave. Not known for certain
 * and chosen here: where the option lists are drawn (end of <body>) and that text typed into a search box is
 * dropped when nothing was picked.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

let counter = 7;
/** Ids are counted (field-8, field-12, …); names are random on every load and say nothing. */
const useField = () => { const ref = useRef(0); if (!ref.current) ref.current = counter += 4; const id = ref.current; return { id, name: `${((id * 7919) % 46656).toString(36)}Xq${(id * 104729).toString(36)}` }; };

const Tip = ({ id }) => <div data-testid="screen-reader-only" id={`form-field-tip-${id - 1}`} />;
/** Standard question: heading and star above the control, tied to it by aria-labelledby. */
const Labelled = ({ f, title, required, children, help }) => <div data-testid="field"><div><span aria-describedby={`field-tip-${f.id + 1}`} id={`field-${f.id}-label`}>{title}</span>{required && <span>*</span>}</div>
  <div>{children}<Tip id={f.id} />{help && <span id={`field-${f.id}-helptext`}>{help}</span>}</div></div>;
/** Employer's question: the words stand in a paragraph above the field, tied to nothing; the star is drawn by CSS on an empty div. */
const Asked = ({ q, f, children, after }) => <div><div><div><p>{q.title}{q.required !== false && <div className="star" />}</p></div>{q.description && <div><div>{q.description}</div></div>}</div>
  <div data-testid="field"><div>{children}<Tip id={f.id} /></div></div>{after}</div>;

const Text = ({ f, testid, title, labelled, value, set, required, maxLength, ...rest }) => <div data-testid={testid}><input data-input={testid} data-testid={`input-${testid}`} id={`field-${f.id}`} aria-required={required || undefined} autoComplete="off" maxLength={maxLength} placeholder={labelled ? title : undefined} aria-labelledby={labelled ? `field-${f.id}-label` : undefined} value={value ?? ''} name={f.name} onChange={(e) => set(e.target.value)} {...rest} /></div>;

/** The list of a dropdown or a search box. */
function Options({ anchor, options, pick, close }) {
  const list = useRef(null);
  useEffect(() => {
    const outside = (e) => { if (!list.current?.contains(e.target) && !anchor.contains(e.target)) close(); };
    const escape = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  const at = anchor.getBoundingClientRect();
  return createPortal(<ul role="listbox" ref={list} style={{ position: 'absolute', left: at.left + scrollX, top: at.bottom + scrollY, width: at.width, margin: 0, padding: 0, background: '#fff', border: '1px solid #999', listStyle: 'none', zIndex: 5 }}>
    {options.map((o) => <li key={o} role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}><div><p>{o}</p></div></li>)}</ul>, document.body);
}

/** Dropdown: not an input but a focusable div showing "Select". Employer's questions are only labelled "Select". */
function Dropdown({ f, testid, options, value, set, labelled, required }) {
  const [open, setOpen] = useState(false), box = useRef(null), empty = labelled ? 'Select...' : 'Select';
  return <div data-testid={testid}><div><div data-testid="select-controller"><div>
    <div ref={box} id={`field-${f.id}`} role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={labelled ? `field-${f.id}-label` : undefined} aria-label={empty} aria-required={!!required} aria-invalid="false" aria-disabled="false" tabIndex={0} onClick={() => setOpen(!open)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); } }}><p>{value ?? empty}</p></div></div>
    <div><span data-icon="CARET_DOWN" aria-hidden="true" /></div></div>
    {open && <Options anchor={box.current} options={options} pick={(o) => { set(o); setOpen(false); }} close={() => setOpen(false)} />}</div></div>;
}

/** Search box over a fixed list: pronouns, race, dial code. Every one of them says "Search" or "Select..." */
function SearchSelect({ f, testid, options, value, set, labelled = true, placeholder = 'Search', shown = (o) => o }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(null), box = useRef(null);
  const found = options.filter((o) => !text || o.toLowerCase().includes(text.toLowerCase()));
  return <div data-testid={testid} data-disabled="false"><div><div data-testid="select-controller"><div><div><div data-testid="select-search-input">
    <input ref={box} data-input="select-search-input" data-testid="input-select-search-input" data-lpignore="true" data-1p-ignore="true" data-form-type="other" id={`field-${f.id}`} aria-required="false" autoComplete="auto-complete-off" placeholder={placeholder} aria-label={placeholder} aria-labelledby={labelled ? `field-${f.id}-label` : undefined} role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={open} data-pebble-searchable-select="true" name={f.name}
      value={text ?? (value ? shown(value) : '')} onClick={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); }} onBlur={() => { setText(null); setOpen(false); }} /></div></div></div>
    <div><span data-icon="CARET_DOWN" aria-hidden="true" /></div></div>
    {open && <Options anchor={box.current} options={found} pick={(o) => { set(o); setText(null); setOpen(false); }} close={() => setOpen(false)} />}</div></div>;
}

/** Radios and checkboxes are drawn blocks. The native input inside is aria-hidden and clicking it changes nothing. */
function Blocks({ f, testid, kind, options, value, set, labels = {} }) {
  const chosen = [].concat(value ?? []);
  const press = (o) => set(kind === 'radio' ? o : chosen.includes(o) ? chosen.filter((c) => c !== o) : [...chosen, o]);
  return <div data-testid={testid} id={`field-${f.id}`} role={kind === 'radio' ? 'radiogroup' : 'group'}>
    {options.map((o, i) => <div key={o} data-testid={`${kind}-label-${testid}`} data-value={o} role={kind} tabIndex={kind === 'radio' && i ? -1 : 0} aria-labelledby={`label-${testid}-${f.id + 3 + i}`} aria-checked={chosen.includes(o)} onClick={() => press(o)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(o); } }}>
      <div><div data-indeterminate="false"><input data-testid={`${kind}-${testid}`} aria-hidden="true" tabIndex={-1} type={kind} value={o} name={testid} checked={chosen.includes(o)} readOnly onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} /></div></div>
      <div id={`label-${testid}-${f.id + 3 + i}`}><div><div><p>{labels[o] ?? o}</p></div></div></div></div>)}</div>;
}

/** Four steps from "Strong No" to "Strong Yes". */
const Scale = ({ f, testid, value, set }) => <div data-testid={testid} id={`input-${f.id}`} role="radiogroup">
  {['Strong No', 'No', 'Yes', 'Strong Yes'].map((o, i) => <div key={o} data-value={i + 1} data-testid={`${testid}-item-${i}`} role="radio" tabIndex={i ? -1 : 0} aria-label={o} aria-checked={value === o} onClick={() => set(o)}><span data-icon="STEP" aria-hidden="true" /><p>{o}</p></div>)}</div>;

/** MM / DD / YYYY in three boxes. */
function DateParts({ testid, set }) {
  const [parts, setParts] = useState({ month: '', day: '', year: '' });
  const change = (k) => (e) => { const next = { ...parts, [k]: e.target.value.replace(/\D/g, '') }; setParts(next); set(next.month && next.day && next.year.length === 4 ? `${next.year}-${next.month.padStart(2, '0')}-${next.day.padStart(2, '0')}` : null); };
  const part = (k, max, hint) => <div data-testid={k}><input data-input={k} data-testid={`input-${k}`} maxLength={max} placeholder={hint} role="spinbutton" autoComplete="off" value={parts[k]} onChange={change(k)} /></div>;
  return <div data-testid={testid}><div data-title="Date">{part('month', 2, 'MM')}<p>/</p>{part('day', 2, 'DD')}<p>/</p>{part('year', 4, 'YYYY')}</div></div>;
}

/** Places: suggestions follow each key; only a picked one sets the hidden place id. */
function Place({ f, value, set }) {
  const [found, setFound] = useState([]), box = useRef(null), last = useRef('');
  const type = async (text) => {
    last.current = text; set({ text, id: null });
    const list = text.trim() ? await fetch(`/places?q=${encodeURIComponent(text)}`).then((r) => r.json()) : [];
    if (last.current === text) setFound(list);
  };
  return <div data-testid="location"><div><div><span><span data-icon="SEARCH_OUTLINE" aria-hidden="true" /></span>
    <input ref={box} data-testid="input-undefined" data-lpignore="true" data-1p-ignore="true" data-form-type="other" id={`field-${f.id}`} aria-required="true" autoComplete="off" aria-label="textbox" aria-labelledby={`field-${f.id}-label`} aria-autocomplete="list" aria-haspopup="listbox" name={f.name} value={value?.text ?? ''} onChange={(e) => type(e.target.value)} /></div></div>
    {!!found.length && <Options anchor={box.current} options={found} pick={(o) => { last.current = o; set({ text: o, id: `place-${o}` }); setFound([]); }} close={() => setFound([])} />}</div>;
}

/** A file goes to the server as soon as it is chosen. */
function Upload({ f, testid, file, onFile }) {
  const input = useRef(null);
  return <><div data-testid="screen-reader-only" id={`file-input-${f.id + 2}`}>Total {file ? 1 : 0} file selected</div>
    <label data-testid={testid} type="DEFAULT" tabIndex={-1} aria-labelledby={`file-input-${f.id + 2} field-${f.id}-label`}><input ref={input} title="" accept=".doc,.docx,.pdf" data-testid={`input-${testid}`} type="File" onChange={(e) => e.target.files[0] && onFile(e.target.files[0])} />
      <button data-disabled="false" data-testid="test_button" type="button" onClick={() => input.current.click()}><span><span><div><span>Drop or select (.doc / .docx / .pdf)</span></div></span></span></button></label>
    {file && <><div data-testid="chip"><div role="button" tabIndex={0}>{file.name.length > 19 ? `${file.name.slice(0, 15)}...pdf` : file.name}</div></div><div data-testid="screen-reader-only" role="status" aria-live="polite">File {file.name} uploaded successfully</div></>}</>;
}

const PRONOUNS = ['She/her/hers', 'He/him/his', 'They/them/theirs', 'She/her/hers, they/them/theirs', 'He/him/his, they/them/theirs', 'Just use my name', 'Enter my pronouns'];
const DIAL = ['+1 CA - Canada', '+1 US - United States', '+33 FR - France', '+44 GB - United Kingdom', '+353 IE - Ireland'];
const phoneFormat = (v) => { const d = v.replace(/\D/g, '').slice(0, 10); return d.length > 6 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d; };

function Basic({ oid, title, required, form, put }) {
  const f = useField(), code = useField(), props = { f, title, required };
  const set = (v) => put({ [oid]: v });
  if (oid === 'phone_number') return <Labelled {...props}><div><div><div data-testid="field"><div><SearchSelect f={code} testid="phone_number-code" labelled={false} options={DIAL} value={form.dial} set={(v) => put({ dial: v })} shown={(o) => o.split(' - ')[0]} /><Tip id={code.id} /></div></div></div>
    <Text f={f} testid={oid} title={title} labelled required value={form[oid]} set={(v) => set(phoneFormat(v))} inputMode="tel" /></div></Labelled>;
  if (oid === 'pronouns') return <Labelled {...props} help="Add pronouns to your application so interviewers know how to refer to you."><SearchSelect f={f} testid="pronouns_strategy" options={PRONOUNS} value={form[oid]} set={set} /></Labelled>;
  if (oid === 'location') return <Labelled {...props}><Place f={f} value={form[oid]} set={set} /></Labelled>;
  if (oid === 'cover_letter') return <Labelled {...props}><Upload f={f} testid={oid} file={form[oid]} onFile={set} /></Labelled>;
  return <Labelled {...props}><Text f={f} testid={oid} title={title} labelled required={required} value={form[oid]} set={set} /></Labelled>;
}

function Question({ q, value, set }) {
  const f = useField(), testid = `customQuestions.6b0629abbdb399e4edbd9f95.${q.id}`, common = { f, testid, value, set };
  const clear = q.type === 'radio' && <div><div><button data-disabled="false" data-testid="Clear selection" type="button" onClick={() => set(null)}><span><span>Clear selection</span></span></button></div></div>;
  return <Asked q={q} f={f} after={clear}>
    {q.type === 'text' ? <Text {...common} maxLength={q.max} />
      : q.type === 'long' ? <div data-testid={testid}><textarea maxLength={10000} required={q.required !== false} id={`field-${f.id}`} aria-multiline="true" value={value ?? ''} onChange={(e) => set(e.target.value)} /><span>{(value ?? '').length}/10000</span></div>
        : q.type === 'dropdown' ? <Dropdown {...common} options={q.options} required={q.required !== false} />
          : q.type === 'scale' ? <Scale {...common} /> : q.type === 'date' ? <DateParts {...common} />
            : <Blocks {...common} kind={q.type === 'checks' ? 'checkbox' : 'radio'} options={q.options} />}</Asked>;
}

const EEO = [['gender', 'Gender', ['Male', 'Female', 'Non-binary', 'Choose not to disclose']],
  ['race', 'Please identify your race', ['American Indian or Alaskan Native', 'Asian', 'Black or African American', 'Middle Eastern or North African', 'White', 'Native Hawaiian or other Pacific Islander', 'Two or more races', 'Choose not to disclose']],
  ['hispanicOrLatino', 'Are you Hispanic/Latino?', ['Yes', 'No', 'Choose not to disclose']],
  ['veteranStatus', 'Veteran Status', ['I am not a protected veteran', 'I identify as one or more of the classifications of a protected veteran', 'Choose not to disclose']]];
function Eeo({ oid, title, options, value, set }) {
  const f = useField(), Control = oid === 'race' ? SearchSelect : Dropdown;
  return <Labelled f={f} title={title}><Control f={f} testid={`eeoc.${oid}`} labelled placeholder="Select..." options={options} value={value} set={set} /></Labelled>;
}

function Application({ basic, questions, survey, parse }) {
  const [form, setForm] = useState({ dial: '+1 US - United States' }), [answers, setAnswers] = useState({}), [notice, setNotice] = useState(false), [sent, setSent] = useState(false);
  const resume = useField(), sms = useField(), put = (part) => setForm((x) => ({ ...x, ...part })), answer = (key) => (v) => setAnswers((a) => ({ ...a, [key]: v }));
  window.__answers = () => ({ ...form, resume: form.resume?.name, cover_letter: form.cover_letter?.name ?? null, dial: form.dial.split(' - ')[0], location: form.location?.text ?? null, externalPlaceId: form.location?.id ?? null, aiOptOut: null, sms_opt_in: null, ...answers });
  const upload = async (file) => {
    put({ resume: file });
    if (!parse) return;
    const { location, ...found } = await fetch('/api/v1/board/acme/jobs/parse_resume', { method: 'POST', body: '{}' }).then((r) => r.json());
    await new Promise((r) => setTimeout(r, 300));
    put({ ...found, ...(location ? { location: { text: location, id: null } } : {}) });
    window.__parsed = true; setNotice(true); setTimeout(() => setNotice(false), 2500);
  };
  if (sent) return <p>Thank you for applying</p>;
  return <main id="main-content"><form onSubmit={(e) => { e.preventDefault(); setSent(true); }}><div><h1>Application: Senior Data Analyst</h1>
    <Labelled f={resume} title="Résumé" required help="The résumé will be parsed to fill in the application details"><Upload f={resume} testid="resume" file={form.resume} onFile={upload} /></Labelled>
    {basic.map((b) => <Basic key={b.oid} {...b} form={form} put={put} />)}
    <div data-testid="field"><div><div><div data-testid="externalPlaceId"><input data-input="externalPlaceId" data-testid="input-externalPlaceId" autoComplete="off" type="hidden" value={form.location?.id ?? ''} name="pJFpTK-WZg" /></div></div></div></div>
    {questions.map((q) => <Question key={q.key} q={q} value={answers[q.key]} set={answer(q.key)} />)}
    {survey && <div><div><p>U.S. Equal Opportunity Employment Information (Completion is voluntary)</p></div>{EEO.map(([oid, title, options]) => <Eeo key={oid} oid={oid} title={title} options={options} value={answers[oid]} set={answer(oid)} />)}</div>}
    <div><p>Check <strong>Yes</strong> or <strong>No</strong> to indicate your agreement to receive text message updates from Acme regarding your job application.</p><div data-testid="field"><div><Blocks f={sms} testid="sms_opt_in" kind="radio" options={['true', 'false']} labels={{ true: 'Yes - I consent to receiving text messages', false: 'No - I do not consent to receiving text messages' }} value={answers.sms_opt_in} set={answer('sms_opt_in')} /></div></div></div>
    <div data-testid="field"><div><div><div data-testid="aiOptOut"><input data-input="aiOptOut" data-testid="input-aiOptOut" autoComplete="off" type="hidden" value="" name="YNx_LwMIm8" /></div></div></div></div>
    <div data-testid="VStack"><div id="turnstile-container" /></div></div>
    <div data-testid="ButtonGroup"><button data-testid="Apply" type="submit"><span><span>Apply</span></span></button></div></form>
    {notice && <div role="status" style={{ position: 'fixed', top: 300, left: 0, right: 0, padding: 60, background: '#dfd', textAlign: 'center', zIndex: 20 }}>Résumé parsing was successful.</div>}</main>;
}

const style = document.createElement('style');
style.textContent = `body { font: 14px/20px Arial; margin: 0 0 400px } main { max-width: 560px; margin: auto } [data-testid=field] { margin: 6px 0 18px } [data-testid=screen-reader-only] { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0) } .star { display: inline } .star::after { content: "*" } p { margin: 4px 0 }
input:not([type]), textarea { width: 95%; padding: 6px } [role=spinbutton] { width: 60px !important } [data-title=Date] { display: flex } [role=combobox] { border: 1px solid #999; padding: 4px } [role=option] { padding: 4px; cursor: pointer } [role=radio], [role=checkbox] { display: flex; gap: 8px; cursor: pointer; padding: 2px } [role=radio] input, [role=checkbox] input { opacity: 0; width: 16px; height: 16px; margin: 0 } [aria-checked=true] { font-weight: bold } label input[type=File] { position: absolute; opacity: 0; width: 1px }`;
document.head.append(style);
