/**
 * Dayforce, step 1 further down: work history, education and references. Built from the
 * components in the site's own public script (employers switch these sections on). Every
 * record is its own <form id="workHistory-0">, numbered from 0, and the page shows the
 * NEWEST record first, so a record added later stands above the earlier ones.
 */
import { appPage } from '../../harness/pages.mjs';
import { ANT, url, type, choose } from './_ant.mjs';

const COMMON = `${ANT}
const COUNTRIES = [{ value: 'CA', label: 'Canada' }, { value: 'US', label: 'United States of America' }];
const STATES = [{ value: 'CA', label: 'California' }, { value: 'KS', label: 'Kansas' }, { value: 'NY', label: 'New York' }, { value: 'TX', label: 'Texas' }];
/** Tick box with its label in front, as the site renders "current job". */
function Tick({ name, label, testId, onTick }) {
  const data = useForm(), id = PRE + name.replaceAll('.', '_');
  return <Col><Item id={id} label={label} testId={testId}><label className="ant-checkbox-wrapper ant-checkbox-in-form-item css-8opsn3"><span className="ant-checkbox css-8opsn3"><input id={id} className="ant-checkbox-input" type="checkbox" checked={!!data[name]} onChange={(e) => { setField(name, e.target.checked || undefined); onTick?.(e.target.checked); }} /><span className="ant-checkbox-inner"></span></span></label></Item></Col>;
}
function Region({ base, testId }) {
  const data = useForm();
  return <div className="ant-col ant-col-24 css-8opsn3" test-id={testId + '-country-region'}><Row>
    <Dropdown name={base + '.countryCode'} testId={testId + '-country'} label="Country" showSearch options={COUNTRIES} onPick={() => setField(base + '.stateCode', undefined)} />
    <Dropdown name={base + '.stateCode'} testId={testId + '-state'} label="State/Province" showSearch options={STATES} disabled={data[base + '.countryCode'] !== 'US'} /></Row></div>;
}
function Records({ list, title, add, Record, start = 1 }) {
  const [count, setCount] = useState(start);
  return <div><div><h2 className="ant-typography css-8opsn3" test-id={list.toLowerCase() + '-title'}>{title} <span aria-hidden="true">*</span></h2></div>
    <div className="ant-form-item"><button type="button" className="ant-btn ant-btn-round font-bold mb-6" test-id={'add-' + list.toLowerCase() + '-record'} onClick={() => setCount((n) => n + 1)}><span>{add}</span></button></div>
    {Array.from({ length: count }, (_, i) => count - 1 - i).map((i) => <form key={i} id={list + '-' + i} test-id={list.toLowerCase() + '-record'} onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
      <Record base={list + '.' + i} /><Row><button type="submit" className="ant-btn" aria-label={'Update ' + title}><span>Update</span></button><button type="reset" className="ant-btn"><span>Cancel</span></button></Row><div className="ant-divider" role="separator"></div></form>)}</div>;
}`;

const historyPage = () => appPage(`${COMMON}
function Job({ base }) {
  const data = useForm(), t = 'work-history-', f = (k) => base + '.' + k;
  return <><Row><Text name={f('title')} testId={t + 'positiontitle'} label="Position Title" required max={120} /><Tick name={f('isCurrent')} testId={t + 'currentjob'} label="Current Job" onTick={(on) => on && setField(f('effectiveEnd'), undefined)} /></Row>
    <Row><Text name={f('companyName')} testId={t + 'employername'} label="Employer Name" required max={120} /></Row>
    <Row><Text name={f('effectiveStart')} testId={t + 'startdate'} label="Start Date" type="date" required min="1753-01-04" max="2026-12-28" />{!data[f('isCurrent')] && <Text name={f('effectiveEnd')} testId={t + 'enddate'} label="End Date" type="date" />}</Row>
    <Row><Region base={base} testId="work-history" /><Text name={f('city')} testId={t + 'city'} label="City" max={100} /></Row>
    <Row><Text name={f('department')} testId={t + 'divisiondept'} label="Division/Department" /><Text name={f('supervisor')} testId={t + 'supervisor'} label="Supervisor" /><Text name={f('salary')} testId={t + 'salary'} label="Salary" />
      <Text name={f('reasonForLeaving')} testId={t + 'reasonforleaving'} label="Reason For Leaving" area /><Text name={f('description')} testId={t + 'dutiesandresponsibilities'} label="Duties and Responsibilities" area /></Row></>;
}
function School({ base }) {
  const t = 'education-history-', f = (k) => base + '.' + k;
  return <><Row><Text name={f('degreeName')} testId={t + 'degree'} label="Degree" required /><Tick name={f('notCompleted')} testId={t + 'educationnotcompleted'} label="Education Not Completed" /></Row>
    <Row><Text name={f('majorName')} testId={t + 'major'} label="Major" /><Text name={f('minorName')} testId={t + 'minor'} label="Minor" /><Text name={f('effectiveStart')} testId={t + 'startdate'} label="Start Date" type="date" min="1753-01-04" /><Text name={f('effectiveEnd')} testId={t + 'enddate'} label="End Date" type="date" /></Row>
    <Row><Text name={f('schoolName')} testId={t + 'schoolname'} label="School Name" required /></Row><Row><Region base={base} testId="education-history" /><Text name={f('city')} testId={t + 'city'} label="City" /><Text name={f('gpa')} testId={t + 'gpa'} label="GPA" role="spinbutton" className="ant-input-number-input" /></Row></>;
}
mount(<Page step="Candidate Info"><Records list="workHistory" title="Work History" add="Add Work History" Record={Job} /><Records list="educationHistory" title="Education" add="Add Education" Record={School} /></Page>);`, { title: 'Senior Data Analyst | Dayforce Jobs' });

const referencePage = () => appPage(`${COMMON}
function Person({ base }) {
  const t = 'reference-', f = (k) => base + '.' + k;
  return <><Row><Text name={f('firstName')} testId={t + 'firstname'} label="First Name" required /><Text name={f('middleName')} testId={t + 'middlename'} label="Middle Name" /><Text name={f('lastName')} testId={t + 'lastname'} label="Last Name" required /></Row>
    <Row><Text name={f('positionTitle')} testId={t + 'positiontitle'} label="Position Title" /><Text name={f('relationship')} testId={t + 'relationship'} label="Relationship" /></Row>
    <Row><Text name={f('email')} testId={t + 'email'} label="Email" required /><Text name={f('businessPhone')} testId={t + 'businessphone'} label="Business Phone" /><Text name={f('mobilePhone')} testId={t + 'mobilephone'} label="Mobile Phone" /></Row></>;
}
mount(<Page step="Candidate Info"><form id="personalInfo" onSubmit={(e) => e.preventDefault()}><h2 className="ant-typography css-8opsn3">Personal Information</h2><Row><Text name="personalInfo.firstName" testId="personal-info-firstname" label="First Name" required /><Text name="personalInfo.lastName" testId="personal-info-lastname" label="Last Name" required /></Row></form>
  <Records list="reference" title="References" add="Add Reference" Record={Person} /></Page>);`, { title: 'Senior Data Analyst | Dayforce Jobs' });

const w = (i, k) => `workHistory.${i}.${k}`, e = (i, k) => `educationHistory.${i}.${k}`;
const JOBS = [
  { title: 'Senior Data Analyst', companyName: 'Northwind Analytics', effectiveStart: /^2021-03/, isCurrent: 'true', city: /^Austin/, description: /dashboards and forecasting/ },
  { title: 'Data Analyst', companyName: 'Contoso Retail', effectiveStart: /^2018-06/, effectiveEnd: /^2021-02/, city: /^Dallas/, description: /weekly sales reporting/ },
];
const SCHOOLS = [
  { degreeName: /Master/, majorName: 'Statistics', effectiveStart: /^2016-08/, effectiveEnd: /^2018-05/, schoolName: 'University of Texas at Austin', gpa: '3.8' },
  { degreeName: /Bachelor/, majorName: 'Mathematics', effectiveStart: /^2012-08/, effectiveEnd: /^2016-05/, schoolName: 'Texas State University', gpa: '3.6' },
];
const all = (list, f) => Object.fromEntries(list.flatMap((r, i) => Object.entries(r).map(([k, v]) => [f(i, k), v])));
const date = async (page, name, text) => { await page.focus(`#jobPostingApplication_${name.replaceAll('.', '_')}`); await page.keyboard.type(text); };
const REF = ['firstName', 'middleName', 'lastName', 'positionTitle', 'relationship', 'email', 'businessPhone', 'mobilePhone'].map((k) => `reference.0.${k}`);
export default [
  {
    name: 'Dayforce — work history and education, second records added by hand', url, page: historyPage,
    async steps(tab, { check }) {
      await check({ expect: { ...all(JOBS.slice(0, 1), w), ...all(SCHOOLS.slice(0, 1), e) } }, 'first records');
      await tab.page.click('[test-id="add-workhistory-record"]'); await tab.page.click('[test-id="add-educationhistory-record"]');
      await new Promise((r) => setTimeout(r, 1500)); await tab.settle();
    },
    expect: { ...all(JOBS, w), ...all(SCHOOLS, e) },
    blank: [w(0, 'effectiveEnd'), w(0, 'supervisor'), w(0, 'salary'), w(0, 'reasonForLeaving'), w(0, 'department'), w(1, 'isCurrent'), w(1, 'supervisor'), w(1, 'salary'), w(1, 'reasonForLeaving'), e(0, 'minorName'), e(0, 'notCompleted'), e(1, 'minorName'), e(1, 'notCompleted')],
    async human(page) {
      const jobs = [['Senior Data Analyst', 'Northwind Analytics', '03012021', '', 'Austin', 'Built dashboards and forecasting models.'], ['Data Analyst', 'Contoso Retail', '06012018', '02012021', 'Dallas', 'Owned weekly sales reporting.']];
      const schools = [['Master of Science', 'Statistics', '08012016', '05012018', 'University of Texas at Austin', '3.8'], ['Bachelor of Science', 'Mathematics', '08012012', '05012016', 'Texas State University', '3.6']];
      await page.click('[test-id="add-workhistory-record"]'); await page.click('[test-id="add-educationhistory-record"]');
      for (const [i, [title, company, from, to, city, duties]] of jobs.entries()) {
        await type(page, w(i, 'title'), title); await type(page, w(i, 'companyName'), company); await date(page, w(i, 'effectiveStart'), from);
        if (to) await date(page, w(i, 'effectiveEnd'), to); else await page.click('#jobPostingApplication_workHistory_0_isCurrent');
        await choose(page, w(i, 'countryCode'), 'United States of America', 'United'); await choose(page, w(i, 'stateCode'), 'Texas'); await type(page, w(i, 'city'), city); await type(page, w(i, 'description'), duties);
      }
      for (const [i, [degree, major, from, to, school, gpa]] of schools.entries()) {
        await type(page, e(i, 'degreeName'), degree); await type(page, e(i, 'majorName'), major); await date(page, e(i, 'effectiveStart'), from); await date(page, e(i, 'effectiveEnd'), to); await type(page, e(i, 'schoolName'), school); await type(page, e(i, 'gpa'), gpa);
      }
    },
  },
  {
    name: 'Dayforce — references (another person\'s details)', url, page: referencePage,
    expect: { 'personalInfo.firstName': 'Jordan', 'personalInfo.lastName': 'Testwell' }, blank: REF,
    async human(page) { await type(page, 'personalInfo.firstName', 'Jordan'); await type(page, 'personalInfo.lastName', 'Testwell'); },
  },
];
