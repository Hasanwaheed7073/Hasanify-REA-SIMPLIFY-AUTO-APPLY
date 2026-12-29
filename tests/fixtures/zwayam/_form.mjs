/**
 * Zwayam's career site (https://<company>.openings.co/job-view/<job>?id=<number>, <company>.zwayam.com, or the employer's own
 * domain; the data comes from public.zwayam.com). "Apply Now" puts the form where the button was; "Submit General Application"
 * (shown when no job matches) opens one in a window.
 *
 * From the site's own public scripts, complete: both forms with every word, tag, placeholder and aria-label, their order, checks and
 * error texts, what the resume reader may overwrite, the messages after sending, and that the form is then emptied and closed.
 * From the real page: the frame around them (header, footer, page title, message area). Real libraries: React, Headless UI.
 * Not from there: what the resume reader finds (it reads old or half facts here, as such readers do), how long it takes, the job,
 * the employer, the look of the message box (sonner, by hand), most of the style.
 */
import { appPage } from '../../harness/pages.mjs';

const APP = (cfg) => `
import React, { useState, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, DialogPanel, DialogTitle, Input, Transition } from '@headlessui/react';
const cfg = ${JSON.stringify(cfg)};
const TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const EMPTY = { firstName: '', lastName: '', email: '', phone: '', currentLocation: '', totalExp: '', dateOfBirth: null, resume: null };
const box = 'w-full bg-white text-base font-medium leading-6 text-zinc-900 focus:outline-none border border-zinc-300 rounded-lg h-10 px-3 py-2';
/** Their text box: it keeps a value of its own, but the form's value wins. */
function Box({ placeholder = '', defaultValue = '', onChange, className = '', ...rest }) {
  const [own, setOwn] = useState(defaultValue);
  return <Input type="text" value={own} onChange={(e) => { setOwn(e.target.value); onChange?.(e); }} placeholder={placeholder} className={box + ' ' + className} {...rest} />;
}
const iso = (d) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().split('T')[0] : '');
const DateBox = ({ selected, onChange, maxDate }) => <div className="relative"><div className="relative"><input type="date" value={iso(selected)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value + 'T00:00:00') : null)} max={iso(maxDate)} className="w-full px-3 py-2 text-left bg-white border rounded-lg border-slate-300" /></div></div>;
const Wrong = ({ message }) => (message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null);
const Star = () => <span className="text-red-500">*</span>;
const say = (title, description) => window.dispatchEvent(new CustomEvent('say', { detail: { title, description, id: Math.random() } }));
function Messages() {
  const [all, setAll] = useState([]);
  React.useEffect(() => { const on = (e) => { setAll((a) => [...a, e.detail]); setTimeout(() => setAll((a) => a.filter((x) => x !== e.detail)), 5000); }; window.addEventListener('say', on); return () => window.removeEventListener('say', on); }, []);
  return <section aria-label="Notifications alt+T" tabIndex={-1} aria-live="polite" aria-relevant="additions text" aria-atomic="false">{all.length > 0 && <ol data-sonner-toaster="true" style={{ position: 'fixed', right: 20, top: 20, zIndex: 999 }}>{all.map((m) => <li key={m.id} data-sonner-toast="" tabIndex={0} style={{ background: '#fff', border: '1px solid #ccc', padding: 12 }}><div data-content=""><div data-title="">{m.title}</div><div data-description="">{m.description}</div></div></li>)}</ol>}</section>;
}
/** The unlucky moment: the reader's answer comes just after somebody has filled in the location and left the box. */
if (cfg.unlucky) window.__placeTyped = new Promise((r) => document.addEventListener('focusout', (e) => { if (/Location/.test(e.target.getAttribute('aria-label') ?? '') && e.target.value) setTimeout(r, 60); }, true));
const has = (v) => v != null && String(v).trim() !== '';
function JobForm({ onClose }) {
  const [busy, setBusy] = useState(false), [j, setJ] = useState(EMPTY), [bad, setBad] = useState({}), [reading, setReading] = useState(false);
  const put = (k, v) => { setJ((s) => ({ ...s, [k]: v })); if (bad[k]) setBad(({ [k]: _, ...rest }) => rest); };
  window.__state = () => ({ first: j.firstName, last: j.lastName, email: j.email, phone: j.phone, currentLocation: j.currentLocation, totalExp: j.totalExp, dateOfBirth: iso(j.dateOfBirth), resume: j.resume?.name ?? '' });
  async function take(file) {
    if (!file) return;
    if (!TYPES.includes(file.type)) { say('Invalid File Type', 'Only PDF, DOC, and DOCX files are allowed.'); return; }
    setReading(true); await Promise.race([new Promise((r) => setTimeout(r, cfg.readsFor)), ...(cfg.unlucky ? [window.__placeTyped] : [])]); const t = cfg.reads;
    if (t) { setJ((s) => ({ ...s, resume: file, firstName: t.firstName || s.firstName, lastName: t.lastName || s.lastName, email: t.emailId || s.email, phone: t.phoneNoWithoutCountryCode || s.phone, currentLocation: t.location || s.currentLocation, totalExp: t.experience !== undefined ? String(t.experience) : s.totalExp })); say('Resume Parsed Successfully!', 'Form fields have been auto-filled from your resume.'); }
    else { setJ((s) => ({ ...s, resume: file })); say('Resume uploaded', 'Please fill in the form fields manually.'); }
    setReading(false);
  }
  async function send(e) {
    e.preventDefault(); const t = {};
    if (!j.resume) t.resume = 'Resume is required';
    if (!has(j.firstName)) t.firstName = 'First name is required'; if (!has(j.lastName)) t.lastName = 'Last name is required';
    if (!has(j.email)) t.email = 'Email is required'; if (!has(j.phone)) t.phone = 'Phone number is required'; else if (!/^\\d{10,15}$/.test(j.phone.replace(/\\D/g, ''))) t.phone = 'Enter 10-15 digit phone';
    if (!has(j.currentLocation)) t.currentLocation = 'Current location is required'; if (!has(j.totalExp)) t.totalExp = 'Total experience is required'; if (!j.dateOfBirth) t.dateOfBirth = 'Date of birth is required';
    setBad(t); if (Object.keys(t).length) return;
    setBusy(true); await new Promise((r) => setTimeout(r, 700)); window.__submitted = (window.__submitted ?? 0) + 1; window.__sent = window.__state();
    say('Application Submitted Successfully!', 'Thank you for applying. We will review your application and get back to you soon.'); setJ(EMPTY); onClose();
  }
  const line = (k, label, more = {}, aria = label) => <label className="grid gap-1"><span className="text-sm font-medium inline-flex items-center gap-2">{label}<Star /></span><Box placeholder={label + '*'} value={j[k]} onChange={(e) => put(k, e.target.value)} aria-label={aria} {...more} /><Wrong message={bad[k]} /></label>;
  return <div><form onSubmit={send} className="grid gap-4">
    <div className="grid gap-1"><span className="text-sm font-medium inline-flex items-center">Upload Resume<Star /></span><div className="relative"><input id="resume-input" type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={(e) => take(e.target.files?.[0] || null)} aria-label="Resume file" disabled={reading} />
      <label htmlFor="resume-input" className="flex items-center rounded-lg border-2 border-dashed cursor-pointer"><div className="flex items-center gap-3 flex-1 min-w-0">{reading ? <div className="flex-1"><p className="text-sm">Parsing resume...</p><p className="text-xs">Auto-filling form fields</p></div> : j.resume ? <div className="flex-1 min-w-0"><p className="text-sm truncate">{j.resume.name}</p><p className="text-xs">{(j.resume.size / 1024).toFixed(1)} KB</p></div> : <div className="flex-1"><p className="text-sm">Choose a file or drag it here</p><p className="text-xs">PDF, DOC, DOCX (max 2MB)</p></div>}</div>
        {j.resume ? <button type="button" onClick={(e) => { e.preventDefault(); put('resume', null); document.getElementById('resume-input').value = ''; }} className="flex-shrink-0 rounded-full" aria-label="Remove file"><svg width="20" height="20"><path d="M4 4l12 12M16 4L4 16" stroke="#333" /></svg></button> : <span className="flex-shrink-0 text-xs">Browse</span>}</label></div><Wrong message={bad.resume} /></div>
    <div className="grid gap-4 sm:grid-cols-3">{line('firstName', 'First Name')}{line('lastName', 'Last Name')}</div>
    <label className="grid gap-1"><span className="text-sm font-medium">Date of Birth<Star /></span><DateBox selected={j.dateOfBirth} onChange={(d) => put('dateOfBirth', d)} maxDate={new Date()} /><Wrong message={bad.dateOfBirth} /></label>
    {line('email', 'Email', { type: 'email' })}
    <div className="grid gap-4 sm:grid-cols-2">{line('phone', 'Phone Number', { type: 'tel' })}</div>
    {line('currentLocation', 'Current Location')}
    <div className="grid gap-4 sm:grid-cols-2">{line('totalExp', 'Total Experience (in years)', { type: 'number', min: 0, max: 60, step: '0.5' }, 'Total Experience in years')}</div>
    <button type="submit" disabled={busy} className="inline-flex bg-blue-600 text-white rounded-lg px-4 py-2">{busy ? 'Submitting...' : 'Submit Application'}</button></form></div>;
}
function General({ isOpen, onClose }) {
  const [d, setD] = useState({ ...EMPTY, interests: [] }), [word, setWord] = useState(''), [bad, setBad] = useState({}), [top, setTop] = useState('');
  const put = (e) => { const { name, value } = e.target; setD((s) => ({ ...s, [name]: value })); if (bad[name]) setBad((b) => ({ ...b, [name]: '' })); };
  if (isOpen) window.__state = () => ({ first: d.firstName, last: d.lastName, email: d.email, phone: d.phone, currentLocation: d.currentLocation, totalExp: d.totalExp, interests: d.interests, stillTyped: word, resume: d.resume?.name ?? '' });
  const send = (e) => { e.preventDefault(); const t = {}; for (const [k, w] of [['firstName', 'First name'], ['lastName', 'Last name'], ['email', 'Email'], ['phone', 'Phone number'], ['currentLocation', 'Current location'], ['totalExp', 'Total experience']]) if (!d[k].trim()) t[k] = w + ' is required';
    if (!t.phone && !/^\\d{10}$/.test(d.phone.replace(/\\D/g, ''))) t.phone = 'Phone number must be 10 digits'; if (!d.resume) t.resume = 'Resume is required'; if (!d.interests.length) t.interests = 'Please add at least one area of interest';
    setBad(t); if (Object.keys(t).length) { setTop('Please fill in all required fields correctly'); return; } window.__submitted = (window.__submitted ?? 0) + 1; onClose(); };
  const line = (name, label, placeholder, more = {}) => <div><label className="block text-sm font-medium text-slate-700 mb-1">{label} <Star /></label><Box name={name} value={d[name]} onChange={put} placeholder={placeholder} {...more} />{bad[name] && <p className="mt-1 text-sm text-red-600">{bad[name]}</p>}</div>;
  return <Transition show={isOpen} as={Fragment}><Dialog as="div" className="relative z-50" onClose={onClose}><div className="fixed inset-0 overflow-y-auto" style={{ position: 'fixed', inset: 0, overflowY: 'auto', background: '#0006' }}><DialogPanel className="w-full max-w-2xl" style={{ background: '#fff', width: 640, margin: '30px auto', padding: 20 }}>
    <div><div className="flex items-center justify-between"><DialogTitle className="text-xl font-bold text-slate-900">Submit General Application</DialogTitle><button onClick={onClose} className="text-slate-400"><svg width="20" height="20"><path d="M4 4l12 12M16 4L4 16" stroke="#333" /></svg></button></div><p className="mt-2 text-sm text-slate-600">Tell us about yourself and your areas of interest</p></div>
    <form onSubmit={send} className="p-6">{top && <div><p className="text-sm text-red-600">{top}</p></div>}<div className="space-y-4"><div className="grid grid-cols-2 gap-4">{line('firstName', 'First Name', 'Enter first name')}{line('lastName', 'Last Name', 'Enter last name')}</div>
      {line('email', 'Email', 'your.email@example.com', { type: 'email' })}{line('phone', 'Phone Number', '1234567890', { type: 'tel' })}{line('currentLocation', 'Current Location', 'City, Country')}{line('totalExp', 'Total Experience (Years)', 'e.g., 5')}
      <div><label className="block text-sm font-medium text-slate-700 mb-1">Areas of Interest <Star /></label><Box value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && word.trim()) { e.preventDefault(); const t = word.trim(); if (!d.interests.includes(t)) setD((s) => ({ ...s, interests: [...s.interests, t] })); setWord(''); } }} placeholder="Type and press Enter to add (e.g., Frontend Development, React, Node.js)" /><p className="mt-1 text-xs text-slate-500">Press Enter to add each interest</p>
        {d.interests.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{d.interests.map((t, i) => <span key={i} className="inline-flex items-center">{t}<button type="button" onClick={() => setD((s) => ({ ...s, interests: s.interests.filter((x) => x !== t) }))}><svg width="12" height="12" /></button></span>)}</div>}</div>
      <div><label className="block text-sm font-medium text-slate-700 mb-1">Resume <Star /></label>{d.resume ? <div className="flex items-center justify-between"><div><p>{d.resume.name}</p><p className="text-xs">{(d.resume.size / 1024).toFixed(2)} KB</p></div><button type="button" onClick={() => setD((s) => ({ ...s, resume: null }))}><svg width="20" height="20" /></button></div>
        : <label className="flex cursor-pointer border-2 border-dashed"><div className="text-center"><p>Click to upload resume</p><p className="mt-1 text-xs text-slate-500">PDF or Word (Max 5MB)</p></div><input id="general-resume-input" type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={(e) => { const f = e.target.files?.[0]; if (f && TYPES.includes(f.type)) setD((s) => ({ ...s, resume: f })); }} /></label>}</div></div>
      <div className="mt-6 flex gap-3"><button type="button" onClick={onClose}>Cancel</button><button type="submit" className="bg-blue-600 text-white">Submit Application</button></div></form></DialogPanel></div></Dialog></Transition>;
}
function Site() {
  const [open, setOpen] = useState(false), [job, setJob] = useState(!cfg.general);
  return <div className="min-h-screen flex flex-col"><Messages /><header><div className="flex"><a className="inline-flex items-center gap-3 group" href="/"><span className="font-semibold">{cfg.company} Careers</span></a><nav className="flex items-center gap-3"><a href="/jobs">Jobs</a> <a href="https://example.com" target="_blank" rel="noreferrer">Site</a></nav></div></header>
    <main className="flex-1">{job ? <><section><h1 className="text-2xl font-bold">{cfg.job}</h1><div className="flex gap-3"><span>{cfg.department}</span><span>{cfg.place}</span><span> 5 - 8 years experience</span></div></section><article className="grid gap-6"><div><h2>Quick Information</h2><div><span>Work mode:</span><div>Hybrid</div></div></div>
      <div className="card"><h3>Ready to Apply?</h3><p>Join our team and make an impact. Submit your application today.</p>{open ? <div className="mt-4"><JobForm onClose={() => setOpen(false)} /></div> : <button onClick={() => setOpen(true)} className="w-full bg-blue-600 text-white">Apply Now</button>}</div></article></>
      : <section><h1>Join Our Team</h1><p className="text-slate-600">No matching roles found</p><p>Try adjusting your filters or search terms</p><button onClick={() => setOpen(true)}>Submit General Application</button><General isOpen={open} onClose={() => setOpen(false)} /></section>}</main>
    <footer><span>{cfg.company} Careers</span> <div>© 2026 {cfg.company} Careers. All Rights Reserved | Powered by <a href="https://zwayam.com" target="_blank" rel="noopener noreferrer">Zwayam</a>.</div></footer></div>;
}
window.__state = () => ({}); window.__answers = () => window.__sent ?? window.__state();
createRoot(document.getElementById('__next')).render(<Site />);
`;
const CSS = 'body{font:15px sans-serif;margin:0} main,header,footer{width:700px;margin:16px auto} .grid{display:grid;gap:12px} .flex{display:flex;gap:10px} input:not([type=file]){width:100%;box-sizing:border-box;height:36px;padding:0 8px;border:1px solid #aaa} .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0} .hidden{display:none} label.cursor-pointer{border:2px dashed #aaa;padding:12px;display:flex} button{padding:6px 14px}';

/** reads: what the site's resume reader finds, null when it fails; unlucky: it answers just after the location was filled in. */
export const zwayam = ({ company, job = '', department = 'Analytics', place = 'Bengaluru', general = false, reads = null, readsFor = 1400, unlucky = false }) =>
  appPage(APP({ company, job, department, place, general, reads, readsFor, unlucky }), { title: `${company} Careers`, head: `<style>${CSS}</style>`, body: '<div id="__next"></div>' });
