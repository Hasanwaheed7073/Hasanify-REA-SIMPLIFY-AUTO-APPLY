/**
 * Apploi (jobs.apploi.com/view/<number>): applications of care homes and clinics. Rebuilt from the live DOM of the short application and
 * from the site's public script (Dec 2026), which holds the long one, asked for when a job has questions of its own:
 *  - Semantic UI React. Boxes have a placeholder and nothing else; a tick is a <div> around a box that is moved out of sight, a click on
 *    its words only counts when it came from a mouse; lists are a search box in a <div role="combobox">, whose highlighted line is
 *    taken when the box loses focus.
 *  - Education, work and every question lie in accordions that are closed at first (their content has display:none). The question stands
 *    in the bar one clicks on, not beside the box.
 *  - Dates: react-datepicker that refuses typing, only its calendar counts.
 *  - The e-mail box carries a pattern that today's browsers ignore as faulty (left out here).
 *  - The phone box of the long form keeps to itself what is typed until it has ten characters.
 */
import { appPage, styles } from '../../harness/pages.mjs';
import { poll, press, sleep, write } from '../fountain/_tools.mjs';

export const at = (path) => `https://jobs.apploi.com/${path}`;
const STATES = ['Alabama', 'Kansas', 'Kentucky', 'Oklahoma', 'Texas', 'Virginia', 'West Virginia', 'Wyoming'];

export const SEMANTIC = `
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const cx = (...a) => a.filter(Boolean).join(' ');
function Check({ label, id, name, type = 'checkbox', checked, onClick, onChange, fitted }) {
  const mouse = useRef(false), words = useRef(null), box = useRef(null), change = () => onChange?.(!checked);
  return <div className={cx('ui', checked && 'checked', fitted && 'fitted', type === 'radio' && 'radio', 'checkbox')} onChange={change} onMouseDown={(e) => { box.current.focus(); e.preventDefault(); }} onMouseUp={() => { mouse.current = true; }}
    onClick={(e) => { const onWords = e.target === words.current; if (!(onWords && id)) onClick?.(); if (mouse.current) { mouse.current = false; if (onWords && !id) change(); if (id) e.stopPropagation(); } }}>
    <input ref={box} className="hidden" id={id} name={name} type={type} value="" checked={!!checked} readOnly tabIndex={0} /><label htmlFor={id} ref={words}>{label}</label></div>;
}
function List({ placeholder, options, value, onChange }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [at, setAt] = useState(0), box = useRef(null), root = useRef(null), mouse = useRef(false);
  const shown = options.filter((o) => new RegExp(q.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&'), 'i').test(o));
  const show = () => { setOpen(true); setAt(Math.max(0, options.indexOf(value))); }, take = (o) => { if (o != null && o !== value) onChange(o); setQ(''); setOpen(false); };
  useEffect(() => { if (!open) return; const away = (e) => { if (!root.current.contains(e.target)) { setOpen(false); setQ(''); } }; document.addEventListener('click', away); return () => document.removeEventListener('click', away); }, [open]);
  return <div ref={root} role="combobox" aria-expanded={open} className={cx('ui', open && 'active visible', 'fluid search selection dropdown')} onMouseDown={() => { mouse.current = true; setTimeout(() => { mouse.current = false; }, 200); }} onClick={() => (open ? box.current.focus() : (box.current.focus(), show()))}
      onKeyDown={(e) => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); if (!open) return show(); const n = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length; setAt(n); if (!q) onChange(shown[n]); } if (e.key === 'Enter' && open) { e.preventDefault(); take(shown[at]); } if (e.key === 'Escape') setOpen(false); }}
      onFocus={() => { if (!mouse.current && !open) show(); }} onBlur={() => { if (open && !mouse.current) take(shown[at]); }}>
    <input ref={box} aria-autocomplete="list" autoComplete="off" className="search" tabIndex={0} type="text" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); setOpen(true); }} />
    <div aria-atomic="true" aria-live="polite" role="alert" className={cx('divider', !value && 'default', q && 'filtered', 'text')}>{value || placeholder}</div><i aria-hidden="true" className="dropdown icon"></i>
    <div role="listbox" aria-multiselectable="false" className={cx(open && 'visible', 'menu transition')}>{shown.map((o, i) => <div key={o} role="option" aria-checked={o === value} aria-selected={i === at} className={cx(o === value && 'active', i === at && 'selected', 'item')} style={{ pointerEvents: 'all' }} onClick={(e) => { e.stopPropagation(); take(o); }}><span className="text">{o}</span></div>)}{!shown.length && <div className="message">No results found.</div>}</div></div>;
}
`;

export const CSS = `<style>body{font:14px Lato,sans-serif;margin:0}.fields{display:flex;gap:14px;margin:0 0 12px}.field{flex:1}input:not(.hidden):not([type=file]),textarea{width:100%;padding:9px;box-sizing:border-box}input[type=file]{display:none}label[for=fileInput]{display:inline-block;padding:8px;border:1px solid #777}.ui.container{max-width:760px;margin:auto;padding:12px}
.ui.checkbox{position:relative;display:inline-block;min-height:17px;min-width:17px;padding-left:22px}.ui.checkbox input.hidden{position:absolute;top:0;left:0;opacity:0;width:17px;height:17px;z-index:-1}.ui.checkbox label::before{content:"";position:absolute;left:0;top:0;width:15px;height:15px;border:1px solid #999}.ui.checked.checkbox label::before{background:#26c}
.ui.dropdown{position:relative;border:1px solid #bbb;min-height:38px;cursor:text}.ui.dropdown>input.search{position:absolute;inset:0;border:0;background:none;z-index:2;cursor:text}.ui.dropdown>.text{position:absolute;left:10px;top:9px}.ui.dropdown>.filtered.text{visibility:hidden}.ui.dropdown>.menu{display:none;position:absolute;left:0;right:0;top:100%;background:#fff;border:1px solid #bbb;max-height:220px;overflow:auto;z-index:11}.ui.dropdown>.visible.menu{display:block}.item,.message{padding:8px}.selected.item{background:#eee}
.title{display:flex;justify-content:space-between;padding:12px;background:#f4f6f8;cursor:pointer;margin-top:10px}.react-datepicker-popper{z-index:20}</style>`;

/** The short application beside the job ("APPLY INSTANTLY"). */
export const quick = ({ job, company, structured = true }) => () => appPage(`${SEMANTIC}
function Quick() {
  const [d, set] = useState({ first: '', last: '', email: '', phone: '', terms: false, resume: '' }), put = (k) => (e) => set((s) => ({ ...s, [k]: e.target.value })); window.__d = d;
  const box = (k, placeholder, more = {}) => <div className="field"><input type="text" placeholder={placeholder} value={d[k]} onChange={put(k)} {...more} /></div>;
  return <div className="ScenesContainer"><div className="ui borderless inverted top attached menu"><div className="ui container"><h3 className="JobTitle"></h3><div className="right item"><List placeholder="English" options={['English', 'Espa\\u00f1ol']} value="English" onChange={() => {}} /></div></div></div>
    <div className="ui container"><div className="NameContainer"><div className="JobName">${job}</div><div className="BrandName">${company}</div></div>
    <div className="QuickApplyFormContainer"><div className="SectionHeader">APPLY INSTANTLY</div><form className="ui form" onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}>
      <div className="equal width fields">{box('first', 'First Name')}{box('last', 'Last Name')}</div>
      <div className="equal width fields">{box('email', 'Email Address', { type: 'email', required: true })}{box('phone', 'Phone Number (optional)', { min: 0 })}</div>
      <div className="equal width fields"><div className="field"><div className="FileInputContainer"><label htmlFor="fileInput"><span className="FileInputText"><i aria-hidden="true" className="attach icon"></i> {d.resume || 'ATTACH RESUME'}</span><span className="FileInputSubText">(required)</span><input type="file" name="myFile" id="fileInput" accept=".pdf, .docx, .doc, .png, .jpeg, image/png, image/jpeg" onChange={(e) => { const f = e.target.files[0]; if (f) { window.__uploads = (window.__uploads || 0) + 1; set((s) => ({ ...s, resume: f.name })); } }} /></label></div></div>
        <div className="field"><button type="submit" className="SubmitButton"><div className="SubmitButtonText">SUBMIT</div></button></div></div>
      <div className="field"><div className="ButtonAndCheckboxContainer"><Check fitted id="agreeToTerms" checked={d.terms} onChange={(on) => set((s) => ({ ...s, terms: on }))} /><label htmlFor="agreeToTerms">By checking this box, I agree to the <a href="#">Terms of Use</a>. I also consent to receive SMS messages from ${company} regarding my application.</label></div></div></form></div>
    <div className="BlockContainer"><h3>Compensation</h3><p>$18.00 - $21.00 per hour</p><div className="SectionHeader">DESCRIPTION</div><p>Care for our residents, on all shifts.</p></div></div></div>;
}
window.__answers = () => { const d = window.__d, n = d.phone.replace(/\\D/g, ''); return { ...d, phone: n.length === 11 && n[0] === '1' ? n.slice(1) : n, terms: d.terms ? 'yes' : '' }; };
createRoot(document.getElementById('app')).render(<Quick />);`,
{ title: `${job} - ${company} | Apploi`, body: '<div id="app"></div>', head: `${CSS}${structured ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', title: job, hiringOrganization: { '@type': 'Organization', name: company }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Austin', addressRegion: 'TX' } } })}</script>` : ''}` });

/** The long application. questions: [{ key, id, type: 'text'|'single'|'multi'|'date'|'times', text, optional, options }] */
export const full = ({ job, company, questions }) => () => appPage(`${SEMANTIC.replace("import { createRoot }", "import DatePicker from 'react-datepicker';\nimport { createRoot }")}
const Q = ${JSON.stringify(questions)}, STATES = ${JSON.stringify(STATES)};
const iso = (d) => (d ? [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-') : '');
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function IconBox({ ref, ...p }) { return <div className="ui left icon input"><input ref={ref} type="text" {...p} /><i aria-hidden="true" className="calendar alternate icon"></i></div>; }
function Day({ value, onChange, placeholder }) { return <DatePicker customInput={<IconBox />} dateFormat="MM/dd/yyyy" showYearDropdown isClearable showPopperArrow={false} onChangeRaw={(e) => e?.preventDefault?.()} placeholderText={placeholder} selected={value} onChange={onChange} />; }
function Bar({ open, onClick, icon, children }) { return <div className={cx('title', open && 'active')} onClick={onClick}><div><i aria-hidden="true" className={icon + ' icon'}></i> <span>{children}</span></div><i aria-hidden="true" className={'chevron circle ' + (open ? 'up' : 'down') + ' icon'}></i></div>; }
function Full() {
  const [d, set] = useState({ first: 'Jordan', last: 'Testwell', address: '', city: '', state: '', zip: '', country: '', email: 'jordan.testwell@example.com', phone: '', edu: [{}], work: [{}] }), [open, setOpen] = useState({}); window.__d = d;
  const put = (k, v) => set((s) => ({ ...s, [k]: v })), row = (list, i, k, v) => set((s) => ({ ...s, [list]: s[list].map((r, n) => (n === i ? { ...r, [k]: v } : r)) })), turn = (k) => setOpen((s) => ({ ...s, [k]: !s[k] }));
  const box = (k, placeholder, more = {}) => <div className="field"><div className="InputWrapper"><input placeholder={placeholder} value={d[k]} onChange={(e) => put(k, e.target.value)} {...more} /></div></div>;
  const cell = (list, i, k, placeholder) => <div className="field"><div className="InputWrapper"><input placeholder={placeholder} value={d[list][i][k] ?? ''} onChange={(e) => row(list, i, k, e.target.value)} /></div></div>;
  const date = (list, i, k, words) => <div className="field"><div className="DateLabel">{words}</div><div className="DateWrapper"><Day placeholder={words} value={d[list][i][k] ?? null} onChange={(v) => row(list, i, k, v)} /></div></div>;
  const part = (k, icon, title, body) => <div className="QuestionContainer" key={k}><div className="ui accordion"><Bar open={open[k]} icon={icon} onClick={() => turn(k)}>{title}</Bar><div className={cx('content', open[k] && 'active')}><div aria-hidden={!open[k]} className="rah-static" style={{ height: open[k] ? 'auto' : 0, overflow: 'hidden' }}><div style={{ display: open[k] ? '' : 'none' }}>{body}</div></div></div></div></div>;
  const more = (list, i, words) => <>{d[list].length > 1 && <button type="button" className="ui button" onClick={() => put(list, d[list].filter((_, n) => n !== i))}>Remove</button>}{i === d[list].length - 1 && <button type="button" className="ui button" onClick={() => put(list, [...d[list], {}])}>{words}</button>}</>;
  const all = ['edu', 'work', ...Q.map((q) => q.key)], shut = all.some((k) => !open[k]);
  const ask = (q) => { const v = d[q.key];
    if (q.type === 'text') return <div className="fields"><div className="field"><textarea value={v ?? ''} onChange={(e) => put(q.key, e.target.value)} /></div></div>;
    if (q.type === 'date') return <Day placeholder="Select a date" value={v ?? null} onChange={(x) => put(q.key, x)} />;
    if (q.type === 'times') { const t = v ?? {}, has = (k) => !!t[k], flip = (k) => put(q.key, { ...t, [k]: !t[k] }); return <div><div>{['Weekdays', 'Weeknights', 'Weekends', 'Anytime'].map((x) => <Check key={x} label={x} checked={has(x)} onChange={() => flip(x)} />)}</div>{DAYS.map((x) => <div className="fields" key={x}><Check label={x.toUpperCase()} checked={has(x)} onChange={() => flip(x)} /><input className="time" disabled={!has(x)} value={t[x + 'from'] ?? '9:00 AM'} onChange={(e) => put(q.key, { ...t, [x + 'from']: e.target.value })} /> To <input className="time" disabled={!has(x)} value={t[x + 'to'] ?? '5:00 PM'} onChange={(e) => put(q.key, { ...t, [x + 'to']: e.target.value })} /><Check label="All day" checked={has(x + 'all')} onChange={() => flip(x + 'all')} /></div>)}</div>; }
    const multi = q.type === 'multi', list = v ?? []; return <div>{q.options.map((o, i) => <div className="field" key={o}><Check type={multi ? 'checkbox' : 'radio'} label={o} name={multi ? 'radioQuestion' + q.id + '-' + i : 'radioQuestion' + q.id} checked={list.includes(o)} onClick={() => put(q.key, list.includes(o) ? list.filter((x) => x !== o) : multi ? [...list, o] : [o])} /> </div>)}</div>; };
  return <div className="ui container"><div className="NameContainer"><div className="JobName">${job}</div><div className="BrandName">${company}</div></div><button type="button" className="ui button" id="all" onClick={() => setOpen(shut ? Object.fromEntries(all.map((k) => [k, true])) : {})}>{shut ? 'EXPAND ALL' : 'COLLAPSE ALL'}</button>
    <div className="PersonContainer"><div className="fields">{box('first', 'First Name')}{box('last', 'Last Name')}</div><div className="fields">{box('address', 'Address')}</div><div className="fields">{box('city', 'City')}<div className="field"><List placeholder="State" options={STATES} value={d.state} onChange={(v) => put('state', v)} /></div></div>
      <div className="fields">{box('zip', 'Postal Code', { type: 'number', min: 0 })}<div className="field"><List placeholder="Country" options={['Canada', 'Mexico', 'Puerto Rico', 'United States']} value={d.country} onChange={(v) => put('country', v)} /></div></div>
      <div className="fields">{box('email', 'Email', { type: 'email', disabled: true })}<div className="field"><input placeholder="e.g. +1-555-555-5555" pattern="^\\+?[0-9\\s\\-\\(\\)]{10,15}$" minLength={10} maxLength={16} required type="text" onChange={(e) => { const n = e.target.value.replace(/\\D/g, ''); if (e.target.value.length >= 10) put('phone', n.length === 11 && n[0] === '1' ? n.slice(1) : n); }} /></div></div></div>
    {part('edu', 'graduation cap', <>Add details about your education history:<br /><span>(Auto-filled if resume is uploaded)</span></>, d.edu.map((r, i) => <div className="EducationItem" key={i}><div className="fields">{cell('edu', i, 'school', 'School')}</div><div className="fields">{cell('edu', i, 'major', 'Major (Optional)')}{cell('edu', i, 'level', 'Education Level')}</div><div className="fields">{date('edu', i, 'from', 'Start Date')}{date('edu', i, 'to', 'End Date')}</div><Check label="I graduated from this school" checked={r.graduated} onChange={(on) => row('edu', i, 'graduated', on)} />{more('edu', i, '+ Add more education')}</div>))}
    {part('work', 'suitcase', <>Add details about your work experience:<br /><span>(Auto-filled if resume is uploaded)</span></>, d.work.map((r, i) => <div className="ExperienceItem" key={i}><div className="fields">{cell('work', i, 'employer', 'Employer')}{cell('work', i, 'title', 'Title')}</div><div className="fields"><div className="field"><textarea placeholder="Description" value={r.description ?? ''} onChange={(e) => row('work', i, 'description', e.target.value)} /></div></div><div className="fields">{date('work', i, 'from', 'Start Date')}{!r.current && date('work', i, 'to', 'End Date')}</div><Check label="This is my present job" checked={r.current} onChange={(on) => row('work', i, 'current', on)} />{more('work', i, '+ Add more experience')}</div>))}
    {Q.map((q) => part(q.key, 'align justify', <>{q.text}<br />{q.optional && <span>(Optional)</span>}</>, ask(q)))}
    <button type="button" className="ui button" onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }}>SUBMIT</button></div>;
}
window.__answers = () => { const { edu, work, ...d } = window.__d, out = {}; for (const [k, v] of Object.entries(d)) out[k] = v instanceof Date ? iso(v) : Array.isArray(v) ? v.join(', ') : v && typeof v === 'object' ? Object.keys(v).filter((x) => v[x]).join(', ') : v;
  for (const [n, list] of [['edu', edu], ['work', work]]) list.forEach((r, i) => { for (const [k, v] of Object.entries(r)) out[n + (i + 1) + '_' + k] = v instanceof Date ? iso(v) : v === true ? 'yes' : v || ''; }); return out; };
createRoot(document.getElementById('app')).render(<Full />);`,
{ title: `${job} - ${company} | Apploi`, body: '<div id="app"></div>', head: styles('react-datepicker/dist/react-datepicker.css') + CSS });

/** By hand: a list with a search box; a day in the calendar, month by month ("2021-03-01"). */
export async function pick(page, placeholder, text) {
  const list = (await page.evaluateHandle((p) => [...document.querySelectorAll('.ui.dropdown')].find((d) => d.querySelector(':scope > .text').textContent === p), placeholder)).asElement();
  await list.click(); await page.keyboard.type(text); await sleep(60); await press(page, '.visible.menu .item', text); await sleep(60);
}
export { poll, press, sleep, write };
