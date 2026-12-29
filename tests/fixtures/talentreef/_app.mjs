/**
 * TalentReef / JobAppNetwork (applicant.jobappnetwork.com/postings/<id>/application/<step>): one React app with Material-UI 4, the steps
 * follow each other without a page load, only the address changes. Rebuilt from the live DOM of all steps of two applications and from
 * the portal's own script (Dec 2026):
 *  - the page title is always "TalentReef Applicant Portal"; employer and job stand in two lines above the tabs of the steps;
 *  - street: a free-text Autocomplete. 200 ms after typing it asks for suggestions; one that is picked fills street 2, city, state,
 *    country and zip, emptying the box empties all of them;
 *  - telephone boxes carry a mask that shows "(___)___-____" while empty; "+1" stands before them;
 *  - Employment and References open with a yes/no question, only "Yes" brings the first entry; "Add Another", "Delete";
 *  - "Continue" stays on the step while a required answer is missing ("Answer is required.").
 */
import { appPage } from '../../harness/pages.mjs';
import { MUI4, MUI4_CSS, pickFrom } from './_mui4.mjs';
import { poll, press, retype, sleep, write } from '../fountain/_tools.mjs';

const POSTING = 'https://applicant.jobappnetwork.com/postings/5f0a7c1e-3b52-4d7e-9a44-0c1d2e3f4a5b/application/';
export const at = (step) => `${POSTING}${step}?param=no`;
const SUGGEST = 'https://api.postgrid.com/v1/addver/completions';
const FOUND = { address: '1200 Barton Springs Rd', city: 'Austin', prov: 'TX', pc: '78704', country: 'US' };

export const REASONS = [['1', 'Better Opportunity'], ['2', 'Relocation'], ['3', 'Laid Off'], ['4', 'Terminated'], ['5', 'Returned to School'], ['6', 'Other']];
/** general: [{ id, text, options: [[value, text]] | null (text box), key }]; step: the step the page opens with; only: leave out the other steps' tabs' content */
export function app({ employer, job, place, step = 'contact-information', general = [], filled = {} }) {
  return {
    page: () => appPage(MUI4 + APP.replace('__CFG__', () => JSON.stringify({ employer, job, place, step, general, filled, base: POSTING, reasons: REASONS, suggest: SUGGEST })), { title: 'TalentReef Applicant Portal', head: MUI4_CSS }),
    routes: { [SUGGEST]: (req) => ({ type: 'application/json', delay: 60, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify({ status: 'success', data: req.method() === 'POST' ? [{ address: { address2: '', ...FOUND, pc: '78704-1217' } }] : /1200|barton/i.test(new URL(req.url()).searchParams.get('partialStreet') ?? '') ? [{ preview: FOUND }] : [] }) }) },
  };
}

const APP = `
const CFG = __CFG__;
const STEPS = [['contact-information', 'Contact Information'], ['general-questions', 'General Questions'], ['schedule', 'Schedule'], ['employment', 'Employment'], ['education', 'Education'], ['references', 'References'], ['review', 'REVIEW']];
const COUNTRIES = [['US', 'United States'], ['CA', 'Canada'], ['MX', 'Mexico'], ['PR', 'Puerto Rico']], STATES = [['CO', 'Colorado'], ['KS', 'Kansas'], ['OK', 'Oklahoma'], ['TX', 'Texas'], ['VA', 'Virginia'], ['WV', 'West Virginia']];
const TEXTS = {}, YES_NO = [['1', 'Yes'], ['0', 'No']], Item = ({ children }) => <div className="MuiGrid-root MuiGrid-item MuiGrid-grid-xs-12"><div>{children}</div></div>;
const Set = ({ children }) => <fieldset className="MuiFormControl-root MuiFormControl-marginNormal MuiFormControl-fullWidth">{children}</fieldset>;
/** react-text-mask with showMask: what is no digit is dropped, the empty places stay visible. */
const mask = (t) => { let d = t.replace(/\\D/g, ''); if (/^[01]/.test(d)) d = d.replace(/^[01]+/, ''); let i = 0; return '(___)___-____'.replace(/_/g, () => d[i++] ?? '_'); };

const NEED = {
  'contact-information': () => ['profile-firstName', 'profile-lastName', 'profile-email', 'profile-phone', 'address-street', 'address-country', 'address-state', 'address-city', 'address-zip'],
  'general-questions': () => CFG.general.map((q) => 'select-' + q.id), schedule: () => ['profile-scheduleType1', 'profile-scheduleShift1', 'days', 'profile-changingSchedule', 'profile-scheduleStart'],
  employment: (d) => ['employment-question', ...(d['employment-question'] === '1' ? d.jobs.flatMap((n) => ['Name', 'City', 'Duties', 'StartDate', ...(d['profile-workStillWorking' + n] ? [] : ['EndDate', 'WhyLeaving'])].map((k) => (['StartDate', 'EndDate', 'WhyLeaving', 'Duties'].includes(k) ? 'profile-work' : 'profile-workCompany') + k + n).concat('profile-workTitle' + n)) : [])],
  education: (d) => ['profile-minimumLevelOfEducation', ...(d['profile-minimumLevelOfEducation'] === '1' ? ['profile-minimumLevelOfEducationCollege', 'profile-collegeName', 'profile-collegeCity', 'profile-collegeStudies'] : []), 'profile-tradeEducation'],
  references: (d) => ['references-question'], review: () => [],
};
function Page() {
  const [step, setStep] = useState(CFG.step), [bad, setBad] = useState([]), [found, setFound] = useState([]);
  const [d, set] = useState({ 'address-country': 'US', days: [], jobs: [1], 'profile-phone': mask(''), 'profile-referencePhone1': mask(''), ...CFG.filled });
  window.__d = d; window.__step = step;
  const put = (k) => (v) => set((s) => ({ ...s, [k]: v })), v = (k) => d[k] ?? '';
  const wrong = (k) => bad.includes(k) && <p className="MuiFormHelperText-root MuiFormHelperText-contained Mui-error Mui-required" id={k + '-helper-text'}>Answer is required.</p>;
  const text = (id, label, { max, type, start, masked, optional, ask } = {}) => <Item key={id}><Set><TextField id={id} label={label} value={v(id)} required={!optional} maxLength={max} type={type} start={start} onChange={masked ? (t) => put(id)(mask(t)) : put(id)} inputProps={masked ? { 'data-testid': 'masked-phone' } : undefined} />{wrong(id)}</Set></Item>;
  const list = (id, label, options, { main = '-main', named = true } = {}) => (TEXTS[id] = options) && <Item key={id}><div><Select id={id + main} name={named ? id + main : undefined} label={label} value={v(id)} onChange={put(id)} options={options} required /></div>{wrong(id)}</Item>;
  const radios = (id, label, options, { optional } = {}) => (TEXTS[id] = options) && <Item key={id}><Set><legend className={cx('MuiFormLabel-root', !optional && 'Mui-required')}><span>{label}</span>{!optional && <span aria-hidden="true" className="MuiFormLabel-asterisk"> *</span>}</legend><RadioRow id={id} name={id} value={v(id)} onChange={put(id)} options={options} />{wrong(id)}</Set></Item>;
  const tick = (id, label) => <Item key={id}><Set><div className="tick"><Tick id={id} name={id} checked={!!d[id]} onChange={put(id)} /><span>{label}</span></div></Set></Item>;
  // the street box: typed text counts, suggestions arrive later, an emptied box empties the whole address
  const ask = useRef(0);
  const street = (t) => { put('address-street')(t); if (t === '') return set((s) => ({ ...s, ...Object.fromEntries(['street', 'street2', 'city', 'country', 'zip', 'state'].map((k) => ['address-' + k, ''])) })); clearTimeout(ask.current); ask.current = setTimeout(async () => { try { setFound((await (await fetch(CFG.suggest + '?partialStreet=' + encodeURIComponent(t))).json()).data ?? []); } catch { setFound([]); } }, 200); };
  const take = async (o) => { if (!o) return; put('address-street')(o.data.preview.address); const { data } = await (await fetch(CFG.suggest + '?index=0', { method: 'POST' })).json(), a = data[0].address; set((s) => ({ ...s, 'address-street2': a.address2, 'address-city': a.city, 'address-state': a.prov, 'address-country': a.country, 'address-zip': a.pc.replace(/-\\d+/, '') })); };

  const body = {
    'contact-information': () => [text('profile-firstName', 'First Name', { max: 25 }), text('profile-lastName', 'Last Name', { max: 25 }), text('profile-email', 'Email', { max: 50 }), text('profile-phone', 'Phone', { start: '+1', masked: true }),
      <Item key="street"><Autocomplete free id="address-street" name="address-street" label="Street" required value={null} text={v('address-street')} onText={street} onChange={take} options={found.map((f, i) => ({ value: i, label: Object.values(f.preview).join(', '), data: f }))} testid="autocomplete-field" />{wrong('address-street')}</Item>,
      text('address-street2', 'Street 2', { max: 25, optional: true }), list('address-country', 'Country', COUNTRIES, { named: false }), list('address-state', 'State/Province', STATES), text('address-city', 'City', { max: 25 }), text('address-zip', 'Zip/Postal Code'),
      <Item key="sms"><Set><div className="tick"><Tick id="profile-smsOptIn" name="profile-smsOptIn" checked={!!d['profile-smsOptIn']} onChange={put('profile-smsOptIn')} /><span>I would like to receive updates about my application via SMS messages</span></div><label className="MuiFormLabel-root"><span>By checking this box, I agree to receive text messages from TalentReef on behalf of {CFG.employer} regarding job opportunities and interview scheduling. Message and data rates may apply.</span></label></Set></Item>],
    'general-questions': () => CFG.general.map((q) => (q.options ? radios('select-' + q.id, q.text, q.options) : <Item key={q.id}><Set><legend className="MuiFormLabel-root Mui-required"><span>{q.text}</span><span aria-hidden="true" className="MuiFormLabel-asterisk"> *</span></legend><TextField multiline id={'select-' + q.id} label={null} value={v('select-' + q.id)} onChange={put('select-' + q.id)} /></Set></Item>)),
    schedule: () => { const kinds = [['1', 'Full time'], ['2', 'Part time'], ['3', 'Temporary']], shifts = [['1', 'Days'], ['2', 'Afternoons'], ['3', 'Nights']], days = [['mo', 'Monday'], ['tu', 'Tuesday'], ['we', 'Wednesday'], ['th', 'Thursday'], ['fr', 'Friday'], ['sa', 'Saturday'], ['su', 'Sunday'], ['holidays', 'Holidays']]; const head = (t) => <Item key={t}><Set><legend className="MuiFormLabel-root Mui-required"><span>{t}</span></legend></Set></Item>;
      return [head('Would you prefer to work full/part time or temporary?'), radios('profile-scheduleType1', 'Preference 1:', kinds), radios('profile-scheduleType2', 'Preference 2: (optional)', kinds, { optional: true }), head('Would you prefer to work days, afternoons or nights?'), radios('profile-scheduleShift1', 'Preference 1:', shifts), radios('profile-scheduleShift2', 'Preference 2: (optional)', shifts, { optional: true }),
        <Item key="days"><Set><legend className="MuiFormLabel-root Mui-required"><span>Select which days of the week you are available to work</span><span aria-hidden="true" className="MuiFormLabel-asterisk"> *</span></legend><div className="MuiFormGroup-root"><Tick checked={d.days.length === days.length} onChange={(on) => put('days')(on ? days.map(([k]) => k) : [])}>All</Tick>{days.map(([k, t]) => <Tick key={k} value={k} checked={d.days.includes(k)} onChange={(on) => put('days')(on ? [...d.days, k] : d.days.filter((x) => x !== k))}>{t}</Tick>)}</div></Set></Item>,
        radios('profile-changingSchedule', 'Are you willing to work a changing schedule?', [['1', 'Yes'], ['2', 'No'], ['3', 'Occasionally']]), radios('profile-scheduleStart', 'What is the earliest date you can start?', [['1', 'Immediately'], ['2', '1-2 weeks'], ['3', 'Over 3 weeks']])]; },
    employment: () => [radios('employment-question', 'Do you have previous employment?', YES_NO), ...(d['employment-question'] !== '1' ? [] : d.jobs.flatMap((n, i) => [<div key={'head' + n} className="MuiGrid-root MuiGrid-item MuiGrid-grid-xs-12 row"><p className="MuiTypography-root MuiTypography-body1">Employment #{i + 1}</p><button type="button" className="MuiButtonBase-root MuiButton-root" onClick={() => put('jobs')(d.jobs.filter((x) => x !== n))}><span className="MuiButton-label"><span>Delete</span></span></button></div>,
        list('profile-workCompanyCountry' + n, 'Company Country', COUNTRIES, { named: false }), list('profile-workCompanyState' + n, 'Company State/Province', STATES), text('profile-workCompanyName' + n, 'Company Name', { max: 60 }), text('profile-workCompanyCity' + n, 'Company City', { max: 25 }), text('profile-workTitle' + n, 'Last Title or Position Held', { max: 100 }), text('profile-workDuties' + n, 'Duties/Responsibilities', { max: 250 }),
        tick('profile-workStillWorking' + n, 'I currently work here'), text('profile-workStartDate' + n, 'Start date', { type: 'date' }), !d['profile-workStillWorking' + n] && text('profile-workEndDate' + n, 'End date', { type: 'date' }), !d['profile-workStillWorking' + n] && list('profile-workWhyLeaving' + n, 'Reason for leaving', CFG.reasons, { main: '' }), tick('profile-workReferencePermission' + n, 'You may contact this employer for a reference')]).concat(<Item key="more"><button type="button" className="MuiButtonBase-root MuiButton-root" onClick={() => put('jobs')([...d.jobs, Math.max(...d.jobs) + 1])}><span className="MuiButton-label"><span>Add Another</span></span></button></Item>))],
    education: () => { const college = d['profile-minimumLevelOfEducation'] === '1'; return [radios('profile-minimumLevelOfEducation', 'What is your highest level of education?', [['0', 'High School or Less'], ['1', 'College']]), college && <Item key="info"><Set><label className="MuiFormLabel-root"><span>Education Information</span></label></Set></Item>, college && radios('profile-minimumLevelOfEducationCollege', 'What is your highest level completed?', [['2', 'Some College / University'], ['3', "Associate's Degree / Certification"], ['4', "Bachelor's Degree"], ['5', "Master's Degree or Higher"]]),
        college && text('profile-collegeName', 'School Name', { max: 60 }), college && text('profile-collegeCity', 'School City', { max: 25 }), college && list('profile-collegeCountry', 'School Country', COUNTRIES, { named: false }), college && list('profile-collegeState', 'School State/Province', STATES), college && text('profile-collegeStudies', 'Describe Course of Study', { max: 150 }), radios('profile-tradeEducation', 'Would you like to add trade, career or vocational school information?', YES_NO)]; },
    references: () => [radios('references-question', 'Do you have any references?', YES_NO), ...(d['references-question'] !== '1' ? [] : [text('profile-referenceName1', 'Reference Name', { max: 60 }), text('profile-referencePhone1', 'Reference Phone Number', { start: '+1', masked: true }), text('profile-referenceEmail1', 'Reference Email', { max: 100 }), list('profile-referenceRelationship1', 'Relationship', [['1', 'Supervisor'], ['2', 'Co-worker'], ['3', 'Friend'], ['4', 'Other']], { main: '' })])],
    review: () => [<p key="r">Please review your answers.</p>],
  }[step]();
  const at = STEPS.findIndex(([k]) => k === step);
  const go = () => { const miss = NEED[step](d).filter((k) => !String(v(k)).replace(/[()_-]/g, '').length); setBad(miss); if (miss.length) return; const next = STEPS[at + 1][0]; history.pushState({}, '', CFG.base + next + '?param=no'); setStep(next); scrollTo(0, 0); };
  return <div><header className="MuiPaper-root MuiAppBar-root"><div className="MuiToolbar-root"><img className="logo-icon" alt="talentReef" width="90" height="24" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" /></div></header>
    <div className="MuiBox-root"><h6 className="MuiTypography-root MuiTypography-h6">{CFG.employer}</h6><p className="MuiTypography-root MuiTypography-body1">{CFG.job} | {CFG.place}</p></div>
    <div className="MuiTabs-root"><div className="MuiTabs-flexContainer MuiTabs-centered" role="tablist">{STEPS.map(([k, t], i) => <button key={k} className={cx('MuiButtonBase-root MuiTab-root Mui-disabled', i === at && 'Mui-selected')} tabIndex={-1} type="button" disabled role="tab" aria-selected={i === at}><span className="MuiTab-wrapper"><span>{t}</span></span></button>)}</div></div>
    <main key={step}><h6 className="MuiTypography-root MuiTypography-h6">{at ? STEPS[at][1] : 'Contact Information'}</h6>{body}
      <div className="buttons"><a className="MuiTypography-root MuiLink-root" href="#">Cancel</a> <button className="MuiButtonBase-root MuiButton-root MuiButton-contained" tabIndex={0} type="button" onClick={() => (step === 'review' ? (window.__submitted = (window.__submitted || 0) + 1) : go())}><span className="MuiButton-label">{step === 'review' ? 'Submit Application' : 'Continue'}</span></button></div></main>
    <footer><Select id="language" name="language" label={'\\u200b'} value="en" onChange={() => {}} options={[['en', 'English'], ['es', 'Spanish'], ['fr', 'French']]} /></footer></div>;
}
/** In words: the chosen texts instead of their codes, the names of the questions instead of their numbers. */
window.__answers = () => Object.fromEntries(Object.entries(window.__d).filter(([k]) => k !== 'jobs').map(([k, x]) => [CFG.general.find((q) => 'select-' + q.id === k)?.key ?? k,
  /phone/i.test(k) ? x.replace(/\\D/g, '') : x === true ? 'yes' : x === false ? '' : TEXTS[k]?.find(([c]) => c === x)?.[1] ?? x]));
createRoot(document.getElementById('root')).render(<Page />);
`;

export const CONTACT = { 'profile-firstName': 'Jordan', 'profile-lastName': 'Testwell', 'profile-email': 'jordan.testwell@example.com', 'profile-phone': '5125550143', 'address-country': 'United States', 'address-state': 'Texas', 'address-city': 'Austin', 'address-zip': '78704' };
/** "Continue", as the applicant presses it, and wait until the next step stands there. */
export async function next(page, want) { await press(page, 'main button', 'Continue'); if (!await poll(async () => (await page.evaluate(() => window.__step)) === want, 3000)) throw new Error(`"Continue" does not lead to ${want}`); }
export const radio = (page, id, value) => page.click(`input[name="${id}"][value="${value}"]`);
export { pickFrom, retype, sleep, write, poll, press };
