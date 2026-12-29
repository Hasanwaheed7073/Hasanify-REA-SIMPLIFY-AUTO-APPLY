/**
 * Phenom's apply wizard (react-jsonschema-form with Phenom's own controls).
 * Step 1's markup is that of a real page. How the controls react is from public
 * notes by open-source tools that drove the live wizard:
 *  - a list shows its old value again at once and takes the new one a moment later;
 *  - dates only come from the calendar, typed text is put back at once;
 *  - a country is taken 0.3 s after it was chosen, then its states (or its address
 *    fields) are fetched; where fields follow the country, two other answers within
 *    that time drop it: the list keeps showing the country, the form lacks it;
 *  - Next posts the step and only then shows the next one.
 */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n) => String(n).padStart(2, '0');
const post = async (body) => (await fetch('/applySubmit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
const Star = () => <span className="required" aria-hidden="true">*</span>;

function List({ f, value, options, set, late = 120 }) {
  return <select id={f.id} className="form-control" required={f.required} autoComplete={f.autocomplete} aria-labelledby={`${f.id}-label`} value={value} onChange={(e) => { const v = e.target.value; setTimeout(() => set(v), late); }}>
    <option value="">{f.placeholder ?? 'Select an option'}</option>
    {options ? options.map(([v, t]) => <option key={v} value={v}> {t} </option>) : <option> </option>}
  </select>;
}

/** react-datepicker: a month calendar (years in a list), or a day calendar (months and years in lists). */
function Calendar({ f, value, set }) {
  const [open, setOpen] = useState(false), [year, setYear] = useState(2026), [month, setMonth] = useState(11);
  const box = useRef();
  useEffect(() => { const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); }; document.addEventListener('mousedown', out); return () => document.removeEventListener('mousedown', out); }, []);
  const choose = (v) => { set(v); setOpen(false); };
  const years = Array.from({ length: f.day ? 8 : 40 }, (_, i) => (f.day ? 2024 + i : 2026 - i));
  const Years = ({ cls }) => <select className={cls} value={year} onChange={(e) => setYear(+e.target.value)}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>;
  return <div ref={box}><div className="react-datepicker-wrapper"><div className="react-datepicker__input-container">
    <input type="text" id={f.id} className="form-control" placeholder={f.day ? 'MM/DD/YYYY' : 'MM/YYYY'} autoComplete="off" aria-label={f.label || undefined} aria-required={!!f.required} value={value} onChange={() => {}} onClick={() => setOpen(true)} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Tab') setOpen(false); }} /></div></div>
    {open && <div className="react-datepicker-popper"><div className="react-datepicker" role="dialog" aria-label="Choose Date">
      <div className="react-datepicker__header">{f.day ? <><select className="react-datepicker__month-select" value={month} onChange={(e) => setMonth(+e.target.value)}>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select><Years cls="react-datepicker__year-select" /></> : <Years cls="range-select" />}</div>
      {f.day ? <div className="react-datepicker__month">{Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => <div key={i} role="option" tabIndex={-1} className={`react-datepicker__day react-datepicker__day--0${two(i + 1)}`} onClick={() => choose(`${two(month + 1)}/${two(i + 1)}/${year}`)}>{i + 1}</div>)}</div>
        : <div className="react-datepicker__month react-datepicker__monthPicker">{MONTHS.map((m, i) => <div key={m} role="option" tabIndex={-1} className={`react-datepicker__month-text react-datepicker__month-${i}`} onClick={() => choose(`${two(i + 1)}/${year}`)}>{m.slice(0, 3)}</div>)}</div>}
    </div></div>}
  </div>;
}

function Field({ f, site }) {
  const { values, set, lists } = site, value = values[f.id] ?? '';
  const label = <label className="control-label" htmlFor={f.id} id={`${f.id}-label`} aria-label={f.kind === 'select' ? f.label : undefined}>{f.label}{f.required && <Star />}</label>;
  if (f.kind === 'heading') return <div className="form-group field field-string foo"><div className="markdown"><h3>{f.label}</h3></div></div>;
  if (f.kind === 'agree') return <div className="form-group field field-string"><div className="checkbox "><label><input type="checkbox" aria-labelledby={`${f.id}-label`} id={f.id} required={f.required} className="checkbox-control" aria-required={!!f.required} checked={value === 'yes'} onChange={(e) => set(f.id, e.target.checked ? 'yes' : '')} /><span className="checkmark">{f.required ? '*' : ''}</span><span id={`${f.id}-label`}>{f.label}</span></label></div></div>;
  let control;
  if (f.kind === 'select') control = <List f={f} value={value} options={f.follows ? lists[f.id] : f.options.map((o) => (Array.isArray(o) ? o : [o, o]))} set={(v) => set(f.id, v)} />;
  else if (f.kind === 'country') control = <List f={f} value={site.country} options={f.options} set={site.chooseCountry} />;
  else if (f.kind === 'date') control = <Calendar f={f} value={value} set={(v) => set(f.id, v)} />;
  else control = <input aria-label={f.label} className="form-control" required={f.required} autoComplete={f.autocomplete ?? 'off'} name={f.name} id={f.id} type="text" maxLength={f.max} aria-required={!!f.required} aria-invalid="false" value={value} onChange={(e) => set(f.id, e.target.value)} />;
  return <div className="form-group field field-string">{label}{control}</div>;
}

const Grid = ({ fields, site }) => <div className="row no-gutter form-fields">{fields.map((f) => <div key={f.id} className={` col-md-${f.md ?? 6}`}>{f.kind === 'array' ? <Rows f={f} site={site} /> : f.kind === 'range' ? <Range f={f} site={site} /> : <Field f={f} site={site} />}</div>)}</div>;

function Range({ f, site }) {
  return <div className="form-group field field-object fromTo"><div className="row">
    <div className="col-md-6"><Field f={{ id: `${f.id}.startDate`, label: 'Start Date', kind: 'date', required: f.required }} site={site} /></div><div className="col-md-6"><Field f={{ id: `${f.id}.endDate`, label: 'End Date', kind: 'date' }} site={site} /></div></div></div>;
}

/** A repeated block: experienceData[0].companyName, experienceData[1].companyName … */
function Rows({ f, site }) {
  const [n, setN] = useState(1);
  return <div className="form-group field field-array custom-object"><fieldset className="field field-array field-array-of-object custom-object" id={f.id}><div className="row array-item-list">
    {Array.from({ length: n }, (_, i) => <div key={i} className="array-item"><div className="form-group field field-object"><fieldset id={`${f.id}[${i}]`}><Grid site={site} fields={f.items.map((x) => ({ ...x, id: `${f.id}[${i}].${x.id}` }))} /></fieldset></div>
      {n > 1 && <button type="button" className="btn array-button-remove" aria-label={`Remove ${f.item}`} onClick={() => setN(n - 1)}>Remove {f.item}</button>}</div>)}</div>
    <button type="button" className="btn array-button-add" onClick={() => setN(n + 1)}>Add {f.item}</button></fieldset></div>;
}

function Wizard({ cfg }) {
  const [step, setStep] = useState(cfg.start ?? 0), [values, setValues] = useState(cfg.values ?? {}), [lists, setLists] = useState({}), [country, setCountry] = useState(''), [errors, setErrors] = useState([]), [file, setFile] = useState('');
  const latest = useRef(); latest.current = values;
  const pending = useRef({ timer: 0, others: 0 }), input = useRef(), here = cfg.steps[step];
  const set = (id, v) => { if (++pending.current.others === 2 && cfg.fieldsFollowCountry) clearTimeout(pending.current.timer); setValues((s) => ({ ...s, [id]: v })); };
  const chooseCountry = (v) => {
    setCountry(v); clearTimeout(pending.current.timer);
    pending.current = { others: 0, timer: setTimeout(async () => {
      setValues((s) => ({ ...s, country: v, region: '', 'cntryFields.region': '' })); setLists({});
      setLists((await post({ ddoKey: 'applyGetReferences', country: v })).lists);
    }, 300) };
  };
  const site = { values, set, lists, country, chooseCountry };
  const shown = here.fields.filter((f) => !f.afterCountry || (values.country && lists.ready));
  window.__answers = () => ({ ...latest.current, resume: file, step: here.id });
  const submit = async (e) => {
    e.preventDefault();
    const missing = shown.filter((f) => f.required && f.kind !== 'array' && !values[f.kind === 'country' ? 'country' : f.id]);
    setErrors(missing.map((f) => `${f.label} is a required property`));
    if (missing.length) return;
    if (step === cfg.steps.length - 1) { window.__submitted = (window.__submitted ?? 0) + 1; return; }
    await post({ ddoKey: 'applySubmit', formData: { ...values, stepNum: here.id, isLastStep: false } });
    history.pushState({}, '', `${location.pathname}?jobSeqNo=ACMEUS1001EXTERNALENUS&step=${step + 2}&stepname=${cfg.steps[step + 1].id}`);
    setStep(step + 1);
  };
  return <main className="ph-page"><section className="phw-widget"><div className="ph-apply-box"><div className="phenom-form-container"><div className="form-wrapper widget-container"><div className={`external-job current-step-${here.id}`}>
    <div className="pageTitle" id="page-title"><div className="job-summary"><span>Application Form</span><h2 className="job-title">{cfg.job} (1001)</h2></div></div>
    <ul className="progressbarlist">{cfg.steps.map((s, i) => <li key={s.id} atm-id={s.id} aria-current={i === step ? 'step' : undefined}><button type="button" disabled={i > step}><span>{s.label}</span></button></li>)}</ul>
    {errors.length > 0 && <div className="error-msg" role="alert"><ul className="errorList">{errors.map((m) => <li key={m}>{m}</li>)}</ul></div>}
    {cfg.resume && step === 0 && <div className="resume-section"><h3> Upload your resume </h3><div className="options-block resume-group"><div className="cloud-options"><div className="resume_info"><span className="sr-only">Upload options</span><div>* We suggest uploading your resume or CV to fill in the form faster. DOC, DOCX or PDF, up to 5 MB.</div></div>
      <div className="drives"><div className="cloud-options-group"><button type="button" aria-label="Dropbox" /><button type="button" aria-label="Google Drive" /></div><div className="apply-or-line"><span className="apply-or-box">or</span></div>
        <div className="resume-upload-wrapper"><input ref={input} type="file" autoComplete="off" tabIndex={-1} onChange={(e) => setFile(e.target.files[0]?.name ?? '')} /><button type="button" className="upload-resume-btn btn primary-button" onClick={() => input.current.click()}>Upload Resume</button>{file && <div className="has-resume"><a className="downloadFile" download={file} href="#file">Download</a></div>}</div></div></div></div></div>}
    <form key={here.id} className="rjsf" noValidate onSubmit={submit}><div className="form-group field field-object"><fieldset id="" aria-labelledby="__title"><legend id="__title" role="heading">Application Form</legend><Grid fields={shown} site={site} /></fieldset></div>
      <div className={`navigation ${here.id}-step`}><div /><button type="submit" className="btn btn-navigate btn-next" id={step === cfg.steps.length - 1 ? 'submit' : 'next'}>{step === cfg.steps.length - 1 ? 'Submit' : 'Next'}</button></div></form>
  </div></div></div></div></section></main>;
}
export const mount = (cfg) => createRoot(document.getElementById('root')).render(<Wizard cfg={cfg} />);
