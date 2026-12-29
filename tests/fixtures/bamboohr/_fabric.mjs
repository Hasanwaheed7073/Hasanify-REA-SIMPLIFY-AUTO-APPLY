/**
 * BambooHR's careers form, rebuilt in React from the public pages
 * (<company>.bamboohr.com/careers/<id>, "Apply"): MUI text fields plus
 * BambooHR's own "Fabric" menus. Kept from the real site:
 *   - menus open only on a click with a real click count (detail 1) and render
 *     in a portal at the end of <body>; choosing is a click on the option
 *   - the visible toggle shows an en-dash placeholder ("–Select–") and a hidden
 *     <select class="chzn-ignore"> mirrors the value
 *   - address and date inputs get a new id shortly after every change of value
 *     (same input element, new id)
 *   - State is a menu for the United States and a "Province" text box elsewhere
 *   - picking a file uploads it straight away and stores the returned id
 */
export const US_STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Puerto Rico', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'];
export const COUNTRIES = ['United States', 'Canada', 'Australia', 'Afghanistan', 'Albania', 'Bahamas', 'Belgium', 'Brazil', 'France', 'Germany', 'India', 'Ireland', 'Mexico', 'United Arab Emirates', 'United Kingdom', 'United States Minor Outlying Islands'];
export const EDUCATION = ['GED or Equivalent', 'High School', 'Some College', 'College - Associates', 'College - Bachelor of Arts', 'College - Bachelor of Fine Arts', 'College - Bachelor of Science', 'College - Master of Arts', 'College - Master of Fine Arts', 'College - Master of Science', 'College - Master of Business Administration', 'College - Doctorate', 'Medical Doctor', 'Other'];
export const GENDER = ['Decline to answer', 'Male', 'Female'];
export const ETHNICITY = ['Decline to answer', 'American Indian or Alaska Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'Middle Eastern or North African', 'Native Hawaiian or Other Pacific Islander', 'Two or More Races', 'White'];
export const VETERAN_TYPES = ['Active Duty Wartime or Campaign Badge Veteran', 'Armed Forces Service Medal Veteran', 'Disabled Veteran', 'Recently Separated Veteran'];

/** The upload endpoint: answers with the id the form stores for the file. */
export const UPLOAD_ROUTE = { '/ajax/files/attachTemporary.php': { body: '{"success":true,"tempFileId":88120}', type: 'application/json' } };

export const FABRIC = String.raw`
import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const LISTS = ${JSON.stringify({ US_STATES, COUNTRIES, EDUCATION, GENDER, ETHNICITY, VETERAN_TYPES })};
let seq = 90;
const nextId = (p) => p + (++seq);

function Label({ htmlFor, required, children }) {
  return <div className="fabric-z86m20-label-labelWrapper"><label className="MuiFormLabel-root MuiInputLabel-root fabric-1848b7c-label MuiInputLabel-formControl MuiInputLabel-outlined" htmlFor={htmlFor}>{children}{required && <span aria-hidden="true" className="MuiFormLabel-asterisk MuiInputLabel-asterisk"> *</span>}</label></div>;
}

/** A form store that reports back a moment later: the address and date fields render again, with a new id. */
function useEcho(value) {
  const [, again] = useState(0);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } const t = setTimeout(() => again((n) => n + 1), 30); return () => clearTimeout(t); }, [value]);
}

/** Without an own id the input is renumbered on every render, like the address and date fields. */
const Field = memo(function Field({ label, name, id, k, value, set, required, long, placeholder }) {
  useEcho(value);
  const own = id ?? nextId('FabricTextField-');
  const change = (e) => set(k ?? name, e.target.value);
  return <div className="MuiFormControl-root fabric-alku5b-root css-1qk38wv">
    <Label htmlFor={own} required={required}>{label}</Label>
    <div className="fabric-1vlsppk-root MuiBox-root css-fv3lde">
      {long
        ? <><textarea rows="3" className="fabric-11p7vl4-textAreaRoot" id={own} name={name} value={value} onChange={change} /><textarea aria-hidden="true" className="fabric-11p7vl4-textAreaRoot" readOnly tabIndex={-1} defaultValue="x" style={{ visibility: 'hidden', position: 'absolute', overflow: 'hidden', height: 0, top: 0, left: 0 }} /></>
        : <div className="MuiInputBase-root fabric-t64wk9-root-width-size MuiInputBase-colorPrimary MuiInputBase-formControl"><input aria-invalid="false" id={own} name={name} type="text" placeholder={placeholder} className="MuiInputBase-input fabric-1jyar4d-input" value={value} onChange={change} /></div>}
    </div>
  </div>;
});

/** The date box masks what is typed ("03152027" becomes "03/15/2027"). */
const mask = (s) => { const d = s.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); };
const DateField = memo(function DateField({ label, k, value, set, required, placeholder = 'mm/dd/yyyy' }) {
  useEcho(value);
  const own = nextId('FabricTextField-');
  return <div className="fabric-5qovnk-root"><div className="fabric-1wqwf76-root fabInternal-DatePickerInput"><div className="MuiFormControl-root fabric-alku5b-root css-1qk38wv">
    <Label htmlFor={own} required={required}>{label}</Label>
    <div className="fabric-1vlsppk-root MuiBox-root css-fv3lde"><div className="MuiInputBase-root MuiInputBase-colorPrimary MuiInputBase-formControl">
      <input aria-invalid="false" id={own} placeholder={placeholder} type="text" className="MuiInputBase-input fabric-sir8jm-input MuiInputBase-inputAdornedEnd" value={value} onChange={(e) => set(k, mask(e.target.value))} />
      <div className="fabric-1woknd0-root"><div className="fabric-1afm84o-divider" /><button tabIndex={0} aria-expanded="false" aria-haspopup="dialog" aria-label={'Pick a date. The current value is ' + (value || 'empty') + '.'} className="ButtonUnstyled-root fabric-6t647s-button" type="button" /></div>
    </div></div>
  </div></div></div>;
});

const Menu = memo(function Menu({ label, name, id, options, value, set, required, search = true, multi, clearable }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [menu] = useState(() => nextId('fab-menu'));
  const own = id ?? nextId('fab-select');
  const btn = useRef(null), vessel = useRef(null), box = useRef(null);
  const chosen = [].concat(value || []);
  const close = () => { setOpen(false); setQuery(''); };
  useEffect(() => { if (open) (box.current ?? vessel.current).focus(); }, [open]);
  // The site's own handler: a click without a click count (element.click()) is ignored.
  const toggle = (e) => {
    const o = e.nativeEvent;
    if (o && o.detail === 0 && !o.isPrimary) return;
    if (e.target.closest('label')) e.preventDefault();
    if (open) close(); else { setMounted(true); setOpen(true); }
  };
  const pick = (o) => {
    if (multi) { set(name, chosen.includes(o) ? chosen.filter((x) => x !== o) : [...chosen, o]); return; }
    set(name, o); close(); btn.current.focus();
  };
  const shown = options.filter((o) => o.toLowerCase().includes(query.toLowerCase()));
  const rect = btn.current?.getBoundingClientRect();
  const text = chosen.join(', ');
  return <div className="MuiFormControl-root fabric-ivrykt-SelectField-root-root css-1qk38wv">
    <Label htmlFor={own} required={required}>{label}</Label>
    <div className="fabric-1vlsppk-root MuiBox-root css-fv3lde"><div className="fab-Select"><div className="">
      <div className="fab-SelectToggle__container">
        <button ref={btn} onClick={toggle} aria-expanded={open} aria-haspopup="listbox" aria-label={label + ' ' + (text || '–Select–')} aria-disabled="false" tabIndex={0} type="button" className="fab-SelectToggle fab-SelectToggle--width4 fab-SelectToggle--sizeMedium" {...(open ? { 'aria-controls': menu, 'data-menu-id': menu } : {})}>
          <div className="fab-SelectToggle__outerFacade"><div className="fab-SelectToggle__innerFacade fab-SelectToggle__innerFacade--form" /></div>
          <div className="fab-SelectToggle__guts fab-SelectToggle__guts--form">{text ? <div className="fab-SelectToggle__content">{text}</div> : <div className="fab-SelectToggle__placeholder">–Select–</div>}<div className="fab-SelectToggle__toggleButton" /></div>
        </button>
        {clearable && text && <button type="button" aria-label="Clear Selection" className="fab-SelectToggle__clearButton" onClick={() => set(name, '')} />}
      </div>
      <select aria-hidden="true" className="chzn-ignore" id={own} name={name} tabIndex={-1} required={required} multiple={multi} value={multi ? chosen : text} onChange={() => {}} style={{ height: 0, opacity: 0, position: 'absolute' }}>{(chosen.length ? chosen : ['']).map((c) => <option key={c} value={c} />)}</select>
    </div></div></div>
    {mounted && createPortal(<div style={{ visibility: open ? 'visible' : 'hidden', pointerEvents: open ? 'auto' : 'none', position: 'absolute', zIndex: 1030, top: (rect?.bottom ?? 0) + scrollY, left: rect?.left ?? 0, background: '#fff' }}>
      <div ref={vessel} tabIndex={-1} className="fab-MenuVessel fab-MenuVessel--top" onKeyDown={(e) => { if (e.key === 'Escape') { close(); btn.current.focus(); } }} onBlur={(e) => { if (open && !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== btn.current) close(); }}>
        <div className="fab-MenuVessel__list">
          {search && <div className="fab-MenuVessel__search"><label className="fab-MenuSearch"><input ref={box} aria-autocomplete="list" aria-controls={menu} aria-expanded="true" aria-label="Search" className="fab-MenuSearch__input" placeholder="Search..." role="combobox" type="text" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && shown[0]) { e.preventDefault(); pick(shown[0]); } }} /></label></div>}
          <div aria-label={label} aria-multiselectable={!!multi} id={menu} role="listbox" tabIndex={-1} className="fab-MenuList"><div className="fab-MenuList__scrollContainer" style={{ maxHeight: 260, overflow: 'auto' }}>
            {shown.map((o) => <div key={o} className="fab-MenuOption fab-MenuOption--sizeMedium" aria-selected={chosen.includes(o)} role="option" id={String(options.indexOf(o) + 1)} tabIndex={-1} onClick={() => pick(o)}><div className="fab-MenuOption__content"><div className="fab-MenuOption__row"><div>{o}</div></div></div></div>)}
          </div></div>
        </div>
      </div>
    </div>, document.body)}
  </div>;
});

function Radios({ q, name, options = ['Yes', 'No'], ids, value, set, k, required }) {
  const [legend] = useState(() => nextId('radio-group-') + '-legend');
  return <div className="fabric-5qovnk-root MuiBox-root css-j7qwjs"><fieldset className="MuiFormControl-root css-1qk38wv" aria-invalid="false" aria-required={!!required} role="radiogroup">
    <legend id={legend}><div className="MuiStack-root fabric-w33xgv-GroupLegend-legendContainer"><div className="fabric-5qovnk-root MuiBox-root"><label className="MuiFormLabel-root MuiFormLabel-colorPrimary fabric-1jhfr8x-Label-root">{q}{required && <span aria-hidden="true" className="MuiFormLabel-asterisk"> *</span>}</label></div></div></legend>
    <div><div className="MuiFormGroup-root MuiRadioGroup-root">
      {options.map((o, i) => <span key={o} className="fabric-t34hdf-Radio-root"><label className="MuiFormControlLabel-root fabric-109buk9-Radio-labelRoot MuiFormControlLabel-labelPlacementEnd"><span className="MuiButtonBase-root fabric-hzhh0a-Radio-radioRoot PrivateSwitchBase-root MuiRadio-root" style={{ position: 'relative', display: 'inline-flex', width: 18, height: 18 }}><input className="PrivateSwitchBase-input" style={{ opacity: 0, position: 'absolute', width: '100%', height: '100%', margin: 0 }} id={ids?.[i]} name={name} type="radio" value={ids?.[i] ?? o} checked={value === (ids?.[i] ?? o)} onChange={(e) => set(k ?? name, e.target.value)} /><span className="fabric-127ttls-Radio-radioIcon" style={{ border: '1px solid #888', borderRadius: 9, width: 16, height: 16 }} /></span><span className="MuiTypography-root MuiTypography-body1 MuiFormControlLabel-label">{o}</span></label></span>)}
    </div></div>
  </fieldset></div>;
}

function Upload({ title, name, required, set }) {
  const [shown, setShown] = useState('No file selected');
  const input = useRef(null);
  const change = async (e) => {
    const file = e.currentTarget.files[0];
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    const res = await fetch('/ajax/files/attachTemporary.php', { method: 'POST', body }).then((r) => r.json()).catch(() => null);
    if (!res?.success) { setShown('Please try uploading again'); input.current.value = ''; return; }
    setShown(file.name); set(name, res.tempFileId + ':' + file.name);
  };
  return <div className="fabric-5qovnk-root MuiBox-root css-1kkt86i"><p className="fabric-1oe52r9-root">{title}{required && '*'}</p><div className="fabric-148aua5-root MuiBox-root"><div className="fabric-1buwp1x-root">
    <div className="fabric-2nkdy4-root"><div className="fabric-5qovnk-root MuiBox-root"><button className="MuiButtonBase-root MuiButton-root fabric-1d030ai-Button-root" tabIndex={0} type="button" onClick={() => input.current.click()}><span className="MuiButton-icon MuiButton-startIcon" /><span className="fabric-mvi2zz-Button-content">Choose File{required && '*'}</span></button><div className="fabric-5qovnk-root MuiBox-root"><p className="fabric-160gcpk-root">{shown}</p></div></div></div>
    <input ref={input} accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png,.txt,.rtf" aria-invalid="false" aria-label="file-input" className="fabric-bc1bde-input" style={{ position: 'absolute', opacity: 0, height: 0, width: 0 }} required={required} tabIndex={-1} type="file" onChange={change} />
  </div><input name={name} type="hidden" value="" /></div></div>;
}

function Check({ name, text, value, set, required }) {
  return <div className="fabric-5qovnk-root MuiBox-root"><span className="fabric-Checkbox-root"><label className="MuiFormControlLabel-root" htmlFor={name}><span className="MuiButtonBase-root MuiCheckbox-root"><input className="PrivateSwitchBase-input" id={name} name={name} type="checkbox" required={required} checked={!!value} onChange={(e) => set(name, e.target.checked ? 'on' : '')} /></span><span className="MuiTypography-root MuiFormControlLabel-label">{text}{required && ' *'}</span></label></span></div>;
}

const Honeypot = ({ value, set }) => <div aria-hidden="true" style={{ position: 'absolute', left: -9999 }}><label htmlFor="nickname_hpcsaf">Please leave this field blank</label><input name="nickname_hpcsaf" id="nickname_hpcsaf" autoComplete="newAppNicknameInput_hpcsaf" placeholder="Enter your text here" tabIndex={-1} type="text" value={value} onChange={(e) => set('nickname_hpcsaf', e.target.value)} /></div>;

const Grid = ({ children }) => <><div className="fabric-1cbpbj8-grid MuiBox-root css-6q7m68">{children}</div><hr className="MuiDivider-root fabric-1pspd2h-root MuiDivider-fullWidth" /></>;

/** State + set(key, value); what the form would send is read from here. */
function useForm(initial) {
  const [f, setF] = useState(initial);
  const [set] = useState(() => (k, v) => setF((o) => ({ ...o, [k]: v })));
  useEffect(() => { window.__answers = () => f; });
  return [f, set];
}

/** The form is not on the page until "Apply" is clicked; here it is already open. */
function mount(Form, title) {
  createRoot(document.getElementById('root')).render(<main><h1 className="fabric-1oe52r9-root">{title}</h1><h2>Apply for this Job</h2><form id="job-application-form" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}><Form /><button type="submit" className="MuiButton-root">Submit Application</button><button type="button">Cancel</button></form></main>);
}
`;

/** For human(): open a Fabric menu with the mouse, type in its search box if it has one, click the option. */
export async function chooseFabric(page, label, option) {
  const btn = await page.waitForSelector(`button.fab-SelectToggle[aria-label^="${label} "]`);
  await btn.click();
  const id = await page.waitForFunction((b) => b.getAttribute('aria-controls'), {}, btn).then((h) => h.jsonValue());
  const search = await page.$(`input.fab-MenuSearch__input[aria-controls="${id}"]`);
  if (search) await search.type(option);
  const opt = await page.waitForFunction((m, t) => [...document.getElementById(m).querySelectorAll('[role=option]')].find((o) => o.textContent === t), {}, id, option);
  await opt.asElement().click();
}

export async function typeInto(page, label, text) {
  const id = await page.evaluate((t) => [...document.querySelectorAll('label')].find((l) => l.textContent.replace(/\s*\*$/, '') === t)?.htmlFor, label);
  if (!id) throw new Error(`no field labelled "${label}"`);
  await page.click(`[id="${id}"]`);
  await page.keyboard.type(text);
}

export async function chooseRadio(page, question, option) {
  const hit = await page.evaluateHandle((q, o) => {
    const set = [...document.querySelectorAll('fieldset')].find((f) => f.querySelector('legend').textContent.replace(/\s*\*$/, '') === q);
    return [...set.querySelectorAll('.MuiFormControlLabel-root')].find((l) => l.textContent === o);
  }, question, option);
  await hit.asElement().click();
}
