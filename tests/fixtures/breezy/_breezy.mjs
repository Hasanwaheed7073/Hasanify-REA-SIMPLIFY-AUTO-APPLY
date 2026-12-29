/**
 * Breezy's hosted application form (<company>.breezy.hr/p/<id>/apply), rebuilt
 * from the public pages and the public page script. It is a React app that
 * still renders its old AngularJS attributes. Kept from the real site:
 *   - labels are bare <h3> headings; entry fields only have placeholders and ng-model
 *   - work history AND education entries are both <li class="experience">
 *   - "Add Position" / "Add Education" are <a href=""> links
 *   - text boxes listen to `input`; selects, radios and checkboxes to `change`
 *   - an unanswered dropdown has one extra blank option that disappears once
 *     answered, so the first real option ends up at index 0
 *   - error texts are in the page all the time, hidden with ng-hide
 *   - the resume is uploaded straight away; its name shows once the server answers
 */
export const UPLOAD_ROUTE = { 'https://app.breezy.hr/api/portal/acme/upload': { body: '{"url":"https://files.example.test/r/1","file_name":"stored.pdf"}', type: 'application/json' } };

export const STYLE = '<style>.ng-hide{display:none!important} input,select,textarea{display:block;margin:4px 0;width:420px} input[type=radio],input[type=checkbox]{display:inline;width:auto} input.attachment{position:absolute;opacity:0;width:1px;height:1px} [aria-hidden=true]{position:absolute;left:-9999px} ul{list-style:none;padding:0}</style>';

export const BREEZY = String.raw`
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const T = ({ children, cls = '' }) => <span className={('polygot ' + cls).trim()}>{children}</span>;
const Star = ({ on }) => on ? <span className="required" title="Required">*</span> : null;
const Err = ({ children, hide = true }) => <div className="error-container ng-hide" ng-show="formSubmitted || sectionSubmitted"><span className={'error polygot' + (hide ? ' ng-hide' : '')}>{children}</span></div>;
const Line = () => <div className="form-divider" />;
const cls = (v, required) => (v ? 'ng-dirty ng-valid' : required ? 'ng-pristine ng-invalid ng-invalid-required' : 'ng-pristine ng-valid');

/** The site trims what is typed and only stores valid values; it hears "input", not "change". */
function Box({ model, name = '', id, value, set, required, placeholder, type = 'text', extra = 'polygot', long }) {
  const props = { className: extra + ' ' + cls(value, required), required, 'ng-model': model, placeholder, name, id, value, onInput: (e) => set(e.currentTarget.value) };
  return long ? <textarea {...props} /> : <input type={type} {...props} />;
}

const Heading = ({ text, required }) => <h3><T>{text}</T><Star on={required} /></h3>;

function Resume({ required, set }) {
  const [name, setName] = useState('');
  const input = useRef(null);
  const upload = async (files) => {
    if (!files[0]) return;
    const body = new FormData();
    body.append('file', files[0]);
    const res = await fetch('https://app.breezy.hr/api/portal/acme/upload', { method: 'POST', body }).then((r) => r.json()).catch(() => null);
    if (res?.url) { setName(files[0].name); set('resume', files[0].name); }
  };
  return <>
    <div className="apply-container"><ul className="apply-buttons apply-buttons-3">
      <li className="apply-button"><div className="file-input-container type"><a className="polygot-parent button resume btn-flex-center blue" href="#" onClick={(e) => { e.preventDefault(); input.current.click(); }}>{name ? <div className="app-resume-btn">{name}</div> : <div className="app-resume-btn ng-scope"><i className="fas fa-upload" /><span> </span><T>Upload Resume</T><Star on={required} /></div>}</a></div></li>
      <li className="apply-button"><a className="polygot-parent button blue indeed button-indeed btn-flex-center" href="#" onClick={(e) => e.preventDefault()}><span> </span><T>Use My Indeed Resume</T></a></li>
      <li className="apply-button"><a className="button blue linkedin btn-flex-center" href="#" onClick={(e) => e.preventDefault()}><i className="fas fa-brands fa-linkedin" /><T>Apply Using LinkedIn</T></a></li>
    </ul></div>
    <div className="section-header"><input id="resume_required" type="hidden" value={required ? 'required' : 'optional'} /><div className="file-input-container type"><input ref={input} id="main-attachment" name="cResume" type="file" ng-model="candidate.resume" ng-file-select="onFileSelect($files)" required={required} accept=".pdf, .doc, .docx, .txt, .rtd, .pages" className="attachment ng-pristine ng-invalid ng-invalid-required" onChange={(e) => upload([...e.currentTarget.files])} /><Err>A resume is required</Err><Line /></div></div>
  </>;
}

/** One list (work history or education) with its "Add" link. */
function Entries({ title, add, required, items, set, ng, fields }) {
  const change = (i, k, v) => set(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return <>
    <div className="section-header"><h3><T>{title}</T><span ng-show="required" className={'required' + (required ? '' : ' ng-hide')} title="Required">*</span></h3></div>
    <ul>{items.map((it, i) => <li key={i} className="experience ng-scope" ng-repeat={ng + ' in candidate.' + (ng === 'candidateSchool' ? 'education' : 'work_history')}>
      {fields.map(([k, placeholder]) => <div key={k} style={{ display: 'contents' }}><Box model={ng + '.' + k} placeholder={placeholder} value={it[k] ?? ''} set={(v) => change(i, k, v)} long={k === 'summary'} /><Line /></div>)}
      {[['date_start', 'Start date'], ['date_end', 'End date']].map(([k, label]) => <div key={k} style={{ display: 'contents' }}><T cls="date-label">{label}</T><Box model={ng + '.' + k} placeholder="Company" type="date" extra="polygot input-date" value={it[k] ?? ''} set={(v) => change(i, k, v)} /><Line /></div>)}
      <a href="" className="blue bzyLinkColor polygot date-label del-pos" onClick={(e) => { e.preventDefault(); set(items.filter((x, j) => j !== i)); }}>Delete</a><Line />
    </li>)}</ul>
    <div className="section-footer"><a className="blue bzyLinkColor" href="" onClick={(e) => { e.preventDefault(); set([...items, {}]); }}><i className="fa fa-plus" /><span> </span><T>{add}</T></a></div>
    <Err>A response is required</Err><Line />
  </>;
}
const JOB = [['company_name', 'Company'], ['title', 'Title'], ['summary', 'Summary']];
const SCHOOL = [['school_name', 'School'], ['field_of_study', 'Field of Study'], ['summary', 'Summary']];

function Question({ q, name, value, set }) {
  const { type, text, options = [], required } = q;
  const head = <h3><span>{text}</span><Star on={required} /></h3>;
  const err = <Err hide={!required}>A response is required</Err>;
  if (type === 'dropdown') {
    const answered = options.includes(value);
    return <div className="dropdown ng-scope">{head}<div className="dropdown-container"><div className="select-wrapper"><select name={name} className={'options-dropdown ' + cls(value, required)} ng-model="question.response" required={required && !value} value={answered ? value : '? undefined:undefined ?'} onChange={(e) => set(e.currentTarget.value)}>
      {!answered && <option value="? undefined:undefined ?" />}{options.map((o) => <option key={o} value={o} ng-repeat="opt in question.options">{o}</option>)}
    </select></div></div>{err}</div>;
  }
  if (type === 'multiplechoice') {
    return <div className="multiplechoice ng-scope">{head}<ul className="options">{options.map((o) => <li key={o} className="option ng-scope"><label><input className={cls(value, required)} required={required && !value} ng-model="question.response" type="radio" value={o} name={name} checked={value === o} onChange={(e) => e.currentTarget.checked && set(o)} /><span>{o}</span></label></li>)}</ul>{err}</div>;
  }
  if (type === 'checkboxes') {
    const on = value || [];
    return <div className="checkboxes ng-scope">{head}<ul className="options">{options.map((o) => <li key={o} className="option ng-scope"><input className={cls(on.length, required)} required={required && !on.length} ng-model="question.responses[$index]" type="checkbox" name={name} checked={on.includes(o)} onChange={(e) => set(e.currentTarget.checked ? [...on, o] : on.filter((x) => x !== o))} /><span>{o}</span></li>)}</ul>{err}</div>;
  }
  const long = type === 'paragraph';
  return <div className={long ? 'paragraph ng-scope' : 'short-text ng-scope'}>{head}<Box model="question.response" name={name} long={long} extra="" value={value ?? ''} set={set} required={required} />{err}</div>;
}

const Questions = ({ section, id, hidden, a, set }) => <div className={'questionnaire-section ng-scope' + (hidden ? ' ng-hide' : '')} data-section={id}><div className="section questions ng-scope"><ul>{Object.entries(section).map(([k, q], i) => <li key={k} className="question ng-scope" ng-repeat="question in section.questions"><Question q={q} name={'section_' + id + '_question_' + i} value={a[k]} set={(v) => set(k, v)} /></li>)}</ul></div></div>;

const RACES = [['race_white', 'white', 'White (not Hispanic or Latino)'], ['race_black', 'black', 'Black or African-American (not Hispanic or Latino)'], ['race_hispanic', 'asian', 'Asian (not Hispanic or Latino)'], ['race_indian', 'american_indian', 'American Indian or Alaskan Native (not Hispanic or Latino)'], ['race_hawaiian', 'hawaiian', 'Native Hawaiian or other Pacific islander (not Hispanic or Latino)'], ['race_two', 'two_or_more', 'Two or more races/ethnicities (not Hispanic or Latino)'], ['race_latino', 'hispanic', 'Hispanic or Latino'], ['race_white_no', 'unspecified', "I don't wish to answer"]];
const SEXES = [['gender_male', 'male', 'Male'], ['gender_female', 'female', 'Female'], ['gender_no', 'unspecified', "I don't wish to answer"]];
const Pick = ({ title, name, list, value, set }) => <li className="question"><div className="multiplechoice"><h3 className="polygot">{title}</h3><ul className="options">{list.map(([id, v, text]) => <li key={id} className="option"><input id={id} type="radio" value={v} name={name} ng-model={'eeoc.' + name} required={!value} className={cls(value, true)} checked={value === v} onChange={(e) => e.currentTarget.checked && set(name, v)} /><label htmlFor={id}><T>{text}</T></label></li>)}</ul></div><Err>A response is required</Err></li>;
const Eeoc = ({ hidden, a, set }) => <div data-section="eeoc" className={hidden ? 'ng-hide' : ''}><div className="eeoc-form-container"><hr /><div className="section-header"><h2 className="polygot">We're an equal opportunity employer</h2><p className="polygot">You are requested (not required) to complete the personal data below.</p></div><input id="eeoc" type="hidden" value="true" /><div className="section questions"><ul><Pick title="Race or Ethnicity" name="race_ethnicity" list={RACES} value={a.race_ethnicity} set={set} /><Pick title="Gender" name="gender" list={SEXES} value={a.gender} set={set} /></ul></div></div></div>;

const Gdpr = ({ hidden, a, set }) => <div data-section="gdpr" className={hidden ? 'ng-hide' : ''}><div className="gdpr-agreement"><hr /><div className="section"><div className="gdpr-accept"><h3><span>Recruitment Privacy Notice</span><span title="Required" className="required">*</span></h3><label><input required ng-model="candidate.gdpr.consent" type="checkbox" value="true" name="gdprAgreement" checked={!!a.gdpr} onChange={(e) => set('gdpr', e.currentTarget.checked ? 'yes' : '')} /><div><p>I have read the privacy notice and consent to the processing of my data.</p></div></label></div></div></div></div>;

const Trap = ({ a, set }) => <div className="apply-field-extra" aria-hidden="true"><label htmlFor="hp_7f2b" /><input id="hp_7f2b" ng-model="candidate.hp_7f2b" tabIndex={-1} autoComplete="hp-4f3c9a" type="text" name="hp_7f2b" value={a.hp ?? ''} onInput={(e) => set('hp', e.currentTarget.value)} /><input id="form_token" type="hidden" value="t0ken" /></div>;

const Sms = ({ a, set }) => <><ul className="options"><li className="option consent-form"><input type="checkbox" name="smsConsent" ng-model="$storage[positionId].sms_consent" checked={!!a.sms} onChange={(e) => set('sms', e.currentTarget.checked ? 'yes' : '')} /><span className="polygot">By providing your phone number you agree to receive informational text messages from Acme.</span></li></ul><Err>Please agree to receive SMS messages</Err></>;

function Salary({ a, set, required }) {
  return <div className="desired-salary"><Heading text="Desired Salary" required={required} /><span className="ng-scope">US Dollar ($)</span>
    <Box model="candidate.salary.salary" name="cSalary" extra="salary-number polygot" placeholder="Desired Salary" required={required} value={a.salary ?? ''} set={(v) => set('salary', v.replace(/[^0-9.]/g, ''))} />
    <select name="" className="salary-details ng-pristine ng-valid" ng-model="candidate.salary.period" required={required} value={a.period} onChange={(e) => set('period', e.currentTarget.value)}><option value="hourly">Hourly</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select>
    <Err>Desired salary is required</Err><Line /></div>;
}

/** State + set(key, value). Entries are flattened to job1.title, school2.date_start … for the checks. */
function useApplication() {
  const [a, setA] = useState({ period: 'yearly', jobs: [], schools: [] });
  const [set] = useState(() => (k, v) => setA((o) => ({ ...o, [k]: v })));
  useEffect(() => {
    window.__answers = () => {
      const { jobs, schools, ...out } = a;
      jobs.forEach((j, i) => Object.entries(j).forEach(([k, v]) => { out['job' + (i + 1) + '.' + k] = v; }));
      schools.forEach((s, i) => Object.entries(s).forEach(([k, v]) => { out['school' + (i + 1) + '.' + k] = v; }));
      return out;
    };
  });
  return [a, set];
}
const mount = (App) => createRoot(document.getElementById('root')).render(<div className="body-wrapper"><div className="banner"><h1>Senior Data Analyst</h1><h2>Acme</h2></div><App /></div>);
`;

/** For human(): click the nth "Add …" link, type into the nth box with this ng-model. */
export const clickLink = async (page, text) => (await page.evaluateHandle((t) => [...document.querySelectorAll('a, button')].find((x) => x.textContent.trim() === t && x.getClientRects().length), text)).asElement().click();
export async function typeModel(page, model, text, nth = 0) {
  const el = (await page.$$(`[ng-model="${model}"]`))[nth];
  await el.click();
  if (await el.evaluate((x) => x.type === 'date')) {
    const [y, m, d] = text.split('-');
    await page.keyboard.type(`${m}${d}${y}`);
  } else await page.keyboard.type(text);
}
