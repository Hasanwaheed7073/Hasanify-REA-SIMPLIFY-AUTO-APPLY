/**
 * The application around the controls of _widgets.jsx: progress bar, steps, "Save and Continue", Back, and sections such as
 * "Work Experience" whose entries exist only after "Add". A page is plain data, see _pages.mjs. What matters to a filler:
 *
 *  - All steps share one address. The old step is taken out, a loading page is shown, then the next step is put in.
 *  - The number in an entry's ids (workExperience-10--jobTitle) comes from a counter: it says nothing about the entry's
 *    position, and every entry gets a new number whenever its step is opened again.
 *  - "Save and Continue" sends the step to the server, and the step is drawn from the server's copy when it is opened
 *    again: an entry deleted or a box emptied before saving is gone for good, unless something puts it back.
 *  - Back with unsaved changes asks first, then drops them.
 */
import { Fragment, useEffect, useRef, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Area, Checks, code, DateBox, Fixed, Group, Prompt, Select, Text, Tick, Upload, wait, YesNo } from './_widgets.jsx';

const CONTROLS = { text: Text, textarea: Area, fixed: Fixed, checkbox: Tick, yesno: YesNo, checks: Checks, select: Select, prompt: Prompt, date: DateBox, files: Upload };

let cfg, counter, server; // server: what was saved, { [section id]: [{ field: value }] }
let state;
const listeners = new Set();
const update = (change) => { state = { ...state, ...change(state) }; listeners.forEach((l) => l()); };
const useApp = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);

const sections = () => cfg.steps.flatMap((s) => s.sections);
const newEntry = (section, values = {}) => ({ uid: section.list ? (counter += cfg.uidStep) - cfg.uidStep : null, values: { ...values }, applied: values });
const prefix = (section, entry) => (entry.uid == null ? section.id : `${section.id}-${entry.uid}`);
/** The working copy of all steps, drawn from what the server has. A section that needs an entry starts with one. */
const read = () => Object.fromEntries(sections().map((s) => [s.id, (server[s.id] ?? (!s.list || s.list.required ? [{}] : [])).map((v) => newEntry(s, v))]));
const isEmpty = (v) => v == null || v === '' || v === false || (Array.isArray(v) && !v.length);
/** Fields of one entry that the page shows right now ("To" goes away once the server knows the job is current). */
const shown = (section, entry) => section.fields.filter((f) => !(f.unless && entry.applied[f.unless]));
/** A section can depend on another answer, e.g. the address on the country. */
const visible = (section) => !section.after || !isEmpty(state.data[section.after[0]][0].applied[section.after[1]]);

function setValue(section, uid, name, value) {
  const sameEntry = (e) => e.uid === uid;
  const edit = (change) => update((s) => ({ data: { ...s.data, [section.id]: s.data[section.id].map((e) => (sameEntry(e) ? change(e) : e)) } }));
  edit((e) => ({ ...e, values: { ...e.values, [name]: value } }));
  update((s) => {
    const errors = { ...s.errors };
    const entry = s.data[section.id].find(sameEntry);
    if (entry) {
      delete errors[`${prefix(section, entry)}--${name}`];
      Object.assign(errors, order(section, entry));
    }
    return { errors, dirty: true };
  });
  // Some answers change the form itself: the page asks the server for the new definition and then redraws.
  if (sections().some((s) => s.fields.some((f) => f.unless === name) || s.after?.[1] === name)) wait(cfg.delays.refresh).then(() => edit((e) => ({ ...e, applied: e.values })));
}

const order = (section, entry) => Object.fromEntries(shown(section, entry).filter((f) => f.notBefore && entry.values[f.name] && entry.values[f.notBefore] && entry.values[f.name] < entry.values[f.notBefore])
  .map((f) => [`${prefix(section, entry)}--${f.name}`, 'Must end after start date.']));

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function problems() {
  const out = {};
  for (const section of cfg.steps[state.step].sections.filter(visible)) for (const entry of state.data[section.id]) {
    for (const f of shown(section, entry)) {
      const value = entry.values[f.name], id = `${prefix(section, entry)}--${f.name}`;
      if (f.required && f.type !== 'fixed' && isEmpty(value)) out[id] = `The field ${f.label} is required and must have a value.`;
      else if (f.url && value && !/^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(value)) out[id] = 'Enter a valid web address.';
      else if (f.today && value && value !== localDay()) out[id] = `Enter today's date.`;
    }
    Object.assign(out, order(section, entry));
  }
  return out;
}

async function open(step) {
  update(() => ({ phase: 'loading', dirty: false, asking: false, errors: {} }));
  sessionStorage.setItem('draft', JSON.stringify({ server, step }));
  await wait(cfg.delays.page);
  update(() => ({ phase: 'page', step, data: read() }));
}
function next() {
  const errors = problems();
  if (Object.keys(errors).length) return void update(() => ({ errors }));
  if (state.step === cfg.steps.length - 1) return void (window.__submitted = (window.__submitted ?? 0) + 1);
  for (const s of cfg.steps[state.step].sections) server[s.id] = state.data[s.id].map((e) => Object.fromEntries(shown(s, e).map((f) => [f.name, e.values[f.name]])));
  open(state.step + 1);
}

function Fields({ section, entry, focusFirst }) {
  const { errors } = useApp();
  const root = useRef(null);
  useEffect(() => { if (focusFirst) root.current.querySelector('input, button, textarea')?.focus(); }, []);
  const group = {
    prefix: prefix(section, entry), values: entry.values, errors, delays: cfg.delays,
    set: (name, value) => setValue(section, entry.uid, name, value),
    fail: (id, message) => update((s) => ({ errors: { ...s.errors, [id]: message } })),
  };
  return <Group.Provider value={group}><div ref={root} data-fkit-id={`${group.prefix}--null`}>{shown(section, entry).map((f) => { const Control = CONTROLS[f.type ?? 'text']; return <Control key={f.name} field={f} />; })}</div></Group.Provider>;
}

function Section({ section }) {
  const { data } = useApp();
  const added = useRef(null);
  const entries = data[section.id];
  const dashed = (text) => text.replace(/\s+/g, '-');
  const heading = section.title && `${dashed(section.title)}-section`;
  const change = (list) => update((s) => ({ dirty: true, data: { ...s.data, [section.id]: list(s.data[section.id]) } }));
  return (
    <div role="group" aria-labelledby={heading}>
      {section.title && <h4 id={heading}>{section.title}</h4>}
      {section.text && <div data-automation-id="richText"><p>{section.text}</p></div>}
      {!section.list && <Fields section={section} entry={entries[0]} />}
      {section.list && entries.map((e, i) => {
        const name = `${section.list.name ?? section.title} ${i + 1}`;
        return (
          <div key={e.uid} role="group" aria-labelledby={`${dashed(name)}-panel`} className="panel">
            <div className="bar"><h5 id={`${dashed(name)}-panel`}>{name}</h5>
              {!(section.list.required && entries.length === 1) && <button onClick={() => change((l) => l.filter((x) => x.uid !== e.uid))}><span><svg width="12" height="12" /></span>Delete</button>}</div>
            <Fields section={section} entry={e} focusFirst={added.current === e.uid} />
          </div>);
      })}
      {section.list && <div><button data-automation-id="add-button" onClick={() => { const e = newEntry(section); added.current = e.uid; change((l) => [...l, e]); }}>{entries.length ? 'Add Another' : 'Add'}</button></div>}
    </div>
  );
}

/** The company's header above every step. The only h1 of the page is the name of the career site, not of the job. */
const Frame = ({ children }) => (
  <>
    <div data-automation-id="header"><header><div data-automation-id="headerTitle"><h1>Careers</h1></div>
      <nav>{['Home', 'Search for Jobs', 'Introduce Yourself'].map((name) => <button key={name} data-automation-id={`navigationItem-${name}`}>{name}</button>)}</nav></header></div>
    <div id="mainContent" tabIndex={-1}><main>{children}</main></div>
  </>
);

function App() {
  const { step, phase, errors, asking, data } = useApp();
  const page = cfg.steps[step], title = useRef(null);
  useEffect(() => { if (phase === 'page') title.current?.focus(); }, [phase, step]);
  if (phase === 'loading') return <Frame><div data-automation-id="applyFlowLoadingPage" aria-busy="true"><h2>{cfg.job}</h2><p>Loading</p></div></Frame>;
  const failing = Object.keys(errors).length;
  return (
    <Frame><div data-automation-id="applyFlowPage">
      <button type="button" data-automation-id="backToJobPosting">Back to Job Posting</button>
      <h2 data-automation-id="jobTitleHeading">{cfg.job}</h2>
      <div aria-label="Application Progress"><ol data-automation-id="progressBar">
        {cfg.steps.map((s, i) => <li key={s.name} data-automation-id={i === step ? 'progressBarActiveStep' : i < step ? 'progressBarCompletedStep' : 'progressBarInactiveStep'}><label className="sr" aria-live="polite">{`${i === step ? 'current ' : ''}step ${i + 1} of ${cfg.steps.length}`}</label><label>{s.name}</label></li>)}
      </ol></div>
      <div data-automation-id={page.page}>
        <h3 ref={title} tabIndex={-1}>{page.name}</h3>
        {failing > 0 && <div role="alert" data-automation-id="errorBanner">{failing} error{failing > 1 && 's'} on this page</div>}
        {page.text && <div data-automation-id="richText"><p>{page.text}</p></div>}
        <p><abbr title="required">*</abbr> Indicates a required field</p>
        {page.sections.filter(visible).map((s) => <Fragment key={s.id}><Section section={s} /><div data-automation-id="smartDivider" data-smart-divider="true" /></Fragment>)}
        {page.review && cfg.steps.slice(0, step).flatMap((s) => s.sections).flatMap((s) => data[s.id].map((e, i) => <dl key={`${s.id}${i}`}>{shown(s, e).map((f) => <div key={f.name}><dt>{f.label}</dt><dd>{String(text(e.values[f.name]))}</dd></div>)}</dl>))}
      </div>
      <div data-automation-id="pageFooter">
        {step > 0 && <button type="button" data-automation-id="pageFooterBackButton" onClick={() => (state.dirty ? update(() => ({ asking: true })) : open(step - 1))}>Back</button>}
        <button type="button" data-automation-id="pageFooterNextButton" onClick={next}>{page.review ? 'Submit' : 'Save and Continue'}</button>
      </div>
      {asking && <div role="dialog" aria-modal="true" className="dialog"><h2>Leave this page?</h2><p>Changes on this page are not saved.</p>
        <button type="button" data-automation-id="discardButton" onClick={() => open(step - 1)}>Leave</button><button type="button" data-automation-id="continueButton" onClick={() => update(() => ({ asking: false }))}>Stay</button></div>}
    </div></Frame>
  );
}

const text = (v) => (v == null ? '' : Array.isArray(v) ? v : typeof v === 'object' ? v.label : v);
/** Saved answers are written as plain text in the fixtures; a dropdown keeps its answer as { id, label }. */
const fromText = (saved = {}) => Object.fromEntries(sections().filter((s) => saved[s.id]).map((s) => [s.id, saved[s.id].map((e) => {
  const out = { ...e };
  for (const f of s.fields) if (f.type === 'select' && e[f.name]) out[f.name] = { id: code(e[f.name]), label: e[f.name] };
  return out;
})]));
/** The site's own state. Entries are named by position: job1.jobTitle, edu2.schoolName; `jobs` is the number of entries. */
window.__answers = () => {
  const out = { step: cfg.steps[state.step].name, errors: Object.entries(state.errors).map(([id, m]) => `${id}: ${m}`) };
  for (const s of sections()) {
    if (s.list) out[`${s.list.key}s`] = state.data[s.id].length;
    state.data[s.id].forEach((e, i) => { for (const f of shown(s, e)) if (f.type !== 'fixed') out[`${s.list ? `${s.list.key}${i + 1}.` : ''}${f.key ?? f.name}`] = text(e.values[f.name]); });
  }
  return out;
};

export function start(config) {
  cfg = { uid: 10, uidStep: 9, ...config, delays: { options: 250, prompt: 200, upload: 300, page: 400, refresh: 200, ...config.delays } };
  counter = cfg.uid;
  const draft = JSON.parse(sessionStorage.getItem('draft') ?? 'null'); // reloading the page opens the saved application
  server = draft?.server ?? fromText(cfg.saved);
  state = { step: draft?.step ?? cfg.start ?? 0, phase: 'page', errors: {}, dirty: false, asking: false };
  state.data = read();
  createRoot(document.getElementById('root')).render(<App />);
}
