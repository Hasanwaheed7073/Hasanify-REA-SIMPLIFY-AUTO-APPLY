/**
 * The new Greenhouse job board (job-boards.greenhouse.io and its embedded form),
 * rebuilt from the public page markup and the logic of the public front-end:
 * same tags, ids, classes and ARIA, same order of events. What matters here:
 *
 *  - the dropdown menu is CONTROLLED by the page: mouseup on the control toggles
 *    it, a key opens it (Escape/Tab close it), blur closes it. Clicking an open
 *    menu's control again therefore closes it;
 *  - School/Degree/Discipline ask the server, 300 ms after typing, and only for a
 *    term that was typed while the menu was open;
 *  - the uploader removes its file input while it works and mounts a NEW one after
 *    "Remove file";
 *  - text inputs have no name attribute, and every value lives in React state.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import ReactSelect, { components as C } from 'react-select';
import { intlTelInput, COUNTRIES } from './_phone.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cls = (...list) => list.filter(Boolean).join(' ');
/** The board translates its own texts, months and country names (cfg.lang, cfg.texts); English unless told otherwise. */
let lang = 'en', texts = {};
const t = (english) => texts[english] ?? english;
const upper = (w) => w[0].toUpperCase() + w.slice(1);
const months = () => Array.from({ length: 12 }, (_, i) => ({ label: upper(new Date(2020, i, 15).toLocaleString(lang, { month: 'long' })), value: i + 1 }));
const countryName = (iso2) => (lang === 'en' ? COUNTRIES[iso2][0] : new Intl.DisplayNames([lang], { type: 'region' }).of(iso2.toUpperCase()));
const choices = (list) => list.map((label, i) => ({ label, value: String(24000 + i) }));
const Star = ({ on, plain }) => (on ? (plain ? <span className="required">*</span> : <span aria-hidden="true">*</span>) : null);
const Icon = ({ label, onClick, tabIndex }) => <button type="button" className="icon-button icon-button--sm" aria-label={label} tabIndex={tabIndex} onClick={onClick}><svg width="24" height="24" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg></button>;
const quiet = (e) => e.preventDefault();

// ── react-select, the way the board wires it ────────────────────────────────

const PARTS = {
  IndicatorSeparator: () => null,
  DropdownIndicator: () => <Icon label="Toggle flyout" tabIndex={-1} onClick={quiet} />,
  ClearIndicator: ({ clearValue, innerProps: { ref, ...props } }) => <div {...props} ref={ref} aria-hidden={false} onKeyDown={(e) => e.key === 'Enter' && clearValue()}><Icon label="Clear selections" onClick={quiet} /></div>,
  MultiValueRemove: (p) => <C.MultiValueRemove {...p}><Icon label="Remove selection" onClick={quiet} /></C.MultiValueRemove>,
  Control: (p) => <div onKeyUp={p.selectProps.onKeyUp} onMouseUp={p.selectProps.onMouseUp} onTouchEnd={p.selectProps.onTouchEnd}><C.Control {...p} /></div>,
  Input: (p) => <C.Input {...p} enterKeyHint="done" />,
};

/** react-select-async-paginate, reduced to what decides WHEN a term is requested. */
function AsyncPaginate({ loadOptions, debounceTimeout = 0, menuIsOpen, ...props }) {
  const [inputValue, setInputValue] = useState('');
  const [, redraw] = useState(0);
  const cache = useRef({}), now = useRef({});
  now.current = { inputValue, menuIsOpen };
  const put = (term, part) => { cache.current = { ...cache.current, [term]: { ...cache.current[term], ...part } }; redraw((n) => n + 1); };
  const request = async (cause) => {
    const term = now.current.inputValue, seen = cache.current[term] ?? { options: [], hasMore: true, page: 1 };
    if (seen.isLoading || !seen.hasMore) return;
    put(term, { ...seen, isLoading: true });
    if (cause === 'input-change') {
      await sleep(debounceTimeout);
      if (term !== now.current.inputValue) { const { [term]: _, ...rest } = cache.current; cache.current = rest; redraw((n) => n + 1); return; }
    }
    const { options, hasMore } = await loadOptions(term, seen.page);
    put(term, { options: seen.options.concat(options), hasMore, page: seen.page + 1, isLoading: false });
  };
  useEffect(() => { if (now.current.menuIsOpen && !cache.current[inputValue]) request('input-change'); }, [inputValue]);
  useEffect(() => { if (menuIsOpen && !cache.current['']) request('menu-toggle'); }, [menuIsOpen]);
  const shown = cache.current[inputValue];
  return <ReactSelect {...props} menuIsOpen={menuIsOpen} inputValue={inputValue} onInputChange={(v) => setInputValue(v)} options={shown?.options ?? []}
    isLoading={!!shown?.isLoading} filterOption={null} onMenuScrollToBottom={() => cache.current[inputValue] && request('menu-scroll')} />;
}

export function Select({ id, label, required = false, onSelect, components, loadOptions, isDisabled, ...rest }) {
  const [open, setOpen] = useState(false);
  const Engine = loadOptions ? AsyncPaginate : ReactSelect;
  return (
    <div className="select"><div className={cls('select__container', isDisabled && 'select__container--disabled')}>
      <label id={`${id}-label`} htmlFor={id} className="label select__label">{label}<Star on={required} /></label>
      <Engine instanceId={id} inputId={id} required={required} aria-labelledby={`${id}-label`} aria-describedby={`${id}-description ${id}-error`} aria-invalid={false} aria-errormessage={`${id}-error`}
        className="select-shell" classNamePrefix="select" components={{ ...PARTS, ...components }} placeholder={t('Select...')} loadingMessage={() => <>Loading...</>} isDisabled={isDisabled}
        onChange={(v) => { onSelect(v); setOpen(false); }} menuIsOpen={open} onBlur={() => setOpen(false)} onMouseUp={() => setOpen(!open)} onTouchEnd={() => setOpen(!open)}
        onKeyUp={(e) => { if (e.code === 'Escape' || e.code === 'Tab') setOpen(false); else if (e.code !== 'Enter') setOpen(true); }}
        {...(loadOptions ? { loadOptions, debounceTimeout: 300 } : {})} {...rest} />
    </div></div>);
}

export function Text({ id, label, required = false, multiline, rows, innerRef, ...rest }) {
  const [active, setActive] = useState(false);
  const props = { id, 'aria-label': label, 'aria-describedby': `${id}-description ${id}-error ${id}-help`, 'aria-invalid': false, 'aria-errormessage': `${id}-error`, 'aria-required': required, maxLength: multiline ? undefined : 255, ...rest, ref: innerRef, onFocus: () => setActive(true), onBlur: () => setActive(false) };
  return (
    <div className="text-input-wrapper"><div className={cls('input-wrapper', multiline && 'input-wrapper__multi-line', active && 'input-wrapper--active')}>
      <label id={`${id}-label`} htmlFor={id} className="label label">{label}<Star on={required} /></label>
      {multiline ? <textarea rows={rows} className="input input__multi-line" {...props} /> : <input type="text" className="input input__single-line" {...props} />}
    </div></div>);
}

/** The board's checkbox list: state is kept per box, the inputs themselves are uncontrolled unless `values` is given. */
function Boxes({ id, options, onSelect, values, disabled, required, ...rest }) {
  const [list, setList] = useState([]);
  return options.map((o) => (
    <div className="checkbox__wrapper" key={o.value}><div className="checkbox__input">
      <input {...rest} required={required} {...(values ? { checked: values.includes(o.value) } : {})} type="checkbox" id={`${id}_${o.value}`} name={id} value={o.value} disabled={disabled} aria-describedby={`${id}-description ${id}-error`} aria-invalid={false} aria-errormessage={`${id}-error`}
        onChange={(e) => { const next = e.target.checked ? [...list, { value: e.target.value, label: o.label }] : list.filter((x) => x.value !== e.target.value); setList(next); onSelect(next); }} /><svg viewBox="0 0 16 16" width="16" height="16" /></div>
      <label htmlFor={`${id}_${o.value}`}>{o.label}<Star plain on={o.required} /></label></div>));
}
const BoxSet = ({ id, label, required = false, ...rest }) => <fieldset className="checkbox" id={id} aria-required={required}><legend className="label checkbox__description">{label} <Star plain on={required} /></legend><Boxes id={id} required={required} {...rest} /></fieldset>;
const Consent = ({ id, label, required, onSelect }) => <div className="checkbox--full-width checkbox" id={id}><Boxes id={id} aria-required={required} required={required} className="checkbox--full-width" options={[{ value: '1', label, required }]} onSelect={(l) => onSelect(l.length > 0)} /></div>;

// ── phone, location, upload ─────────────────────────────────────────────────

const Flag = ({ iso2 }) => <div className={`iti__flag iti__${iso2}`} />;
const DialCode = (p) => <C.SingleValue {...p}><Flag iso2={p.data.value} /><span>+{COUNTRIES[p.data.value][1]}</span></C.SingleValue>;

function Phone({ required, set }) {
  const [country, setCountry] = useState(null);
  const input = useRef(null), iti = useRef(null);
  useEffect(() => { iti.current = intlTelInput(input.current); return () => iti.current.destroy(); }, []);
  useEffect(() => { set('country', country?.value ?? ''); }, [country]);
  const register = () => set('phone', iti.current.getNumber());
  useEffect(() => {
    const el = input.current, sync = () => { const c = iti.current.getCountry(); setCountry(c ? { value: c, label: countryName(c) } : null); };
    el.addEventListener('countrychange', sync);
    return () => el.removeEventListener('countrychange', sync);
  }, []);
  return (
    <div><fieldset className="phone-input"><legend className="visually-hidden">Phone</legend>
      <div className="phone-input__country"><Select id="country" label={t('Country')} required={required} value={country} placeholder="" components={{ SingleValue: DialCode }} formatOptionLabel={(o) => <><Flag iso2={o.value} />{o.label}</>}
        options={Object.entries(COUNTRIES).map(([value, [, dial]]) => ({ value, label: `${countryName(value)} +${dial}` }))}
        onSelect={(c) => { setCountry(c); if (c) iti.current.setCountry(c.value); register(); input.current.focus(); }} /></div>
      <div className="phone-input__phone"><Text id="phone" label={t('Phone')} type="tel" required={required} innerRef={input} onInput={register} autoComplete="off" /></div>
    </fieldset></div>);
}

function Location({ required, set }) {
  const [term, setTerm] = useState(''), [options, setOptions] = useState([]), [loading, setLoading] = useState(false), [picked, setPicked] = useState();
  useEffect(() => {
    if (!term) return;
    setLoading(true);
    fetch(`https://geocoder.example.com/v1/autocomplete?layers=locality&lang=en&text=${encodeURIComponent(term)}`).then((r) => r.json())
      .then((j) => setOptions(j.features.map((f) => ({ value: f.properties.id, label: f.properties.label })))).finally(() => setLoading(false));
  }, [term]);
  return (
    <div className="location-control">
      <Select id="candidate-location" label={t('Location (City)')} required={required} value={picked} options={options} isLoading={loading} isClearable placeholder="" onInputChange={(v) => setTerm(v)}
        components={{ DropdownIndicator: () => null, NoOptionsMessage: () => null }} onSelect={(o) => { setPicked(o); set('location', o?.label ?? ''); }} />
      <button type="button" className="btn--tertiary">{t('Locate me')}</button>
    </div>);
}

function Upload({ id, label, required = false, set, manual }) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [byHand, setByHand] = useState(false), [error, setError] = useState('');
  const input = useRef(null);
  const attach = async (e) => {
    setBusy(true);
    const file = e.target?.files[0];
    if (!file) return;
    window.__uploads = [...(window.__uploads ?? []), `${id}: ${file.name}`];
    const body = new FormData();
    body.append('key', file.name);
    body.append('file', file);
    const res = await fetch('/uploads', { method: 'POST', body });
    if (!res.ok) { setBusy(false); setError('File exceeds the maximum upload size'); set(id, ''); return; }
    setBusy(false); setName(file.name); setByHand(false); setError(''); set(id, file.name);
  };
  return (
    <div className="field-wrapper"><div role="group" aria-labelledby={`upload-label-${id}`} aria-required={required} className="file-upload"><div id={`upload-label-${id}`} className="label upload-label">{label}<Star plain on={required} /></div>
      <div className="file-upload__wrapper">
        {!busy && !name && <div className="button-container">
          <div className="secondary-button"><div><button type="button" className="btn btn--rounded" onClick={() => input.current.click()}>{t('Attach')}</button><label className="visually-hidden" htmlFor={id}>{t('Attach')}</label>
            <input id={id} className="visually-hidden" type="file" accept=".pdf,.doc,.docx,.txt,.rtf" ref={input} onChange={attach} /></div></div>
          <div className="secondary-button"><button type="button" className="btn btn--rounded">Dropbox</button></div>
          {manual && <div className="secondary-button"><div><button type="button" className="btn btn--rounded" onClick={() => setByHand(!byHand)}>{t('Enter manually')}</button><label className="visually-hidden" htmlFor={`${id}_text`}>{t('Enter manually')}</label></div></div>}
          <p id="accepted-filetypes" className="file-upload__filetypes">Accepted file types: pdf, doc, docx, txt, rtf</p></div>}
        {!busy && name && <div className="file-upload__filename"><p className="body">{name}</p><Icon label="Remove file" onClick={() => { setName(''); set(id, ''); }} /></div>}
        {busy && <div role="progressbar" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100" className="file-upload__progressbar"><span /></div>}
      </div>
      {manual && byHand && <Text multiline rows={6} id={`${id}_text`} onChange={(e) => set(`${id}_text`, e.target.value)} />}
      {error && <p id={`${id}-error`} className="helper-text helper-text--error" aria-live="polite">{error}</p>}
    </div></div>);
}

// ── education, employment, EEO, demographics ────────────────────────────────

/** Both sections are lists of entries with "Add another"; the answers are keyed `school.0`, `school.1`, … */
function Entries({ kind, title, set, children }) {
  const [keys, setKeys] = useState([0]);
  return (
    <div className={`${kind}--container`}>
      {keys.map((key) => (
        <div className={kind === 'education' ? 'education--form' : 'employment-form'} key={key}><hr />
          <div className={kind === 'education' ? 'education--header' : 'header-row'}><p className="body body--medium">{t(title)}</p>
            {keys.length > 1 && <Icon label={`Remove ${kind}`} onClick={() => setKeys(keys.filter((k) => k !== key))} />}</div>
          {children(key, (name, v) => set(`${name}.${key}`, v))}
        </div>))}
      <button className="add-another-button" type="button" onClick={() => setKeys([...keys, keys.at(-1) + 1])}>{t('Add another')}</button>
    </div>);
}

function Education({ board, need, set }) {
  const load = (type) => async (term, page) => {
    const url = new URL(`https://boards.greenhouse.io/v1/boards/${board}/education/${type}`);
    if (term) url.searchParams.append('term', term);
    url.searchParams.append('page', page);
    const { items, meta } = await (await fetch(url)).json();
    return { options: items.map((x) => ({ value: x.id, label: x.text })), hasMore: items.length >= meta.per_page };
  };
  const on = (name) => name in need, req = (name) => need[name] === 'required';
  return (
    <Entries kind="education" title="Education" set={set}>{(key, put) => <>
      {['school', 'degree', 'discipline'].map((name) => on(name) && <Select key={name} id={`${name}--${key}`} label={t(upper(name))} required={req(name)} isClearable loadOptions={load(`${name}s`)} onSelect={(o) => put(name, o?.label ?? '')} />)}
      {on('dates') && <div className="education--half-width-container">{['start', 'end'].map((side) => <div className="education--date-container" key={side}>
        <Select id={`${side}-month--${key}`} label={t(`${upper(side)} date month`)} required={req('dates')} isClearable options={months()} onSelect={(o) => put(`${side}_month`, o?.label ?? '')} />
        <Text id={`${side}-year--${key}`} label={t(`${upper(side)} date year`)} type="number" required={req('dates')} onChange={(e) => put(`${side}_year`, e.target.value)} /></div>)}</div>}
    </>}</Entries>);
}

function Job({ id, put, required }) {
  const [current, setCurrent] = useState(false);
  const row = (side, off, extra) => <div className="date-row" key={side}>
    <Select id={`${side}-date-month-${id}`} label={t(`${upper(side)} date month`)} required={required} isClearable isDisabled={off} options={months()} onSelect={(o) => put(`job_${side}_month`, o?.label ?? '')} />
    <Text id={`${side}-date-year-${id}`} label={t(`${upper(side)} date year`)} required={required} maxLength={4} disabled={off} onChange={(e) => put(`job_${side}_year`, e.target.value)} />{extra}</div>;
  return <>
    <Text id={`company-name-${id}`} label={t('Company name')} required={required} onChange={(e) => put('company', e.target.value)} />
    <Text id={`title-${id}`} label={t('Title')} required={required} onChange={(e) => put('title', e.target.value)} />
    {row('start', false)}
    {row('end', current, <div className="checkbox" id={`current-role-${id}`}><Boxes id={`current-role-${id}`} options={[{ value: '1', label: t('Current role') }]} values={current ? ['1'] : []} onSelect={(l) => { setCurrent(l.length > 0); put('current', l.length > 0); }} /></div>)}
  </>;
}

const HISPANIC = [{ label: 'Yes', value: '1' }, { label: 'No', value: '0' }, { label: 'Decline To Self Identify', value: '2' }];
const RACES = ['American Indian or Alaska Native', 'Asian', 'Black or African American', 'White', 'Native Hawaiian or Other Pacific Islander', 'Two or More Races', 'Decline To Self Identify'];

function Eeoc({ set }) {
  const [askRace, setAskRace] = useState(false);
  const plain = (id, label, list) => <div className="eeoc__question__wrapper"><Select id={id} label={label} isClearable options={choices(list)} onSelect={(o) => set(id, o?.label ?? '')} /></div>;
  return (
    <div className="eeoc__container body"><div className="divider" role="separator" />
      <div><h2 className="section-header font-primary">Voluntary Self-Identification</h2><p>For government reporting purposes, we ask candidates to respond to the below survey. Completion of the form is entirely voluntary.</p></div>
      {plain('gender', 'Gender', ['Male', 'Female', 'Decline To Self Identify'])}
      <div className="eeoc__question__wrapper">
        <Select id="hispanic_ethnicity" label="Are you Hispanic/Latino?" isClearable options={HISPANIC} onSelect={(o) => { set('hispanic_ethnicity', o?.label ?? ''); setAskRace(o?.value === '0'); if (o?.value !== '0') set('race', ''); }} />
        {askRace && <Select id="race" label="Please identify your race" isClearable options={choices(RACES)} onSelect={(o) => set('race', o?.label ?? '')} />}
        <a href="https://boards.greenhouse.io/files/race.pdf" target="_blank" rel="noreferrer">Race &amp; Ethnicity Definitions</a></div>
      <div><p>If you believe you belong to any of the categories of protected veterans listed below, please indicate by making the appropriate selection.</p></div>
      {plain('veteran_status', 'Veteran Status', ['I am not a protected veteran', 'I identify as one or more of the classifications of a protected veteran', "I don't wish to answer"])}
      <div className="divider" role="separator" />
      <div><p>How do you know if you have a disability? A disability is a condition that substantially limits one or more of your major life activities.</p></div>
      {plain('disability_status', 'Disability Status', ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'])}
    </div>);
}

/** One company question, exactly as the board renders each API type. */
function Question({ q, set, wrap = true }) {
  const options = q.options && choices(q.options), id = String(q.id), put = (v) => set(q.key, v);
  const labels = (list) => (list ?? []).map((o) => o.label);
  const box = q.type === 'textarea' ? <Text multiline id={id} label={q.label} required={q.required} onChange={(e) => put(e.target.value)} />
    : q.type === 'boxes' ? <BoxSet id={`${id}[]`} label={q.label} required={q.required} options={options} onSelect={(l) => put(labels(l))} />
      : q.type === 'multi' ? <Select id={wrap ? `${id}[]` : id} label={q.label} required={q.required} isMulti isClearable options={options} onSelect={(l) => put(labels(l))} />
        : q.options ? <Select id={id} label={q.label} required={q.required} isClearable={!q.required} options={options} onSelect={(o) => put(o?.label ?? '')} />
          : <Text id={id} label={q.label} required={q.required} onChange={(e) => put(e.target.value)} />;
  return wrap ? <div className="field-wrapper">{box}{q.description && <div className="body body__secondary"><div id={`${id}-description`} className="question-description"><p>{q.description}</p></div></div>}</div> : box;
}

/** After "Submit" the board may first ask for a code it has just emailed: eight one-letter boxes whose values live in refs. */
function SecurityCode({ email, onCode }) {
  const boxes = Array.from({ length: 8 }, () => useRef(null));
  const typed = (value, i) => { boxes[i].current.value = value; onCode(boxes.map((b) => b.current?.value ?? '').join('')); if (value) boxes[i + 1]?.current?.select(); };
  return (
    <div className="email-verification"><div className="divider" role="separator" /><fieldset id="email-verification">
      <legend>{`We have sent a code to ${email}. Enter it to finish your application.`}</legend>
      <label aria-hidden="true" className="label" id="email-verification-label" htmlFor="security-input-0">Security code</label>
      <div className="email-verification__wrapper">{boxes.map((box, i) => <input key={i} id={`security-input-${i}`} type="text" ref={box} aria-invalid={false} aria-errormessage="email-verification-error" aria-required maxLength={1} value={box.current?.value} onChange={(e) => typed(e.currentTarget.value, i)} />)}</div>
    </fieldset></div>);
}

export function App({ cfg }) {
  const [answers, setAnswers] = useState({});
  const [verify, setVerify] = useState(false), locked = verify && (answers.code ?? '').length !== 8;
  const submit = (e) => {
    e.preventDefault();
    if (cfg.verify && !verify) { setVerify(true); return; }
    if (!locked) window.__submitted = (window.__submitted ?? 0) + 1;
  };
  const set = useCallback((k, v) => setAnswers((o) => ({ ...o, [k]: v })), []);
  if (typeof window !== 'undefined') window.__answers = () => answers;
  const own = (id, label, required, autoComplete) => <div className="field-wrapper"><Text id={id} label={t(label)} required={required} autoComplete={autoComplete} value={answers[id] ?? ''} onChange={(e) => set(id, e.target.value)} /></div>;
  return (<>
    <div id="react-portal-mount-point" />
    <main className={cls('main font-secondary job-post', cfg.embedded && 'main--embedded')}><div className="job-post-container"><div>
      <div className="job__tags" /><div className="job__header"><div className="job__title"><h1 className="section-header section-header--large font-primary">{cfg.job}</h1><div className="job__location"><div>Austin, TX</div></div></div><button type="button" className="btn btn--pill" aria-label={t('Apply')}>{t('Apply')}</button></div>
      <div className="job__description body"><div><p>About the role and the team.</p></div></div><div className="divider" role="separator" />
      <div className="application--container"><div className="application--header"><div className="application--header--text"><div className="application--header--title"><h2 className="section-header font-primary">{t('Apply for this job')}</h2></div></div></div>
        <form method="get" id="application-form" className="application--form" onSubmit={submit}>
          <div className="application--questions">
            {own('first_name', 'First Name', true, 'given-name')}{own('last_name', 'Last Name', true, 'family-name')}{cfg.preferredName && own('preferred_name', 'Preferred First Name', false)}{own('email', 'Email', true, 'email')}
            <Phone required={cfg.phone !== 'optional'} set={set} />
            {cfg.location && <Location required={cfg.location === 'required'} set={set} />}
            {cfg.resume !== false && <Upload id="resume" label={t('Resume/CV')} required manual set={set} />}
            {cfg.coverLetter && <Upload id="cover_letter" label={t('Cover Letter')} manual set={set} />}
            {cfg.education && <Education board={cfg.board} need={cfg.education} set={set} />}
            {cfg.employment && <Entries kind="employment" title="Employment" set={set}>{(key, put) => <Job id={key} put={put} required={cfg.employment === 'required'} />}</Entries>}
            {(cfg.questions ?? []).map((q) => <Question key={q.key} q={q} set={set} />)}
          </div>
          {cfg.demographics && <><hr /><div id="demographic-section" className="demographic--container"><h3 className="section-header font-primary">Voluntary Self Identification</h3><div className="body"><div><p>We invite you to answer the optional questions below.</p></div></div>
            {cfg.demographics.map((q) => <Question key={q.key} q={q} set={set} wrap={false} />)}</div></>}
          {cfg.eeoc && <Eeoc set={set} />}
          {cfg.consents?.map((c) => <Consent key={c.id} {...c} onSelect={(v) => set(c.id, v ? 'agreed' : '')} />)}
          {verify && <SecurityCode email={answers.email} onCode={(v) => set('code', v)} />}
          <hr /><div className="application--submit"><button type="submit" className="btn btn--rounded" disabled={locked} aria-disabled={locked}>{t('Submit application')}</button></div>
        </form></div></div></div></main>
    <footer className="footer"><div className="footer-row"><p className="body">Powered by</p></div></footer>
  </>);
}

export function mount(cfg) {
  ({ lang = 'en', texts = {} } = cfg);
  const root = document.getElementById('root');
  if (root.firstChild) hydrateRoot(root, <App cfg={cfg} />); else createRoot(root).render(<App cfg={cfg} />);
}
