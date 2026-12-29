import { appPage } from '../../harness/pages.mjs';
import { BREEZY, STYLE, UPLOAD_ROUTE, clickLink, typeModel } from './_breezy.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/** Personal details, salary, work history, education and cover letter on one page. */
const app = `${BREEZY}
function Apply() {
  const [a, set] = useApplication();
  return <form name="form" noValidate className="ng-pristine ng-invalid" onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
    <div ng-show="formSections.current == 'application' || formSections.onlyOneSection">
      <Resume required set={set} />
      <div className="section"><div className="section-header"><h2 className="polygot">Personal Details</h2></div>
        <Heading text="Full Name" required /><Box model="candidate.name" name="cName" placeholder="Full Name" required value={a.name ?? ''} set={(v) => set('name', v)} /><Err>A full name is required</Err><Line />
        <Heading text="Email Address" required /><Box model="candidate.email_address" name="cEmail" type="email" extra="email-address polygot" placeholder="Email Address" required value={a.email ?? ''} set={(v) => set('email', v)} /><Err>An email is required</Err><Line />
        <Heading text="Phone Number" required /><Box model="candidate.phone_number" name="cPhoneNumber" extra="phone-number polygot" placeholder="Phone Number" required value={a.phone ?? ''} set={(v) => set('phone', v)} /><Err>A phone number is required</Err><Sms a={a} set={set} /><Line />
        <Heading text="Address" required /><Box model="candidate.address" name="cAddress" id="fullAddress" extra="address polygot" placeholder="Address" required value={a.address ?? ''} set={(v) => set('address', v)} /><Err>Address is required</Err><Line />
        <Salary a={a} set={set} required />
      </div>
      <div className="section"><div className="section"><div className="section-header"><h2 className="polygot">Experience</h2></div>
        <input id="work_required" type="hidden" value="required" />
        <Entries title="Work History" add="Add Position" required items={a.jobs} set={(v) => set('jobs', v)} ng="candidatePosition" fields={JOB} />
        <input id="education_required" type="hidden" value="required" />
        <Entries title="Education" add="Add Education" required items={a.schools} set={(v) => set('schools', v)} ng="candidateSchool" fields={SCHOOL} />
        <div className="section-header"><h3><T>Experience Summary</T></h3></div><Box model="candidate.summary" name="cSummary" extra="description" placeholder="" long value={a.summary ?? ''} set={(v) => set('summary', v)} /><Err>Experience Summary is required</Err><Line />
        <div className="section-header"><h3><T>Cover Letter</T></h3></div><Box model="candidate.cover_letter" name="cCoverLetter" extra="description" placeholder="" long value={a.cover ?? ''} set={(v) => set('cover', v)} /><Err>A cover letter is required</Err><Line />
      </div></div>
      <Trap a={a} set={set} />
    </div>
    <div className="apply-container"><ul className="navigation-buttons"><li className="apply-button"><button className="button green large bzyButtonColor" type="button" onClick={() => { window.__submitted = 1; }}><T>Submit Application</T></button></li></ul></div>
  </form>;
}
mount(Apply);
`;

const PERSON = {
  resume: 'Jordan_Testwell_Resume.pdf', name: /^Jordan( Lee)? Testwell$/, email: 'jordan.testwell@example.com', phone: /512.?555.?0143/,
  // One box for the whole address: the street alone does not say where Jordan lives.
  address: /1200 Barton Springs Rd.*Austin.*78704/, salary: '110000', period: 'yearly',
};
const orBlank = (want) => (v) => !v || v === want;
/** Work history and education are required here: one entry each is the minimum, more must be right. */
const HISTORY = {
  'job1.company_name': 'Northwind Analytics', 'job1.title': 'Senior Data Analyst', 'job1.date_start': '2021-03-01', 'job1.date_end': '',
  'job2.company_name': orBlank('Contoso Retail'), 'job2.title': orBlank('Data Analyst'), 'job2.date_start': orBlank('2018-06-01'), 'job2.date_end': orBlank('2021-02-01'),
  'school1.school_name': 'University of Texas at Austin', 'school1.field_of_study': 'Statistics', 'school1.date_start': '2016-08-01', 'school1.date_end': '2018-05-01',
  'school2.school_name': orBlank('Texas State University'), 'school2.field_of_study': orBlank('Mathematics'), 'school2.date_start': orBlank('2012-08-01'), 'school2.date_end': orBlank('2016-05-01'),
};
/** A job's description must never end up under a school. */
const noJobText = (v) => !/dashboards|sales reporting/i.test(v ?? '');

async function human(page) {
  await pickResume(page, '#main-attachment');
  for (const [m, t] of [['candidate.name', 'Jordan Testwell'], ['candidate.email_address', 'jordan.testwell@example.com'], ['candidate.phone_number', '512-555-0143'], ['candidate.address', '1200 Barton Springs Rd, Apt 4B, Austin, TX 78704'], ['candidate.salary.salary', '110000'], ['candidate.cover_letter', 'Dear Hiring Team']]) await typeModel(page, m, t);
  if (!(await page.$('[ng-model="candidatePosition.title"]'))) { await clickLink(page, 'Add Position'); await clickLink(page, 'Add Education'); }
  for (const [k, t] of [['company_name', 'Northwind Analytics'], ['title', 'Senior Data Analyst'], ['date_start', '2021-03-01']]) await typeModel(page, `candidatePosition.${k}`, t);
  for (const [k, t] of [['school_name', 'University of Texas at Austin'], ['field_of_study', 'Statistics'], ['date_start', '2016-08-01'], ['date_end', '2018-05-01']]) await typeModel(page, `candidateSchool.${k}`, t);
  await page.waitForFunction(() => window.__answers().resume);
}

const base = {
  url: 'https://acme.breezy.hr/p/0a1b2c3d4e5f-senior-data-analyst/apply',
  page: () => appPage(app, { title: 'Senior Data Analyst', head: STYLE }),
  routes: UPLOAD_ROUTE,
  expect: { ...PERSON, ...HISTORY, cover: /./, 'school1.summary': noJobText, 'school2.summary': noJobText },
  blank: ['hp', 'sms', 'summary'],
  human,
};

/** Real clicks on the page's own links, before Autofill is pressed. */
const opened = (n) => ({
  before: async (tab) => { for (const t of ['Add Position', 'Add Education']) for (let i = 0; i < n; i++) await clickLink(tab.page, t); },
  human: async (page) => { for (const t of ['Add Position', 'Add Education']) for (let i = 0; i < n; i++) await clickLink(page, t); await human(page); },
});

export default [
  { ...base, name: 'Breezy — application with required work history and education' },
  { ...base, ...opened(1), name: 'Breezy — one position and one school already opened by the applicant' },
  { ...base, ...opened(2), name: 'Breezy — two positions and two schools already opened by the applicant' },
];
