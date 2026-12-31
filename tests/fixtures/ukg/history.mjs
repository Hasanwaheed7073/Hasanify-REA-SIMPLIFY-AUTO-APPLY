/**
 * UKG Pro Recruiting, signed in: work experience and education on the applicant's own page. Never seen
 * live (needs an account); fields, labels, ids, class names and behaviour come from the site's public
 * script, the list of majors is invented.
 *  - One record per dialog: Add, fill in, Save. The form of a dialog is always on the page and is
 *    REUSED: for the next record the same boxes come back empty.
 *  - "From" and "To" are only headings; the lists below them are both labelled "Month".
 *  - The education dialog carries the class names of the work experience dialog.
 *  - A job without an end date is the current one.
 */
import { setTimeout as wait } from 'node:timers/promises';
import { appPage } from '../../harness/pages.mjs';
import { PROFILE } from '../../harness/profile.mjs';
import { act } from '../taleo/_act.mjs';
import { BOARD, HEAD, IGNITE, choose, type } from './_ignite.mjs';

const page = () => appPage(`${IGNITE}
const EMPTY = { JobTitle: '', Organization: '', Location: '', SchoolName: '', DegreeName: '', MajorId: '', MinorId: '', FromYear: null, FromMonth: null, ToYear: null, ToMonth: null, Description: '' };
const MAJORS = ['Accounting', 'Biology', 'Business Administration', 'Chemistry', 'Computer Science', 'Economics', 'English', 'Finance', 'History', 'Marketing', 'Mathematics', 'Mechanical Engineering', 'Psychology', 'Statistics'].map((label, i) => ({ value: 'f-' + (i + 1), label }));
let state = { work: [], school: [], open: null, form: { work: EMPTY, school: EMPTY }, errors: {} }, redraw;
const set = (part) => { state = { ...state, ...part }; redraw?.((n) => n + 1); };
const name = (id) => MAJORS.find((m) => m.value === id)?.label ?? '';
const plain = (kind, r) => ({ ...(kind === 'work' ? { title: r.JobTitle, company: r.Organization, location: r.Location } : { school: r.SchoolName, degree: r.DegreeName, major: name(r.MajorId), minor: name(r.MinorId) }), from: [r.FromMonth, r.FromYear].filter(Boolean).join('/'), to: [r.ToMonth, r.ToYear].filter(Boolean).join('/'), description: r.Description });
// Saved records are work.0.title, …; what is in the open dialog is work.form.title, …
window.__answers = () => { const out = {}; for (const kind of ['work', 'school']) { state[kind].forEach((r, i) => Object.entries(plain(kind, r)).forEach(([k, v]) => { out[kind + '.' + i + '.' + k] = v; })); if (state.open === kind) Object.entries(plain(kind, state.form[kind])).forEach(([k, v]) => { out[kind + '.form.' + k] = v; }); } return out; };
// Each dialog has its own form, blank again with every "Add".
const Kind = React.createContext('work'), useForm = () => { const kind = React.useContext(Kind); return [state.form[kind], (k, value) => set({ form: { ...state.form, [kind]: { ...state.form[kind], [k]: value } } })]; };
const add = (kind) => set({ open: kind, form: { ...state.form, [kind]: EMPTY }, errors: {} });
const int = (v) => { const n = parseInt(v, 10); return Number.isNaN(n) ? null : n; };
async function save() {
  const r = state.form[state.open], errors = {};
  if (state.open === 'work') { if (!r.JobTitle) errors.JobTitle = 'Experience job title must not be empty.'; if (!r.Organization) errors.Organization = 'Experience company/organization must not be empty.'; if (!r.FromYear) errors.FromYear = 'Experience start year must be specified.'; }
  else { if (!r.SchoolName) errors.SchoolName = 'School name must not be empty.'; if (!r.DegreeName) errors.DegreeName = 'Degree is required.'; }
  if (r.ToMonth && !r.ToYear) errors.ToYear = 'The ending year is required.';
  if (Object.keys(errors).length) return set({ errors });
  await fetch('/HOL1006HLAB/JobBoard/Save', { method: 'POST', body: JSON.stringify(r) });
  set({ [state.open]: [...state[state.open], r], open: null });
}
const Heading = ({ children, test }) => <div className="ukg_sys_text_heading_xs_onLight" data-automation={test}>{children}</div>;
const Err = ({ k }) => state.errors[k] ? <U tag="ukg-assistive-message" slot="message" type="error">{state.errors[k]}</U> : null;
const Box = ({ k, label, test, inputTest, as: Wrap = Field, slot = 'input', ...p }) => { const [form, put] = useForm(); return <Wrap label={label} className="modal-field-width" data-automation={test}><Input slot={slot} data-automation={inputTest} value={form[k] ?? ''} onChange={(e) => put(k, e.detail.value)} {...p} /><Err k={k} /></Wrap>; };
const Month = ({ k, kind, which, test }) => { const [form, put] = useForm(); return <div className="work-experience-modal-date-width modal-date-field-margin-right"><Field label="Month" size="medium" className="work-experience-month-right-margin" data-automation={test}><Select slot="input" header="label" id={'candidate-presence-external-' + kind + '-' + which + '-date-month'} aria-label={(which === 'from' ? 'From' : 'To') + ' month'} options={MONTHS} value={form[k] ? String(form[k]) : NONE} onChange={(v) => put(k, int(v))} /></Field></div>; };
const Year = ({ k, which, test }) => { const [form, put] = useForm(); return <div className="work-experience-modal-date-width"><Field label="Year" labelAria={which + ' year'} size="medium"><Input slot="input" type="number" aria-label={which + ' year'} data-automation={test} value={form[k] ?? ''} onChange={(e) => put(k, int(e.detail.value))} /></Field><Err k={k} /></div>; };
const About = ({ test }) => { const [form, put] = useForm(); return <><Heading>Description</Heading><Field label="Description" className="modal-field-width" note={form.Description.length + ' / 2000'}><U tag="ukg-textarea" id="mytextarea" slot="input" data-automation={test} value={form.Description} on={{ ukgChange: (e) => put('Description', e.detail.value) }} /></Field></>; };
const Major = ({ k, label }) => { const [form, put] = useForm(); return <div className="work-experience-modal-date-width modal-date-field-margin-right"><Field label={label} size="medium" className="work-experience-month-right-margin" data-automation={'education-' + label.toLowerCase() + '-title'}><Select slot="input" header="label" id={'candidate-presence-external-education-' + label.toLowerCase()} aria-label={label} options={MAJORS} value={form[k]} onChange={(v) => put(k, v)} /></Field></div>; };
const Footer = ({ test }) => <div slot="edit-modal-footer"><U tag="ukg-button" size="large" data-automation={test} aria-label="Save" on={{ click: save }}>Save</U></div>;
const Dates = ({ kind, help, year }) => <div><Heading>From</Heading><div className="work-experience-modal-date-d-flex row-flex"><Month k="FromMonth" kind={kind} which="from" test={kind + '-from-date-month'} /><Year k="FromYear" which="From" test={kind + '-from-date-year' + year} /></div><Heading>To</Heading><U tag="ukg-assistive-message" slot="message" className="modal-to-help-block-padding-bottom">{help}</U><div className="work-experience-modal-date-d-flex row-flex"><Month k="ToMonth" kind={kind} which="to" test={kind + '-to-date-month'} /><Year k="ToYear" which="To" test={kind + '-to-date-year' + year} /></div></div>;
const Records = ({ kind, title, aria }) => <ukg-accordion class={kind === 'work' ? 'work-experience' : 'education-accordion'}><ukg-card class="record-card"><span slot="header">{title}</span> <U tag="ukg-button" className={'add-' + kind} aria-label={aria} on={{ click: () => add(kind) }}>Add</U>{state[kind].length ? state[kind].map((r, i) => <div className="accordion-bottom-margin" key={i}><b>{r.JobTitle || r.DegreeName}</b>, {r.Organization || r.SchoolName}</div>) : <div>The candidate hasn't provided this information</div>}</ukg-card></ukg-accordion>;
const Dialog = ({ kind, id, heading, children }) => <Kind.Provider value={kind}><U tag="ukg-modal" id={id} open={state.open === kind}><div className="work-experience-modal-width"><U tag="ukg-nav-header" className="work-experience-edit-modal-header" heading={heading} /><div className="work-experience-modal-content-margin">{children}</div></div></U></Kind.Provider>;
function App() {
  [, redraw] = useState(0);
  return <><Header /><main><h1>Jordan Testwell</h1><Records kind="work" title="Work experience" aria="Add work experience" /><Records kind="school" title="Education" aria="Add education" /></main>
    <Dialog kind="work" id="edit-work-experience-modal" heading="Add work experience">
      <Heading test="personal-information-job-or-role">Job or Role</Heading><Box k="JobTitle" label="Job title" test="work-experience-job-title" required />
      <Heading test="personal-information-company">Company</Heading><ukg-input-group class="work-experience-modal-input-group-width"><Box as={Container} slot={undefined} k="Organization" label="Company/Organization" inputTest="work-experience-organization-input" type="text" required /><Box as={Container} slot={undefined} k="Location" label="Location" inputTest="work-experience-location-input" type="text" /></ukg-input-group>
      <Dates kind="work-experience" help="Leave this blank if you currently work here." year="" /><About test="work-experience-description-textarea" /><Footer test="save-work-experience-button" />
    </Dialog>
    <Dialog kind="school" id="edit-education-modal" heading="Add education">
      <Heading test="personal-information-education-school">School</Heading><Box k="SchoolName" label="School name" test="education-school-title" inputTest="education-school-name-input" required />
      <Heading test="personal-information-education">Education</Heading><Box k="DegreeName" label="Level of Education / Degree" test="education-degree-title" inputTest="education-degree-name-input" required />
      <div className="work-experience-modal-date-d-flex row-flex"><Major k="MajorId" label="Major" /><Major k="MinorId" label="Minor" /></div>
      <Dates kind="education" help="Or expected graduation date. High school: enter a date only if you are still attending." year="-input" /><About test="education-description-input" /><Footer test="save-education-button" />
    </Dialog></>;
}
mount(<App />);`, { title: 'My presence - Holloway Labs', head: HEAD });

const under = (key, record) => Object.fromEntries(Object.entries(record).map(([k, v]) => [`${key}.${k}`, v]));
const JOBS = [
  { title: 'Senior Data Analyst', company: 'Northwind Analytics', location: /^Austin/, from: '3/2021', to: '', description: /^Built dashboards/ },
  { title: 'Data Analyst', company: 'Contoso Retail', location: /^Dallas/, from: '6/2018', to: '2/2021', description: /^Owned weekly/ },
];
const SCHOOLS = [
  { school: 'University of Texas at Austin', degree: 'Master of Science', major: 'Statistics', minor: '', from: '8/2016', to: '5/2018' },
  { school: 'Texas State University', degree: 'Bachelor of Science', major: 'Mathematics', minor: '', from: '8/2012', to: '5/2016' },
];
const MONTH = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const KIND = { work: { add: '.add-work', dialog: '#edit-work-experience-modal', id: 'work-experience', year: '' }, school: { add: '.add-school', dialog: '#edit-education-modal', id: 'education', year: '-input' } };
const open = async (page, kind) => { await (await page.waitForSelector(KIND[kind].add, { visible: true, timeout: 5000 })).click(); await page.waitForSelector(`${KIND[kind].dialog} input`, { visible: true, timeout: 5000 }); await wait(100); };
const save = async (page, kind) => { const b = await page.$(`${KIND[kind].dialog} [data-automation^="save-"]`); await b.evaluate((n) => n.scrollIntoView({ block: 'center' })); await wait(150); await b.click(); return page.waitForFunction((s) => document.querySelector(s).classList.contains('ukg-overlay-hidden'), { timeout: 3000 }, KIND[kind].dialog).then(() => true, () => false); };

/** The applicant: Add, fill in, Save, and again for the second record. */
const steps = (kind, records) => async (tab, { check, problems }) => {
  for (const [i, record] of records.entries()) {
    if (!i) await tab.settle({ quiet: 5500 });
    if (i) await act(tab, () => open(tab.page, kind)); // settle() alone would return at once: nothing had happened for a while
    if (await tab.page.evaluate((key) => Object.keys(window.__answers()).some((k) => k.startsWith(key)), `${kind}.${i}.`)) continue; // Autofill saved it by itself: `expect` looks at what it saved
    await check({ expect: under(`${kind}.form`, record) }, `record ${i + 1}, before Save`);
    if (!(await save(tab.page, kind))) { problems.push(`[record ${i + 1}] could not be saved: ${await tab.page.$$eval('ukg-assistive-message[type=error]', (l) => l.map((n) => n.textContent).join(' '))}`); break; }
  }
};
async function enter(page, kind, record) {
  const { dialog, id, year } = KIND[kind], put = (test, v) => type(page, `${dialog} [data-automation="${test}"] input`, v);
  await open(page, kind);
  if (kind === 'work') { await put('work-experience-job-title', record.title); await put('work-experience-organization-input', record.company); await put('work-experience-location-input', record.from === '3/2021' ? 'Austin, TX' : 'Dallas, TX'); await type(page, `${dialog} textarea`, record.from === '3/2021' ? 'Built dashboards.' : 'Owned weekly sales reporting.'); }
  else { await put('education-school-name-input', record.school); await put('education-degree-name-input', record.degree); await choose(page, '#candidate-presence-external-education-major', record.major); }
  for (const which of ['from', 'to']) { const [m, y] = record[which].split('/'); if (!y) continue; await choose(page, `#candidate-presence-external-${id}-${which}-date-month`, MONTH[m]); await put(`${id}-${which}-date-year${year}`, y); }
  if (!(await save(page, kind))) throw new Error('could not save');
}
const common = { url: `${BOARD}/Candidate/ViewPresence`, page, routes: { '/HOL1006HLAB/JobBoard/Save': () => ({ type: 'application/json', delay: 200, body: '{"success":true}' }) } };
const both = (kind, records) => ({ ...common, before: (tab) => open(tab.page, kind), steps: steps(kind, records), expect: Object.assign({}, ...records.map((r, i) => under(`${kind}.${i}`, r))), human: async (page) => { for (const r of records) await enter(page, kind, r); } });

export default [
  { name: 'UKG — work experience, one dialog per job', ...both('work', JOBS) },
  // Somebody between two jobs: here both month lists have to be answered, one right after the other.
  { name: 'UKG — work experience, the last job has ended', ...both('work', [JOBS[1]]), profile: { experience: [PROFILE.experience[1]] } },
  { name: 'UKG — education, one dialog per school', ...both('school', SCHOOLS), blank: ['school.0.description', 'school.1.description'] },
];
