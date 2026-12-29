/**
 * Personio's application form (React): the markup of <company>.jobs.personio.de/job/<id>/apply
 * with its behaviour. Values live in form state, inputs carry no `required`
 * attribute (labels end in "* (required)" instead), and the hidden file input
 * is thrown away and rendered anew after every file, which is added to a list.
 *
 *   personio({ lang, title, t: {labels}, fields: [{ name, key, label, required, type, options }], documents: [{ name, label, required }] })
 *   types: text | email | date | option | multiselect | money | duration
 *
 * Artificial: after 6 files in one list the input is kept, so that a run which
 * attaches the same file again and again ends (the real page never stops it).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appPage } from '../../harness/pages.mjs';
import { RESUME } from '../../harness/profile.mjs';

const ENGLISH = {
  required: '(required)', optional: 'Optional', select: 'Please select', documents: 'Documents', docHint: 'Please upload your CV, recent certificates and references (in total max. 20 MB)', add: 'Add file',
  send: 'Submit Application', language: 'English', mail: 'yourmail@domain.com', tel: '+49 176 123 4455', amount: 'Amount', currency: 'Currency', period: 'Payment period', yearly: 'per year', monthly: 'per month',
  unit: 'Duration unit', weeks: 'weeks', months: 'months', heading: 'Your application!', intro: 'We are looking forward to getting to know you.', back: 'Back to the job', missing: 'This field is required.',
};

const APP = String.raw`
import { Fragment, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const { t, fields, documents, title } = CFG;
const C = (n) => 'DynamicForm_' + n;
const store = {}, KEY = Object.fromEntries(fields.map((f) => [f.name, f.key ?? f.name]));
const digits = (s) => [...s].filter((c) => c >= '0' && c <= '9').join('');
const Need = ({ f }) => f.required ? <><span aria-hidden="true">*</span><span className="sr-only"> {t.required}</span></> : null;
const Oops = ({ id, on }) => on ? <p id={id} role="alert" className={C('errorText__sKHUm')}>{t.missing}</p> : null;

/** One form value: what onChange stores is what gets sent; "touched" on blur shows the error. */
function useField(f, start = '') {
  const [value, set] = useState(start), [touched, setTouched] = useState(false);
  store[KEY[f.name]] ??= start;
  const bad = touched && f.required && !(Array.isArray(value) ? value.length : value);
  return { value, bad, onBlur: () => setTouched(true), onChange: (v) => { set(v); store[KEY[f.name]] = v; } };
}

function TextInput({ f, cls }) {
  const s = useField(f), id = 'field-' + f.name, err = 'error-' + f.name;
  return <><input id={id} type={f.name === 'email' ? 'email' : f.type === 'date' ? 'date' : 'text'} maxLength={/^(custom_attribute_|field_)/.test(f.name) ? 5000 : 255} className={C('textField__r9bZB') + ' ' + cls}
    placeholder={f.name === 'email' ? t.mail : f.name === 'phone' ? t.tel : f.label} aria-invalid={s.bad ? 'true' : undefined} aria-describedby={s.bad ? err : undefined} name={f.name} value={s.value} onChange={(e) => s.onChange(e.target.value)} onBlur={s.onBlur} />
    <div className={C('fieldFeedback__Q5F6M')}><Oops id={err} on={s.bad} /></div></>;
}

const Wrap = ({ f, children }) => <div className={C('fieldWrapper__bb5uT')}><label htmlFor={'field-' + f.name} className={C('formLabel__aTROQ') + ' form-label'}>{f.label}<Need f={f} /></label><div className="form-control">{children}</div></div>;
/** Controls made of several parts: the question is a span, the group points to it. */
const Group = ({ f, s, cls, children }) => <div className={C('fieldWrapper__bb5uT')}><span id={'label-' + f.name} className={C('formLabel__aTROQ') + ' form-label'}>{f.label}<Need f={f} /></span><div className="form-control">
  <div role="group" aria-labelledby={'label-' + f.name} aria-invalid={s.bad ? 'true' : undefined} className={cls} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) s.onBlur(); }}>{children}</div><Oops id={'error-' + f.name} on={s.bad} /></div></div>;

function Option({ f }) {
  const s = useField(f);
  return <Wrap f={f}><select name={f.name} value={s.value} onChange={(e) => s.onChange(e.target.value)} onBlur={s.onBlur} id={'field-' + f.name} className={C('selectField__fun8W') + '  select-field'}>
    <option value="">{t.select}</option>{Object.entries(f.options).map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></Wrap>;
}

function Multi({ f }) {
  const s = useField(f, []);
  return <Group f={f} s={s} cls={C('checkboxGroup__k3a') + ' checkbox-group'}>{Object.entries(f.options).map(([v, text]) => { const id = 'field-' + f.name + '-' + v; return <label key={v} htmlFor={id} className={C('checkboxOption__p1x') + ' checkbox-option'}>
    <input type="checkbox" id={id} name={f.name} value={v} checked={s.value.includes(v)} onChange={() => s.onChange(s.value.includes(v) ? s.value.filter((x) => x !== v) : [...s.value, v])} /><span>{text}</span></label>; })}</Group>;
}

/** Amount + currency + period; sent as one JSON value, empty while there is no amount. The company's currency is preselected. */
const NEAR = ['EUR', 'CHF', 'GBP', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON'], REST = Intl.supportedValuesOf('currency').filter((c) => !NEAR.includes(c));
function Money({ f }) {
  const s = useField(f), [m, setM] = useState({ amount: '', currency: 'EUR', period: 'YEARLY' });
  const put = (part) => { const n = { ...m, ...part }; setM(n); s.onChange(n.amount.trim() === '' ? '' : JSON.stringify(n)); };
  const cls = C('selectField__fun8W') + ' ' + C('compoundInputPart__w2c') + ' select-field';
  return <Group f={f} s={s} cls={C('compoundInput__a7d')}>
    <input id={'field-' + f.name} type="text" inputMode="numeric" autoComplete="off" maxLength={12} aria-label={t.amount} className={C('textField__r9bZB') + ' text-input-field'} value={m.amount} onChange={(e) => put({ amount: digits(e.target.value) })} />
    <select aria-label={t.currency} className={cls} value={m.currency} onChange={(e) => put({ currency: e.target.value })}><option value="EUR">EUR</option>{[NEAR.slice(1), REST].map((list, i) => <Fragment key={i}><option disabled aria-hidden="true">──────</option>{list.map((c) => <option key={c} value={c}>{c}</option>)}</Fragment>)}</select>
    <select aria-label={t.period} className={cls} value={m.period} onChange={(e) => put({ period: e.target.value })}><option value="YEARLY">{t.yearly}</option><option value="MONTHLY">{t.monthly}</option></select></Group>;
}

/** A number and its unit; "months" is preselected. Sent as P2W / P1M. */
function Duration({ f }) {
  const s = useField(f), [d, setD] = useState({ count: '', unit: 'months' });
  const put = (part) => { const n = { ...d, ...part }; setD(n); s.onChange(n.count === '' ? '' : 'P' + n.count + (n.unit === 'weeks' ? 'W' : 'M')); };
  return <Group f={f} s={s} cls={C('compoundInput__a7d')}>
    <input id={'field-' + f.name} type="text" inputMode="numeric" autoComplete="off" maxLength={3} aria-label={f.label} className={C('textField__r9bZB') + ' text-input-field'} value={d.count} onChange={(e) => put({ count: digits(e.target.value) })} />
    <select aria-label={t.unit} className={C('selectField__fun8W') + ' select-field'} value={d.unit} onChange={(e) => put({ unit: e.target.value })}><option value="weeks">{t.weeks}</option><option value="months">{t.months}</option></select></Group>;
}

const KIND = { option: Option, multiselect: Multi, money: Money, duration: Duration };
const Field = ({ f }) => { const K = KIND[f.type]; return K ? <K f={f} /> : <Wrap f={f}><TextInput f={f} cls="text-input-field" /></Wrap>; };

function Documents({ d }) {
  const [files, setFiles] = useState([]), [seq, setSeq] = useState(0), id = 'doc-input-' + d.name, k = d.key ?? d.name;
  store[k] = files.map((x) => x.name); store[k + '_files'] = files.length;
  const add = (list) => { if (!list?.length) return; if (files.length + 1 < 6) setSeq((n) => n + 1); setFiles((old) => [...old, ...[...list].filter((x) => !old.includes(x))]); };
  return <div className={C('documentCategoryWrapper__Hwpk_') + ' document-field-wrapper'} role="group" aria-labelledby={'doc-label-' + d.name}>
    <div id={'doc-label-' + d.name} className={C('documentCategoryLabel__nUd68')}>{d.label}<Need f={d} />{!d.required && <span className={C('optionalText__oW3Xm')}> ({t.optional})</span>}</div>
    <div className="document-input-wrapper">{files.length > 0 && <div className={C('uploadedFilesList__JxZM1')} role="list" aria-label={'Selected files for ' + d.label}>{files.map((x, i) => <div key={i} role="listitem" className={C('uploadedFilePill__F3UU1')}><span className={C('uploadedFileName__M1EBp')}>{x.name}</span>
        <button type="button" className={C('removeFilePillButton__ON_KU')} aria-label={'Remove ' + x.name} onClick={() => setFiles(files.filter((_, n) => n !== i))}>×</button></div>)}</div>}
      <button type="button" className={C('addFileButton__3mZlN') + ' add-file-button'} onClick={() => document.getElementById(id)?.click()}><svg aria-hidden="true" width="20" height="20" />{t.add}</button>
      <input key={seq} id={id} type="file" multiple className={C('hidden__lwBPb')} name={'documents.' + d.name} accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.txt" aria-label={'Upload ' + d.label} onChange={(e) => add(e.target.files)} /></div></div>;
}

function Form() {
  const [first, last, ...rest] = fields;
  return <form className={C('formContainer__PHnT_')} onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}><fieldset className={C('fieldset__Ti4mU')}>
    <div className={C('fieldRow__JaOBt')}><div className={C('nameGroupInputsContainer__bjoUs') + ' name-group-container'} role="group" aria-labelledby="name-group-label"><span id="name-group-label" className={C('formLabel__aTROQ') + ' form-label'}>Name<Need f={first} /></span>
      <div className={C('nameGroupInputs__cCgoN') + ' name-group-inputs'}>{[first, last].map((f) => <div key={f.name} className={C('halfWidth__qgqPh')}><label htmlFor={'field-' + f.name} className="sr-only">{f.label}</label><TextInput f={f} cls="name-group-input" /></div>)}</div></div>
      {rest.map((f) => <div key={f.name} className={C(f.name === 'email' ? 'fullWidth__vAHrb' : 'halfWidth__qgqPh')}><Field f={f} /></div>)}</div>
    <div className={C('sectionSpacing__fNn9P')}><div className={C('documentContainer__CL7Te') + ' document-container'}><h3 className={C('documentHeader__OIt1C') + ' document-header'}>{t.documents}</h3><div>{t.docHint}</div></div>{documents.map((d) => <Documents key={d.name} d={d} />)}</div>
    <div className={C('sectionSpacing__fNn9P')}><button type="submit" className="Button_buttonWrapper___5Rvi career-submit-application-btn">{t.send}</button></div></fieldset></form>;
}

const App = () => <><header className="Header_headerWrapper__b1"><button type="button" role="combobox" aria-expanded="false" aria-autocomplete="none" data-state="closed" className="LanguageSelector_trigger__q2" aria-label={'Select language, current: ' + t.language} onClick={() => { store.language_menu = 'opened'; }}><span>{t.language}</span></button></header>
  <main id="main-content"><div className="page_backlinkWrapper__Wbwb0 backlink-wrapper"><a className="BackLink_backlinkButton__BcDxr" href="/job/2518327">{t.back}</a></div>
  <div className="ApplyFormView_applyFormContainer__zbNbn apply-form-container application-form"><div className="ApplyFormView_jobHeader__uwhiF job-header"><h1 className="ApplyFormView_jobTitle__aTtro jb-title">{title}</h1><div className="JobAttributes_jobAttributes__mJS3k"><span>Kempten</span><span>Permanent employee</span></div></div>
    <div className="ApplyFormView_applicationForm__IMOF3 application-form"><h2 className="ApplyFormView_applicationHeader__y8VSA application-header">{t.heading}</h2><div className="ApplyFormView_applicationContent__G89o5 application-content">{t.intro}</div>
      <div className="dynamic-form-wrapper"><Form /></div><div id="cf-turnstile"><input type="hidden" name="cf-turnstile-response" /></div></div></div></main></>;
window.__answers = () => ({ ...store });
createRoot(document.getElementById('root')).render(<App />);
`;

const CSS = `.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.DynamicForm_hidden__lwBPb{display:none}fieldset{border:0;max-width:760px}.DynamicForm_fieldRow__JaOBt{display:flex;flex-wrap:wrap;gap:12px}
  .DynamicForm_fullWidth__vAHrb,.name-group-container{width:100%}.DynamicForm_halfWidth__qgqPh{width:360px}.form-label{display:block}.name-group-inputs{display:flex}input,select{box-sizing:border-box;min-width:90px;height:32px}`;

/** The document titles Personio sets are "<job> | Jobs at <company>"; there is no og:site_name and no JSON-LD. */
export function personio({ lang = 'en', t = {}, title = 'Senior Data Analyst (f/m/d)', fields, documents }) {
  return async () => {
    const page = await appPage(`const CFG = ${JSON.stringify({ t: { ...ENGLISH, ...t }, title, fields, documents })};\n${APP}`, {
      title: `${title} | Jobs at Acme Outdoor GmbH`, head: `<meta name="robots" content="noindex"><style>${CSS}</style>`,
    });
    return { ...page, html: page.html.replace('<html lang="en">', `<html lang="${lang}">`) };
  };
}

/** What a person does (for the fairness checks): { fieldName: text, or option value for lists }, then the resume (null: none). */
export async function person(page, values, resume = 'cv') {
  for (const [name, value] of Object.entries(values)) {
    const box = await page.$(`#field-${name}`);
    if (await box.evaluate((e) => e.tagName === 'SELECT')) await box.select(value);
    else { await box.click({ offset: { x: 8, y: 8 } }); await page.keyboard.type(value); }
  }
  if (!resume) return;
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hasanify-cv-')), RESUME.fileName);
  fs.writeFileSync(file, Buffer.from(RESUME.dataUrl.split(',')[1], 'base64'));
  const [dialog] = await Promise.all([page.waitForFileChooser(), page.click(`[aria-labelledby="doc-label-${resume}"] .add-file-button`)]);
  await dialog.accept([file]);
}
