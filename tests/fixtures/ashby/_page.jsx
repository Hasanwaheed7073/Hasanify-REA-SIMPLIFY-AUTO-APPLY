/* Second half of _form.jsx (the two are joined before bundling): date, files, education, and the page around the form. */

const two = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** react-datepicker's reading of typed text: the mask MM/dd/yyyy, the mask cut to the typed length, then new Date(text). */
function parseTyped(text) {
  const m = /^(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{1,4}))?)?$/.exec(text);
  if (m && +m[1] >= 1 && +m[1] <= 12 && +(m[2] ?? 1) >= 1 && +(m[2] ?? 1) <= 31) {
    const d = new Date(2000, m[1] - 1, m[2] ?? 1);
    d.setFullYear(m[3] ?? new Date().getFullYear());
    return d;
  }
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Date question: react-datepicker. Focus opens the calendar. Text that isn't a
 * date is shown but never stored, and disappears when the calendar closes: by
 * a press elsewhere, Tab, Enter or Escape. Losing focus alone doesn't close it.
 */
function DateBox({ q }) {
  const [date, setDate] = useState(saved[q.path] ? new Date(`${saved[q.path]}T00:00`) : null);
  const [typed, setTyped] = useState(null), [open, setOpen] = useState(false), [shown, setShown] = useState(new Date());
  const root = useRef(null), input = useRef(null);
  const close = () => { setOpen(false); setTyped(null); input.current.blur(); };
  const store = (d) => { if (d && date && iso(d) === iso(date)) return; setDate(d); if (d) setShown(d); save(q.path, d ? iso(d) : null); };
  const change = (e) => { setTyped(e.target.value); const d = parseTyped(e.target.value); if (d || !e.target.value) store(d); };
  const press = (e) => { if (open && ['Enter', 'Escape', 'Tab'].includes(e.key)) { if (e.key !== 'Tab') e.preventDefault(); close(); } else if (!open && ['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) setOpen(true); };
  keys[`${q.path}:calendar`] = `${q.key}Calendar`; // a calendar left open covers the next questions
  useEffect(() => {
    save(`${q.path}:calendar`, open ? 'left open' : null);
    if (!open) return undefined;
    const outside = (e) => { if (!root.current.contains(e.target)) close(); };
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, [open]);
  const first = new Date(shown.getFullYear(), shown.getMonth(), 1);
  const days = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1 - first.getDay()));
  const turn = (by) => setShown(new Date(shown.getFullYear(), shown.getMonth() + by, 1));
  return <Entry q={q}><div ref={root}>
    <div className="react-datepicker-wrapper"><div className="react-datepicker__input-container">
      <input ref={input} type="text" placeholder="Pick date..." className="_input_gc9ve_28  _greedy_gc9ve_61 ashby-application-form-input-date" required={q.required !== false} value={typed ?? (date ? `${two(date.getMonth() + 1)}/${two(date.getDate())}/${date.getFullYear()}` : '')} onChange={change} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={press} />
    </div></div>
    {open && <div className="react-datepicker__tab-loop"><div className="react-datepicker-popper ashby-application-form-input-date-popup" style={{ position: 'absolute', zIndex: 5, background: '#fff', border: '1px solid #ccc' }}><div className="react-datepicker" role="dialog" aria-label="Choose Date" aria-modal="true"><div className="react-datepicker__month-container">
      <div className="ashby-application-form-input-date-popup-header"><h4><span>{`${MONTHS[shown.getMonth()]} ${shown.getFullYear()}`}</span></h4>
        <button type="button" data-direction="previous" onClick={() => turn(-1)}><svg width="10" height="10" /></button><button type="button" data-direction="next" onClick={() => turn(1)}><svg width="10" height="10" /></button></div>
      <div className="react-datepicker__month" aria-label={`month  ${shown.getFullYear()}-${two(shown.getMonth() + 1)}`} role="listbox">
        {[0, 1, 2, 3, 4, 5].map((w) => <div key={w} className="react-datepicker__week" style={{ display: 'flex' }}>{days.slice(w * 7, w * 7 + 7).map((d) => <div key={iso(d)} className={`react-datepicker__day react-datepicker__day--0${two(d.getDate())}`} style={{ width: 28 }} tabIndex={-1} role="option" aria-disabled="false" aria-selected={!!date && iso(d) === iso(date)} aria-label={`Choose ${d.toDateString()}`} onClick={() => { store(d); close(); }}>{d.getDate()}</div>)}</div>)}
      </div></div></div></div></div>}
  </div></Entry>;
}

const DOCS = 'application/pdf,.pdf,application/msword,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx,application/rtf,.rtf,text/plain,.txt';
const OUT_OF_SIGHT = { border: 0, clip: 'rect(0px, 0px, 0px, 0px)', clipPath: 'inset(50%)', height: 1, margin: '0px -1px -1px 0px', overflow: 'hidden', padding: 0, position: 'absolute', width: 1, whiteSpace: 'nowrap' };

/** react-dropzone: the hidden input's change event, or a drop on the box. Uploaded at once. */
function FileBox({ q }) {
  const [name, setName] = useState(saved[q.path] ?? null);
  const take = (files) => setTimeout(() => { if (files[0]) { setName(files[0].name); save(q.path, files[0].name); } }, 150);
  return <Entry q={q}><div role="presentation" className="_container_10xk4_70  ashby-application-form-input-file" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take([...e.dataTransfer.files]); }}>
    <input accept={`${DOCS},image/*,video/*,audio/*`} type="file" tabIndex={-1} id={q.path} required={q.required !== false} style={OUT_OF_SIGHT} onChange={(e) => take([...e.target.files])} />
    {name
      ? <div className="ashby-application-form-input-file-item"><span className="ashby-application-form-input-file-item-name">{name}</span><button type="button" className="ashby-application-form-input-file-item-delete" onClick={() => { setName(null); save(q.path, null); }}><svg width="10" height="10" /></button></div>
      : <div className="_instructions_10xk4_33 ashby-application-form-input-file-dropzone"><button type="button" className="_button_zyh3g_28 _secondary_zyh3g_115    _button_10xk4_106 ashby-application-form-input-file-dropzone-upload" onClick={(e) => e.currentTarget.closest('[role=presentation]').firstElementChild.click()}><span><span>Upload File</span></span></button><p className="_dragInstructions_10xk4_28 ashby-application-form-input-file-dropzone-instructions">or drag and drop here</p></div>}
  </div></Entry>;
}

/** "Autofill from resume": the site reads the file, writes its own answers over the stored ones and mounts the form anew. */
function AutofillUploader({ parsed, onDone }) {
  keys.autofillUploader = 'autofillUploader';
  const [busy, setBusy] = useState(false);
  const take = (file) => { if (!file) return; save('autofillUploader', file.name); setBusy(true); setTimeout(() => { Object.assign(saved, parsed); setBusy(false); onDone(); }, 1200); };
  return <div className="_autofillPane_1dcj3_450 ashby-application-form-autofill-uploader  _container_f7cvd_28" data-highlight="none">
    <div role="presentation" className="_root_xd2v0_1 ashby-application-form-autofill-input-root" data-state={busy ? 'pending' : 'default'}>
      <input accept={DOCS} type="file" tabIndex={-1} style={OUT_OF_SIGHT} onChange={(e) => take(e.target.files[0])} />
      <div className="_base_xd2v0_31 ashby-application-form-autofill-input-base-layer"><div className="_content_xd2v0_36"><div className="_header_xd2v0_43"><h3 className="_title_xd2v0_64 ashby-application-form-autofill-input-title">Autofill from resume</h3></div>
        <p className="_description_xd2v0_76 ashby-application-form-autofill-input-description">Upload your resume here to autofill key application fields.</p>
        <div className="_cta_xd2v0_88"><button type="button" className="_button_zyh3g_28 _secondary_zyh3g_115    _ctaButton_xd2v0_94">Upload file</button></div></div></div>
      {busy && <div className="_pending_xd2v0_121 ashby-application-form-autofill-input-pending-layer" data-state="visible"><span aria-label="Loading..." role="progressbar" /><span>Parsing your resume. Autofilling key fields...</span></div>}
    </div></div>;
}

/** Month and year menus of one date: two selects without id, name or label. The half that isn't chosen yet becomes today's; the result stays between min and max. */
function MonthYear({ value, onChange, min, max }) {
  const [y, m] = value ? value.split('-').map(Number) : [];
  const now = new Date(), year = (v) => (v ? +v.slice(0, 4) : null);
  const set = (yy, mm) => { const v = `${yy}-${two(mm)}`; onChange(min && v < min ? min : max && v > max ? max : v); };
  const menu = (hint, v, options, pick) => <div className={`_container_14jlb_78 _select_1mqj5_1 ${value ? '' : '_placeholder_1mqj5_7'} ashby-application-form-input-dropdown`}><svg width="10" height="10" />
    <select className="_select_14jlb_39 ashby-application-form-input-dropdown-select" value={v ?? ''} onChange={(e) => pick(+e.target.value)}><option disabled hidden value="">{hint}</option>{options.map(([n, t]) => <option key={n} value={n}>{t}</option>)}</select></div>;
  const months = MONTHS.map((t, i) => [i + 1, t]).filter(([n]) => !y || !((y === year(min) && `${y}-${two(n)}` < min) || (y === year(max) && `${y}-${two(n)}` > max)));
  const years = Array.from({ length: 120 }, (_, i) => now.getFullYear() + 1 - i).filter((n) => !(min && n < year(min)) && !(max && n > year(max)));
  return <div className="_stack_ _horizontal_">{menu('Month...', m, months, (v) => set(y ?? now.getFullYear(), v))}{menu('Year...', y, years.map((n) => [n, String(n)]), (v) => set(v, m ?? now.getMonth() + 1))}</div>;
}

/** The education history control: every entry repeats the same ids. */
function Education({ q }) {
  const [entries, setEntries] = useState([{}]);
  const update = (next) => { setEntries(next); };
  useEffect(() => { entries.forEach((e, i) => { for (const k of ['school', 'degree', 'major', 'start', 'end', 'current']) { const path = `${q.path}.${i}.${k}`; keys[path] = `${q.key}${i + 1}_${k}`; save(path, e[k] ?? null); } }); }, [entries]);
  const label = (part, text) => <label className="_heading_f7cvd_52  _educationLabel_1jxsh_60 ashby-application-form-question-title" htmlFor={`${q.path}-${part}`}>{text}</label>;
  const entry = (e, i) => {
    const set = (part) => update(entries.map((x, n) => (n === i ? { ...x, ...part } : x)));
    const text = (part, title, hint) => <div className="_stack_ _educationFlexField_">{label(part, title)}<input id={`${q.path}-${part}`} placeholder={hint} type="text" className="_input_80epu_28 ashby-application-form-input-text" value={e[part] ?? ''} onChange={(ev) => set({ [part]: ev.target.value })} /></div>;
    return <div key={i} className="_repeatableEducationEntry_ ashby-application-form-input-education-entry">
      <div className="_repeatableEducationHeader_ ashby-application-form-input-education-entry-header"><span>Education</span><button type="button" className="ashby-application-form-input-education-entry-delete" disabled={entries.length < 2} onClick={() => update(entries.filter((_, n) => n !== i))}><span>Delete</span></button></div>
      <div className="_stack_"><div className="_stack_">{label('school', 'School')}<Search operation="ApiAutocompleteSchool" placeholder="Search schools..." selected={e.school} onSelect={(r) => set({ school: r?.label ?? null })} /></div>
        <div className="_stack_ _horizontal_">{text('degree', 'Degree', 'e.g. Bachelor of Science')}{text('major', 'Field of Study', 'e.g. Computer Science')}</div>
        <div className="_stack_ _horizontal_"><div className="_stack_ _educationFlexField_">{label('startDate', 'Start Date')}<MonthYear value={e.start} max={e.end} onChange={(v) => set({ start: v })} /></div>
          <div className="_stack_ _educationFlexField_"><div className="_stack_">{label('endDate', 'End Date')}<MonthYear value={e.end} min={e.start} onChange={(v) => set({ end: v })} /></div>
            <label className="_heading_f7cvd_52  _noMargin_ ashby-application-form-question-title" htmlFor={`${q.path}-isCurrent`}><div className="_stack_ _horizontal_"><span className="_container_1danv_28"><svg width="10" height="10" /><input type="checkbox" id={`${q.path}-isCurrent`} checked={e.current ?? false} onChange={(ev) => set({ current: ev.target.checked || null })} /></span>Still Student?</div></label></div></div></div></div>;
  };
  return <Entry q={q}><div>{entries.map(entry)}</div><button type="button" className="_button_zyh3g_28 _secondary_zyh3g_115 ashby-application-form-input-education-add" onClick={() => update([...entries, {}])}>+ Add Education</button></Entry>;
}

const CONTROL = { text: TextBox, email: TextBox, url: TextBox, number: TextBox, phone: TextBox, longtext: LongText, yesno: YesNo, select: ({ q }) => (q.options.length > 8 ? <LongMenu q={q} /> : <OptionList q={q} />), checks: ({ q }) => <OptionList q={q} many />, location: Location, date: DateBox, file: FileBox, education: Education, scale: Scale };

const CSS = `._required_f7cvd_91::after{content:"*";color:red}._input_1svni_78{display:none}._option_8c4kb_34,._label_1rwuy_6{display:flex}._container_132c8_28,._container_1danv_28{position:relative;width:18px;height:18px;border:1px solid #999}
._container_132c8_28 input,._container_1danv_28 input{position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%}._fieldEntry_1jxsh_28{margin:0 0 18px;border:0;padding:0}._heading_f7cvd_52{display:block}._resultContainer_6x934_119{background:#fff;border:1px solid #ccc;max-height:240px;overflow:auto}
._result_6x934_110{padding:6px}._checked_132c8_90,.true ._container_1danv_28,[aria-pressed=true]{background:#36c}._values_1jkj9_66{display:flex}._value_1jkj9_28{padding:6px 14px;border:1px solid #999}._valueHiddenInput_1jkj9_70{appearance:none;opacity:0;width:0;height:0}._stack_{display:flex;flex-direction:column}._horizontal_{flex-direction:row}`;

function Questions({ list }) {
  return <div className="_jobPostingForm_1dcj3_404 ashby-application-form-container  _container_f7cvd_28" data-highlight="none"><div className="_section_1dcj3_86 ashby-application-form-section-container">{list.map((q) => { const Control = CONTROL[q.type]; return <Control key={q.path} q={q} />; })}</div></div>;
}

function ApplicationForm({ questions, survey, parsed }) {
  const [mounted, remount] = useState(0);
  return <React.Fragment key={mounted}>
    <AutofillUploader parsed={parsed} onDone={() => remount((n) => n + 1)} />
    <Questions list={questions} />
    {survey && <div className="ashby-survey-form-container"><Questions list={survey} /></div>}
    <button type="button" className="_button_zyh3g_28 _primary_zyh3g_97  _greedy_zyh3g_221  _submitButton_1dcj3_413 ashby-application-form-submit-button" onClick={() => { window.__submitted = (window.__submitted ?? 0) + 1; }}><span>Submit Application</span></button>
  </React.Fragment>;
}

/** The job page: Overview and Application are tabs of one single-page app. `delay`: the form definition comes from the server. */
function JobPage({ embed, delay, ...form }) {
  const base = location.pathname.replace(/\/application$/, '');
  const [tab, setTab] = useState(location.pathname === base ? 'overview' : 'application'), [ready, setReady] = useState(!delay);
  useEffect(() => { if (tab === 'application' && !ready) { const t = setTimeout(() => setReady(true), delay); return () => clearTimeout(t); } return undefined; }, [tab]);
  const go = (name) => (e) => { e.preventDefault(); history.pushState({}, '', name === 'overview' ? base : `${base}/application`); setTab(name); };
  const link = (name, text) => <a className={`_tab_1dcj3_29 ${tab === name ? '_active_1dcj3_56' : ''}`} id={name === 'overview' ? 'job-overview' : 'job-application-form'} aria-controls={name === 'overview' ? 'overview' : 'form'} tabIndex={tab === name ? 0 : -1} aria-selected={tab === name} role="tab" href="#" onClick={go(name)}><span className={`ashby-job-posting-right-pane-${name}-tab`}>{text}</span></a>;
  return <><style>{CSS}</style>
    <div className="_container_dea4p_28 "><div className="_titles_dea4p_33 "><h1 className="_title_dea4p_33 _large_dea4p_66 ashby-job-posting-heading">Senior Data Analyst</h1></div>
      <div className="_content_dea4p_70 _details_1dcj3_419">{!embed && <div className="_left_1dcj3_423 ashby-job-posting-left-pane  _container_f7cvd_28"><div className=" _section_f7cvd_36 "><h2 className="_heading_f7cvd_52 ">Location</h2><p>Austin, Texas</p></div><div className=" _section_f7cvd_36 "><h2 className="_heading_f7cvd_52 ">Employment Type</h2><p>Full time</p></div></div>}
        <div className="ashby-job-posting-right-pane"><nav className="_tabs_1dcj3_29" role="tablist">{link('overview', 'Overview')}{link('application', 'Application')}</nav>
          {tab === 'overview'
            ? <div tabIndex={0} role="tabpanel" aria-labelledby="job-overview" id="overview"><h2>About the role</h2><p>Acme looks for an analyst who enjoys clean data.</p><button type="button" onClick={go('application')}>Apply for this Job</button></div>
            : <div tabIndex={0} role="tabpanel" aria-labelledby="job-application-form" id="form">{ready ? <ApplicationForm {...form} /> : <span aria-label="Loading..." role="progressbar" />}</div>}
        </div></div></div></>;
}
