/* The form of recruiterflow.com, bundled by _form.mjs. Tags, class names, ids and handlers follow the page's public script. */
import { useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Select, { components as C } from 'react-select';
import DatePicker from 'react-datepicker';
import intlTelInput from 'intl-tel-input/intlTelInputWithUtils';

const D = window.applyJobData, COUNTRIES = ['Afghanistan', 'Albania', 'Canada', 'Germany', 'India', 'Mexico', 'Pakistan', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay'];
const Req = ({ on }) => (on ? <span className="required">*</span> : null);
const Label = ({ text, must }) => <p className="form-label">{text} <Req on={must} /></p>;
const Btn = ({ kind = 'outline-primary', className, ...rest }) => <button type="button" className={`rf-careers-custom-btn-${kind} ${className} btn btn-${kind}`} {...rest} />;
const Fold = ({ title, open, flip }) => <div className="input-section-container" onClick={flip}><div className="section-title">{title}</div><div className="section-icon-wrapper" style={{ transform: open ? '' : 'rotate(180deg)', transition: 'transform 0.3s ease-out' }}><i className="fa-solid fa-chevron-up" /></div></div>;

/** Enter never picks or sends anything here: it goes to the next box. */
const next = (e) => {
  if (e.target.tagName === 'TEXTAREA' || e.key !== 'Enter' || e.shiftKey) return;
  e.preventDefault();
  const all = [...document.querySelectorAll('input, textarea')];
  for (let i = all.indexOf(e.target) + 1; i < all.length; i++) if ((all[i].id || all[i].className) && all[i].id !== 'fileInput' && !all[i].className.includes('date')) { all[i].focus(); return; }
};

function List({ multi, isClearable = true, components, ...rest }) {
  const words = multi ? 'Clear All' : 'Clear';
  const Option = (p) => <C.Option {...p}>{multi
    ? <div className="custom-multi-select-option"><div className="custom-checkbox"><input type="checkbox" id={`checkbox-${p.data.label}`} checked={p.isSelected} readOnly /></div>{p.data.label}</div>
    : <div className="custom-single-select-option">{p.data.label}{p.isSelected && <i className="fa-regular fa-check check-icon" />}</div>}</C.Option>;
  return <Select isMulti={multi} isClearable={isClearable} onKeyDown={next} menuPortalTarget={document.body} menuPosition="fixed" menuPlacement="bottom" menuShouldBlockScroll
    {...(multi ? { closeMenuOnSelect: false, hideSelectedOptions: false, blurInputOnSelect: false } : {})} styles={{ control: (s) => ({ ...s, minHeight: 57 }), menuPortal: (s) => ({ ...s, zIndex: 99999 }) }}
    components={{ IndicatorSeparator: () => null, ClearIndicator: (p) => <div className="custom-clear-indicator"><C.ClearIndicator {...p}>{words}</C.ClearIndicator></div>, Option, ...components }} {...rest} />;
}

const commas = (v) => (v ? String(parseInt(v, 10)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '');
const digits = (v) => v.replace(/,/g, '').split('.')[0].replace(/\D+/g, '');
const noSigns = (e) => { if (/^[-.,]$/.test(e.key)) e.preventDefault(); next(e); };
const Amount = ({ name, ...rest }) => <input type="text" autoComplete="on" name={name} id={name} className="input-styles number-input " onKeyDown={noSigns} {...rest} />;
const money = { IndicatorSeparator: () => null, SingleValue: (p) => <C.SingleValue {...p}><div className="label-with-flag-wrapper"><span className="flag" />{p.data.icon} {p.data.value}</div></C.SingleValue>, Option: (p) => <C.Option {...p}><div className="custom-single-select-option"><div className="label-with-flag-wrapper"><span className="flag" /> {p.data.value}</div></div></C.Option> };
const Currency = (p) => <div className="flag-currency-select"><List name="currency" isClearable={false} placeholder="$ (Currency)" options={D.currencies} components={money} {...p} /></div>;

/** intl-tel-input with the visitor's country; what is sent is taken on keyup only. */
function Phone({ onChange }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current, iti = intlTelInput(el, { initialCountryLookup: () => new Promise((r) => setTimeout(() => r(D.visitor), 250)), separateDialCode: true, countrySearch: false, strictMode: false, formatAsYouType: true });
    const up = () => onChange(iti.getNumber().replace('+', '').replace(/\s/g, ''));
    el.addEventListener('keyup', up);
    return () => el.removeEventListener('keyup', up);
  }, []);
  return <input ref={box} className="input-styles phone-number-input " id="user-phone" placeholder="Enter phone number" type="tel" name="personal_info.phone" autoComplete="on" onKeyDown={next} />;
}

/** Months are only picked: every typed key is stopped. */
const Month = ({ which, value, onChange, className, ...rest }) => <div className={`${which}-date-wrapper`}><DatePicker selected={value || null} onChange={onChange} onKeyDown={(e) => { next(e); e.preventDefault(); }} placeholderText={which === 'start' ? 'Start Date' : 'End Date'} className={`input-styles ${which}-date-picker `} popperClassName={`${which}-date-picker-popper`} showMonthYearPicker dateFormat="MMM yyyy" {...rest} />{value && <div className="single-date-clear-indicator" onClick={() => onChange('')}>Clear</div>}</div>;
const Text = ({ name, id, ...rest }) => <input type="text" autoComplete="on" name={name} id={id} className="input-styles " onKeyDown={next} {...rest} />;

function Entry({ job, i, v, last, must, set, remove }) {
  const [now, setNow] = useState(false), dates = { startDate: v.from || null, endDate: v.to || null }, kind = job ? 'experience' : 'education';
  const names = job ? [['company', 'candidate_profile.company-name.', 'rf-application-form-company', 'Company Name'], ['title', 'candidate_profile.designation.', 'rf-application-form-title', 'Title']] : [['school', 'candidate_profile.school.', 'rf-application-form-school', 'School Name'], ['degree', 'candidate_profile.degree.', 'rf-application-form-degree', 'Degree']];
  return <div className={`${kind}-input-wrapper`}>{i === 0 ? <Label text={job ? 'Experience' : 'Education'} must={must} /> : <p className="form-label" />}<div className="common-input-wrapper"><div className={job ? 'experience-company-title-container' : 'education-school-degree-container'}>
    {names.map(([key, name, id, hint]) => <Text key={key} name={name + i} id={id} placeholder={hint} value={v[key]} onChange={(e) => set(key, e.target.value)} />)}
    {job && last && <div className="is-current-custom-checkbox-container " onClick={() => { setNow(!now); set('to', ''); }}><input type="checkbox" id="data-policy" className="policy-checkbox" name="data-policy" checked={now} readOnly />{'   '}<label className="current-checkbox-label">I am currently working in this role</label></div>}
    <div className="date-picker-container"><Month which="start" value={v.from} onChange={(d) => set('from', d)} selectsStart {...dates} maxDate={v.to || new Date()} />{!now && <Month which="end" value={v.to} onChange={(d) => set('to', d)} selectsEnd {...dates} minDate={v.from || undefined} maxDate={new Date()} />}</div>
    {i > 0 && <Btn id={`remove-${kind}-button`} className={`remove-${kind}-button`} onClick={remove}><i className="fa-regular fa-trash-xmark" /> Remove</Btn>}</div></div></div>;
}
const EMPTY = { jobs: { company: '', title: '', from: '', to: '' }, schools: { school: '', degree: '', from: '', to: '' } };
const entries = (s, a) => ({ ...s, [a.list]: a.add ? [...s[a.list], EMPTY[a.list]] : a.remove != null ? s[a.list].filter((x, i) => i !== a.remove) : s[a.list].map((x, i) => (i === a.i ? { ...x, [a.key]: a.value } : x)) });

/** The box stays; what is around it changes. The parsed resume then fills what is still empty. */
function Drop({ files, setFiles, busy, setBusy, onParsed, must }) {
  const box = useRef(null), again = () => { box.current.value = ''; box.current.click(); };
  const take = (e) => { const f = e.target.files?.[0]; if (!f || busy) return; setBusy(true); window.__uploads = (window.__uploads ?? 0) + 1; setTimeout(() => { onParsed(D.parsed); setBusy(false); setFiles([f.name]); }, 900); };
  return <div className="form-dnd-container"><div className="form-label dnd-label"><p className="form-label">Upload Resume <Req on={must} /></p></div><div className="common-input-wrapper"><div className={`rf-careers-dnd-file-container-handler-wrapper ${busy ? 'loading' : ''}`} onClick={() => { if (!busy && !files.length) box.current.click(); }}>{busy && <div className="spinner-icon"><i className="fa-spinner" /></div>}<div className="dnd-file-input-container">
    {files.length ? <div className="file-list-container"><div className="file-list"><div className="file-list-item">{files[0].slice(0, 35)} <span className="x" onClick={() => { box.current.value = ''; setFiles([]); }}><i className="fa-solid fa-xmark file-remove-icon" /></span></div></div><div className="file-action-container"><div className="file-action" onClick={again}>Change file</div></div></div>
      : <div className="dnd-support-wrapper"><div className="dnd-file-input-label-wrapper"><div className="dnd-file-input-label"><span className="dnd-label-title">Drag & drop resume/CV or </span><span>Upload <span className="hidden-on-desktop">file</span></span></div></div><div className="dnd-file-input-description" onClick={(e) => e.stopPropagation()}>Supports doc, docx, txt, rtf & pdf only, smaller than 10MB</div></div>}
    <input ref={box} type="file" id="fileInput" style={{ display: 'none' }} onChange={take} accept=".doc,.docx,.txt,.rtf,.pdf" /></div></div></div></div>;
}

const YesNo = ({ value, set }) => <div className="yes-no-inputs">{['yes', 'no'].map((v) => <button key={v} className={`input-styles ${v}-input ${value === v ? 'selected' : ''} `} onClick={(e) => { e.preventDefault(); set(v); }} onKeyDown={next}>{v === 'yes' ? 'Yes' : 'No'}</button>)}{value && <div className="yes-no-clear-indicator" onClick={() => set('')}>Clear</div>}</div>;
const Day = ({ value, set }) => { const at = useRef(null); return <div className="date-picker-input-custom-wrapper"><DatePicker ref={at} selected={value || null} onChange={(d) => set(d)} onKeyDown={(e) => { next(e); e.preventDefault(); }} placeholderText="Select Date" className="input-styles single-date-picker " showMonthDropdown showYearDropdown dateFormat="dd MMM yyyy" /><div className="calender-icon" onClick={() => { at.current.setOpen(true); at.current.setFocus(); }}><i className="fa-light fa-calendar" /></div>{value && <div className="custom-single-date-clear-indicator " onClick={() => set('')}>Clear</div>}</div>; };
const WRAP = { select: 'single-select', multi: 'multi-select', range: 'currency-range-select-number', money: 'currency-select-number', yesno: 'yes-no', area: 'text-area', date: 'date' };
function Question({ q, value: v = '', set }) {
  const options = q.options?.map((o) => ({ value: o, label: o })), id = `rf-application-form-${q.kind === 'range' ? 12 : q.kind === 'money' ? 5 : 1}`, now = v || { currency: D.currencies[0], min: '', max: '', amount: '' };
  const amount = (key) => ({ value: commas(now[key]), onChange: (e) => set({ ...now, [key]: digits(e.target.value) }) });
  const inner = {
    select: () => <List value={v} options={options} placeholder="Click to view options" onChange={set} />, multi: () => <List multi value={v} options={options} placeholder="Click to view options" onChange={set} />,
    yesno: () => <YesNo value={v} set={set} />, date: () => <Day value={v} set={set} />, area: () => <textarea className="input-styles text-area-input " placeholder="Enter text here" value={v} onChange={(e) => set(e.target.value)} />,
    text: () => <Text name={id} id={id} placeholder="Enter text here" value={v} onChange={(e) => set(e.target.value)} />,
  }[q.kind];
  const wrap = `${WRAP[q.kind] ?? 'text'}-input-wrapper`, label = <Label text={q.label} must={q.must} />, currency = <Currency value={now.currency} onChange={(c) => set({ ...now, currency: c })} />;
  if (q.kind === 'range') return <div className={wrap}>{label}<div className="currency-range-select-number-input">{currency}<div className="common-input-wrapper"><div className="range-inputs"><Amount name={`money-start-input-${id}`} placeholder="Min" {...amount('min')} />-<Amount name={`money-end-input-${id}`} placeholder="Max" {...amount('max')} /></div></div></div></div>;
  if (q.kind === 'money') return <div className={wrap}>{label}<div className="currency-select-number-input">{currency}<div className="common-input-wrapper"><Amount name={`money-input-${id}`} placeholder="Enter amount" {...amount('amount')} /></div></div></div>;
  return <div className={wrap}>{label}<div className="common-input-wrapper">{inner()}</div></div>;
}

const two = (n) => String(n).padStart(2, '0'), my = (d) => (d ? `${two(d.getMonth() + 1)}-${d.getFullYear()}` : ''), ymd = (d) => (d ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}` : '');
function sent({ me, summary, list, answers, files, agreed }) {
  const out = { ...Object.fromEntries(Object.entries(me).map(([k, v]) => [`personal_info.${k}`, v?.value ?? v])), 'candidate_profile.summary': summary, 'candidate_profile.resume': files[0] ?? '', uploads: window.__uploads ?? 0, 'mandatory-opt-in-checkbox': agreed ? 'on' : '' };
  list.jobs.forEach((j, i) => Object.assign(out, { [`company.${i}`]: j.company, [`title.${i}`]: j.title, [`from.${i}`]: my(j.from), [`to.${i}`]: my(j.to) }));
  list.schools.forEach((s, i) => Object.assign(out, { [`school.${i}`]: s.school, [`degree.${i}`]: s.degree, [`school-from.${i}`]: my(s.from), [`school-to.${i}`]: my(s.to) }));
  for (const q of D.questions) { const v = answers[q.key] ?? ''; if (/range|money/.test(q.kind)) Object.assign(out, { [`${q.key}.currency`]: (v.currency ?? D.currencies[0]).value, [`${q.key}.min`]: v.min ?? '', [`${q.key}.max`]: v.max ?? '', [`${q.key}.amount`]: v.amount ?? '' }); else out[q.key] = Array.isArray(v) ? v.map((o) => o.value) : q.kind === 'date' ? ymd(v) : v?.value ?? v; }
  return out;
}

function Form() {
  const [me, setMe] = useState({ first_name: '', last_name: '', email: '', phone: '', city: '', state: '', country: '', postal_code: '', linkedin_profile: '' }), [summary, setSummary] = useState(''), [answers, setAnswers] = useState({}), [files, setFiles] = useState([]), [busy, setBusy] = useState(false), [agreed, agree] = useState(false);
  const [list, edit] = useReducer(entries, { jobs: [EMPTY.jobs], schools: D.education === false ? [] : [EMPTY.schools] }), [open, setOpen] = useState({ me: true, profile: true, more: D.questions.some((q) => q.must) });
  const put = (key) => (e) => setMe((m) => ({ ...m, [key]: e?.target ? e.target.value : e ?? '' })), fold = (key) => () => setOpen({ ...open, [key]: !open[key] }), shown = (on) => ({ display: on ? 'flex' : 'none' });
  const parsed = (p) => setMe((m) => { const out = { ...m }; if (!m.first_name && !m.last_name) [out.first_name, out.last_name] = p.name.split(' '); if (!m.email) out.email = p.email; if (!m.phone) { document.querySelector('#user-phone').value = p.phone; out.phone = p.phone; } if (!m.linkedin_profile) out.linkedin_profile = p.linkedin; return out; });
  window.__answers = () => sent({ me, summary, list, answers, files, agreed });
  const each = (kind, job) => list[kind].map((v, i, all) => <Entry key={i} job={job} i={i} v={v} last={i === all.length - 1} must={job && i === 0} set={(key, value) => edit({ list: kind, i, key, value })} remove={() => edit({ list: kind, remove: i })} />);
  return <div id="rf-application-form-scroll-target" className="rf-careers-apply-to-job-form-container"><div className="apply-to-job-form-container-wrapper"><div className="apply-to-job-form-header"><div className="form-header-title">Apply to Job</div><div className="form-header-title-description">You can choose to drop your resume to complete your application faster. You can still fill your profile manually.</div></div><div className="apply-to-job-form-inputs-container"><form>
    <Drop files={files} setFiles={setFiles} busy={busy} setBusy={setBusy} onParsed={parsed} must />
    <Fold title="Personal Information" open={open.me} flip={fold('me')} /><div className="basic-info-inputs-container" style={shown(open.me)}>
      <div className="full-name-input-wrapper"><Label text="Full Name" must /><div className="full-name-inputs-wrapper"><div className="common-input-wrapper"><Text name="personal_info.first_name" id="rf-application-form-first-name" placeholder="First name" value={me.first_name} onChange={put('first_name')} /></div><div className="common-input-wrapper"><Text name="personal_info.last_name" id="rf-application-form-last-name" placeholder="Last name" value={me.last_name} onChange={put('last_name')} /></div></div></div>
      <div className="email-input-wrapper"><Label text="Email" must /><div className="common-input-wrapper"><Text type="email" name="personal_info.email" id="rf-application-form-email" placeholder="Email address" value={me.email} onChange={put('email')} /></div></div>
      <div className="phone-number-input-wrapper"><Label text="Phone" must /><div className="common-input-wrapper"><Phone onChange={put('phone')} /></div></div>
      <div className="location-input-wrapper"><Label text="Location" must /><div className="common-input-wrapper"><div className="location-groups-container"><div className="location-group one"><Text placeholder="City" name="personal_info.location.city" id="rf-application-form-city" value={me.city} onChange={put('city')} /><Text placeholder="State" name="personal_info.location.state" id="rf-application-form-state" value={me.state} onChange={put('state')} /></div><div className="location-group two"><List name="country" placeholder="Country" value={me.country} onChange={put('country')} options={COUNTRIES.map((c) => ({ label: c, value: c }))} /><Text placeholder="Zip code" name="personal_info.location.postal_code" id="rf-application-form-zip" value={me.postal_code} onChange={put('postal_code')} /></div></div></div></div>
      <div className="text-input-wrapper"><Label text="LinkedIn Profile" must /><div className="common-input-wrapper"><Text name="personal_info.linkedin_profile" id="personal-info-input-linkedin_profile" placeholder="Enter LinkedIn profile URL" value={me.linkedin_profile} onChange={put('linkedin_profile')} /></div></div></div>
    <Fold title="Candidate Profile" open={open.profile} flip={fold('profile')} /><div className="candidate-profile-inputs-container " style={shown(open.profile)}><div className="text-area-input-wrapper"><Label text="Summary" /><div className="common-input-wrapper"><textarea className="input-styles text-area-input " placeholder="Enter summary" value={summary} onChange={(e) => setSummary(e.target.value)} /></div></div>
      <div className="experience-inputs-container">{each('jobs', true)}<div className="add-experience-button-container"><Btn id="add-experience-button" className="add-experience-button" onClick={() => edit({ list: 'jobs', add: true })}> +Add Experience</Btn></div></div>
      {D.education !== false && <div className="education-inputs-container">{each('schools', false)}<div className="add-education-button-container"><Btn id="add-education-button" className="add-education-button" onClick={() => edit({ list: 'schools', add: true })}> +Add Education</Btn></div></div>}</div>
    <Fold title="Additional Questions" open={open.more} flip={fold('more')} /><div className="additional-info-inputs-container" style={shown(open.more)}>{D.questions.map((q) => <Question key={q.key} q={q} value={answers[q.key]} set={(v) => setAnswers((a) => ({ ...a, [q.key]: v ?? '' }))} />)}</div>
    <div className="data-policy-checkbox"><div className="custom-checkbox-container " onClick={() => agree(!agreed)}><input type="checkbox" id="data-policy" className="policy-checkbox" name="data-policy" checked={agreed} readOnly />{'   '}<div><p>I agree that my details are kept and that you may contact me about this and similar jobs.</p></div></div></div>
    <div className="submit-button-container"><Btn kind="primary" id="submit-application-button" className="submit-application-button" onClick={() => { window.__submitted = (window.__submitted ?? 0) + 1; }}>Submit application</Btn></div></form></div></div></div>;
}

const apply = <Btn kind="primary" id="job-details-apply-now-button" className="apply-now-button" onClick={() => document.getElementById('rf-application-form-scroll-target').scrollIntoView()}>Apply to Job</Btn>;
createRoot(document.getElementById('react-root')).render(<div className="rf-careers-job-container"><div className="apply-to-job-container"><div className="rf-careers-header-wrapper"><div className="rf-careers-header-container"><Btn id="view-opportunities-button" className="header-opportunities-button"> View Opportunities</Btn></div></div>
  <div className="rf-careers-description-full-width-background"><div className="description-container"><div className="description-header"><div className="job-title-action-wrapper"><div className="title-description-wrapper"><div className="header-title">{D.job}</div><div className="description-tag">Full time</div></div><div className="job-action-wrapper desktop-button">{apply}</div></div><div className="location-text">Austin, TX | Remote</div><div className="social-details-title">Share this job</div></div></div></div>
  <div className="rf-careers-job-description-container"><div><h2>Job Description</h2><p>Turn data from many systems into reports people use.</p><h2>Required Skills and Qualifications</h2><p>SQL and one scripting language.</p></div></div><Form />
  <div className="rf-careers-footer-full-width-background "><div className="powered-by-container"><span className="text-powered-by">Powered by</span>,<span className="text-a">a</span><span className="text-candidate-tracking-system">candidate tracking system</span><span className="text-that-just-works">that just works!</span></div></div></div></div>);
document.getElementById('rf-initial-page-loader').style.display = 'none';
