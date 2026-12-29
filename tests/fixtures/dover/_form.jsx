/**
 * Dover's application form (app.dover.com/apply/<company>/<id>, which now opens jobs.dover.com/<company>/<id>).
 *
 * Tags, classes, ids and names are those of live forms (Material UI), the behaviour is that of the site's
 * public script: one react-hook-form behind it all, react-dropzone for files, follow-up questions that are
 * only in the page while their condition holds.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const domId = (name) => `application-${name}`;
const Box = ({ children, ...rest }) => <div className="MuiBox-root" {...rest}>{children}</div>;
const Label = ({ children, ...rest }) => { const Tag = rest.htmlFor ? 'label' : 'div'; return <Tag className="typography__BaseType-kTfPqE typography__BodySmall-gAkqce styles__FormLabel-jrYQKG" {...rest}>{children}</Tag>; };

/** A Material text field. Long answers have a second, hidden textarea that only measures the height. */
function TextField({ name, value, set, type = 'text', multiline, required, autoComplete }) {
  const shadow = useRef(null);
  const props = { 'aria-invalid': 'false', id: domId(name), name, required, value: value ?? '', onChange: (e) => { if (shadow.current) shadow.current.value = e.target.value; set(e.target.value); } };
  return <div className="MuiFormControl-root MuiFormControl-fullWidth MuiTextField-root"><div className={`MuiInputBase-root MuiOutlinedInput-root MuiInputBase-fullWidth MuiInputBase-formControl MuiInputBase-sizeSmall ${multiline ? 'MuiInputBase-multiline' : ''}`}>
    {multiline
      ? <><textarea {...props} className="MuiInputBase-input MuiOutlinedInput-input MuiInputBase-inputMultiline" style={{ height: 20, overflow: 'hidden' }} />
        <textarea aria-hidden="true" className="MuiInputBase-input MuiOutlinedInput-input MuiInputBase-inputMultiline" readOnly tabIndex={-1} ref={shadow} style={{ visibility: 'hidden', position: 'absolute', overflow: 'hidden', height: 0, top: 0, left: 0, transform: 'translateZ(0px)', padding: 0, width: 400 }} /></>
      : <input {...props} type={type} autoComplete={autoComplete} className="MuiInputBase-input MuiOutlinedInput-input" />}
    <fieldset aria-hidden="true" className="MuiOutlinedInput-notchedOutline"><legend><span className="notranslate">&#8203;</span></legend></fieldset></div></div>;
}

const Choice = ({ type, label, checked, disabled, ...input }) => <label className="MuiFormControlLabel-root MuiFormControlLabel-labelPlacementEnd">
  <span className={`MuiButtonBase-root Mui${type === 'radio' ? 'Radio' : 'Checkbox'}-root PrivateSwitchBase-root ${checked ? 'Mui-checked' : ''}`}><input className="PrivateSwitchBase-input" type={type} checked={checked} disabled={disabled} data-indeterminate={type === 'checkbox' ? 'false' : undefined} {...input} /><span className="circle" /></span>
  <span className="MuiTypography-root MuiTypography-body1 MuiFormControlLabel-label">{label}</span></label>;

const Radios = ({ name, options, value, set, labelledby }) => <div className="MuiFormControl-root MuiFormControl-fullWidth"><div className="MuiFormGroup-root" role="radiogroup" aria-labelledby={labelledby}>
  {options.map((o) => <Choice key={o.key} type="radio" name={name} value={o.key} label={o.label} checked={value === o.key} onChange={() => set(o.key)} />)}</div></div>;

/** Several answers allowed: checkboxes without a name or a value. At the limit the others are switched off. */
const Checks = ({ options, value = [], set, labelledby, max }) => <div className="MuiStack-root" role="group" aria-labelledby={labelledby}>
  {options.map((o) => { const on = value.includes(o.key); return <Choice key={o.key} type="checkbox" label={o.label} checked={on} disabled={!on && !!max && value.length >= max} onChange={() => set(on ? value.filter((v) => v !== o.key) : [...value, o.key])} />; })}</div>;

const Preview = ({ file, clear }) => <div className="preview"><span>{file.name}</span><button type="button" onClick={clear}><svg width="12" height="12" /></button></div>;

/** react-dropzone. The input leaves the page as soon as a file was taken. */
function Dropzone({ onFile, button, children }) {
  const input = useRef(null);
  const take = async (list) => { const files = [...list]; await null; if (files.length === 1 && /\.pdf$/i.test(files[0].name)) onFile(files[0]); };
  const open = () => { input.current.value = null; input.current.click(); };
  return <Box role="button" tabIndex={0} onClick={button ? undefined : open} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files); }}>
    <input ref={input} accept=".pdf" multiple type="file" autoComplete="off" tabIndex={-1} style={{ display: 'none' }} onClick={(e) => e.stopPropagation()} onChange={(e) => take(e.target.files)} />
    {children}{button && <button type="button" className="Button__StyledButton-iEDaCN" onClick={open}><span className="button-label">Upload file</span></button>}</Box>;
}

/** "Autofill from resume", above the form. Its file also becomes the resume; parsing it needs the CAPTCHA first. */
function AutofillBox({ onFile, onClear }) {
  const [file, setFile] = useState(null), [problem, setProblem] = useState('');
  const take = async (f) => { setFile(f); onFile(f); window.__autofillUploader = f.name; await wait(300); setProblem('Please complete the CAPTCHA verification before using resume autofill.'); };
  return <Box>{file ? <Preview file={file} clear={() => { setFile(null); onClear(); }} /> : <Dropzone button onFile={take}><div className="css-1iwoqsn"><svg width="20" height="20" /><div className="css-1owb4mx">
    <div className="typography__BaseType-kTfPqE typography__Body-heZbRN" style={{ fontWeight: 600 }}>Autofill from resume</div><div className="typography__BaseType-kTfPqE typography__BodySmall-gAkqce">Drag &amp; drop or upload to autofill your application.</div></div></div></Dropzone>}
    {problem && <div role="alert">{problem}</div>}</Box>;
}

const choices = (list) => list.map((o) => ({ key: o, label: o }));
function Question({ q, value, set }) {
  const name = `answers.${q.id}`, title = `${q.title}${q.required === false ? '' : ' *'}`, labelId = `${domId(name)}-label`;
  if (q.type === 'choice') return <div className="css-l5c1s3"><Label id={labelId} style={{ marginBottom: 0 }}>{title}</Label><Radios name={name} options={choices(q.options)} value={value} set={set} labelledby={labelId} /></div>;
  if (q.type === 'many') return <div className="css-l5c1s3"><Label id={labelId} style={{ marginBottom: 0 }}>{title}</Label>{q.max && <div className="typography__BaseType-kTfPqE typography__BodySmall-gAkqce">Select up to {q.max}</div>}<Checks options={choices(q.options)} value={value} set={set} labelledby={labelId} max={q.max} /></div>;
  return <div className="css-l5c1s3"><Label htmlFor={domId(name)} style={{ marginBottom: 0 }}>{title}</Label><TextField name={name} required={q.required !== false} multiline={q.type === 'long'} value={value} set={set} /></div>;
}

/** The self-identification survey. Each question may allow several answers. */
const Survey = ({ questions, answers, set }) => <div className="MuiStack-root ph-no-capture"><div className="typography__Heading-kukhkZ">Voluntary self-identification</div>
  <div className="typography__BodySmall-gAkqce">Answering is optional and does not affect your application.</div>
  {questions.map((q) => <div className="MuiStack-root" key={q.key}><div id={`eeo-${q.key}-label`} className="typography__BodySmall-gAkqce">{q.title}</div>{q.help && <div className="typography__BodySmall-gAkqce">{q.help}</div>}
    {q.many
      ? <Checks options={q.options} value={answers[q.key]} set={(v) => set(q.key, v)} labelledby={`eeo-${q.key}-label`} />
      : <div className="MuiFormGroup-root" role="radiogroup" aria-labelledby={`eeo-${q.key}-label`}>{q.options.map((o) => <Choice key={o.key} type="radio" name={`eeo.${q.key}`} value={o.key} label={o.label} checked={answers[q.key] === o.key} onChange={() => set(q.key, o.key)} />)}</div>}</div>)}</div>;

/** Cloudflare Turnstile draws its box a little later. Nobody but the applicant may touch it. */
function Turnstile() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 300); return () => clearTimeout(t); }, []);
  return <Box><div style={{ width: '100%' }}>{ready && <div><div style={{ height: 65, border: '1px solid #ccc' }} /><input type="hidden" name="cf-turnstile-response" id="cf-chl-widget-x1_response" value="" readOnly /></div>}</div></Box>;
}

const SYSTEM = [['firstName', 'First Name', { autoComplete: 'given-name' }], ['lastName', 'Last Name', { autoComplete: 'family-name' }], ['email', 'Email', { type: 'email', autoComplete: 'email' }], ['linkedinUrl', 'LinkedIn Profile URL'], ['phoneNumber', 'Phone Number', { type: 'tel', autoComplete: 'tel' }]];

function Application({ questions, survey }) {
  const [form, setForm] = useState({}), [answers, setAnswers] = useState({}), [eeo, setEeo] = useState({}), [files, setFiles] = useState([]), [notify, setNotify] = useState(false), [done, setDone] = useState(false);
  const shown = (q) => !q.showIf || (shown(questions.find((x) => x.key === q.showIf.key)) && q.showIf.options.includes(answers[q.showIf.key]));
  window.__answers = () => ({
    ...form, resume: files[0]?.name ?? null, autofillUploader: window.__autofillUploader ?? null, notify: notify || null,
    ...Object.fromEntries(questions.filter(shown).map((q) => [q.key, answers[q.key] ?? null])),
    ...Object.fromEntries((survey ?? []).map((q) => [q.key, q.options.filter((o) => [].concat(eeo[q.key] ?? []).includes(o.key)).map((o) => o.label)])),
    captcha: document.querySelector('[name="cf-turnstile-response"]')?.value,
  });
  const system = ([name, title, rest]) => <Box key={name}><Label htmlFor={domId(name)}>{title} *</Label><TextField name={name} required value={form[name]} set={(v) => setForm((f) => ({ ...f, [name]: v }))} {...rest} /></Box>;
  if (done) return <div>Thanks for applying!</div>;
  return <div className="layout__FormWrapper-buSIfx"><div className="css-ikzlcq"><div className="typography__BaseType-kTfPqE typography__Heading-kukhkZ">Apply for this job</div>
    <form noValidate onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
      <AutofillBox onFile={(f) => setFiles([f])} onClear={() => setFiles([])} />
      <div className="css-1f3vrmt">{SYSTEM.slice(0, 2).map(system)}</div>
      {system(SYSTEM[2])}
      <Box><Label>Resume *</Label>{files[0] ? <Preview file={files[0]} clear={() => setFiles([])} /> : <Dropzone onFile={(f) => setFiles([f])}><div className="css-1r5r8g9"><svg width="20" height="20" /><div className="typography__BodySmall-gAkqce">Drag and drop file or <span className="MuiBox-root">browse computer</span></div><div className="typography__BodySmall-gAkqce">(PDF, 5 MB maximum)</div></div></Dropzone>}</Box>
      {SYSTEM.slice(3).map(system)}
      {questions.map((q) => shown(q) && <Box key={q.key}><Question q={q} value={answers[q.key]} set={(v) => setAnswers((a) => ({ ...a, [q.key]: v }))} /></Box>)}
      {survey && <Box><Survey questions={survey} answers={eeo} set={(key, v) => setEeo((a) => ({ ...a, [key]: v }))} /></Box>}
      <Turnstile />
      <Box><label className="MuiFormControlLabel-root"><span className="MuiButtonBase-root MuiCheckbox-root PrivateSwitchBase-root"><input className="PrivateSwitchBase-input" type="checkbox" name="notifyOnView" data-indeterminate="false" checked={notify} onChange={(e) => setNotify(e.target.checked)} /><span className="circle" /></span><span className="MuiTypography-root MuiFormControlLabel-label"><div className="typography__BodySmall-gAkqce">Notify me by email when my application is viewed</div></span></label></Box>
      <button className="MuiButtonBase-root MuiButton-root MuiButton-contained MuiButton-fullWidth" tabIndex={0} type="submit">Submit application</button>
    </form></div></div>;
}

const style = document.createElement('style');
style.textContent = `body { font: 14px/20px Arial; margin: 0 } .layout__FormWrapper-buSIfx { max-width: 560px; margin: auto; padding: 24px } .MuiBox-root { margin-bottom: 16px } .css-1f3vrmt { display: flex; gap: 8px } .css-1f3vrmt > div { flex: 1 }
[role=button] { border: 1px dashed #bbb; padding: 16px; display: flex; justify-content: space-between } .MuiFormControl-root { display: block } .MuiInputBase-root { position: relative; display: flex } .MuiInputBase-input { width: 100%; padding: 8px; font: inherit; border: 0; background: none } .MuiOutlinedInput-notchedOutline { position: absolute; inset: -5px 0 0; margin: 0; padding: 0; pointer-events: none; border: 1px solid #bbb; min-width: 0 } .MuiOutlinedInput-notchedOutline legend { width: 0; height: 11px; visibility: hidden }
.MuiFormControlLabel-root { display: flex; align-items: center; cursor: pointer } .PrivateSwitchBase-root { position: relative; padding: 9px } .PrivateSwitchBase-input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: inherit; z-index: 1 } .circle { display: block; width: 16px; height: 16px; border: 1px solid #888; border-radius: 50% } .Mui-checked .circle { background: #1457d9 } button[type=submit] { width: 100%; padding: 10px }`;
document.head.append(style);
