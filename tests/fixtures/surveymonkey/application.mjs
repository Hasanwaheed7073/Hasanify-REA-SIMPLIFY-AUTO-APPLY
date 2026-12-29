/**
 * SurveyMonkey (www.surveymonkey.com/r/<id>). Two kinds of pages are online at the same time, both read on live job applications.
 *
 * #0 The older one: a real <form name="surveyForm"> posted to its own address by "Done". Questions are .question-row blocks with
 *    an <h4> as title; name, email, phone and upload are small React parts whose own title (aria-labelledby="1") is empty.
 *    The phone box is react-phone-number-input with the visitor's country (Pakistan) and a calling code that cannot be
 *    edited (tried out live: "+15125550143" is thrown away and only "+92" stays, "5125550143" becomes +92 51 25550143).
 *    Only the country list, a transparent <select> over the flag, makes it an American number.
 * #1 The newer one: everything is React, answers live in its state, choices are <label><input> with the id of the option,
 *    "Other" has a text box beside it. "Next" draws the next page into the same document (seen: one page each; the second
 *    page and its transition are from memory).
 *
 * The tab title is always "<title of the survey> Survey". The builder's address says nothing about the employer.
 * From memory: how an uploaded file is shown, the thank-you page.
 */
import { appPage, styles } from '../../harness/pages.mjs';
import { byHand, cv, mustKnow, retype } from '../wordpress/_site.mjs';

const older = () => appPage(`
import React, { useState } from 'react'; import { createRoot } from 'react-dom/client'; import PhoneInput from 'react-phone-number-input';
const Row = ({ id, kind, title, req, group, children }) => { const head = <h4 id={'question-title-' + id} className="question-title-container">{req && <span className="required-asterisk notranslate" aria-hidden="true"> * </span>}<span className="user-generated notranslate"> {title}</span>{req && <span className="screenreader-only">(Required.)</span>}</h4>;
  const body = <div className="question-body clearfix notranslate question-overflow">{children}</div>;
  return <div className="question-row clearfix"><div className="question-container"><div id={'question-field-' + id} className={kind + ' qn question' + (req ? ' question-required' : '')}><h3 className="screenreader-only">Question Title</h3>{group ? <fieldset className="question-fieldset"><legend className="question-legend">{head}</legend>{body}</fieldset> : <div className="question-fieldset question-legend">{head}{body}</div>}</div></div></div>; };
const Part = ({ id, children }) => <div id={'question-field-' + id} className="smqr-containerStyles"><div className="smqr-paddingBox"><div id={'error-row-' + id} role="alert" aria-live="assertive"></div><fieldset className="smqr-formReset" role="group"><legend id={'question-title-legend-' + id} tabIndex={-1}><div id="1" className="smqr-questionTitle" translate="no"><span className="smqr-richText"></span></div></legend>{children}</fieldset></div></div>;
const Said = ({ children, req, ...rest }) => <label className="smqr-subtitle" {...rest}>{req && <span aria-hidden="true">*</span>}<span className="smqr-richTextContent" translate="no">{children}</span></label>;
const Text = ({ id, label, req }) => { const [v, set] = useState(''); return <><Said htmlFor={id} req={req}>{label}</Said><input type="text" className="smqr-inputField" required aria-required="true" aria-readonly="false" aria-labelledby="1" spellCheck="true" id={id} aria-invalid="false" maxLength={20000} name={id} placeholder=" " value={v} onChange={(e) => set(e.target.value)} /></>; };
const Phone = ({ q, id }) => { const [v, set] = useState(''); return <Part id={q}><Said htmlFor={id}>Phone number</Said><PhoneInput international countryCallingCodeEditable={false} defaultCountry="PK" value={v} onChange={set} id={id} name={id} required aria-required="true" size={40} aria-invalid="false" aria-labelledby="1" maxLength={20000} placeholder="" countrySelectProps={{ name: id + 'Country', 'aria-label': 'Phone number country', required: true }} /></Part>; };
function Upload({ id }) { const [f, set] = useState(null), box = React.useRef();
  const send = async (e) => { const file = e.target.files[0]; if (!file) return; const r = await fetch('/r/file-upload/', { method: 'POST', body: file }); set({ name: file.name, key: await r.text() }); };
  return <><Part id={id}><input ref={box} type="file" id={id + '-fileInput'} accept="pdf,doc,docx,png,jpg,jpeg,gif" aria-labelledby={id + '-chooseFileButton'} aria-describedby={id + '-fileTypeList'} aria-invalid="false" className="smqr-fileUploadInput" tabIndex={-1} onChange={send} /><div id={id + '-uploadStatus'} role="status" className="screenreader-only">{f ? 'File uploaded' : ''}</div>
    <div className="smqr-chooseFileContainer"><button type="button" id={id + '-chooseFileButton'} aria-label="Choose File" aria-describedby={id + '-uploadStatus'} aria-haspopup="dialog" aria-invalid="false" onClick={() => box.current.click()}>Choose File</button><span className="smqr-fileNameState">{f ? f.name : 'No file chosen'}</span></div></Part>
    <input aria-labelledby={'question-title-' + id} id={id} name={id} type="hidden" className="text file_name" value={f?.key ?? ''} readOnly /><input aria-labelledby={'question-title-' + id} name={id + '_original_file_name'} type="hidden" value={f?.name ?? ''} readOnly /></>; }
const Choice = ({ q, id, type, text }) => <div className={type + '-button-container'}><input id={q + '_' + id} name={q + (type === 'checkbox' ? '[]' : '')} type={type} className={type + '-button-input'} value={id} /><label className={'answer-label ' + type + '-button-label no-touch touch-sensitive clearfix'} htmlFor={q + '_' + id}><span className={type + '-button-display'}></span><span className={type + '-button-label-text question-body-font-theme user-generated'}> {text} </span></label></div>;
const Choices = ({ q, type, options }) => <div className="">{options.map(([id, text]) => <div key={id} className="answer-option-cell"><Choice {...{ q, id, type, text }} /></div>)}</div>;
const App = () => <div className="page survey-page"><div className="survey-title-container clearfix has-survey-title"><h1 className="survey-title user-generated notranslate"><span className="title-text"> Fernhill Museum Job Application Form </span></h1></div>
  <div className="h3 page-subtitle user-generated notranslate" role="heading" aria-level="3"><div><strong>Complete this form to submit your application and click the “Done” button at the end.</strong></div></div>
  <form name="surveyForm" action="" method="post" encType="multipart/form-data" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}><div className="questions clearfix">
    <Row id="251001" kind="question-demographic name" title="Name" req><Part id="251001"><Text id="251001_71" label="First name" req /><Text id="251001_72" label="Last name" req /></Part></Row>
    <Row id="251002" kind="question-demographic email" title="Email" req><Part id="251002"><Text id="251002_73" label="Email address" /></Part></Row>
    <Row id="251003" kind="question-demographic phone" title="Phone" req><Phone q="251003" id="251003_74" /></Row>
    <Row id="251004" kind="question-single-choice-select menu" title="Which position are you applying for?" req group><select id="251004" name="251004" aria-labelledby="question-title-251004" className="select no-touch" aria-required="true"><option value=""></option>{['Collections Assistant', 'Landscape Technician', 'School Program Instructor'].map((t, i) => <option key={t} value={'81' + i} className="user-generated"> {t} </option>)}</select></Row>
    <Row id="251005" kind="single" title="Upload your resume" req><div className="file_upload"><Upload id="251005" /></div></Row>
    <Row id="251006" kind="question-single-choice-radio" title="What is your preferred way of contact?" req group><Choices q="251006" type="radio" options={[['82', 'By email'], ['83', 'By phone'], ['84', 'No preference']]} /></Row>
    <Row id="251007" kind="question-multiple-choice vertical" title="How did you hear about this position?" req group><Choices q="251007" type="checkbox" options={[['85', 'fernhillmuseum.example'], ['86', 'Indeed'], ['87', 'Friend/family/colleague']]} /><div className="other-answer-container other-answer-option-container"><Choice q="251007" id="88" type="checkbox" text="Other (please specify)" /><input id="251007_other" name="251007_other" type="text" className="text other-answer-text" maxLength={20000} size={50} aria-label="Other (please specify)" /></div></Row>
    <div className="question-row clearfix"><div id="weblink-confirmation-email-container"><label htmlFor="weblink-email-checkbox" tabIndex={-1}><span className="smqr-checkboxInput"><input type="checkbox" id="weblink-email-checkbox" name="toggleable-email-field-checkbox" /></span><span className="smqr-richTextContent" translate="no">Send me a copy of my responses via email</span></label></div></div></div>
    <div className="survey-submit-actions center-text clearfix"><button type="submit" className="btn small done-button survey-page-button user-generated notranslate" aria-disabled="false">Done</button></div></form></div>;
createRoot(document.getElementById('root')).render(<App />);
const NAMES = { first: '251001_71', last: '251001_72', email: '251002_73', phone: '251003_74', phoneCountry: '251003_74Country', position: '251004', resume: '251005_original_file_name', contact: '251006', source: '251007[]', sourceOther: '251007_other', copy: 'toggleable-email-field-checkbox' };
window.__answers = () => { const d = new FormData(document.forms.surveyForm); return { ...Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, d.getAll(n).join('|')])), phone: String(d.get(NAMES.phone)).replace(/[^+\\d]/g, '') }; };`,
{ title: 'Fernhill Museum Job Application Form Survey', head: `${styles('react-phone-number-input/style.css')}<style>.screenreader-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(1px,1px,1px,1px)}fieldset{border:0;padding:0}.question-row{margin:14px}label{display:block}.radio-button-input,.checkbox-button-input{position:absolute;opacity:0}.radio-button-display,.checkbox-button-display{display:inline-block;width:14px;height:14px;border:1px solid #555}:checked+label .radio-button-display,:checked+label .checkbox-button-display{background:#07c}.smqr-fileUploadInput{position:absolute;width:1px;height:1px;opacity:0}</style>` });

// ── The newer pages ───────────────────────────────────────────────────────

const PAGES = [[
  { q: '426001', key: 'source', t: 'radio', text: 'How did you find us?', options: [['3401', 'Linkedin'], ['3402', 'Behance'], ['3403', 'Alumni Page']], other: ['3404', 'Employee (please specify)'], req: 1 },
  { q: '426002', key: 'contact', t: 'boxes', text: 'Contact Information', rows: [['2801', 'first', 'First Name'], ['2802', 'last', 'Last Name'], ['2803', 'place', 'City and State'], ['2804', 'email', 'Email Address'], ['2805', 'phone', 'Phone Number']], req: 1 },
  { q: '426003', key: 'kind', t: 'radio', text: 'Type of employment desired', options: [['2806', 'Full-time'], ['2807', 'Part-time'], ['2808', 'Temporary']] }, { q: '426004', key: 'start', text: 'Date you will be available to start work' },
], [
  { q: '426005', key: 'authorized', t: 'radio', text: 'Are you legally authorized to work in the United States?', options: [['2809', 'Yes'], ['2810', 'No']], req: 1 }, { q: '426006', key: 'sponsorship', t: 'radio', text: 'Will you now or in the future require visa sponsorship?', options: [['2811', 'Yes'], ['2812', 'No']], req: 1 },
  { q: '426007', key: 'overtime', t: 'radio', text: 'Do you have any objection to working overtime if necessary?', options: [['2813', 'Yes'], ['2814', 'No']] }, { q: '426008', key: 'links', t: 'boxes', text: 'Links', rows: [['2815', 'linkedin', 'LinkedIn profile URL'], ['2816', 'website', 'Your personal website or blog URL']] },
  { q: '426009', key: 'more', t: 'area', text: 'Anything else you would like us to know about you?' },
]];
const newer = () => appPage(`import React, { useState } from 'react'; import { createRoot } from 'react-dom/client';
const PAGES = ${JSON.stringify(PAGES)}, all = {};
const Rich = ({ children, ...p }) => <span className="smqr-richTextContent-2BS7Y" translate="no" {...p}>{children}</span>;
const Radio = ({ q, id, box, text, v, put, other }) => <label tabIndex={-1} htmlFor={box} className={'smqr-controlLabel-3jAMo' + (v === text ? ' smqr-checked-3TYbB' : '')}><span className="smqr-inputContainer-3cfG5 smqr-radioInput-FZ0pg"><input className="smqr-input-4gz0-" type="radio" id={box} aria-labelledby={box + '-label'} name={'question-field-' + q} value={id} checked={v === text} onChange={() => put(text)} /></span><Rich id={box + '-label'}>{text}</Rich></label>;
function Question({ f, n, v, put }) {
  const box = (id, key, extra) => <input type="text" className="smqr-inputField-2_xYp" aria-disabled="false" aria-required={!!f.req} aria-readonly="false" spellCheck="true" aria-invalid="false" maxLength={20000} value={v[key] ?? ''} onChange={(e) => put(key, e.target.value)} {...extra} />;
  return <div className="sYE0tG_gridRow"><div className="sYE0tG_gridItem"><div id={'view-' + f.q}><div id={'question-field-' + f.q} className="smqr-containerStyles-2x0gh"><div id={'error-row-' + f.q} role="alert" aria-live="assertive"></div><fieldset className="smqr-formReset-WG0Tf" role="group">
    <legend id={'question-title-legend-' + f.q} className="smqr-headerRow-2OMbf" tabIndex={-1}><div id={'question-title-' + f.q} className="smqr-questionTitle-3JboG" translate="no">{f.req && <span aria-hidden="true">*</span>}<span className="smqr-questionNumber-1_Nfu">{n}.</span><Rich>{f.text}</Rich>{f.req && <span className="smqr-srOnly">(Required.)</span>}</div></legend>
    {f.t === 'radio' ? <><div role="radiogroup" aria-required={!!f.req}>{f.options.map(([id, text]) => <div key={id} className="smqr-answerLayoutCell-A6jVb"><Radio {...{ q: f.q, id, box: id, text, v: v[f.key] }} put={(t) => put(f.key, t)} /></div>)}</div>
      {f.other && <div className="smqr-otherLayoutCell-1QHH4"><Radio {...{ q: f.q, id: f.other[0], box: 'radio-input-' + f.other[0], text: f.other[1], v: v[f.key] }} put={(t) => put(f.key, t)} /><input type="text" id={'radio-field-' + f.other[0]} className="smqr-inputField-2_xYp" aria-disabled="false" aria-labelledby={'radio-input-' + f.other[0] + '-label'} maxLength={20000} value={v[f.key + 'Other'] ?? ''} onChange={(e) => put(f.key + 'Other', e.target.value)} /></div>}</>
      : f.t === 'boxes' ? f.rows.map(([id, key, text]) => <div key={id} className="smqr-row"><label htmlFor={id}><Rich>{text}</Rich></label>{box(id, key, { id })}</div>) : f.t === 'area' ? <textarea className="smqr-textarea" aria-labelledby={'question-title-' + f.q} name={f.q} rows={5} maxLength={20000} value={v[f.key] ?? ''} onChange={(e) => put(f.key, e.target.value)} />
      : box(null, f.key, { name: f.q, 'aria-labelledby': 'question-title-' + f.q })}</fieldset></div></div></div></div>;
}
function App() {
  const [at, go] = useState(0), [v, set] = useState({}), [busy, wait] = useState(false), before = PAGES.slice(0, at).flat().length;
  window.__answers = () => ({ ...all, ...v, page: at + 1 });
  if (at === PAGES.length) return <main id="patas"><h1>Thank you!</h1><p>Thanks for completing this survey.</p></main>;
  const next = () => { if (busy) return; wait(true); setTimeout(() => { Object.assign(all, v); set({}); wait(false); go(at + 1); scrollTo(0, 0); }, 250); };
  return <main id="patas"><div className="survey-body"><div className="surveyTitle"><h1 id="survey-title" translate="no"><Rich>Job Application</Rich></h1></div>{at === 0 && <div className="smqr-textPresentational"><Rich>Welcome to Copperline Studio. Please complete this form to submit your application.</Rich></div>}
    <form id="form-278001" key={at} onSubmit={(e) => e.preventDefault()}>{PAGES[at].map((f, i) => <Question key={f.q} f={f} n={before + i + 1} v={v} put={(k, x) => set((o) => ({ ...o, [k]: x }))} />)}</form>
    <div className="nav"><button className="k9c6ea_surveyButton k9c6ea_sizeLg FEZqmG_navButtons" type="button" translate="no" onClick={next}>{at === PAGES.length - 1 ? 'Submit' : 'Next'}</button></div></div></main>;
}
createRoot(document.getElementById('root')).render(<App />);`, { title: 'Job Application Survey', head: '<style>fieldset{border:0;padding:0;margin:14px}label{display:block}.smqr-input-4gz0-{position:absolute;opacity:0;width:16px;height:16px}.smqr-inputContainer-3cfG5{display:inline-block;width:16px;height:16px;border:1px solid #555;position:relative}.smqr-checked-3TYbB>.smqr-inputContainer-3cfG5{background:#07c}.smqr-srOnly{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(1px,1px,1px,1px)}</style>' });

const next = (page) => page.evaluate(() => { const old = document.querySelector('form'); document.querySelector('.nav button').click(); return new Promise((done) => { const t = setInterval(() => { if (!old.isConnected) { clearInterval(t); done(); } }, 30); }); });
const contact = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com' };

export default [{
  name: 'SurveyMonkey — older pages, phone box fixed to the visitor’s country',
  url: 'https://www.surveymonkey.com/r/FERNHL7', page: older,
  routes: { '/r/file-upload/': 'fus-7741' },
  expect: { ...contact, phone: '+15125550143', phoneCountry: 'US', resume: /Resume\.pdf$/, source: (v) => !v || v === '88', sourceOther: (v) => !v || /linkedin/i.test(v) },
  blank: ['position', 'contact', 'copy'],
  async steps(tab, { check, problems }) {
    const { page } = tab;
    await mustKnow(tab, problems, { company: /^Fernhill Museum$/, title: '' });
    await retype(page, '[id="251001_71"]', 'Jo');
    await tab.settle();
    await tab.fill();
    await check({ expect: { first: 'Jo' } }, 'after Autofill was pressed again');
    await retype(page, '[id="251001_71"]', 'Jordan');
  },
  human: async (page) => { await byHand(page, { '[id="251001_71"]': 'Jordan', '[id="251001_72"]': 'Testwell', '[id="251002_73"]': 'jordan.testwell@example.com', '.PhoneInputCountrySelect': 'United States', '.PhoneInputInput': '5125550143', '[id="251005-fileInput"]': cv() }); await page.waitForFunction(() => /Resume/.test(document.querySelector('.smqr-fileNameState').textContent), { timeout: 5000 }); },
}, {
  name: 'SurveyMonkey — newer pages, two of them; a corrected and an emptied answer stay so',
  url: 'https://www.surveymonkey.com/r/copperline-apply', page: newer,
  expect: { ...contact, source: 'Linkedin', place: 'Round Rock, TX', phone: /^(\+?1)?\D*512\D*555\D*0143$/, start: '', authorized: 'Yes', sponsorship: 'No', linkedin: /jordan-testwell-example$/, website: 'https://jordan.example.com', page: 2 },
  blank: ['sourceOther', 'kind', 'overtime', 'more'],
  async steps(tab, { check, problems }) {
    const { page } = tab;
    await check({ expect: { place: /^Austin, (Texas|TX)$/, start: /2027|March/ } }, 'page 1');
    await mustKnow(tab, problems, { company: /^(Copperline Studio)?$/, title: '' });
    await retype(page, '[id="2803"]', 'Round Rock, TX');
    await retype(page, '[name="426004"]', '');
    await tab.settle();
    await tab.fill();
    await check({ expect: { place: 'Round Rock, TX', start: '' } }, 'page 1, Autofill pressed again');
    await next(page);
    await tab.waitForRun().catch((e) => problems.push(`page 2: ${e.message}`));
    await tab.settle();
  },
  async human(page) {
    await byHand(page, { '[id="3401"]': true, '[id="2801"]': 'Jordan', '[id="2802"]': 'Testwell', '[id="2803"]': 'Round Rock, TX', '[id="2804"]': 'jordan.testwell@example.com', '[id="2805"]': '5125550143' });
    await next(page);
    await byHand(page, { '[id="2809"]': true, '[id="2812"]': true, '[id="2815"]': 'https://www.linkedin.com/in/jordan-testwell-example', '[id="2816"]': 'https://jordan.example.com' });
  },
}];
