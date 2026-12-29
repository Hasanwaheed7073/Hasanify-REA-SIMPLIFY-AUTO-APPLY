/**
 * Kula: https://careers.kula.ai/<company>/<id>-<slug>/apply, a React form (Chakra UI, Formik).
 *
 * From the real pages (DOM of three applications) and the form's public script: the tree, classes, names, ids and texts of
 * the contact data, the phone box with its country window, "Education" / "Experience" with "Add", the entries, uploads, the
 * apply button; how each question behaves: the search boxes ask the server 800 ms after the last key, when left they look
 * for exactly what was typed and otherwise say "Select an option from the list" (only "Institution" and "Company" take
 * other words, by "Add and select …"); month pickers without a keyboard; lists by react-select (a search box only above 14
 * entries); yes/no as Chakra radios; number boxes that take digits only; the equal-opportunity part and its options.
 * Chakra itself is not installed for these tests, its markup is written by hand. Invented: company, job, the employer's own
 * questions, the content of the search lists except those for "Statistics" and "Austin, TX", the look of a received file.
 *
 *   kula({ employer, slug, job, place, required: ['education'], questions: [{ id, key, label, kind, required, values, description }], eeo })
 */
import { appPage, styles } from '../../harness/pages.mjs';

const LISTS = {
  'academics/institutions': ['The University of Texas at Austin', 'University of Texas at Austin Bachelor', 'The University of Texas at Austin, McCombs School of Business Austin', 'Texas State University', 'Texas State University - San Marcos', 'North Texas State University'],
  'academics/disciplines': ['Management Information Systems And Statistics', 'Statistics And Decision Science', 'Mathematics', 'Applied Mathematics', 'Mathematics And Computer Science'],
  'academics/degrees': ["Bachelor's Degree", "Master's Degree", 'Doctorate', 'High School'],
  'companies/industries': ['Information Technology', 'Retail', 'Management Consulting'],
  'companies': ['Contoso Retail Group', 'Northwind Traders'],
  locations: ['Austins Ferry, Tasmania, Australia', 'Austin County, Texas, United States', 'Austin, Texas, United States', 'Justin, Texas, United States', 'San Agustín, Teruel, Spain', 'Dallas, Texas, United States', 'Dallas County, Texas, United States', 'San Marcos, Texas, United States', 'San Marcos, Guatemala'],
};
const STATE = { tx: 'texas' };
/** The server finds entries that hold every word of the question, "TX" as "Texas". */
const found = (list) => (req, url) => {
  const words = (url.searchParams.get('q') ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean).map((w) => STATE[w] ?? w);
  return { type: 'application/json', delay: 120, body: JSON.stringify(LISTS[list].filter((n) => words.every((w) => n.toLowerCase().includes(w))).map((name, i) => ({ id: 1000 + LISTS[list].indexOf(name) + i, name }))) };
};

const APP = String.raw`
import { createRoot } from 'react-dom/client';
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import Select from 'react-select';
import DatePicker from 'react-datepicker';

const V = window.__values = { info: { phone_code: '+1' }, profile: { education: [], experience: [] }, additional_info: {}, eeoc_info: {} }, bad = {};
let redraw = () => {};
const path = (n) => n.split(/[.[\]]+/).filter(Boolean);
const get = (n) => path(n).reduce((o, k) => o?.[k], V);
const put = (n, v) => { const p = path(n), last = p.pop(); p.reduce((o, k) => (o[k] ??= {}), V)[last] = v; redraw(); };
const fault = (n, text) => { if (text) bad[n] = text; else delete bad[n]; redraw(); };
const enter = (label, how = 'Enter') => how + ' ' + label.replace(/\*/g, '').trim().toLowerCase();
const LINE = 'flex w-full items-center rounded-md border border-solid text-secondary-700 h-11 px-0 py-2 text-base border-secondary-100', INNER = 'flex-1 px-3 font-[inherit] outline-none placeholder:text-secondary-500 w-full appearance-none bg-transparent focus:outline-none';

function Field({ label, required, name, description, test, children }) {
  const id = 'field-' + useId(), error = bad[name];
  return <div className="chakra-stack chakra-form-control css-1671ygs" data-test-id={test} role="group">
    {label && <label id={id + '-label'} htmlFor={id} className="chakra-form__label css-46v0sc">{label}{required && <span role="presentation" aria-hidden="true" className="chakra-form__required-indicator css-1tfjd1n">*</span>}</label>}
    {description && <div className="chakra-form__helper-text css-1i8ap1c"><p className="chakra-text css-lines">{description}</p></div>}
    {children}
    {error ? <div id={id + '-feedback'} aria-live="polite" className="chakra-form__error-message css-av23ug">{error}</div> : <div id={id + '-helptext'} className="chakra-form__helper-text css-znqwsl"></div>}
  </div>;
}
const Line = ({ children }) => <div className="w-full"><div className="flex w-full items-center job-form-kula-field"><div data-kui-field="true" data-state="default" className={LINE}>{children}</div></div></div>;
const Text = ({ name, label, type = 'text', ...more }) => <Line><input id={name} name={name} className={INNER} aria-invalid="false" aria-busy="false" placeholder={enter(label)} autoComplete="on" maxLength={250} type={type} value={get(name) ?? ''} onChange={(e) => put(name, e.target.value)} {...more} /></Line>;
const Long = ({ name, label }) => <div className="w-full"><div className="flex w-full flex-col job-form-kula-textarea-root"><div data-kui-field="true" className="relative flex rounded-md border border-solid w-full"><textarea id={name} name={name} className="p-3 w-full" aria-invalid="false" maxLength={10000} placeholder={enter(label)} value={get(name) ?? ''} onChange={(e) => put(name, e.target.value)} /></div></div></div>;
/** Digits and one point; other keys and other pasted text do nothing. */
const Digits = ({ name, label }) => <Text name={name} label={label} inputMode="numeric" pattern="[0-9]*.?[0-9]*"
  onKeyDown={(e) => { if (!((e.ctrlKey || e.metaKey) && ['c', 'v', 'a'].includes(e.key)) && !/\d/.test(e.key) && !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight'].includes(e.key) && !(e.key === '.' && !e.currentTarget.value.includes('.'))) e.preventDefault(); }}
  onPaste={(e) => { const t = e.clipboardData.getData('text'); if (!/^\d*\.?\d*$/.test(t) || t.endsWith('.')) e.preventDefault(); }} />;

function Search({ name, label, source, add, min = 1, placeholder }) {
  const [rows, setRows] = useState([]), [busy, setBusy] = useState(false), [open, setOpen] = useState(false), [typed, setTyped] = useState(null), [picked, setPicked] = useState(null);
  const timer = useRef(0), turn = useRef(0), chosen = useRef(0), looks = useRef(0), cache = useRef(new Map());
  const low = (t) => t.trim().toLowerCase(), same = (a, b) => low(a) === low(b), few = (t) => { const n = t.trim().length; return n > 0 && n < min; };
  const shown = typed ?? get(name)?.name ?? '';
  const ask = (q) => { if (!cache.current.has(low(q))) cache.current.set(low(q), q ? fetch('/api/internal/' + source + '?accountName=' + CFG.slug + '&q=' + encodeURIComponent(q)).then((r) => r.json()) : Promise.resolve([])); return cache.current.get(low(q)); };
  const run = async (q) => { const mine = ++turn.current; setOpen(true); const list = await ask(q).catch(() => []); if (turn.current === mine) { setRows(list); setBusy(false); } };
  const pick = (o) => { chosen.current++; put(name, o); fault(name); setTyped(o.name); setPicked(o); setOpen(false); };
  const change = (e) => {
    const t = e.target.value; setTyped(t); fault(name); clearTimeout(timer.current);
    if (picked && !same(t, picked.name)) setPicked(null);
    if (few(t)) { turn.current++; setRows([]); setBusy(false); setOpen(true); return; }
    if (cache.current.has(low(t))) { run(t); return; }
    if (t) setBusy(true);
    timer.current = setTimeout(() => run(t), 800);
  };
  const leave = async () => {
    setOpen(false); if (typed === null) return;
    const t = typed.trim(); if (!t) { setPicked(null); setTyped(''); put(name, undefined); fault(name); return; }
    if (picked?.id && same(t, picked.name)) { put(name, picked); return; }
    const mine = ++looks.current, was = chosen.current, list = await ask(t).catch(() => []); if (chosen.current !== was || looks.current !== mine) return;
    const hit = list.find((o) => same(t, o.name)) ?? (add ? { name: t, id: 'new_custom_value' } : null);
    setPicked(hit); setTyped(hit?.name ?? t); put(name, hit ?? { name: t, id: undefined }); fault(name, hit ? '' : 'Select an option from the list');
  };
  const key = (e) => { if (e.key === 'Enter') { e.preventDefault(); if (rows.length) pick(rows[0]); else if (add) pick({ name: shown, id: 'new_custom_value' }); } };
  const row = (o, text, i) => <div key={i} data-active={i === 0 || undefined} className="css-1pqveun" onClick={() => pick(o)}><p className="chakra-text css-1o1aans">{text}</p></div>;
  return <><div className="css-1gcnetv"><Line><input id={name} name={name} className={INNER} aria-invalid={bad[name] ? 'true' : 'false'} aria-busy="false" placeholder={placeholder ?? enter(label, 'Search')} autoComplete="off" maxLength={250} type="text" value={shown} onChange={change} onFocus={() => setOpen(true)} onBlur={leave} onKeyDown={key} /></Line></div>
    <div className="chakra-popover__popper css-iy22zq" style={open ? {} : { visibility: 'hidden' }}><section id={'popover-content-' + useId()} tabIndex={-1} role="dialog" className="chakra-popover__content css-uhkgpj" style={{ display: shown ? undefined : 'none' }} onMouseDown={(e) => e.preventDefault()}>
      {busy ? <div className="css-1spin"><div className="chakra-spinner css-1fz1ydd"><span>Loading...</span></div></div>
        : rows.length || add ? <>{rows.map((o, i) => row(o, o.name, i))}{add && row({ name: shown, id: 'new_custom_value' }, 'Add and select "' + shown + '"', rows.length)}</>
        : <p className="chakra-text css-1qh6uie">{few(shown) ? 'Keep typing — at least ' + min + ' characters to search.' : shown ? 'No options found for "' + shown + '". Try searching something else!' : 'No options available'}</p>}
    </section></div></>;
}
const day = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const When = ({ name, month, min }) => <div className="kula-date-field-shell"><DatePicker dateFormat={month ? 'MMM yyyy' : 'yyyy-MM-dd'} selected={get(name) ? new Date(get(name) + 'T12:00') : undefined} minDate={min ? new Date(min + 'T12:00') : undefined} maxDate={month ? new Date() : undefined} onChange={(d) => d && put(name, day(d))} showMonthYearPicker={!!month} onKeyDown={(e) => e.preventDefault()} placeholderText="Select date" wrapperClassName="w-full flex-1 min-h-[44px]" className="kula-date-field-input-trigger w-full" /></div>;
const List = ({ name, options, multi }) => { const all = options.map((o) => ({ value: o.id, label: o.title ?? o.name, menu: o.sub && <div className="chakra-stack css-1race"><p className="chakra-text">{o.title}</p><p className="chakra-text">{o.sub}</p></div> })), now = get(name);
  return <Select instanceId={useId()} options={all} placeholder="Select an option" isMulti={multi} isSearchable={all.length > 14} isClearable={all.length > 14} formatOptionLabel={(o, at) => (at.context === 'menu' && o.menu ? o.menu : o.label)} value={multi ? all.filter((o) => (now ?? []).includes(o.value)) : all.find((o) => o.value === now) ?? null} onChange={(o) => put(name, Array.isArray(o) ? o.map((x) => x.value) : o?.value)} />; };
const YesNo = ({ name }) => { const id = 'radio-' + useId(); return <div role="radiogroup" className="chakra-radio-group css-0"><div className="chakra-stack css-1kg9lfq">{[['Y', 'Yes'], ['N', 'No']].map(([v, t]) => <label key={v} className="chakra-radio css-1bvvb8k"><input type="radio" className="chakra-radio__input" name={id} value={v} checked={get(name) === v} onChange={() => put(name, v)} /><span className="chakra-radio__control css-1hrs1nh" aria-hidden="true"></span><span className="chakra-radio__label css-1i2cynu">{t}</span></label>)}</div></div>; };

const LANDS = [['AF', 'Afghanistan', '+93', '🇦🇫'], ['CA', 'Canada', '+1', '🇨🇦'], ['FR', 'France', '+33', '🇫🇷'], ['IN', 'India', '+91', '🇮🇳'], ['GB', 'United Kingdom', '+44', '🇬🇧'], ['US', 'United States', '+1', '🇺🇸']];
function Phone({ label, required }) {
  const [land, setLand] = useState('US'), [open, setOpen] = useState(false), [q, setQ] = useState(''), box = useRef(null), id = 'radix-' + useId(), now = LANDS.find((l) => l[0] === land), digits = V.info.phone ?? '';
  const nice = now[2] === '+1' && digits.length === 10 ? '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6) : digits;
  useEffect(() => { const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); }; document.addEventListener('pointerdown', out); return () => document.removeEventListener('pointerdown', out); }, []);
  const type = (t) => { const l = t.trim().startsWith('+') && LANDS.find((x) => t.replace(/[^\d+]/g, '').startsWith(x[2]) && (x[2] !== '+1' || x[0] === 'US')); if (l) { setLand(l[0]); V.info.phone_code = l[2]; } put('info.phone', (l ? t.replace(/[^\d+]/g, '').slice(l[2].length) : t.replace(/\D/g, ''))); };
  return <Field label={label} required={required} name="info.phone" test="phone"><div className="w-full" ref={box}><div className="flex w-full flex-row items-start gap-1.5" style={{ display: 'flex', position: 'relative' }}>
    <button type="button" className="flex shrink-0 cursor-pointer items-center justify-between rounded-md border bg-white h-11 gap-1.5 px-3" aria-label={'Select country. Currently ' + now[1]} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}><span className="flex items-center gap-1.5"><span className="flex shrink-0" aria-hidden="true">{now[3]}</span><span className="text-sm font-normal text-secondary-700">{now[2]}</span></span></button>
    <div className="flex-1"><div className="flex w-full items-center"><div className={LINE}><input id="phone" className={INNER} aria-invalid="false" aria-label="Phone number" inputMode="tel" placeholder="Add phone number" maxLength={150} type="tel" value={nice} onChange={(e) => type(e.target.value)} /></div></div></div><input type="hidden" name="info-phone-e164" value={digits ? now[2] + digits : ''} readOnly />
    {open && <div data-side="bottom" data-state="open" role="dialog" id={id} className="z-50 w-[280px] rounded-md border bg-white shadow-lg" tabIndex={-1}><div className="border-b p-2"><input className="w-full bg-transparent text-sm" placeholder="Search countries..." aria-label="Search countries" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div role="listbox" aria-label="Countries">{LANDS.filter((l) => l[1].toLowerCase().includes(q.toLowerCase())).map((l) => <div key={l[0]} role="option" aria-selected={l[0] === land} tabIndex={-1} className="flex cursor-pointer items-center" onClick={() => { setLand(l[0]); V.info.phone_code = l[2]; setOpen(false); redraw(); }}><span aria-hidden="true">{l[3]}</span><span className="flex-1 truncate">{l[1]}</span><span className="shrink-0">{l[2]}</span></div>)}</div></div>}</div></div></Field>;
}
function Upload({ name, id, label, required }) {
  const [state, setState] = useState(''), input = useRef(null), file = get(name);
  const take = async (f) => { if (!f) return; setState('Uploading'); await fetch('/api/upload-file', { method: 'PUT', body: f.name }); put(name, f.name); setState(''); };
  return <div className="chakra-stack chakra-form-control css-1671ygs" role="group"><label id={id + '-label'} htmlFor={id} className="chakra-form__label css-46v0sc">{label}{required && <span role="presentation" aria-hidden="true" className="chakra-form__required-indicator css-1tfjd1n">*</span>}</label>
    <div className="css-8atqhb">{file ? <div className="chakra-stack css-file"><p className="chakra-text">{file}</p><button type="button" className="chakra-button" aria-label="Remove file" onClick={() => put(name, undefined)}>Remove</button></div>
      : <div className="chakra-stack css-1jk41d0" role="presentation" tabIndex={0} onClick={() => input.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]); }}><input ref={input} accept="application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx" tabIndex={-1} id={id} required={required} aria-required={required} className="chakra-input css-1o09589" type="file" aria-describedby={id + '-helptext'} onClick={(e) => e.stopPropagation()} onChange={(e) => take(e.target.files[0])} /><p className="chakra-text css-51pcrq">{state || <>Drag and drop files or <span className="chakra-text css-90xei7">click to upload</span></>}</p><p className="chakra-text css-1tz43ks">Supported files: .pdf &amp; .docx, up to 20 MB</p></div>}</div>
    <div id={id + '-helptext'} className="chakra-form__helper-text css-znqwsl"></div></div>;
}
const PLACE = { source: 'locations', min: 2, placeholder: 'Search city, state or country' };
const PARTS = {
  education: (n, must) => <><Field label="Institution" name={n + 'institution'} required={must} test="institution"><Search name={n + 'institution'} label="Institution" source="academics/institutions" add /></Field><Field label="Discipline" name={n + 'discipline'} test="discipline"><Search name={n + 'discipline'} label="Discipline" source="academics/disciplines" /></Field>
    <Field label="Degree" name={n + 'degree'} required={must} test="degree"><Search name={n + 'degree'} label="Degree" source="academics/degrees" /></Field><Field label="Location" name={n + 'location'} test="location"><Search name={n + 'location'} label="Location" {...PLACE} /></Field></>,
  experience: (n, must) => <><Field label="Title" name={n + 'title'} required={must} test="title"><Text name={n + 'title'} label="Title" /></Field><Field label="Company" name={n + 'company'} required={must} test="company"><Search name={n + 'company'} label="Company" source="companies" add /></Field>
    <Field label="Industry" name={n + 'industry'} test="industry"><Search name={n + 'industry'} label="Industry" source="companies/industries" /></Field><Field label="Location" name={n + 'location'} test="location"><Search name={n + 'location'} label="Location" {...PLACE} /></Field></>,
};
function Entries({ kind, label }) {
  const must = CFG.required.includes(kind), list = V.profile[kind];
  useEffect(() => { if (must && !list.length) put('profile.' + kind, [{ uid: 1 }]); }, []);
  return <div className="chakra-stack chakra-form-control css-138cylz" role="group"><div className="chakra-stack css-n3uhkm"><p className="chakra-text css-nzbk0r">{label}</p>{must && <p className="chakra-text css-1star">*</p>}<button type="button" className="chakra-button css-x5hcnd" onClick={() => put('profile.' + kind, [...list, { uid: Math.random() }])}>Add</button></div>
    {list.map((e, i) => { const n = 'profile.' + kind + '[' + i + '].'; return <Fragment key={e.uid}><div data-test-id={kind} className="css-1iwsk8a"><div className="chakra-stack css-n3uhkm"><p className="chakra-text css-afpl1r">{label + ' #' + (i + 1)}</p><button type="button" className="chakra-button css-1s5gmb7" onClick={() => put('profile.' + kind, list.filter((x) => x !== e))}><span className="chakra-button__icon css-1wh2kri"></span>Remove</button></div>
      {PARTS[kind](n, must)}<Field label="Summary" name={n + 'summary'} test="summary"><Long name={n + 'summary'} label="Summary" /></Field><Field label="Start Date" name={n + 'start_date'} test="start-date"><When name={n + 'start_date'} month /></Field><Field label="End Date" name={n + 'end_date'} test="end-date"><When name={n + 'end_date'} month min={e.start_date} /></Field></div>{i < list.length - 1 && <hr className="chakra-divider css-1dq6f" />}</Fragment>; })}</div>;
}
const Title = ({ children }) => <div className="chakra-stack css-q8gy2c"><p className="chakra-text css-ejawgo">{children}</p><div className="chakra-stack css-1rx6joh"></div></div>;
const own = (q) => { const name = 'additional_info._' + q.id, p = { name, label: q.label }; return <Field key={q.id} label={q.label} required={q.required} description={q.description} name={name} test={q.kind}>{q.kind === 'boolean' ? <YesNo {...p} /> : q.kind === 'number' || q.kind === 'currency' ? <Digits {...p} /> : q.kind === 'textarea' ? <Long {...p} /> : q.kind === 'date' ? <When {...p} /> : q.kind === 'select' ? <List {...p} multi={q.multi} options={q.values.map((v, i) => ({ id: q.id * 10 + i, name: v }))} /> : <Text {...p} type={q.kind === 'url' ? 'url' : 'text'} />}</Field>; };
const eeo = (id, label, test, options) => <div className="chakra-stack chakra-form-control css-1671ygs" role="group" data-test-id={test}><div className="css-70qvj9"><p className="chakra-text css-1eeo">{label}</p></div><List name={'eeoc_info.' + id} options={options} /></div>;
const RACE = [['hispanic_or_latino', 'Hispanic or Latino', 'A person of Cuban, Mexican, Puerto Rican, South or Central American, or other Spanish culture or origin regardless of race.'], ['white', 'White (Not Hispanic or Latino)', 'A person having origins in any of the original peoples of Europe, the Middle East, or North Africa.'], ['asian', 'Asian (Not Hispanic or Latino)', 'A person having origins in any of the original peoples of the Far East, Southeast Asia, or the Indian Subcontinent.'], ['two_or_more_races', 'Two or More Races (Not Hispanic or Latino)', 'All persons who identify with more than one of the above five races.'], ['decline_to_answer', 'Decline to self-identify', '']].map(([id, title, sub]) => ({ id, title, sub }));

function App() {
  const [, tick] = useState(0); redraw = () => tick((n) => n + 1);
  return <div className="css-ft255z"><div className="css-v98me6"><div className="css-ye9xfp"><h1 className="chakra-text css-12zcoqm">{CFG.job}</h1><p className="chakra-text css-1yq7jzw"><span className="css-35ezg3">Work type:</span> Full time · <span className="css-35ezg3">Workplace:</span> On-Site</p><p className="chakra-text css-cmo6aq">{CFG.place}</p></div></div>
    <div id="application-form" className="css-0"><div className="chakra-tabs css-19qmxc6"><div role="tablist" className="chakra-tabs__tablist css-n6h2vk"><button type="button" role="tab" tabIndex={-1} aria-selected="false" className="chakra-tabs__tab css-y5tq9c">Job details</button><button type="button" role="tab" tabIndex={0} aria-selected="true" className="chakra-tabs__tab css-y5tq9c">Application form</button></div>
    <div className="css-36brm6"><div className="css-whh5e5"><p className="chakra-text css-1ghxkqq">Autofill from resume</p><p className="chakra-text css-f3vqla">Save time by uploading your resume. (Only PDF or DOCX format supported)</p></div><div className="css-1u4u2h7"><button type="button" className="css-1wis8sk"><span className="css-1tsau25">Upload file</span></button><input accept="application/pdf,.pdf,.docx" type="file" tabIndex={-1} className="chakra-input css-1o09589" /></div></div>
    <form action="#" className="chakra-stack job-form-no-autofill-highlight css-10oq2lr"><div className="chakra-stack css-ls8lap"><Title>Personal Information</Title><div className="css-tea2uu"><Field label="First name" required name="info.first_name"><Text name="info.first_name" label="First name" /></Field><Field label="Last name" required name="info.last_name"><Text name="info.last_name" label="Last name" /></Field><Field label="Email" required name="info.email"><Text name="info.email" label="Email" type="email" /></Field><Phone label="Phone" /></div><hr className="css-uf3l0h" /></div>
      <div className="chakra-stack css-ls8lap"><Title>Profile</Title><div className="css-tea2uu"><Entries kind="education" label="Education" /><Entries kind="experience" label="Experience" /><Upload name="profile.resume" id="resume" label="Resume" required /><Upload name="profile.cover_letter" id="cover_letter" label="Cover Letter" /></div><hr className="css-uf3l0h" /></div>
      {CFG.questions.length > 0 && <div className="chakra-stack css-1add"><div className="chakra-stack css-1head"><p className="chakra-text css-1q24">Additional Information</p></div><div className="css-1flex">{CFG.questions.map(own)}</div><hr className="css-uf3l0h" /></div>}
      {CFG.eeo && <div className="chakra-stack css-1add"><div className="chakra-stack css-1head"><p className="chakra-text css-1q24">Equal Opportunity Employer</p></div><div className="chakra-stack css-1eeo0"><div className="chakra-stack"><p className="chakra-text">Help us be an equal opportunity employer</p><p className="chakra-text">You are requested (but not required) to fill in the personal data below.</p></div>
        {eeo('race', 'Race or ethnicity', 'eeoc-race', RACE)}{eeo('gender', 'Gender', 'eeoc-gender', [{ id: 'male', name: 'Male' }, { id: 'female', name: 'Female' }, { id: 'decline_to_answer', name: 'I do not wish to answer' }])}
        <div className="chakra-stack"><p className="chakra-text">Self-identification of Veteran status</p><p className="chakra-text">(Completion is voluntary and will not subject you to adverse treatment)</p></div>{eeo('veteran_status', 'Veteran Status', 'eeoc-veteran-status', [{ id: 'protected_veteran', name: 'I identify as one or more of the classifications of protected veteran listed above' }, { id: 'not_protected_veteran', name: 'I am not a protected veteran' }, { id: 'decline_to_answer', name: 'I choose not to self-identify my protected veteran status' }])}
        {eeo('disability_status', 'Disability status', 'eeoc-disability-status', [{ id: 'has_disability_history', name: 'Yes, I have a disability, or have had one in the past' }, { id: 'no_disability_history', name: 'No, I do not have a disability and have not had one in the past' }, { id: 'decline_to_answer', name: 'I do not wish to answer' }])}</div></div>}
      <button type="button" className="chakra-button css-ecmeto" data-testid="apply-button" onClick={() => { window.__submitted = (window.__submitted ?? 0) + 1; }}>Apply for this position</button></form></div></div><p className="chakra-text css-16gawfl">Made with <a href="https://kula.ai">Kula</a></p></div>;
}
createRoot(document.getElementById('root')).render(<App />);
const say = (o) => (!o ? '' : o.id ? o.name : 'NOT ACCEPTED: ' + o.name), month = (d) => d?.slice(0, 7) ?? '';
window.__answers = () => ({ first: V.info.first_name ?? '', last: V.info.last_name ?? '', email: V.info.email ?? '', phone: V.info.phone ? V.info.phone_code + V.info.phone : '', resume: V.profile.resume ?? '', letter: V.profile.cover_letter ?? '',
  education: V.profile.education.map((e) => [say(e.institution), say(e.discipline), say(e.degree), say(e.location), month(e.start_date) + ' to ' + month(e.end_date)].join(' | ')), experience: V.profile.experience.map((e) => [e.title ?? '', say(e.company), say(e.location), month(e.start_date) + ' to ' + month(e.end_date), e.summary ?? ''].join(' | ')),
  ...Object.fromEntries(CFG.questions.map((q) => { const v = V.additional_info['_' + q.id], word = (x) => q.values[x - q.id * 10]; return [q.key, q.kind === 'select' && v != null ? (Array.isArray(v) ? v.map(word) : word(v)) : v ?? '']; })), ...(CFG.eeo ? { race: V.eeoc_info.race ?? '', gender: V.eeoc_info.gender ?? '', veteran: V.eeoc_info.veteran_status ?? '', disability: V.eeoc_info.disability_status ?? '' } : {}) });
`;

const CSS = `body{font:14px system-ui;margin:0} .css-v98me6{background:#000;color:#fff;padding:20px;text-align:center} form,.css-36brm6{width:640px;margin:16px auto} .css-tea2uu,.css-1iwsk8a,.css-1flex{display:flex;flex-wrap:wrap;gap:14px} .css-1iwsk8a{background:#f7f7f7;padding:16px;width:600px} .css-1iwsk8a .chakra-form-control{width:280px} .css-1671ygs,.css-138cylz{width:300px;position:relative} .css-138cylz{width:640px} .css-n3uhkm{display:flex;width:100%;justify-content:space-between} .css-n3uhkm p{margin:0}
.chakra-form__label{display:block;font-weight:600} .h-11{border:1px solid #ddd;height:36px;box-sizing:border-box} .h-11 input{border:0;width:90%;height:30px} textarea{width:95%;height:70px} .chakra-popover__popper{position:absolute;z-index:10;width:280px} .chakra-popover__content{background:#fff;border:1px solid #ccc;max-height:256px;overflow:auto} .css-1pqveun{padding:8px 16px;cursor:pointer} .css-1pqveun p{margin:0} .css-1o09589{display:none} .css-1jk41d0,.css-file{border:1px dashed #06f;padding:14px;text-align:center} .chakra-form__error-message{color:#c0392b}
.chakra-radio__input{border:0;clip:rect(0,0,0,0);height:1px;width:1px;margin:-1px;padding:0;overflow:hidden;white-space:nowrap;position:absolute} .chakra-radio__control{display:inline-block;width:14px;height:14px;border:1px solid #888;border-radius:50%} .chakra-radio__input:checked+.chakra-radio__control{background:#06f} .chakra-radio{margin-right:20px} [role=dialog].z-50{position:absolute;top:40px;z-index:20;background:#fff;border:1px solid #ccc;width:280px} [role=dialog] [role=option]{display:flex;gap:8px;padding:6px}`;

export const kula = ({ employer, slug, job, place, required = [], questions = [], eeo = false }) => ({
  page: () => appPage(`const CFG = ${JSON.stringify({ slug, job, place, required, questions, eeo })};\n${APP}`, { title: `Careers - ${employer}`, head: `${styles('react-datepicker/dist/react-datepicker.css')}<style>${CSS}</style>` }),
  routes: { '/api/upload-file': { delay: 200, type: 'application/json', body: '{"id":77}' }, ...Object.fromEntries(Object.keys(LISTS).map((k) => [`/api/internal/${k}`, found(k)])) },
});
