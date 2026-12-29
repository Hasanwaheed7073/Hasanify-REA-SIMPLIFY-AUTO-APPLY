/**
 * Recruit CRM: recruitcrm.io/apply/<job number>. A Next.js page: the job first, "Apply To This Job" draws the form below it.
 *
 * From a live form: the address, titles, order, tags, ids and words of the fields (every label points to an id that isn't
 * there), the two headers over the language lists. From the page's public script: how each part behaves.
 *   place boxes  cmdk with a server behind it: 600 ms after the last key it asks for places, "Searching..." meanwhile; a pick
 *                fills the empty place boxes and always the country; the list closes 150 ms after leaving the box
 *   lists        a button that says "Select <name>..." until something is picked, a Radix popover with a search box, and only
 *                the first seven rows until the list is scrolled; a closed list fades out for 150 ms, its rows still in the page.
 *                Gender starts at "Not Available", pay at 0, the kind of pay at "Annual Salary" (seen on the live form)
 *   skills       every skill is a tag, made with Enter or a comma; text that is only typed is not sent
 *   file         the box is replaced by a new, empty one after the upload, and the name is shown cut to 20 letters
 * cmdk is not installed here: `Command` below draws its markup and answers the same events. Invented: agency, job, the list
 * of qualifications (that comes from the agency), and the upload itself, which goes nowhere.
 */
import { appPage } from '../../harness/pages.mjs';

export const AT = 'https://recruitcrm.io/apply/17660412350012345678Qwe?new=yes';
const PLACES = [['Austin', 'TX', 'United States'], ['Austin', 'MN', 'United States'], ['Austin', 'NV', 'United States'], ['Austin', 'QC', 'Canada']]
  .map(([city, state, country]) => ({ city, state, country, full_address: `${city}, ${state}, ${country}${country === 'United States' ? ' of America' : ''}` }));
const COUNTRIES = [{ country: 'United States', full_address: 'United States of America' }, { country: 'United Arab Emirates', full_address: 'United Arab Emirates' }, { country: 'United Kingdom', full_address: 'United Kingdom' }];

const APP = `
import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as Popover from '@radix-ui/react-popover';
import * as Switch from '@radix-ui/react-switch';
const { fields, delay } = window.__OPTIONS;
let state = {}; const uploads = [];

const Cmd = createContext(null);
const fits = (text, q) => { let i = 0; for (const c of text.toLowerCase()) if (c === q[i]) i++; return i === q.length; }; // letters in this order
function Command({ children, filter = true }) {
  const root = useRef(null), ids = { label: useId(), input: useId(), list: useId() }, [search, setSearch] = useState(''), [on, setOn] = useState('');
  const rows = () => [...root.current.querySelectorAll('[cmdk-item]')];
  useEffect(() => { const all = rows(); if (!all.some((r) => r.dataset.value === on)) setOn(all[0]?.dataset.value ?? ''); });
  const keys = (e) => {
    if (e.defaultPrevented) return;
    const all = rows(), at = all.findIndex((r) => r.dataset.value === on);
    if (/^Arrow(?:Down|Up)$/.test(e.key)) { e.preventDefault(); const next = all[at + (e.key === 'ArrowDown' ? 1 : -1)]; if (next) { setOn(next.dataset.value); next.scrollIntoView({ block: 'nearest' }); } }
    if (e.key === 'Enter') { e.preventDefault(); all[at]?.dispatchEvent(new Event('cmdk-item-select')); }
  };
  return <Cmd.Provider value={{ ids, search, setSearch, on, setOn, filter }}><div tabIndex={-1} ref={root} onKeyDown={keys} className="flex h-full w-full flex-col overflow-hidden rounded-md" cmdk-root=""><label cmdk-label="" htmlFor={ids.input} id={ids.label} className="sr-only"></label>{children}</div></Cmd.Provider>;
}
function Search({ value, onValueChange, ...rest }) {
  const { ids, search, setSearch } = useContext(Cmd);
  return <input {...rest} cmdk-input="" autoComplete="off" autoCorrect="off" spellCheck={false} aria-autocomplete="list" role="combobox" aria-expanded={true} aria-controls={ids.list} aria-labelledby={ids.label} id={ids.input} type="text" value={value ?? search} onChange={(e) => { setSearch(e.target.value); onValueChange?.(e.target.value); }} />;
}
const List = ({ children, ...rest }) => <div {...rest} cmdk-list="" role="listbox" tabIndex={-1} aria-label="Suggestions" id={useContext(Cmd).ids.list}><div cmdk-list-sizer=""><div cmdk-group="" role="presentation"><div cmdk-group-items="" role="group">{children}</div></div></div></div>;
const Empty = ({ children }) => <div cmdk-empty="" role="presentation" className="p-2 text-gray-500">{children}</div>;
function Item({ value, onSelect, children }) {
  const { on, setOn, search, filter } = useContext(Cmd), ref = useRef(null), id = useId();
  useEffect(() => { const el = ref.current, take = () => onSelect(value); el?.addEventListener('cmdk-item-select', take); return () => el?.removeEventListener('cmdk-item-select', take); });
  if (filter && search && !fits(value, search.toLowerCase())) return null;
  return <div ref={ref} id={id} cmdk-item="" role="option" aria-disabled={false} aria-selected={on === value} data-disabled={false} data-selected={on === value} data-value={value} className="relative flex cursor-default select-none items-center" onPointerMove={() => setOn(value)} onClick={() => onSelect(value)}>{children}</div>;
}

const Form = createContext(null);
const Label = ({ children, must }) => <label className="font-bold text-[#464646]" htmlFor={useId() + '-form-item'}>{children}{must && <span className="text-red-500">*</span>}</label>;
const Button = ({ children, ...rest }) => <button type="button" role="combobox" className="inline-flex items-center justify-between whitespace-nowrap rounded" {...rest}>{children}<svg width="10" height="10" /></button>;
const Empties = ({ children }) => <span className="text-slate-500">{children}</span>;

function Input({ f }) {
  const { values, set } = useContext(Form);
  return <><input className="flex h-10 w-full rounded" maxLength={f.max} id={f.id} placeholder={f.placeholder} type={f.type ?? 'text'} name={f.name} value={values[f.name] ?? ''} onChange={(e) => set({ [f.name]: e.target.value })} />{f.type !== 'number' && <div className="text-xs text-gray-500"><span className="hidden">{(values[f.name] ?? '').length}/{f.max}</span></div>}</>;
}
function Place({ f }) {
  const { values, set } = useContext(Form), value = values[f.name] ?? '', [rows, setRows] = useState([]), [open, setOpen] = useState(false), [typed, setTyped] = useState(false), [busy, setBusy] = useState(false), wait = useRef(0);
  useEffect(() => {
    if (value.trim().length < 3) { setRows([]); setBusy(false); return; }
    if (!typed) return;
    clearTimeout(wait.current);
    wait.current = setTimeout(async () => { setBusy(true); try { setRows((await (await fetch('/places?searchTerm=' + encodeURIComponent(value) + '&type=' + f.name)).json()).data); setOpen(true); } finally { setBusy(false); } }, 600);
  }, [value, typed]);
  const close = () => setTimeout(() => setOpen(false), 150);
  const type = (t) => { set({ [f.name]: t }); setTyped(true); const go = t.trim().length >= 3; setBusy(go); setOpen(go); };
  const pick = (e) => { set((old) => ({ ...Object.fromEntries(['city', 'state', 'country'].filter((k) => e[k] && (k === 'country' || !old[k])).map((k) => [k, e[k]])), [f.name]: e[f.name] })); setTyped(false); close(); };
  return <div className="relative w-full"><Command filter={false}><div id={f.id} className="relative flex items-center w-full rounded border bg-white"><svg width="12" height="12" /><Search className="flex h-10 w-full" placeholder={f.placeholder} value={value} onValueChange={type} onFocus={() => value.trim().length >= 3 && setOpen(true)} onBlur={close} onKeyDown={(e) => { if (/^(?:Enter|Escape)$/.test(e.key)) { e.preventDefault(); close(); } }} /></div>
    {open && <List className="absolute left-0 mt-1 w-full bg-white border z-50 max-h-48 overflow-y-auto">{busy ? <Empty><h3 className="text-sm">Searching...</h3></Empty> : rows.length ? rows.map((r) => <Item key={r.full_address} value={r.full_address} onSelect={() => pick(r)}>{r.full_address}</Item>) : <Empty>No results found</Empty>}</List>}</Command></div>;
}
function Dropdown({ f }) {
  const { values, set } = useContext(Form), [open, setOpen] = useState(false), [q, setQ] = useState(''), [count, setCount] = useState(7), all = useRef(null), t = q.toLowerCase().trim();
  const change = (o) => { setOpen(o); if (!o) { setQ(''); setCount(7); } };
  const found = t ? [...f.options.filter((o) => o.toLowerCase().startsWith(t)).sort(), ...f.options.filter((o) => o.toLowerCase().includes(t) && !o.toLowerCase().startsWith(t)).sort()] : f.options;
  return <Popover.Root open={open} onOpenChange={change}><Popover.Trigger asChild><Button id={f.id} aria-invalid={false}>{values[f.name] || <Empties>Select {f.name2}...</Empties>}</Button></Popover.Trigger>
    <Popover.Portal><Popover.Content align="center" sideOffset={4} className="z-50 rounded-md border bg-white w-72 p-0"><Command filter={false}><div className="flex items-center border-b px-3" cmdk-input-wrapper=""><Search placeholder={'Search ' + f.name2 + '...'} value={q} onValueChange={(x) => { setQ(x); setCount(7); }} /></div>
      <List className="max-h-[110px] overflow-auto" onScroll={({ target: l }) => { if (l.scrollHeight - l.scrollTop <= l.clientHeight + 50 && count < found.length) requestAnimationFrame(() => setCount((n) => Math.min(n + 7, found.length))); }}>{found.length ? found.slice(0, count).map((o) => <Item key={o} value={o} onSelect={() => { set({ [f.name]: o }); change(false); }}><svg width="16" height="16" />{o}</Item>) : <Empty>No results found</Empty>}</List></Command></Popover.Content></Popover.Portal></Popover.Root>;
}
function Tags({ f }) {
  const { values, set } = useContext(Form), tags = values[f.name] ?? [], [text, setText] = useState('');
  return <div><div className="flex flex-wrap gap-2 rounded-md">{tags.map((t, i) => <span key={i} className="border bg-secondary inline-flex h-8 items-center text-sm pl-2 rounded-md">{t}<button type="button" className="py-1 px-3 h-full" onClick={() => set({ [f.name]: tags.filter((x) => x !== t) })}><svg width="14" height="14" /></button></span>)}</div>
    <input type="text" id={f.id} placeholder={f.placeholder} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); const t = text.trim(); if (t && !tags.includes(t)) set({ [f.name]: [...tags, t] }); setText(''); } }} /></div>;
}
function File({ f }) {
  const { set } = useContext(Form), box = useRef(null), [name, setName] = useState(''), [busy, setBusy] = useState(false), [key, setKey] = useState(0);
  const send = (file) => { setBusy(true); uploads.push(file.name); setTimeout(() => { setName(file.name); set({ [f.name]: file.name }); setBusy(false); setKey(1); }, 500); };
  return <div><div className="filecontrol flex items-center"><input key={key} ref={box} type="file" id={'sTest-uploadFile-' + f.id} accept=".docx, .rtf, .doc, .pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && send(e.target.files[0])} />
    <div><button type="button" className="border rounded h-10 flex items-center px-3" onClick={() => box.current.click()}>{busy ? <span role="status">...</span> : <span>Upload File</span>}</button></div>
    {name && !busy && <div className="border h-10 flex items-center px-6"><a style={{ fontSize: 13, color: '#008aff' }}>{name.length > 20 ? name.slice(0, 20) + '...' : name} </a></div>}
    {name && !busy && <button type="button" className="border h-10 px-3" id={'sTest-deleteFile-' + f.id} onClick={() => { setName(''); set({ [f.name]: '' }); }}><svg width="15" height="15" /></button>}</div></div>;
}
function Languages({ f }) {
  const { set } = useContext(Form), [rows, setRows] = useState([{ language: '', proficiency: '' }]), [open, setOpen] = useState({});
  const save = (next) => { setRows(next); set({ [f.name]: next }); };
  const list = (i, what, id, hint, options) => <div className="w-5/12"><Popover.Root open={!!open[i + what]} onOpenChange={(o) => setOpen({ ...open, [i + what]: o })}><Popover.Trigger asChild><Button id={id} className="w-5/6 m-3 justify-between rounded">{rows[i][what] || <Empties> {hint} </Empties>}</Button></Popover.Trigger>
    <Popover.Portal><Popover.Content className="w-5/6 p-0 z-50 bg-white border" sideOffset={4}><Command><div className="flex items-center border-b px-3" cmdk-input-wrapper=""><Search placeholder="Search" /></div><List className="max-h-[180px] overflow-auto">{options.map((o) => <Item key={o} value={o} onSelect={(v) => { save(rows.map((r, n) => (n === i ? { ...r, [what]: v } : r))); setOpen({ ...open, [i + what]: false }); }}><svg width="16" height="16" />{o}</Item>)}</List></Command></Popover.Content></Popover.Portal></Popover.Root></div>;
  return <><div className="flex items-center border-b pb-2 w-full"><div className="w-5/12 flex"><label className="block font-bold leading-none">Language{f.must && <span className="text-red-500 ml-[2px]">*</span>}</label></div><div className="w-5/12 pl-4 flex"><label className="block font-bold leading-none">Proficiency Level{f.must && <span className="text-red-500 ml-[2px]">*</span>}</label></div><div className="w-1/6 flex justify-center"><button type="button" className="text-blue-500 rounded-full p-2 border" onClick={() => save([...rows, { language: '', proficiency: '' }])}><img src="data:," alt="" width="15" height="15" /></button></div></div>
    {rows.map((r, i) => <React.Fragment key={i}><div className="flex items-center space-x-4 mb-1">{list(i, 'language', 'sTest-candidateLanguage', 'Select Language', f.languages)}{list(i, 'proficiency', 'sTest-candidateProficiencyLevel', 'Select Proficiency Level', ['No proficiency', 'Elementary proficiency', 'Professional working proficiency', 'Full professional proficiency', 'Native or bilingual proficiency'])}{!(rows.length === 1 && f.must) && <div className="flex justify-center items-center"><button type="button" className="inline-flex h-10 w-10" onClick={() => save(rows.filter((x, n) => n !== i))}><svg width="20" height="20" /></button></div>}</div>
      <div className="flex items-center space-x-4 mb-4"><div className="w-5/12"><p style={{ display: 'none' }}>The language field is required</p></div><div className="w-5/12"><p style={{ display: 'none' }}>The proficiency field is required</p></div></div></React.Fragment>)}</>;
}
const Toggle = ({ f }) => { const { values, set } = useContext(Form); return <Switch.Root id={f.id} checked={!!values[f.name]} onCheckedChange={(v) => set({ [f.name]: v })} style={{ width: 44, height: 24, borderRadius: 12 }}><Switch.Thumb style={{ display: 'block', width: 18, height: 18, background: '#fff' }} /></Switch.Root>; };
const KINDS = { place: Place, dropdown: Dropdown, tags: Tags, file: File, languages: Languages, switch: Toggle };

function Page() {
  const [shown, show] = useState(!window.__OPTIONS.jobFirst), [values, setValues] = useState(() => Object.fromEntries(fields.flatMap((x) => x.fields).filter((f) => f.start !== undefined).map((f) => [f.name, f.start])));
  const set = (more) => setValues((old) => ({ ...old, ...(typeof more === 'function' ? more(old) : more) }));
  state = values;
  const tick = (name) => ({ type: 'checkbox', id: name, checked: !!values[name], onChange: (e) => set({ [name]: e.target.checked }), className: 'mr-2 block' });
  return <Form.Provider value={{ values, set }}><div className="flex min-h-screen flex-col"><section id="secondSectionOfApplyPage"><h1 style={{ fontSize: 25 }}>{window.__OPTIONS.job}</h1>{shown ? <p className="control"><a href="#">View Job Description</a></p> : <button type="button" className="button is-medium" onClick={() => show(true)}>Apply To This Job</button>}</section>
    {shown && <section><form className="pt-12" onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted ?? 0) + 1; }}>
      {fields.map((s) => <div key={s.title}><div className="row"><div className="quarter"><h2>{s.title}</h2><p>{s.about}</p></div><div className="rest">{s.fields.map((f) => { const Kind = KINDS[f.kind] ?? Input; return <div key={f.name} className={'cell' + (f.wide ? ' wide' : '')}><div className="space-y-2">{f.kind !== 'languages' && <Label must={f.must}>{f.label}</Label>}<Kind f={f} /></div></div>; })}</div></div></div>)}
      <div className="text-center"><div className="flex items-center"><input {...tick('candidateTermsBlock')} /><span className="text-[13px]">I agree to</span><a href="#" className="ml-2 text-blue-500">Candidate Terms</a></div><div className="text-red-500 mb-4"></div>
        <div className="flex items-center"><input {...tick('smsTermsBlock')} /><span className="text-[13px]">I agree to receive text messages about my application<a href="#" className="ml-2 text-blue-500">SMS Terms</a></span></div>
        <button type="submit" id="submit_candidate2" className="rounded button btn-job-apply">Submit Your Application</button></div></form></section>}
    <footer>Powered By <a href="https://recruitcrm.io/">Recruit CRM</a> | <a href="https://recruitcrm.io/">Applicant Tracking System</a></footer></div></Form.Provider>;
}
window.__answers = () => ({ ...state, uploads: uploads.length, languageskills: (state.languageskills ?? []).filter((r) => r.language).map((r) => r.language + (r.proficiency ? '(' + r.proficiency + ')' : '')).join(','), candidateTermsBlock: state.candidateTermsBlock || '', smsTermsBlock: state.smsTermsBlock || '' });
createRoot(document.getElementById('root')).render(<Page />);
`;
const CSS = `<style>body{font:14px sans-serif;margin:0 auto;max-width:1000px}.row,.flex{display:flex}.flex-col{flex-direction:column}.quarter{width:25%;padding:8px}.rest{width:75%;display:flex;flex-wrap:wrap}.cell{width:44%;padding:12px;min-height:90px}.cell.wide{width:95%}.relative{position:relative}.absolute{position:absolute}.hidden{display:none}.w-5\\/12{width:42%}.w-1\\/6{width:16%}
input[type=text],input[type=number]{height:36px;width:92%;border:1px solid #ccc}button{min-height:30px;border:1px solid #ccc;background:#fff}button[role=combobox]{width:90%}.max-h-48{max-height:190px;overflow-y:auto;top:100%}.bg-white{background:#fff}.border{border:1px solid #ccc}[cmdk-item]{padding:6px}[data-selected=true]{background:#eee}@keyframes gone{to{opacity:0;transform:scale(.95)}}[role=dialog][data-state=closed]{animation:gone .15s}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style>`;

export const recruitcrm = ({ agency = 'Harrowgate Recruiting', job = 'Senior Data Analyst', fields, delay = 700, jobFirst = false }) => async () => {
  const page = await appPage(APP, { title: job, head: `<meta property="og:type" content="website"><meta property="og:title" content="Apply To ${job} With ${agency}"><meta name="twitter:title" content="Apply To ${job} With ${agency}">${CSS}`, body: `<div id="root"></div><script>window.__OPTIONS = ${JSON.stringify({ fields, job, jobFirst })}</script>` });
  const suggest = (req, url) => { const q = url.searchParams.get('searchTerm').toLowerCase(), list = url.searchParams.get('type') === 'country' ? COUNTRIES : PLACES; return { body: JSON.stringify({ data: list.filter((p) => p.full_address.toLowerCase().startsWith(q)) }), type: 'application/json', delay }; };
  return { ...page, routes: { ...page.routes, '/places': suggest } };
};
