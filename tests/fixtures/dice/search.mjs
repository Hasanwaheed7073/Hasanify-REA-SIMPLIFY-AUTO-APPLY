/**
 * Dice, the job list (www.dice.com/jobs?q=…&location=…), from the live page (Dec 2026): the site's own search boxes and its filters.
 * Dice's application (/job-applications/<id>/wizard) needs a login and is not rebuilt here; what can be reached is this page, and the
 * applicant may press the extension's button on it. The boxes hold what was searched for. They are React Aria comboboxes in a <form>
 * whose only name is role="region" aria-label="Search bar"; typing brings suggestions in a list at the end of the page. The filters lie
 * in a drawer: forms with ticks, and with radio buttons set to "No preference". None of this is a question of an application.
 */
import { appPage } from '../../harness/pages.mjs';
import { press, retype, sleep } from '../fountain/_tools.mjs';

const page = (q) => () => appPage(`
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
const WORDS = ['sql', 'sql developer', 'sql server dba', 'python', 'python developer', 'tableau', 'data analyst', 'data engineer', 'team lead'];
const PLACES = ['Austin, TX, USA', 'Austin, MN, USA', 'Dallas, TX, USA', 'United States'];
function Combo({ id, name, label, hint, value, onChange, words, must }) {
  const [open, setOpen] = useState(false), shown = value ? words.filter((w) => w.toLowerCase().includes(value.toLowerCase())) : [], timer = useRef(0);
  const typed = (e) => { window.__typed = (window.__typed || 0) + 1; onChange(e.target.value); clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), 180); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const at = () => { const r = document.getElementById(id).getBoundingClientRect(); return { position: 'absolute', left: r.left, top: r.bottom + scrollY, background: '#fff', border: '1px solid #999', minWidth: 220 }; };
  return <div className="seui-autocomplete group"><div className="seui-field-group group" role="group"><input aria-label={label} aria-required={must} aria-autocomplete="list" autoComplete="off" placeholder={hint} autoCorrect="off" spellCheck="false" tabIndex={0} id={id} role="combobox"
      aria-expanded={open && shown.length > 0} aria-controls={open ? id + '-list' : undefined} type="text" value={value} name={name} onChange={typed} onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }} />
    <button type="button" tabIndex={-1} aria-label={label} aria-haspopup="listbox" aria-expanded={open} style={{ visibility: 'hidden' }}></button></div>
    {open && shown.length > 0 && createPortal(<div role="listbox" id={id + '-list'} aria-label="Suggestions" style={at()}>{shown.map((w) => <div key={w} role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(w); setOpen(false); }}>{w}</div>)}</div>, document.body)}</div>;
}
function Page() {
  const [d, set] = useState({ q: ${JSON.stringify(q)}, location: 'Austin, TX, USA', posted: 'NO_PREFERENCE', level: 'NO_PREFERENCE', easy: false, sponsor: false, remote: false }), put = (k) => (v) => set((s) => ({ ...s, [k]: v })); window.__d = d;
  const radio = (k, name, words, list) => <form><p>{words}</p><div aria-label={words} role="radiogroup" aria-orientation="vertical">{list.map(([v, t]) => <label key={v}><span><input type="radio" value={v} name={name} checked={d[k] === v} onChange={() => put(k)(v)} /></span> {t}</label>)}</div></form>;
  const tick = (k, name, words) => <label><span><input type="checkbox" value={name} name={name} checked={d[k]} onChange={(e) => put(k)(e.target.checked)} /></span> {words}</label>;
  return <><header><nav aria-label="Main"><a href="/jobs">Jobs</a><button type="button">Career Resources</button><button type="button">I'm an Employer</button><a href="/dashboard/login">Login</a></nav></header>
    <div className="bar"><form onSubmit={(e) => { e.preventDefault(); window.__searched = (window.__searched || 0) + 1; }}><div role="region" aria-label="Search bar" className="seui-group">
      <Combo id="react-aria-q" name="q" must label="Job title, skill, company, keyword" hint="Job title, skill, company, keyword" value={d.q} onChange={put('q')} words={WORDS} /><hr role="separator" />
      <Combo id="react-aria-l" name="location" label="Location Field" hint="Location (ex. Denver, remote)" value={d.location} onChange={put('location')} words={PLACES} /><button type="submit" aria-label="Search"><span>Search</span></button></div></form>
      <button type="button">All filters</button><button type="button">Set job alert</button></div>
    <p>2250 results (87 new)</p><div role="list" aria-label="Job search results">{['Senior Python Engineer', 'Data Analyst, Banking'].map((t) => <div role="listitem" key={t}><a href="/job-detail/0a6cef65">{t}</a><p>Copper Kettle Systems · Austin, Texas · Today</p><span>Full-time</span> <span>Easy Apply</span></div>)}</div>
    <div className="drawer"><h2>Filter Results</h2><section tabIndex={0} aria-label="Drawer content"><h3>Job post features</h3><form><p>Selecting these options will only show you job post results that have these features.</p>{tick('easy', 'easyApply', 'Easy apply (995)')}</form>
      <h3>Posted date</h3>{radio('posted', 'postedDateOption', 'This is the date the job was posted by a recruiter or employer. Select one.', [['NO_PREFERENCE', 'No preference'], ['ONE', 'Today (87)'], ['SEVEN', 'Last 7 days (321)']])}
      <h3>Experience Level</h3>{radio('level', 'experienceLevel', 'Experience Level', [['NO_PREFERENCE', 'No preference'], ['ENTRY', 'Entry level'], ['SENIOR', 'Senior']])}
      <h3>Work settings</h3><form><p>You can select multiple options.</p>{tick('remote', 'workPlaceTypeOptions.remote', 'Remote')}</form><h3>Sponsorship</h3><form>{tick('sponsor', 'willingToSponsor', 'Willing to sponsor (89)')}</form><button type="button">Clear filters</button></section></div></>;
}
window.__answers = () => { const d = window.__d; return { ...d, easy: d.easy ? 'yes' : '', sponsor: d.sponsor ? 'yes' : '', remote: d.remote ? 'yes' : '', searched: String(window.__searched ?? ''), typed: String(window.__typed ?? '') }; };
createRoot(document.getElementById('app')).render(<Page />);`, {
  title: 'Search Jobs | Dice.com', body: '<div id="app"></div>',
  head: '<style>body{font:15px sans-serif;margin:16px}nav>*{margin-right:14px}.seui-group{display:flex;gap:8px;border:1px solid #888;padding:6px}.seui-field-group{display:flex}input[type=text]{width:260px;padding:8px}[role=option]{padding:6px}[role=listitem]{border:1px solid #ddd;padding:10px;margin:8px 0}.drawer{border-left:2px solid #ccc;padding-left:16px}label{display:block}</style>',
});

const UNTOUCHED = { location: 'Austin, TX, USA', posted: 'NO_PREFERENCE', level: 'NO_PREFERENCE' };
const blank = ['easy', 'sponsor', 'remote', 'searched'];
export default [
  {
    name: 'Dice — the search box keeps what was searched for', url: 'https://www.dice.com/jobs?q=data%20analyst&location=Austin%2C%20TX%2C%20USA', page: page('data analyst'), expect: { q: 'data analyst', ...UNTOUCHED }, blank,
    human: async (p) => { await retype(p, '#react-aria-q', 'dev'); await sleep(300); await press(p, '[role="option"]', 'sql developer'); await retype(p, '#react-aria-q', 'data analyst'); }, // the boxes work by hand
  },
  { name: 'Dice — nothing is typed into an empty search box', url: 'https://www.dice.com/jobs?location=Austin%2C%20TX%2C%20USA', page: page(''), expect: UNTOUCHED, blank: ['q', 'typed', ...blank], human: () => sleep(50) },
];
