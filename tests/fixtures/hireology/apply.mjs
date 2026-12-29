import { appPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Hireology application (careers.hireology.com/<company>/<id>/description, a React page).
 * Ids, labels, autocomplete hints, option lists, defaults and behaviour follow six live
 * postings and the page's public script (it holds every built-in question):
 *  - the "State/Province" menu starts on the state THE JOB is in, on all six;
 *  - state menus list abbreviations only ("TX"), their values are numbers;
 *  - floating labels come after their box; menus start on an empty, disabled entry;
 *  - year lists are filled in by the browser; the phone number is reformatted while typing;
 *  - after the education level is chosen, boxes for the school appear in a new section;
 *  - "text message" is ticked and "referred"/"relocate"/"weekends" stand on No from the start;
 *  - the values sent are the ones in React's state.
 * Simplified: the date widget keeps month and year together, no "Add another", no Indeed button,
 * the employer's own questions are a selection of the live ones, slightly shortened.
 */
const APP = (form) => `
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
const FORM = ${JSON.stringify(form)};
const STATES = 'AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI WV WY -- AB BC MB NB NL NS NT NU ON PE QC SK YT -- AS GU MH MP PR VI'.split(' ').map((t, i) => [String(i + 1), t]);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((t, i) => [String(i + 1).padStart(2, '0'), t]);
const phone = (raw) => { const d = raw.replace(/\\D/g, '').slice(0, 10); return d.length < 4 ? d : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + (d.length > 6 ? '-' + d.slice(6) : ''); };
const fields = FORM.flatMap((s) => s.fields.map((f) => ({ ...f, options: f.options === 'states' ? STATES : f.options })));
const initial = () => Object.fromEntries(fields.map((f) => [f.id, f.type === 'checkbox' ? !!f.value : f.options === undefined || !f.value ? f.value ?? '' : (f.options.find(([, t]) => t === f.value) ?? [f.value])[0]]));
const text = (f) => f.label + (f.optional ? ' (optional)' : f.options || f.note ? '' : ' (required)');

function Control({ f, v, set, years }) {
  const id = f.id + (f.level ? '-1-1' : '-0-0');
  const label = <label htmlFor={id} className="floating">{text(f)}</label>;
  if (f.type === 'file') return <div className="my-control-label"><p>{text(f)}</p><p id={id + '-help'}>10MB limit; .pdf, .doc, and .docx file types are accepted.</p><div className="relative attach"><label htmlFor={id}><span className="truncate" id={id + '-filename'}>{v ? <span>{v.name}</span> : 'ATTACH FILE'}</span><input id={id} aria-label={text(f)} type="file" accept="application/pdf, application/msword" aria-describedby={id + '-help'} className="ghost" onChange={(e) => set(e.target.files[0] ?? '')} /></label></div></div>;
  if (f.type === 'checkbox') return <div className="flex"><span className="relative"><input id={id} type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} /></span><label htmlFor={id}>{f.label}</label></div>;
  if (f.type === 'radio') return <fieldset className="my-control-label"><legend>{text(f)}</legend>{f.options.map(([value, t]) => <label key={value} htmlFor={id + '-' + value}><input id={id + '-' + value} type="radio" name={id} value={value} checked={v === value} onChange={() => set(value)} /><span /><span>{t}</span></label>)}</fieldset>;
  if (f.type === 'monthyear') {
    const [y = '', m = ''] = v.split('-');
    const part = (name, value, options, change, pid) => <div className="relative"><select id={pid} aria-label={text(f) + ' ' + name} value={value} onChange={(e) => change(e.target.value)}><option value="">{name}</option>{options.map(([a, t]) => <option key={a} value={a}>{t}</option>)}</select></div>;
    return <fieldset className="my-control-label"><legend>{text(f)}</legend><div className="flex">{part('Month', m, MONTHS, (n) => set(y + '-' + n), id)}{part('Year', y, years, (n) => set(n + '-' + m), id + '-year')}</div></fieldset>;
  }
  if (f.type === 'textarea' || f.type === 'date') { const T = f.type === 'date' ? 'input' : 'textarea'; return <div className="my-control-label"><label htmlFor={id}>{text(f)}</label><T id={id} {...(T === 'input' ? { type: 'date' } : { rows: 4, maxLength: 255 })} value={v} onChange={(e) => set(e.target.value)} /></div>; }
  if (f.options) return <div className="my-control-label"><div className="relative"><select id={id} autoComplete={f.auto} aria-required={!f.optional} value={v} onChange={(e) => set(e.target.value)}>{f.optional ? <option value="" /> : <option value="" disabled hidden />}{f.options.map(([a, t]) => <option key={a} value={a}>{t}</option>)}</select>{label}<span aria-hidden="true" className="invisible"><span>{f.label}</span></span></div></div>;
  return <div className="my-control-label"><div className="relative"><input id={id} type={f.type ?? 'text'} placeholder=" " maxLength={255} autoComplete={f.auto} value={v} onChange={(e) => set(f.type === 'tel' ? phone(e.target.value) : e.target.value)} />{label}</div></div>;
}

function App() {
  const [values, setValues] = useState(initial);
  const [years, setYears] = useState([]);
  useEffect(() => setYears(Array.from({ length: 60 }, (_, i) => [String(2028 - i), String(2028 - i)])), []);
  window.__answers = () => Object.fromEntries(fields.map((f) => { const v = values[f.id]; return [f.id, f.options ? f.options.find(([a]) => a === v)?.[1] ?? '' : f.type === 'file' ? v?.name ?? '' : f.type === 'monthyear' ? v.replace(/^-$/, '') : v]; }));
  return <main><h1>Job at Halden Grid</h1><input id="job-description-toggle" type="checkbox" className="ghost" /><section className="clamp"><p>We connect people and places.</p></section><label htmlFor="job-description-toggle" aria-hidden="true">View full job description</label>
    <div id="application"><form noValidate aria-label="Apply" className="leading-control" onSubmit={(e) => e.preventDefault()}><h2>Apply for this job</h2>
      {FORM.filter((s) => !s.level || values.highest_grade).map((s, i) => <section key={i}>{s.title && <h3>{s.title}</h3>}{s.intro && <><p>Signature and Verification</p><p>{s.intro}</p></>}
        {s.fields.map((f) => <div className="field" key={f.id}><Control f={fields.find((x) => x.id === f.id)} v={values[f.id]} years={years} set={(v) => setValues((old) => ({ ...old, [f.id]: v }))} /></div>)}</section>)}
      <button type="submit" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}>SUBMIT YOUR APPLICATION</button></form></div></main>;
}
createRoot(document.getElementById('root')).render(<App />);`;

const YES_NO = [['true', 'Yes'], ['false', 'No']];
const EDUCATION = [['did not graduate', 'Did Not Complete High School'], ['graduated', 'High School/GED'], ['associates degree', "Associate's Degree"], ['bachelors degree', "Bachelor's Degree"], ['masters degree', "Master's Degree"], ['phd', 'PhD'], ['doctorate degree', 'Doctorate Degree']];
const custom = (label, want, optional) => ({ id: `custom_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_$/, '')}`, label, type: 'textarea', want, optional, note: 1 });

/** `want`: the right answer or a list of acceptable ones ('' = may stay empty). `person`: what human() enters. */
const basic = (jobState, optional) => [
  { id: 'first_name', label: 'First name', auto: 'given-name', want: 'Jordan' }, { id: 'last_name', label: 'Last name', auto: 'family-name', want: 'Testwell' },
  { id: 'email_address', label: 'Email address', auto: 'email', type: 'email', want: 'jordan.testwell@example.com' }, { id: 'home_phone', label: 'Phone number', auto: 'tel', type: 'tel', want: '(512) 555-0143' },
  { id: 'sms_opt_in', label: 'I would like to communicate with the hiring team via text message about my application and next steps.', type: 'checkbox', value: true, want: [true, false] },
  { id: 'street_address', label: 'Address', auto: 'street-address', optional, want: /^1200 Barton Springs Rd,? (Apt|Unit|#) ?4B$/i, person: '1200 Barton Springs Rd, Apt 4B' }, { id: 'city', label: 'City', auto: 'address-level2', optional, want: 'Austin' },
  { id: 'state_id', label: 'State/Province', auto: 'address-level1', options: 'states', value: jobState, want: 'TX' }, { id: 'zip_code', label: 'Zip/Postal Code', auto: 'postal-code', note: 1, want: '78704' },
];
const RESUME = { id: 'resume', label: 'Please add your resume', type: 'file', optional: 1, want: 'Jordan_Testwell_Resume.pdf' };
const COMPANY = [{ id: 'company_name', label: 'Company name', want: 'Northwind Analytics' }, { id: 'location_city', label: 'City', want: 'Austin' }, { id: 'location_state_id', label: 'State', options: 'states', want: 'TX' }, { id: 'job_title_held', label: 'Job title held', want: 'Senior Data Analyst' }];
const DATES = [{ id: 'start_date', label: 'Start date', type: 'monthyear', optional: 1, want: '2021-03' }, { id: 'end_date', label: 'End date', type: 'monthyear', optional: 1, want: '' }, { id: 'current', label: 'Current', type: 'checkbox', want: true }];
const LEVEL = { id: 'highest_grade', label: 'Highest level of education completed', options: EDUCATION, want: "Master's Degree" };
const LEGAL = { id: 'legal', label: 'Do you have a legal right to work for any employer in the United States?', options: YES_NO, want: 'Yes' };
const SIGNATURE = { intro: 'I certify that answers given herein are true, accurate, and complete to the best of my knowledge.', fields: [{ id: 'signature', label: 'Signature', want: '' }] };

const FLORIDA = [
  { fields: [...basic('FL', 1), RESUME, { id: 'cover', label: 'Please add your cover letter', type: 'file', optional: 1, want: '' }] },
  { title: 'Career Needs', fields: [{ id: 'relocate', label: 'Are you willing to relocate?', type: 'radio', options: YES_NO, optional: 1, value: 'No', want: 'No' }, { id: 'relocate_reason', label: 'Is there anything you would like to tell us about relocation?', type: 'textarea', optional: 1, want: ['', 'No'] }] },
  { title: 'Work History', fields: [...COMPANY, ...DATES] },
  { title: 'Education', fields: [LEVEL] },
  { level: 1, fields: [{ id: 'institute_name', level: 1, label: 'School name', optional: 1, want: 'University of Texas at Austin' }] },
  { title: 'Other Information', fields: [custom('Why do you think this position is a good fit for you?', ''), custom('What questions or concerns do you have about this role?', '', 1), LEGAL] },
  SIGNATURE,
];
const NEW_YORK = [
  { fields: [...basic('NY'), { id: 'candidate_referred', label: 'Were you referred by anyone?', type: 'radio', options: [['yes', 'Yes'], ['no', 'No']], optional: 1, value: 'No', want: 'No' }, RESUME] },
  { title: 'Career Needs', fields: [
    { id: 'overnight_travel', label: 'Percentage of overnight travel acceptable', options: ['0%', '25%', '50%', '75%', '100%'].map((t) => [t, t]), optional: 1, want: '' }, { id: 'weekend_travel', label: 'Are you willing to travel on the weekends?', type: 'radio', options: YES_NO, optional: 1, value: 'No', want: 'No' },
    { id: 'desired_compensation', label: 'Desired compensation', want: /^\$?110,?000/, person: '110000' }, { id: 'desired_compensation_unit', label: 'Desired compensation type', options: ['Base', 'Commission', 'Bonus', 'Hourly', 'Other'].map((t) => [t.toLowerCase(), t]), want: ['Base', ''] },
    { id: 'start_new_position', label: 'Timeframe to start new position', options: [['immediately', 'Immediately'], ['two_week_notice_from_offer', 'Two-weeks notice from offer'], ['3_4_week_notice_from_offer', '3-4 weeks notice from offer'], ['more_than_4_weeks_from_offer', 'More than 4 weeks from offer']], want: ['Two-weeks notice from offer', 'More than 4 weeks from offer', ''] },
    { id: 'earliest_availability', label: 'What is your earliest available start date?', type: 'date', note: 1, want: '2027-03-15' }] },
  { title: 'Work History', fields: [...COMPANY, { id: 'supervisor_name', label: 'Name of immediate supervisor', want: '' }, { id: 'supervisor_title', label: "Supervisor's title", want: '' },
    { id: 'position_likeness', label: 'What did you like most about the position?', type: 'textarea', optional: 1, want: '' }, { id: 'position_dislikeness', label: 'What did you like least about this position and why did you leave (or plan to leave)?', type: 'textarea', optional: 1, want: '' }] },
  { title: 'Education', fields: [LEVEL] },
  { level: 1, fields: [{ id: 'institute_name', level: 1, label: 'School name', want: 'University of Texas at Austin' }, { id: 'graduation_year', level: 1, label: 'Year graduated', want: '2018' }, { id: 'education_city', level: 1, label: 'City', want: 'Austin' }, { id: 'education_state_id', level: 1, label: 'State/Province', options: 'states', want: 'TX' }] },
  { title: 'Other Information', fields: [
    custom('How long have you been at your current address?', ''), custom('Where did you hear about us?', 'LinkedIn'), custom('Have you ever worked under a different name? If yes, please explain.', ''), custom("Please list your emergency contact's name and phone number.", ''), custom("Do you have a driver's license?", ''),
    custom('Do you have any caregiver/nursing/CPR/first aid certifications? If yes, please list them below.', ['', 'No']), custom('We are a member organization of a partnership committed to hiring military spouses. Are you a military spouse? Yes / No / Prefer not to answer', ['', 'No', 'Prefer not to answer']),
    custom('Please list two personal references. Include their full name, relationship to you, current occupation, and a phone number.', ''), LEGAL] },
  SIGNATURE,
];

const make = (name, form) => {
  const all = form.flatMap((s) => s.fields);
  return {
    name,
    url: 'https://careers.hireology.com/haldengrid/2489999/description#application',
    page: () => appPage(APP(form), { title: 'Data Analyst | Halden Grid', head: '<style>body{font:16px Arial;margin:0}main{max-width:700px;margin:20px auto}.relative{position:relative}.floating{position:absolute;left:10px;top:4px;font-size:12px;pointer-events:none}input:not([type=checkbox],[type=radio],[type=file]),select,textarea{width:100%;box-sizing:border-box;min-height:46px;padding:18px 10px 4px}.flex{display:flex;gap:8px}.flex>.relative{flex:0 1 auto}.field{margin:12px 0}.invisible{visibility:hidden;position:absolute;overflow:hidden;height:0}.attach label{display:inline-block;position:relative;padding:12px;border:1px solid #888}.ghost{position:absolute;inset:0;width:100%;height:100%;opacity:0}#job-description-toggle{inset:auto;width:1px;height:1px}</style>' }),
    expect: Object.fromEntries(all.map(({ id, want }) => [id, Array.isArray(want) ? (v) => want.includes(v) : typeof want === 'boolean' ? (v) => v === want : want])),
    async human(page) {
      for (const f of all) {
        const answer = f.person ?? [].concat(f.want)[0], at = `#${f.id}${f.level ? '-1-1' : '-0-0'}`;
        if (!answer || answer === f.value) continue;
        await page.waitForSelector(at + (f.type === 'radio' ? '-true' : ''));
        if (f.type === 'file') await pickResume(page, at);
        else if (f.type === 'checkbox') await page.click(at);
        else if (f.type === 'monthyear') { await page.select(at, answer.slice(5)); await page.select(`${at}-year`, answer.slice(0, 4)); }
        else if (f.options) await page.select(at, await page.$eval(at, (s, t) => [...s.options].find((o) => o.text === t).value, answer));
        else if (f.type === 'date') { const [y, m, d] = answer.split('-'); await page.click(at, { offset: { x: 14, y: 28 } }); await page.keyboard.type(m + d + y); }
        else { await page.click(at); await page.type(at, answer); }
      }
    },
  };
};

export default [make('Hireology — job in Florida, applicant in Texas', FLORIDA), make('Hireology — long questionnaire, job in New York', NEW_YORK)];
