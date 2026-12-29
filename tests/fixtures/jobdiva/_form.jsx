/* JobDiva's candidate portal, bundled by _form.mjs. Tags, class names, ids and handlers follow the portal's public script. */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

const D = window.jobData;
const LANDS = [['US', 'United States', '+1'], ['CA', 'Canada', '+1'], ['MX', 'Mexico', '+52'], ['AU', 'Australia', '+61'], ['DE', 'Germany', '+49'], ['IN', 'India', '+91'], ['PK', 'Pakistan', '+92'], ['GB', 'United Kingdom', '+44']];
const uuid = () => crypto.randomUUID();

// ── Bootstrap 5.3 as far as the portal uses it: menus that open with a click on their button, windows that keep the focus. ──
const say = (el, what) => el.dispatchEvent(new Event(`${what}.bs.dropdown`, { bubbles: true }));
const menuOf = (b) => b.parentNode.querySelector('.dropdown-menu');
const flip = (b, on) => { say(b, on ? 'show' : 'hide'); b.classList.toggle('show', on); menuOf(b).classList.toggle('show', on); b.setAttribute('aria-expanded', String(on)); say(b, on ? 'shown' : 'hidden'); };
const openMenus = () => [...document.querySelectorAll('[data-bs-toggle="dropdown"].show')];
document.addEventListener('click', (e) => {
  for (const b of openMenus()) if (!e.composedPath().includes(b) && !(menuOf(b).contains(e.target) && /^(?:input|select|option|textarea|form)$/i.test(e.target.tagName))) flip(b, false);
  const b = e.target.closest?.('[data-bs-toggle="dropdown"]');
  if (b) { e.preventDefault(); flip(b, !b.matches('.show')); }
});
document.addEventListener('keydown', (e) => {
  const b = e.target.closest?.('[data-bs-toggle="dropdown"]') ?? openMenus().find((x) => menuOf(x).contains(e.target));
  if (!b || !/^(?:ArrowUp|ArrowDown|Escape)$/.test(e.key)) return;
  if (e.key !== 'Escape') { e.preventDefault(); if (!b.matches('.show')) flip(b, true); } else if (b.matches('.show')) { e.stopPropagation(); flip(b, false); b.focus(); }
}, true);

function Window({ small, children }) {
  const at = useRef(), [id] = useState(uuid);
  useEffect(() => {
    const win = at.current, keep = (e) => { if (e.target !== document && !win.contains(e.target) && !e.target.closest?.('[data-hasanify-ignore]')) win.focus(); };
    win.focus(); document.addEventListener('focusin', keep);
    return () => document.removeEventListener('focusin', keep);
  }, []);
  return <div className=""><div ref={at} id={id} className="modal fade show" tabIndex="-1" data-bs-backdrop="static" role="dialog" aria-modal="true"><div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable modal-${small ? 'sm' : 'lg'}`}><div className="modal-content">{children}</div></div></div><div className="modal-backdrop fade show" /></div>;
}

// ── The portal's own parts. No label belongs to a box: they only stand above it. ──
const Icon = ({ size = 16 }) => <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 16 16"><path d="M3 6l5 5 5-5z" /></svg>;
const Button = ({ variant = '', className, ...rest }) => <button type="button" className={`btn jd-btn${variant && `-${variant}`}`} {...rest} />;
const Layout = ({ label, required, error, children }) => <div className="jd-form-layout">{label && <label className={`jd-label${error ? ' error' : ''}`}>{label}{required ? <span className="jd-text-red ml-1">*</span> : ''}</label>}{children}{error && <label className="jd-formfeed-error">{error}</label>}</div>;
const Text = ({ label, required, error, type = 'text', max, ...rest }) => <Layout {...{ label, required, error }}><input type={type} required={required} maxLength={max} className={`form-control jd-form${error ? ' jd-form-error' : ''}`} onClick={type === 'date' ? (e) => e.target.showPicker?.() : undefined} {...rest} /></Layout>;
/** The id is a new one with every drawing. */
function Tick({ name, checked, onChange }) { const id = uuid(); return <label className="jd-checkbox"><input type="checkbox" id={id} checked={!!checked} onChange={onChange} /><Icon /><label htmlFor={id}>{name}</label></label>; }

/** A button without words until something is chosen; letters and arrows only move the mark, a click chooses. */
function Choose({ label, required, error, options, value, multiple, onChange }) {
  const box = useRef(), [[id, menu]] = useState(() => [uuid(), uuid()]), [mark, setMark] = useState(0);
  const chosen = options.filter((o) => (multiple ? value.includes(o.value) : o.value === value));
  useEffect(() => {
    const keys = (e) => setMark((n) => (e.key === 'ArrowUp' ? Math.max(0, n - 1) : e.key === 'ArrowDown' ? Math.min(options.length - 1, n + 1) : e.key.length === 1 ? Math.max(0, options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))) : n));
    const on = () => document.addEventListener('keyup', keys), off = () => document.removeEventListener('keyup', keys), el = box.current;
    el.addEventListener('shown.bs.dropdown', on); el.addEventListener('hide.bs.dropdown', off);
    return () => { off(); el.removeEventListener('shown.bs.dropdown', on); el.removeEventListener('hide.bs.dropdown', off); };
  }, []);
  const take = (o) => onChange(!multiple ? o.value : value.includes(o.value) ? value.filter((v) => v !== o.value) : [...value, o.value]);
  const rows = options.map((o, i) => <a key={o.value} className={`dropdown-item${chosen.includes(o) ? ' selected' : ''}${mark === i ? ' highlighted' : ''}`} onClick={() => take(o)}>{multiple && <input type="checkbox" checked={chosen.includes(o)} onChange={() => take(o)} style={{ marginRight: 8 }} />}{o.label}</a>);
  return <Layout {...{ label, required, error }}><div className="dropdown jd-form-select" id={id} ref={box}><button type="button" data-bs-toggle="dropdown" aria-expanded="false" data-bs-auto-close="true" className={`jd-form${error ? ' jd-form-error' : ''}`}><span><span className="text-truncate">{chosen.length ? chosen.map((o) => o.label).join(', ') : <span style={{ color: '#999' }} />}</span><Icon size={12} /></span></button>
    <div className="dropdown-menu">{multiple ? <div><form id={menu}>{rows}</form></div> : <div id={menu}>{rows}</div>}</div></div></Layout>;
}

function Phone({ label, value, error, onChange }) {
  const [[id, menu]] = useState(() => [uuid(), uuid()]), land = LANDS.find(([c]) => c === value.country);
  return <Layout {...{ label, error }}><div className="d-flex gap-12"><div className={`jd-form jd-form-phone${error ? ' jd-form-error' : ''}`}><div className="dropright" id={id}><button type="button" data-bs-toggle="dropdown" data-offset="-4,0" aria-expanded="false"><span className="jd-svg-span-5"><Icon /><Icon size={8} /></span></button>
    <div className="dropdown-menu"><div><div id={menu}>{LANDS.map(([c, name]) => <span key={c} className={`dropdown-item${c === value.country ? ' selected' : ''}`} onClick={() => onChange({ ...value, country: c })}><Icon /><span>{name}</span></span>)}</div></div></div></div>
    <div>{land[2]}</div><input type="tel" value={value.phone} onChange={(e) => onChange({ ...value, phone: e.target.value })} autoComplete="tel" className="jd-form" /></div></div></Layout>;
}

/** react-dropzone 4: the whole area opens the file window; the box itself lies invisible over it. */
function Upload({ label, file, onDrop, onRemove }) {
  const at = useRef();
  const taken = (e) => { const f = (e.dataTransfer ?? e.target).files[0]; if (f && ['rtf', 'docx', 'doc', 'pdf', 'html', 'htm', 'txt'].includes(f.name.split('.').pop())) onDrop(f); };
  return <Layout label={label} required><div className="d-flex flex-column gap-8"><div className="jd-dropzone" aria-disabled="false" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); taken(e); }} onClick={() => { at.current.value = null; at.current.click(); }}><Icon /><div className="text-center">Drag and drop a file<br /><span className="jd-dropzone-text">or browse your device</span></div>
    <input ref={at} accept="" type="file" autoComplete="off" onClick={(e) => e.stopPropagation()} onChange={taken} style={{ position: 'absolute', inset: 0, opacity: 0.00001, pointerEvents: 'none' }} /></div>
    {file && <div className="jd-dropzone-filecard"><span>{file.name}</span><span onClick={onRemove}><Icon /></span></div>}</div></Layout>;
}

const Radio = ({ name, value, label, form, take }) => <div className="radio-button" onClick={(e) => take(e.currentTarget.querySelector('input'))}><input value={value} checked={form[name] === value} name={name} type="radio" /><span className="radio-buttons-label">{label}</span></div>;
const Radios = ({ title, name, rows, ...rest }) => <div className="radio-buttons-div"><div className="eeo-label">{title} <span className="eeo-label-mandatory">*</span></div>{rows.map(([value, label]) => <Radio key={value} {...{ name, value, label, ...rest }} />)}</div>;
const EEO = [
  { keys: ['gender', 'ethnicity', 'race'], lists: [['Sex', 'gender', [['1,1', 'Female'], ['1,2', 'Male'], ['1,3', 'I do not wish to provide this information']]], ['Ethnicity', 'ethnicity', [['10,1', 'Hispanic or Latino '], ['10,2', 'Not Hispanic or Latino'], ['10,3', 'I do not wish to provide this information']]],
    ['Race', 'race', [['2,5', 'White'], ['2,3', 'Black or African American'], ['2,6', 'Native Hawaiian or other Pacific Islander'], ['2,2', 'Asian'], ['2,1', 'American Indian or Alaskan Native'], ['2,7', 'Two or more races'], ['2,8', 'I do not wish to provide this information']]]] },
  { keys: ['veteran'], lists: [['Protected Veteran Status', 'veteran', [['6,1', 'I identify as one or more of the classifications of protected veteran listed above'], ['6,2', 'I am not a protected veteran'], ['6,3', 'I do not wish to provide this information']]]] },
  { keys: ['disability'], lists: [['Please check one of the boxes below: ', 'disability', [['5,1', 'Yes, I have a disability, or have had one in the past'], ['5,2', 'No, I do not have a disability and have not had one in the past'], ['5,3', 'I do not want to answer']]]] },
];

const EMPTY = { firstname: '', lastname: '', email: '', phones: { country: 'US', phone: '' }, phoneconsent: '', resume: null };
function Application({ close }) {
  const [form, setForm] = useState(EMPTY), [asked, setAsked] = useState(D.questions.map((q) => ({ value: q.kind === 'several' ? [] : '', ...q }))), [wrong, setWrong] = useState({}), [step, setStep] = useState('form'), [eeo, setEeo] = useState({});
  const put = (key, value, error) => { setForm((f) => ({ ...f, [key]: value })); if (error !== undefined) setWrong((w) => ({ ...w, [key]: error })); };
  const must = (key) => (e) => put(key, e.target.value, e.target.value ? '' : 'This field cannot be empty');
  const isMail = (v) => /^\S+@\S+\.[a-z]{2,}$/i.test(v), isPhone = ({ country, phone }) => !/^(?:US|CA)$/.test(country) || /^\+?1?\s*?\(?\d{3}(?:\)|[-|\s])?\s*?\d{3}[-|\s]?\d{4}$/.test(phone);
  const answer = (i, value) => setAsked((all) => all.map((q, n) => (n === i ? { ...q, value, error: q.must && !value.length ? 'This field is required' : q.kind === 'currency' && value && !/^(\d{1,3}(,\d{3})*|\d+)(\.\d{1,2})?$/.test(value) ? 'Please enter a valid currency number' : '' } : q)));
  const ready = form.firstname && form.lastname && form.email && form.resume && !Object.values(wrong).some(Boolean) && asked.every((q) => !q.must || q.value.length);
  const words = (q) => (q.options ? (q.kind === 'several' ? q.value : q.value.trim()) : q.value);
  window.__answers = () => ({ firstname: form.firstname, lastname: form.lastname, email: form.email, phone: form.phones.phone.replace(/\D/g, ''), country: form.phones.country, sms: form.phoneconsent ? 'yes' : '', resume: form.resume?.name ?? '', ...Object.fromEntries(asked.map((q) => [q.key, words(q)])), ...eeo, canSend: step === 'form' && ready ? 'yes' : '', step: String(step) });
  const send = () => { setStep('sending'); setTimeout(() => { window.__submitted = (window.__submitted ?? 0) + 1; setForm(EMPTY); setStep('sent'); }, 700); };
  if (step === 'sent' || step === 'thanks') return <Window><div className="modal-header-hc"><div className="modal-header-main-2"><div className="job-app-title-1" /></div></div><div className="modal-body-main notranslate"><div className="row"><div className="col-12 text-center font-weight-bold">{step === 'sent' ? "You've applied! Good luck!" : 'Thank you!'}</div><div className="col-12 mt-3 text-center"><Button variant="outline" onClick={() => (step === 'sent' && D.eeo ? setStep(0) : close())}>{step === 'sent' && D.eeo ? 'Next' : 'Return to Open Jobs'}</Button></div></div></div></Window>;
  if (typeof step === 'number') return <Window><div className="modal-header-hc"><div className="modal-header-main-2"><div className="job-app-title-1">EEO Form</div></div></div><div className="modal-body-main notranslate"><div className="job-app-main"><div className="eeo-body"><div className="eeo-para">Completing this form is voluntary. Your answer is confidential.<br /><br />If you are willing to self-identify, please complete the following:</div>{EEO[step].lists.map(([title, name, rows]) => <Radios key={name} {...{ title, name, rows, form: eeo, take: (el) => setEeo((f) => ({ ...f, [el.name]: el.value })) }} />)}</div></div></div>
    <div className="job-app-btns"><div className="job-app-btn"><Button variant="outline" onClick={() => (step ? setStep(step - 1) : close())}>Back</Button></div><div className="job-app-btn"><Button disabled={!EEO[step].keys.every((k) => eeo[k])} onClick={() => setStep(step < 2 ? step + 1 : 'thanks')}><span className="jd-svg-span-10">{step < 2 ? 'Next' : 'Save'}</span></Button></div></div></Window>;
  return <Window><div className="modal-header-hc"><div className="modal-header-main"><div className="job-app-title-1">My Application</div><span className="job-app-title-2 a-link notranslate">{D.job}</span></div></div>
    <div className="modal-body-main notranslate"><div className="job-app-main"><div className="col-12 py-0 jd-app-section pl-0"><span className="jd-svg-span-10"><Icon />{D.rate}</span><span className="jd-svg-span-10"><Icon />{D.place}</span></div><div className="job-app-subtitle">Requirements to apply:</div></div>
      <div><div className="job-app-main"><div className="job-app-main-text-fields">
        <div className="job-app-text-field"><Text label="First Name" value={form.firstname} onChange={must('firstname')} required error={wrong.firstname} /></div>
        <div className="job-app-text-field"><Text label="Last Name" value={form.lastname} onChange={must('lastname')} required error={wrong.lastname} /></div>
        <div className="job-app-text-field"><Text label="Email" value={form.email} onChange={(e) => put('email', e.target.value, !e.target.value ? 'This field cannot be empty' : isMail(e.target.value) ? '' : 'Invalid email')} onBlur={() => setWrong((w) => ({ ...w, email: isMail(form.email) ? '' : 'Invalid email' }))} onFocus={() => setWrong((w) => ({ ...w, email: '' }))} required error={wrong.email} /></div>
        <div className="job-app-text-field"><Phone label="Phone" value={form.phones} onChange={(v) => put('phones', v, v.phone && !isPhone(v) ? 'Invalid Phone number' : '')} error={wrong.phones} /></div>
        <div><Tick name="I consent to receive employment-related text messages to this number" checked={form.phoneconsent} onChange={(e) => put('phoneconsent', e.target.checked)} /><span style={{ margin: '20px 0', display: 'block' }}>By checking this box, you consent to receive <b>employment-related text messages</b> from <strong>{D.agency}</strong> at the number provided. You can unsubscribe at any time by replying STOP.</span></div>
      </div></div>
      <Upload label="Upload Your Resume" file={form.resume} onDrop={(f) => put('resume', f, '')} onRemove={() => put('resume', null, 'Please upload a resume')} />
      {asked.length > 0 && <div className="job-app-main"><div className="job-app-main-text-fields">{asked.map((q, i) => <div key={q.key} className="job-app-text-field">{q.options
        ? <Choose label={q.ask} required={q.must} error={q.error} multiple={q.kind === 'several'} value={q.value} options={q.options.map((o) => ({ label: o, value: o }))} onChange={(v) => answer(i, v)} />
        : <Text label={q.ask} required={q.must} error={q.error} type={q.kind === 'date' ? 'date' : 'text'} max={q.kind === 'currency' ? 12 : undefined} value={q.value} onChange={(e) => answer(i, e.target.value)} />}</div>)}</div></div>}</div></div>
    <div className="job-app-btns"><div className="job-app-btn"><Button variant="outline" onClick={close}>Cancel</Button></div><div className="job-app-btn"><Button variant="mobile" disabled={!ready || step === 'sending'} onClick={send}><span className="jd-svg-span-10">{step === 'sending' ? 'Submitting...' : <><Icon size={14} />Submit Application</>}</span></Button></div></div></Window>;
}

function Portal() {
  const [open, setOpen] = useState('');
  return <div className="d-flex flex-column"><div className="row"><div className="col ml-auto d-flex"><a className="jd-nav-label mr-2" href="#/">Search Jobs</a><a className="jd-nav-label mx-2" href="#/login">Sign In</a><a className="jd-nav-label mx-2" href="#/signup">Register With Us</a></div></div>
    <div className="row py-3"><div className="col-auto jd-jobnav"><a href="#/"><Button variant="colored"><span className="jd-svg-span-5"><Icon size={12} />Job List</span></Button></a></div></div>
    <div className="row"><div className="col-12 py-2"><span className="jd-job-title">{D.job}<span className="jd-job-refno">#{D.ref}</span></span></div><div className="col-12 py-2 jd-details-section"><span className="jd-svg-span-10"><Icon />{D.rate}</span><span className="jd-svg-span-10"><Icon />{D.place}</span><span className="jd-svg-span-10"><Icon />Contract</span></div></div>
    <div className="row py-3"><div className="col-auto"><Button onClick={() => setOpen('how')}><span className="jd-svg-span-10"><Icon size={14} />Apply Now</span></Button></div><div className="col-auto ml-auto hideshow-jd-socialnetwork"><div className="mr-1"><label className="text-muted font-weight-bold mb-0">Share on</label></div></div></div>
    <div className="row"><div className="col-12 py-3"><span className="jd-desc-title">Job Description</span></div><div className="col-12"><p>Our client, an insurer, needs an analyst who turns claims data into reports its managers read.</p><p>SQL and one of Python or R. Six months, may be extended.</p></div></div>
    {open === 'how' && <Window small><div className="modal-body"><strong>You're almost there!</strong><br />How would you like to apply?<div className="d-flex flex-column gap-16" style={{ paddingTop: 25 }}><Button>Sign Into My Account</Button><Button>Create an Account + Apply</Button><Button onClick={() => setOpen('application')}>Quick Apply (No Account)</Button></div></div><div className="modal-footer justify-content-start"><Button variant="outline" onClick={() => setOpen('')}>Cancel</Button></div></Window>}
    {open === 'application' && <Application close={() => setOpen('')} />}</div>;
}
createRoot(document.getElementById('root')).render(<Portal />);
