import { appPage } from '../../harness/pages.mjs';

/**
 * Pinpoint application page (<company>.pinpointhq.com/en/postings/<uuid>/applications/new).
 *
 * The server sends plain HTML for the name/e-mail boxes and one empty <div> per
 * question; "react on rails" fills those islands. Structure, ids, names and
 * behaviour follow live pages and the site's public component scripts:
 *  - a yes/no question's <label for> points at an id that does not exist; the
 *    nearest <fieldset> is the whole "3. Questions" section;
 *  - react-select menus, each followed by a <select> that only phones show;
 *  - Country starts on the country of the browser's TIME ZONE; for the United
 *    States the address is drawn by a different component: "City" keeps the id
 *    and name address2, "State" is a menu whose id and name end in [town];
 *  - follow-up questions appear after their parent question was answered;
 *  - files go to the server as soon as they are chosen, then the file box is
 *    replaced by a tag with a hidden "signed id".
 * Simplified: the phone box has no flag menu, no "Find address" search, short
 * country and state lists, no LinkedIn button, no reCAPTCHA.
 */
const APP = String.raw`
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select from 'react-select';

const form = (n) => 'application_form[application][' + n + ']';
const send = (id, detail) => dispatchEvent(new CustomEvent('question:' + id, { detail }));
/** Follow-up questions show themselves when the parent question gets the right answer. */
function useShown(parent) {
  const [shown, setShown] = useState(!parent);
  useEffect(() => {
    if (!parent) return;
    const on = (e) => setShown(e.detail === parent.value);
    addEventListener('question:' + parent.id, on);
    return () => removeEventListener('question:' + parent.id, on);
  }, []);
  return shown;
}
const Hidden = ({ q }) => <>{[['question_title', 'title', q.title], ['additional_information', 'additional_information', ''], ['question_type', 'question_type', q.type], ['question_id', 'question_id', q.id]].map(([id, name, value]) =>
  <input key={id} type="hidden" id={'application_form_application_answers_attributes_' + q.i + '_' + id} name={form('answers_attributes') + '[' + q.i + '][' + name + ']'} value={value} />)}</>;
const Title = ({ q, target }) => <label className="external-form__label" htmlFor={target}><span className={'external-form__label--title ' + (q.required ? 'external-form__label--required' : '')}>{q.title}</span>{q.type === 'multi' && <div /> }</label>;

function Yes({ q, id, name, value, first }) {
  const key = 'answer-label-' + q.i + '-' + value;
  return <div className="col-1-2"><div className="checkable-input checkable-input--themed checkable-input--full"><div style={{ display: 'none' }} id={key}>{q.title}{value ? ' yes' : ' no'}</div>
    <input className="checkable-input__input" type="radio" id={id + '_' + value} name={name} required={first && q.required} tabIndex={0} aria-labelledby={key} value={String(value)} onChange={(e) => e.currentTarget.checked && send(q.id, value)} />
    <label aria-labelledby={key} className="checkable-input__label" htmlFor={id + '_' + value}>{value ? 'Yes' : 'No'}</label></div></div>;
}
function Menu({ q, id, name }) {
  const [value, setValue] = useState(q.type === 'multi' ? [] : undefined);
  const options = q.options.map((o) => ({ value: o, label: o }));
  const multi = q.type === 'multi';
  return <><Select value={value} options={options} name="selectBox" inputId={id + '_text_answer'} className={'react-select ' + (multi ? '' : 'hide-sm-block')} classNamePrefix="react-select" isMulti={multi} isClearable={!multi} closeMenuOnSelect={!multi} placeholder="Select..." aria-label={q.title} onChange={(v) => { setValue(v); send(q.id, multi ? v : v?.value); }} />
    {!multi && <select className="hide-at-sm-block" id={id + '_mobile_select'} aria-label={q.title} value={value?.value} onChange={(e) => setValue(options.find((o) => o.value === e.target.value))}><option value="blank">Select...</option>{options.map((o) => <option key={o.value}>{o.label}</option>)}</select>}
    {(multi ? value : value ? [value] : []).map((v, n) => <input key={v.value} type="hidden" name={name + '[answer_options_attributes][' + n + '][text]'} value={v.value} />)}</>;
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function DateParts({ q, id, name }) {
  const part = (n, label, cls, items) => <select id={id + '_date_answer_' + n + 'i'} aria-label={q.title + ' - ' + label} name={name + '[date_answer(' + n + 'i)]'} className={'date-select__field ' + cls} required={q.required}><option value="">{label}</option>{items.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>;
  const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + (b > a ? i : -i)).map((n) => [n, n]);
  return <><div className="external-form__label" id={id + '_date_label'}><span className={'external-form__label--title ' + (q.required ? 'external-form__label--required' : '')}>{q.title}</span></div>
    <div className="date-select" role="group" aria-labelledby={id + '_date_label'}>{part(3, 'Day', 'day', range(1, 31))}{part(2, 'Month', 'month', MONTHS.map((m, i) => [i + 1, m]))}{part(1, 'Year', 'year', range(2049, 2013))}</div></>;
}
function Question({ q }) {
  const id = 'application_form_application_answers_attributes_' + q.i, name = form('answers_attributes') + '[' + q.i + ']';
  if (!useShown(q.parent)) return null;
  const text = { id: id + '_text_answer', name: name + '[text_answer]', required: q.required };
  return <div className="pad-v-3">
    {q.type === 'boolean' && <><Title q={q} target={id + '_boolean_answer'} /><div className="frow">{[true, false].map((v) => <Yes key={v} q={q} id={id + '_boolean_answer'} name={name + '[boolean_answer]'} value={v} first={v} />)}</div></>}
    {(q.type === 'single' || q.type === 'multi') && <><Title q={q} target={id + '_text_answer'} /><Menu q={q} id={id} name={name} /></>}
    {q.type === 'short' && <><Title q={q} target={id + '_text_answer'} /><input type="text" {...text} /></>}
    {q.type === 'long' && <><Title q={q} target={id + '_text_answer'} /><textarea rows="5" {...text} /></>}
    {q.type === 'number' && <><Title q={q} target={id + '_number_answer'} /><input type="number" id={id + '_number_answer'} name={name + '[number_answer]'} required={q.required} /></>}
    {q.type === 'date' && <DateParts q={q} id={id} name={name} />}
    <Hidden q={q} />
  </div>;
}

function Picker({ name, options, value, onPick, placeholder }) {
  return <><Select isClearable value={options.find((o) => o.value === value)} options={options} name={name} inputId={name} className="react-select " classNamePrefix="react-select" placeholder={placeholder} onChange={(v) => onPick(v?.value ?? null)} />
    <select className="hide-at-sm-block" id={name} value={value ?? undefined} onChange={(e) => onPick(e.target.value)}><option value="blank">Select...</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></>;
}
const pairs = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));
const COUNTRIES = pairs({ TJ: 'Tajikistan', JM: 'Jamaica', AE: 'United Arab Emirates', NL: 'Netherlands', IN: 'India', GH: 'Ghana', PR: 'Puerto Rico', UM: 'United States Minor Outlying Islands', PT: 'Portugal', GB: 'United Kingdom', US: 'United States', HK: 'Hong Kong', VI: 'Virgin Islands, U.S.', DE: 'Germany', CA: 'Canada', IE: 'Ireland' });
const STATES = pairs({ AA: 'Armed Forces Americas', AL: 'Alabama', AR: 'Arkansas', CA: 'California', CO: 'Colorado', DC: 'Washington DC', IL: 'Illinois', KS: 'Kansas', NY: 'New York', OK: 'Oklahoma', TN: 'Tennessee', TX: 'Texas', UM: 'U.S. Outlying Islands', WA: 'Washington' });
function Address({ start }) {
  const [country, setCountry] = useState(start);
  const [a, set] = useState({});
  const label = (t) => <label className="external-form__label external-form__label--required">{t}</label>;
  const box = (key, field, id, text, required = true) => <div className="col-1-1">{required ? label(text) : <label className="external-form__label">{text}</label>}<input type="text" name={form(field)} id={id} required={required} placeholder={text} value={a[key] || ''} onChange={(e) => { const v = e.target.value; set((s) => ({ ...s, [key]: v })); }} /></div>;
  const US = () => <>{box('one', 'address1', 'address1', 'Street Address')}{box('two', 'address2', 'address2', 'City')}
    <div className="col-1-1">{label('State')}<Picker name={form('town')} options={STATES} value={a.town} onPick={(v) => v && set((s) => ({ ...s, town: v }))} placeholder="State" /></div>{box('postcode', 'postcode', 'postcode', 'Zipcode')}</>;
  const Other = () => <>{box('one', 'address1', 'address1', 'Address Line 1')}{box('two', 'address2', 'address2', 'Address Line 2', false)}{box('town', 'town', 'town', 'Town')}{box('postcode', 'postcode', 'postcode', 'Postcode')}</>;
  return <div className="bp3-frow"><div className="col-1-1" id="address-country">{label('Country')}<Picker name={form('country')} options={COUNTRIES} value={country} onPick={setCountry} placeholder="Country" /></div>
    {country === 'US' ? <div key="us">{US()}</div> : <div key="other">{Other()}</div>}</div>;
}

function Phone() {
  const [v, set] = useState('');
  return <div><label htmlFor="phone-country-code-dropdown" className="none">Phone country code</label><div className="intl-tel-input"><div className="selected-flag" tabIndex="0" title="United States: +1" /><input type="tel" autoComplete="off" name={form('phone')} id="application_form_application_phone" placeholder="Phone" value={v} onChange={(e) => set(e.target.value)} /></div><input type="hidden" name={form('phone_iso2')} id="phone-country-code-dropdown" value="US" readOnly /></div>;
}

function FileBox({ name, text }) {
  const [label, setLabel] = useState(text);
  const [file, setFile] = useState(null);
  const id = form(name);
  if (file) return <div><span className="bp3-tag"><a className="link" href="#file">{file.name}</a><button type="button" aria-label="Remove" onClick={() => { setFile(null); setLabel('Choose a File'); }} /></span><input type="hidden" name={id} id={id} value={file.signedId} /></div>;
  const pick = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setLabel('Uploading ' + f.name);
    const r = await fetch('/rails/active_storage/direct_uploads', { method: 'POST', body: JSON.stringify({ blob: { filename: f.name, byte_size: f.size } }) }).then((x) => x.json());
    setFile({ name: f.name, signedId: r.signed_id + '--' + f.name });
  };
  return <div className="file-field file-field--themed"><input accept="application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf" className="file-field__input" id={id} name={id} type="file" onChange={pick} /><label htmlFor={id} className="file-field__label"><div>{label}</div><div className="file-field__progress" /></label></div>;
}

function Monitoring({ title, options }) {
  const id = 'application_form_equality_monitoring_', [value, set] = useState();
  const list = options.map((label, i) => ({ value: String(19846 + i), label }));
  return <div><Select options={list} value={value} onChange={set} isSearchable={false} name="application_form[equality_monitoring_options][]" id={id + title} inputId={id + title.toLowerCase().replace(/\W+/g, '_')} className="react-select hide-sm-block" classNamePrefix="react-select" placeholder="Select..." />
    <select className="hide-at-sm-block" id={id + title}><option value="blank">Select...</option>{list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>;
}

const put = (id, el) => document.getElementById(id) && createRoot(document.getElementById(id)).render(el);
window.start = ({ questions, monitoring, country }) => {
  put('phone', <Phone />); put('address', <Address start={country} />);
  put('cv', <FileBox name="cv" text="Attach Résumé / CV" />); put('cover', <FileBox name="cover_letter" text="Attach" />);
  questions.forEach((q) => put('question-' + q.i, <Question q={q} />));
  Object.entries(monitoring).forEach(([title, options], i) => put('monitoring-' + i, <Monitoring title={title} options={options} />));
  // What the server would receive, with the questions' own titles as keys.
  window.__answers = () => {
    const out = {}, data = new FormData(document.getElementById('application-form'));
    const titles = Object.fromEntries(questions.map((q) => [q.i, q.key]));
    for (const [name, v] of data) {
      const value = v instanceof File ? v.name && 'not uploaded: ' + v.name : v;
      let m = name.match(/\[answers_attributes\]\[(\d+)\]\[(text|number|boolean)_answer\]|\[answers_attributes\]\[(\d+)\]\[answer_options_attributes\]\[\d+\]\[text\]/);
      if (m) { const k = titles[m[1] ?? m[3]]; out[k] = out[k] ? out[k] + '; ' + value : value; continue; }
      if ((m = name.match(/\[answers_attributes\]\[(\d+)\]\[date_answer\((\d)i\)\]/))) { (out[titles[m[1]]] ??= ['', '', ''])[m[2] - 1] = value; continue; }
      if ((m = name.match(/^application_form\[application\]\[(\w+)\]$/))) out[m[1]] = value;
      if (name === 'application[process_information]') out.consent = value === '1' ? 'agreed' : '';
    }
    for (const [k, v] of Object.entries(out)) if (Array.isArray(v)) out[k] = v.join('') && v.join('-');
    Object.keys(monitoring).forEach((title, i) => { out[title] = document.querySelector('#monitoring-' + i + ' .react-select__single-value')?.textContent ?? ''; });
    questions.forEach((q) => { out[q.key] ??= ''; });
    return out;
  };
};
`;

const CSS = `body{font:16px sans-serif;margin:0;background:#8fb0dc}.external-panel{background:#fff;width:700px;margin:40px auto;padding:40px}.external-form__fieldset{border:0;padding:0;margin:0 0 48px}
.external-form__legend{font-size:22px;margin-bottom:18px}.external-form__label{display:block;font-weight:bold;margin:18px 0 6px}.external-form__label--required:after{content:"*";margin-left:5px}input[type=text],input[type=email],input[type=tel],input[type=number],textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid #ccc}
.frow{display:flex;gap:16px}.col-1-2{flex:1}.checkable-input{position:relative;height:48px}.checkable-input__input{position:absolute;left:0;top:0;height:100%;width:100%;z-index:50;margin:0;opacity:.01;cursor:pointer}.checkable-input__label{display:block;border:1px solid #ccc;padding:12px;text-align:center}
.checkable-input__input:checked+label{background:#fbf7ee}.file-field{position:relative}.file-field__input{height:.1px;opacity:0;overflow:hidden;position:absolute;width:.1px;z-index:-1}.file-field__label{display:block;border:1px solid #ccc;padding:14px;text-align:center}.hide-sm-block{display:block!important}.hide-at-sm-block{display:none!important}.none{display:none}`;

const field = (name, text, { type = 'text', required, auto = '' } = {}) => `<div class="col-1-1"><label class="external-form__label ${required ? 'external-form__label--required' : ''}" for="application_form_application_${name}">${text}</label>
  <input ${required ? 'required="required"' : ''} placeholder="${text}" ${auto && `autocomplete="${auto}"`} type="${type}" name="application_form[application][${name}]" id="application_form_application_${name}"></div>`;
const legend = (n, text) => `<legend class="external-form__legend"><span class="external-form__legend-index">${n}.</span>${text}</legend>`;

/** questions: { key: { title, type, options?, required?, parent? } }; monitoring: { Title: [options] }; country: start value of the address, or none for a form without an address. */
export async function pinpointPage({ questions = {}, monitoring = {}, country, cover } = {}) {
  const list = Object.entries(questions).map(([key, q], i) => ({ key, i, id: 727177 + i, required: true, ...q, parent: q.parent && { id: 727177 + Object.keys(questions).indexOf(q.parent[0]), value: q.parent[1] } }));
  const body = `<main class="external-panel"><a href="/en/postings/1">Senior Data Analyst</a><h1>Apply</h1>
  <form id="application-form" class="external-form" action="/en/postings/1/applications" method="post" onsubmit="event.preventDefault(); window.__submitted = 1">
  <fieldset class="external-form__fieldset" id="application-fieldset-details">${legend(1, 'Personal Details <p class="external-form__text">We\'ll need these details in order to be able to contact you.</p>')}
    ${field('first_name', 'First Name', { required: true, auto: 'given-name' })}${field('last_name', 'Last Name', { required: true, auto: 'family-name' })}${field('email', 'Email Address', { required: true, auto: 'email', type: 'email' })}
    <div class="col-1-1"><label class="external-form__label" for="application_form_application_phone">Phone</label><div id="phone"></div></div>${field('linkedin_url', 'LinkedIn URL')}${country ? '<div class="col-1-1" id="address"></div>' : ''}</fieldset>
  <fieldset class="external-form__fieldset" id="application-fieldset-profile">${legend(2, 'Profile')}<div class="col-md-1-1"><div class="external-form__label"><div class="external-form__label--required">Résumé / CV</div><span>Accepted file formats are .pdf and .docx</span></div><div id="cv"></div></div>
    ${cover ? '<div class="col-md-1-1"><label class="external-form__label" for="application_form_application_summary"><div class="external-form__label--required">Cover Letter</div><span>Accepted file formats are .pdf and .docx</span></label><div id="cover"></div></div>' : ''}</fieldset>
  ${list.length ? `<fieldset class="external-form__fieldset" id="application-fieldset-questions">${legend(3, 'Questions')}<div class="frow" style="display:block">${list.map((q) => `<div class="col-md-1-1"><div id="question-${q.i}"></div></div>`).join('')}</div></fieldset>` : ''}
  ${Object.keys(monitoring).length ? `<fieldset class="external-form__fieldset" id="diversity-and-inclusion-form"><legend class="external-form__legend">Diversity and Inclusion <div class="external-form__text">These questions are optional. Your responses are anonymous.</div></legend>${Object.keys(monitoring).map((t, i) => `<div class="col-md-1-2"><label for="application_form_equality_monitoring_${t.toLowerCase().replace(/\W+/g, '_')}" class="external-form__label">${t}</label><div id="monitoring-${i}"></div></div>`).join('')}</fieldset>` : ''}
  <fieldset class="external-form__fieldset" id="application-fieldset-submit"><input name="application[process_information]" type="hidden" value="0"><input required type="checkbox" value="1" name="application[process_information]" id="application_process_information">
    <label class="external-form__label" style="display:inline" for="application_process_information">(Required) Allow us to process your personal information.</label><p>Not ready to submit the application yet? <button type="button" id="application-save-later-link">Save application for later</button></p><button name="button" type="submit">Submit Application</button></fieldset></form></main>`;
  return appPage(`${APP}\nwindow.start(${JSON.stringify({ questions: list, monitoring, country })});`, { title: 'New Application | Senior Data Analyst | Acme Careers', head: `<style>${CSS}</style>`, body });
}

export const UPLOAD = { '/rails/active_storage/direct_uploads': { body: JSON.stringify({ signed_id: 'eyJfcmFpbHMi', key: 'k1' }), type: 'application/json' } };

/** Pick an option of a react-select menu the way a person does: click the box, click the option. */
export async function choose(page, container, text) {
  await page.click(`${container} .react-select__control`);
  await page.waitForSelector(`${container} .react-select__option`);
  const option = (await page.evaluateHandle((c, t) => [...document.querySelectorAll(`${c} .react-select__option`)].find((o) => o.textContent === t), container, text)).asElement();
  if (!option) throw new Error(`no option "${text}" in ${container}`);
  await option.click();
}
