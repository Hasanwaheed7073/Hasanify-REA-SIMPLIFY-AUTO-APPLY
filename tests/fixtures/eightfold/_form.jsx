/**
 * Eightfold's application form (React). Tags, classes, ids and ARIA come from
 * a real public form; how the lists behave follows Eightfold's open-source
 * component library "Octuple" (Dropdown.tsx, Select.tsx, RadioButton.tsx):
 *  - a list opens 200 ms after a click and is only in the page while it is open;
 *  - it stays another 200 ms after an option was clicked;
 *  - typing filters the options, emptying the box drops the choice;
 *  - clicking the option that is already chosen drops the choice too;
 *  - every radio button carries the attribute "readonly", which means nothing for radios.
 * An element's id is the section's title and the question's id joined by "_".
 */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const ANIMATION = 200;
const safe = (s) => s.replace(/[^A-Za-z0-9_]/g, '_');
let serial = 2;
const Icon = () => <span className="button-module_icon__rpfnZ icon-module_icon-wrapper__f-syW" />;
const Error = ({ id, text }) => <div className="errorSection-2kBtg" id={`${id}_error`}><div className="stack-module_stack__LqslD warningMessage-wQCF7" role="status" aria-atomic="true">{text && <span>{text}</span>}</div></div>;

function Box({ children }) {
  return <div className="input-module_input-wrapper__shFjF input-module_input-medium__fG9TN input-module_input-stretch__u8aMG"><div className="input-module_expandable-wrapper__bunkT"><div className="input-module_input-group__XS3F4">{children}</div></div></div>;
}

function Text({ id, q, value, onChange }) {
  return <Box>
    <input aria-required={!!q.required} aria-readonly="false" aria-disabled="false" autoComplete={q.autocomplete ?? 'one-time-code'} className="input-module_input-medium__fG9TN input-module_input-stretch__u8aMG" id={id} placeholder={q.placeholder ?? ''}
      type={q.kind === 'phone' ? 'text' : undefined} aria-invalid="false" aria-describedby={`${id}_error`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
    <div className="input-module_action-wrapper__QLmr7"><div className="input-module_overlay__26ZP8" />
      {value && q.kind !== 'phone' ? <button aria-disabled="false" aria-label={`Clear ${q.label}`} className="input-module_clear-icon-button__gZz1x button-module_button__WDVlB" type="button" onClick={() => onChange('')}><Icon /></button> : null}
    </div>
  </Box>;
}

function Select({ id, label, labelledby, options, value, onChange, required, placeholder = 'Select', describedby }) {
  const [n] = useState(() => { const v = serial; serial += 3; return v; });
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(null); // text in the box while it differs from the choice
  const [query, setQuery] = useState('');
  const root = useRef(), input = useRef(), was = useRef(false), outside = useRef(), opened = useRef(false);
  opened.current = open;
  // Like the library, the timer lives in one render only: a later event does not take back an earlier one.
  let timer;
  const toggle = (show) => { clearTimeout(timer); timer = setTimeout(() => setOpen(show), show ? 0 : ANIMATION); };
  const click = () => { clearTimeout(timer); timer = setTimeout(() => toggle(true), ANIMATION); };
  useEffect(() => {
    const down = (e) => { if (!opened.current || root.current.contains(e.target)) return; clearTimeout(outside.current); outside.current = setTimeout(() => setOpen(false), ANIMATION); };
    document.addEventListener('mousedown', down);
    return () => document.removeEventListener('mousedown', down);
  }, []);
  useEffect(() => {
    if (value) setTyped(null); // the chosen text comes back whenever the list opens or closes
    if (was.current && !open) { setQuery(''); input.current.focus(); }
    was.current = open;
  }, [open]);
  const shown = options.filter((o) => !query || o.toLowerCase().includes(query.toLowerCase()));
  const type = (text) => {
    if (!open && query && !value) input.current.click();
    setTyped(text); setQuery(text);
    if (!text && value) onChange('');
  };
  const pick = (o) => { onChange(o === value ? '' : o); setTyped(null); setQuery(''); toggle(false); };
  const key = (e) => {
    if (e.key === 'ArrowDown' && !open) { e.preventDefault(); toggle(true); }
    if (e.key === 'Enter' || e.key === ' ') click();
    if (e.key === 'Escape' || (e.key === 'Tab' && open)) toggle(false);
  };
  return <div className="select-module_select-wrapper__SyQtt select-module_select-medium__pdYM2" id={id} ref={root}>
    <div aria-atomic="true" aria-live="polite" className="select-module_select-live-region__401gg sr-only" role="status">{shown.length} matches found.</div>
    <div className="select-module_select-dropdown-main-wrapper__uq-6g dropdown-module_main-wrapper__Q-inC">
      <div className="dropdown-module_reference-wrapper__6alfI select-module_select-input-wrapper__jVLZL" id={`dropdown-${n + 1}reference`} onClick={click}>
        <Box>
          <input ref={input} aria-controls={`list-${n}`} aria-expanded={open} aria-labelledby={labelledby} aria-label={label} aria-required={!!required} role="combobox" aria-disabled="false" id={`input-${n + 2}`} placeholder={placeholder} type="text"
            className="select-module_select-input__bO0s9 input-module_input-medium__fG9TN" aria-invalid="false" aria-describedby={describedby} value={typed ?? value ?? ''} onChange={(e) => type(e.target.value)} onKeyDown={key} />
          <div className="input-module_action-wrapper__QLmr7"><div className="input-module_overlay__26ZP8" /><button aria-hidden="true" tabIndex={-1} aria-disabled="false" className="input-module_icon-button__3YG-L button-module_button__WDVlB" type="button"><Icon /></button></div>
        </Box>
      </div>
      {open && <div className="dropdown-module_dropdown-wrapper__x5wpS select-module_select-dropdown-overlay__hQyYw"><div className="menu-module_menu-container__daPuY">{shown.length
        ? <ul id={`list-${n}`} role="listbox" tabIndex={0}>{shown.map((o, i) => <li role="presentation" key={o}><button type="button" id={`list-${n}-option-${i}`} title={o} role="option" aria-selected={o === value} className="menuItem-module_menu-item__mV8Xn" onClick={() => pick(o)}><span className="menuItem-module_label__T4Rzl">{o}</span></button></li>)}</ul>
        : <div className="select-module_no-options__0bJhL">No match found.</div>}</div></div>}
    </div>
  </div>;
}

function Radios({ id, q, value, onChange }) {
  return <div role="radiogroup" className="radio-module_radio-group__cdqQ2 radio-module_horizontal__n0BeN group-I1W00" id={id} aria-invalid="false" aria-labelledby={`${id}_legend`}>
    {q.options.map((o) => <div className="radio-module_selector__tTwv3" key={o}>
      <input aria-disabled="false" aria-label={`${o}, ${q.label}`} id={`${id}-${o.toLowerCase()}`} name={id} type="radio" readOnly aria-required={!!q.required} value={o.toLowerCase()} checked={value === o} onChange={() => onChange(o)} />
      <label htmlFor={`${id}-${o.toLowerCase()}`} aria-hidden="true"><span className="radio-module_radio-button__AieE6" /><span className="radio-module_selector-label__jAzDf">{o}</span></label>
    </div>)}
  </div>;
}

/** Resume: the button opens the file window; a chosen file waits behind a privacy question. */
function Upload({ id, value, onChange }) {
  const [waiting, setWaiting] = useState(null);
  const input = useRef();
  return <>
    <span className="sr-only" id="accepted-file-format">Accepted file format: doc, docx or pdf</span><div aria-live="assertive" aria-atomic="true" role="status" className="visuallyhidden sr-only" />
    {value ? <div className="uploadedFile-2Xc"><span>{value}</span><button type="button" aria-label={`Remove ${value}`} onClick={() => onChange('')}><Icon /></button></div>
      : <div tabIndex={-1} className="upload-resume-focus-target"><div className="upload-module_upload__VA41l upload-module_upload-full-width__gIUaN"><span className="upload-resume-dropzone">
        <input ref={input} type="file" accept=".doc,.docx,.pdf" onChange={(e) => setWaiting(e.target.files[0] ?? null)} />
        <div className="upload-module_upload-drop-container__cWOeU"><div className="upload-module_upload-drop-text__o88u7">Drag &amp; drop file</div><div className="upload-module_upload-drop-hint-text__5Oo6-">doc, docx or pdf</div>
          <button aria-disabled="false" className="upload-module_upload-drop-button__a-Uib button-module_button__WDVlB" type="button" aria-label="Select file - Upload resume" aria-describedby="accepted-file-format" onClick={() => input.current.click()}><span className="button-module_button-text-medium__f9rTJ">Select file</span></button></div>
      </span></div></div>}
    <Error id={id} />
    {waiting && <div className="dialog-module_dialog-backdrop__a1" role="dialog" aria-modal="true" aria-labelledby="privacy-title"><div className="dialog-module_dialog__b2"><h2 id="privacy-title">Data Privacy Agreement</h2><p>We keep the resume on file and may write to you about other jobs.</p>
      <button type="button" id="privacy-cancel" onClick={() => { setWaiting(null); input.current.value = ''; }}>Cancel</button><button type="button" id="privacy-agree" onClick={() => { onChange(waiting.name); setWaiting(null); }}>I Agree</button></div></div>}
  </>;
}

function Question({ section, q, answers, set }) {
  const id = `${safe(section.title)}_${safe(q.id)}`, value = answers[q.key];
  const change = (v) => set(q.key, v);
  // The state list belongs to the chosen country: it is drawn as a new question once its options have arrived.
  const parent = q.dependsOn && answers[q.dependsOn];
  const [options, setOptions] = useState(null);
  useEffect(() => {
    if (!q.dependsOn) return;
    setOptions(null);
    if (!parent) return;
    const t = setTimeout(() => { setOptions(q.optionsFor[parent] ?? []); change(''); }, 150);
    return () => clearTimeout(t);
  }, [parent]);
  if (q.dependsOn && !options?.length) return null;
  const label = <div className="grid-module_row__ZO4ww"><label id={`${id}_label`} htmlFor={id} className={`label-385LH${q.required ? ' required-3upJY' : ''}`}><span>{q.label}</span></label></div>;
  let body;
  if (q.type === 'phone') {
    return <div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4 field-3Ez-x"><div className="grid-module_row__ZO4ww"><fieldset className="fieldset-2eS-v">
      <div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4"><div className="grid-module_row__ZO4ww"><legend id={`${id}_legend`} className="label-385LH required-3upJY"><span>{q.label}</span></legend></div></div>
      <div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4 phoneRow"><Select id={`${id}-country-code`} label="Country code" placeholder="Select country code" options={q.codes} value={answers[q.codeKey]} onChange={(v) => set(q.codeKey, v)} required describedby={`${id}_error`} />
        <Text id={id} q={{ ...q, kind: 'phone', placeholder: 'Phone Number' }} value={value} onChange={change} /></div>
      <Error id={id} text={value && !answers[q.codeKey] ? 'Enter a valid phone number and country code.' : ''} />
    </fieldset></div></div>;
  }
  if (q.type === 'select') body = <Select id={id} labelledby={`${id}_label`} options={options ?? q.options} value={value} onChange={change} required={q.required} />;
  else if (q.type === 'radio') body = <Radios id={id} q={q} value={value} onChange={change} />;
  else if (q.type === 'resume') body = <Upload id={id} value={value} onChange={change} />;
  else body = <><Text id={id} q={q} value={value} onChange={change} /><Error id={id} /></>;
  return <div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4 field-3Ez-x"><div className="grid-module_row__ZO4ww">
    {q.note && <div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4"><div className="instruction-2hXwE">{q.note}</div></div>}
    <div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4">{label}</div><div className="grid-module_col__Z6OUq grid-module_col-12__1nlO4">{body}</div></div></div>;
}

function Form({ sections, job }) {
  const [answers, setAnswers] = useState({});
  const set = (k, v) => setAnswers((a) => ({ ...a, [k]: v }));
  window.__answers = () => answers;
  return <main id="main-container"><div className="applyFormContainer-23OP4"><form className="form-3YMOs" aria-describedby="hook-form-required-fields-note" onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; }}>
    <h1 className="sr-only">Application Form</h1><h1 className="title-11SDJ" aria-hidden="true">Application for</h1><div className="jobCartPositionInfo-m_Rcz"><div className="jobCartPositionName-295By">{job}</div><span className="locationItem-3Vler">Austin,Texas,United States</span></div>
    {sections.map((s, i) => { const at = s.title === 'Resume' ? 'resume' : i + 1; return <div role="region" aria-labelledby={`section-header-${at}`} className="applyFormSectionCard-1yzIZ card-module_card__BroLO" key={s.title}>
      <div className="card-module_header__-8yol"><h2 id={`section-header-${at}`} className="applyFormSectionTitle-1hqYn" tabIndex={0} aria-label={`Form section: ${s.title}`}>{s.title}</h2></div>
      <div className="card-module_body__gq2cY applyFormSectionCardBody-3wbJt"><section><fieldset className="fieldset-2eS-v sectionFieldset-2tkEo"><legend className="srOnlyLegend-zJRSJ sr-only">{s.title}</legend><div className="grid-module_row__ZO4ww">
        {s.questions.map((q) => <Question key={q.key} section={s} q={q} answers={answers} set={set} />)}</div></fieldset></section></div></div>; })}
    <div className="footer-1Xk"><button type="submit" data-test-id="submitApplicationButton" className="button-module_button__WDVlB">Submit application</button></div>
  </form></div></main>;
}

export const mount = (config) => createRoot(document.getElementById('root')).render(<Form {...config} />);
