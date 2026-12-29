/**
 * Fountain, later steps of an application (/apply/<company>/applications/<applicant>): one question per screen, "Question 2 of 7",
 * Previous / Next / Submit. All questions are in the page from the start, the others carry `hidden`. Not reachable without sending
 * the first step; rebuilt from the public scripts of the applicant portal (Dec 2026), which hold the templates:
 *  - names are data_collection[<key>], the site reads the form with FormData when it is sent;
 *  - a list is a Material-UI autocomplete without a name; its question is tied to the hidden box that takes the choice;
 *  - availability: a grid of 21 ticks (days across, morning/afternoon/evening), each named only by a title ("monday morning");
 *  - address: country first, the states arrive after it; what is typed goes into the page's state and from there into hidden boxes;
 *  - "Next" refuses to go on while the question on screen isn't answered as it should be.
 */
import { appPage } from '../../harness/pages.mjs';
import { MUI4, MUI4_CSS } from '../talentreef/_mui4.mjs';
import { press, retype, sleep } from './_tools.mjs';

const LIST = (...a) => a.map((label, i) => ({ label, value: `${i + 1}` }));
const FIELDS = [
  { key: 'home_address', type: 'address', question: 'What is your home address?', required: true },
  { key: 'heard_about_us', type: 'dropdown', question: 'How did you hear about this job?', required: true, options: LIST('Indeed', 'LinkedIn', 'A friend', 'Walked by') },
  { key: 'work_auth', type: 'radio', question: 'Are you authorized to work in the United States?', required: true, options: LIST('Yes', 'No') },
  { key: 'availability', type: 'availability', question: 'When are you available to work?', required: true },
  { key: 'current_employer', type: 'text_field', question: 'Who is your current or most recent employer?', required: true },
  { key: 'start_date', type: 'datepicker', question: 'What is the earliest date you can start?', required: true },
  { key: 'why_us', type: 'text_area', question: 'Tell us why you would like to work with us.', required: false },
];
const COUNTRIES = [['Canada', 'CA'], ['Mexico', 'MX'], ['United States', 'US']];
const STATES = { US: [['Oklahoma', 'OK'], ['Tennessee', 'TN'], ['Texas', 'TX'], ['Utah', 'UT']], CA: [['Alberta', 'AB'], ['Ontario', 'ON']], MX: [['Jalisco', 'JAL']] };

const APP = `
const FIELDS = ${JSON.stringify(FIELDS)}, COUNTRIES = ${JSON.stringify(COUNTRIES)}, STATES = ${JSON.stringify(STATES)};
const nameOf = (k) => 'data_collection[' + k + ']';
const Words = ({ children }) => <span className="MuiTypography-root">{children}</span>;
function Box({ v = '', ...p }) { const [value, set] = useState(v); return <TextField {...p} value={value} onChange={set} />; } // the site leaves these to the browser

const DAYS = [['monday', 'Mon'], ['tuesday', 'Tues'], ['wednesday', 'Wed'], ['thursday', 'Thurs'], ['friday', 'Fri'], ['saturday', 'Sat'], ['sunday', 'Sun']], PARTS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
function Availability({ f }) {
  const [on, set] = useState({}), root = useRef(null), some = Object.values(on).some(Boolean);
  useEffect(() => { root.current.querySelectorAll('input').forEach((i) => i.setCustomValidity(f.required && !some ? 'You must select at least one option' : '')); }, [some]);
  const all = (keys) => { const full = keys.every((k) => on[k]); set({ ...on, ...Object.fromEntries(keys.map((k) => [k, !full])) }); };
  return <div id={f.key} ref={root}><button type="button" onClick={() => all(DAYS.flatMap(([d]) => PARTS.map(([p]) => d + '_' + p)))}><p className="MuiTypography-root MuiTypography-body1">Select All</p></button>
    <fieldset style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 110px)' }}><div></div>{PARTS.map(([p, t]) => <button type="button" key={p} data-shift={p} onClick={() => all(DAYS.map(([d]) => d + '_' + p))}><p className="MuiTypography-root MuiTypography-body1">{t}</p></button>)}
      {DAYS.map(([d, t]) => [<div key={d}><button type="button" data-day={d} onClick={() => all(PARTS.map(([p]) => d + '_' + p))}><p className="MuiTypography-root MuiTypography-body1">{t}</p></button></div>, ...PARTS.map(([p]) => <div className="MuiBox-root" key={d + p}><Tick name={nameOf(f.key) + '[]'} value={d + '_' + p} checked={!!on[d + '_' + p]} onChange={() => set({ ...on, [d + '_' + p]: !on[d + '_' + p] })} inputProps={{ title: d + ' ' + p }} /></div>)])}</fieldset>
    <p className="MuiTypography-root MuiFormHelperText-root">Tap days or shifts to select multiple</p></div>;
}

function Address({ f }) {
  const empty = { street_address: '', address_2: '', city: '', state_code: '', state_code_name: '', postal_code: '', country_code: '', country_code_iso: '' };
  const [a, set] = useState(empty), [states, setStates] = useState([]), need = f.required;
  useEffect(() => { setStates([]); if (!a.country_code_iso) return; const t = setTimeout(() => setStates(STATES[a.country_code_iso]), 150); return () => clearTimeout(t); }, [a.country_code_iso]);
  const type = (e) => { const k = e.target.id === f.key ? 'street_address' : e.target.id.replace(f.key + '-', ''); if (k !== 'country_code' && k !== 'state_code') set((s) => ({ ...s, [k]: e.target.value })); };
  const Label = ({ t, must = need }) => <div><span className="MuiTypography-root">{t}</span>{must && <svg data-testid="required-icon" width="8" height="8" aria-hidden="true"><circle r="3" cx="4" cy="4" /></svg>}</div>;
  const box = (k, t, auto, more = {}) => <label htmlFor={k === '' ? f.key : undefined}><Label t={t} must={need && k !== 'address_2'} /><TextField id={k === '' ? f.key : f.key + '-' + k} name={k === '' ? null : nameOf(f.key) + '[' + k + ']'} value={a[k || 'street_address']} onChange={() => {}} required={need && k !== 'address_2'} inputProps={{ autoComplete: auto, ...more }} placeholder={more.placeholder} /></label>;
  const list = (k, t, options, pick) => <div className="MuiFormControl-root"><label><Label t={t} /><div className="MuiInputBase-root MuiInput-root MuiInput-underline"><select id={f.key + '-' + k} name={nameOf(f.key) + '[' + k + ']'} required={need} className="MuiSelect-root MuiSelect-select MuiInputBase-input" value={k === 'country_code' ? a.country_code_iso : a.state_code} onChange={(e) => pick(e.target.value, e.target.selectedOptions[0].text)}><option aria-label="Not selected" value=""></option>{options.map(([n, c]) => <option key={c} value={c}>{n}</option>)}</select></div></label></div>;
  return <div data-addressroot="true" onChange={type}><fieldset className="MuiFormControl-root">
    {list('country_code', 'Country', COUNTRIES, (iso, n) => set((s) => ({ ...s, country_code: iso ? n : '', country_code_iso: iso, state_code: '', state_code_name: '' })))}
    {box('', 'Address', 'address-line1', { placeholder: 'Start typing your address...', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': false })}
    {box('address_2', 'Address 2', 'address-line2', { placeholder: 'Enter apt, suite, etc.' })}{box('city', 'City / Town', 'address-level2')}
    {list('state_code', 'State / Province', states, (iso, n) => set((s) => ({ ...s, state_code: iso, state_code_name: iso ? n : '' })))}{box('postal_code', 'Zip / Postal Code', 'postal-code')}
    {Object.entries(a).map(([k, v]) => <input type="hidden" key={k} name={nameOf(f.key) + '[' + k + ']'} value={v} readOnly />)}</fieldset><button type="button" onClick={() => set(empty)}>Clear selection</button></div>;
}
const HOLD = {};
function Pick({ f }) { const [v, set] = useState(null); HOLD[f.key] = v?.label ?? ''; return <><Autocomplete id={'autocomplete_' + f.key} options={f.options} value={v} onChange={set} placeholder="Search" required={f.required} testid="autocomplete-search" /><input type="hidden" id={f.key} value={v?.value ?? ''} name={v ? nameOf(f.key) : undefined} readOnly /></>; }
function Radio({ f }) { const [v, set] = useState(''); HOLD[f.key] = f.options.find((o) => o.value === v)?.label ?? ''; return <fieldset className="MuiFormControl-root MuiFormControl-fullWidth"><RadioRow id={f.key} name={nameOf(f.key)} required={f.required} value={v} onChange={set} options={f.options.map((o) => [o.value, o.label])} /></fieldset>; }

const INPUT = { address: Address, availability: Availability, dropdown: Pick, radio: Radio,
  text_field: ({ f }) => <Box id={f.key} name={nameOf(f.key)} required={f.required} placeholder="Please enter text here" />, text_area: ({ f }) => <Box multiline id={f.key} name={nameOf(f.key)} required={f.required} placeholder="Please enter text here" />,
  datepicker: ({ f }) => <Box type="date" id={f.key} name={nameOf(f.key)} required={f.required} inputProps={{ min: '1906-01-01', max: '2146-01-01' }} /> };
let form;
window.__answers = () => {
  const d = new FormData(form), out = {};
  for (const [k, v] of d) { const [, key, sub] = /^data_collection\\[(\\w+)\\](?:\\[(\\w*)\\])?/.exec(k) ?? []; if (sub) (out[key] ||= {})[sub] = v; else out[key] = k.endsWith('[]') ? [...(out[key] ?? []), v] : v; }
  const a = out.home_address ?? {}; delete out.home_address;
  return { ...out, ...HOLD, street: a.street_address, apt: a.address_2, city: a.city, state: a.state_code_name, zip: a.postal_code, country: a.country_code };
};
window.__at = () => [...document.querySelectorAll('form > .MuiBox-root')].findIndex((d) => !d.hidden);
function Page() {
  const [at, setAt] = useState(0), [wrong, setWrong] = useState(false), last = at === FIELDS.length - 1;
  const next = () => { if (form.querySelector(':scope > div:not([hidden]) *:invalid')) return setWrong(true); setWrong(false); setAt(at + 1); scrollTo(0, 0); };
  return <main><h2 className="MuiTypography-root">Application Questions</h2><span className="MuiTypography-root">Question {at + 1} of {FIELDS.length}</span>
    <form ref={(n) => { form = n ?? form; }} autoComplete="on" noValidate onSubmit={(e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; }}>
      {FIELDS.map((f, i) => { const In = INPUT[f.type]; return <div className="MuiBox-root" hidden={i !== at} key={f.key}><div className="MuiBox-root"><label className="MuiFormLabel-root MuiInputLabel-root MuiInputLabel-animated" htmlFor={f.key}><span className="MuiTypography-root required">{f.question}</span></label></div><In f={f} />{wrong && i === at && <p className="MuiFormHelperText-root Mui-error">Please enter a value</p>}</div>; })}
      <div className="buttons">{at > 0 && <button className="MuiButtonBase-root MuiButton-root MuiButton-outlined" type="button" onClick={() => setAt(at - 1)}><span className="MuiButton-label">Previous</span></button>}{last && <button className="MuiButtonBase-root MuiButton-root MuiButton-contained" type="submit"><span className="MuiButton-label">Submit</span></button>}{!last && <button className="MuiButtonBase-root MuiButton-root MuiButton-contained" type="button" onClick={next}><span className="MuiButton-label">Next</span></button>}</div>
    </form></main>;
}
createRoot(document.getElementById('root')).render(<Page />);
`;

const at = (page) => page.evaluate(() => window.__at());
const next = async (page, label) => { const was = await at(page); await press(page, 'form button', 'Next'); await sleep(80); if (await at(page) !== was + 1) throw new Error(`"Next" does not go on after ${label}`); };
/** What only the applicant can say: Saturdays and Sundays in the morning. */
const shifts = async (page) => { for (const d of ['saturday morning', 'sunday morning']) await page.click(`[title="${d}"]`); };
const expect = { street: '1200 Barton Springs Rd', apt: 'Apt 4B', city: 'Austin', state: 'Texas', zip: '78704', country: 'United States', heard_about_us: 'LinkedIn', work_auth: 'Yes', availability: ['saturday_morning', 'sunday_morning'], current_employer: 'Northwind Analytics', start_date: '2027-03-15' };

export default {
  name: 'Fountain — one question per screen', url: 'https://web.fountain.com/apply/sunny-side-diner/applications/7f3c1f7e-2b1d-4a53-9c1e-5d2f0a6b8c11',
  page: () => appPage(MUI4 + APP, { title: 'Apply to Sunny Side Diner (Fountain)', head: `<meta name="title" content="Team Member">${MUI4_CSS}` }),
  expect, blank: ['why_us'],
  async steps(tab, { check, problems }) {
    const { page } = tab;
    for (let i = 0; i < FIELDS.length - 1; i++) {
      const { key } = FIELDS[i];
      if (key === 'availability') { await check({ blank: ['availability'] }, 'before the applicant ticked a shift'); await shifts(page); }
      if (key === 'current_employer') { await retype(page, '#current_employer', 'Zilker Cafe'); }
      try { await next(page, key); } catch (e) { problems.push(e.message); return; }
      await sleep(700); await tab.settle(); // the next question fills by itself
    }
    await check({ expect: { current_employer: 'Zilker Cafe' } }, 'after the applicant corrected it');
    await tab.fill();
    await check({ expect: { current_employer: 'Zilker Cafe' } }, 'after filling again');
    await press(page, 'form button', 'Previous'); await press(page, 'form button', 'Previous'); await retype(page, '#current_employer', 'Northwind Analytics');
  },
  async human(page) {
    const id = (s) => `[id="home_address${s}"]`;
    await page.select(id('-country_code'), 'US'); await sleep(250);
    for (const [s, v] of [['', expect.street], ['-address_2', expect.apt], ['-city', expect.city]]) { await page.click(id(s)); await page.keyboard.type(v); }
    await page.select(id('-state_code'), 'TX'); await page.click(id('-postal_code')); await page.keyboard.type(expect.zip); await next(page, 'address');
    await page.click('#autocomplete_heard_about_us'); await page.keyboard.type('link'); await press(page, '[role="option"]', 'LinkedIn'); await next(page, 'source');
    await press(page, '#work_auth label', 'Yes'); await next(page, 'work_auth');
    await shifts(page); await next(page, 'availability');
    await page.click('#current_employer'); await page.keyboard.type(expect.current_employer); await next(page, 'employer');
    await page.click('#start_date'); await page.keyboard.type('03152027'); await next(page, 'date');
  },
};
