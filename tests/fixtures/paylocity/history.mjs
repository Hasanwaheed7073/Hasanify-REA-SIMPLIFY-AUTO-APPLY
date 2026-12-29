/**
 * Paylocity, step 1 continued: work history and education, first as the page opens (one
 * empty block each), then after the applicant pressed "Add Work History" and "Add
 * Education". The blocks also ask for the EMPLOYER's phone and address and, further down,
 * for the pay and the supervisor: none of that is the applicant's own.
 * This applicant lives in another town than the ones he worked and studied in.
 * Markup from two live forms; pay, supervisor, degree and certification fields (not used
 * by those companies) from the site's public script.
 */
import { appPage } from '../../harness/pages.mjs';
import { PCTY, url, type, pick, choose } from './_pcty.mjs';

const page = () => appPage(`${PCTY}
const HOME = [{ address1: '48 Quarry Ln', city: 'Round Rock', county: 'Williamson', state: 'TX', zip: '78664' }];
function Work({ i }) {
  const data = useStore(), k = (n) => 'workHistory.' + n + '.' + i, here = !!data[k('currentlyWorkingHere')], contact = data[k('mayWeContactSupervisor')] === 'Yes';
  return <div className="col-xs-12 work-history-group no-horizontal-padding"><Heading>Work History {i + 1}</Heading>
    <Half><Text id={k('companyName')} label="Company Name" required /><Text id={k('position')} label="Position" required /></Half>
    <Half><Text id={k('companyUrl')} label="Company Website" /><Text id={k('companyPhone')} label="Company Phone Number" /></Half>
    <Full><Text id={k('responsibilities')} label="Responsibilities" required area /></Full>
    <div className="col-xs-12 section-wrapper section-top-border"><Address base={'public-candidate-work-history-address-' + i} known={HOME} /></div>
    <div className="col-xs-12 section-wrapper section-top-border"><div className="col-md-3 col-sm-6 col-xs-12"><Month id={'txt-workHistory-startDate-' + i} name={k('startDate')} label="Start Date" required /></div><div className="col-md-3 col-sm-6 col-xs-12"><Month id={'txt-workHistory-endDate-' + i} name={k('endDate')} label="End Date" required disabled={here} /></div>
      <div className="col-md-6 col-sm-12 col-xs-12"><Text id={k('reasonForLeaving')} label="Reason for Leaving" disabled={here} /></div>
      <Full><input className="config-app-checkbox" id={k('currentlyWorkingHere')} type="checkbox" style={{ marginBottom: 26 }} onChange={(e) => set(k('currentlyWorkingHere'), e.target.checked || null)} /><label htmlFor={k('currentlyWorkingHere')}> Currently Working Here</label></Full>
      <div className="col-xs-12 no-horizontal-padding"><Half><Text id={k('startingSalary')} label="Starting Salary" /></Half><Half><Text id={k('endingSalary')} label="Ending Salary" /></Half></div></div>
    <div className="col-xs-12 section-wrapper section-top-border"><Half><YesNo id={k('mayWeContactSupervisor')} label="May We Contact for Reference?" /></Half>
      {contact && <span><Half><Text id={k('supervisorEmail')} label="Supervisor Email Address" /></Half><Half><Text id={k('supervisorName')} label="Supervisor Name" /></Half><Half><Text id={k('supervisorPhone')} label="Supervisor Phone Number" /></Half><Half><Text id={k('supervisorPosition')} label="Supervisor Position" /></Half></span>}</div></div>;
}
function School({ i }) {
  const data = useStore(), k = (n) => 'educationHistory.' + n + '.' + i, done = data[k('didYouGraduate')] === 'Yes';
  return <div className="col-xs-12 education-history-group no-horizontal-padding"><Heading>Education History {i + 1}</Heading>
    <Half><Text id={k('name')} label="School Name" required /><Text id={k('areaOfStudy')} label="Area of Study" required /></Half>
    <Half><List id={k('type')} label="School Type" options={['Unspecified', 'High School', 'Community College', 'Vocational College', 'College / University', 'Graduate School', 'Specialized', 'Other']} /><Text id={k('gpa')} label="GPA" /></Half>
    <div className="col-xs-12 no-horizontal-padding"><Half><YesNo id={k('didYouGraduate')} label="Did you Graduate?" required /></Half>
      <Half>{done && <><List id={k('degreeId')} label="Degree Obtained" options={['High School Diploma', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate']} /><Month id={'txt-educationHistory-graduationDate-' + i} name={k('graduationDate')} label="Graduation Date" /></>}</Half></div>
    <div className="col-xs-12 section-wrapper section-top-border"><div className="col-sm-3 col-xs-12"><List id={k('country')} label="Country" options={['CANADA', 'MEXICO', 'UNITED STATES']} initial="UNITED STATES" /></div><div className="col-sm-3 col-xs-12"><Text id={k('city')} label="City" /></div><div className="col-sm-3 col-xs-12"><List id={k('state')} label="State" options={['Alabama', 'California', 'Kansas', 'New York', 'Texas', 'Utah']} /></div></div></div>;
}
const Add = ({ id, onClick, children }) => <div className="col-xs-12 no-horizontal-padding" style={{ marginBottom: 20 }}><div className="col-xs-12"><button className="button form-button full-width branding-button-color" data-automation-id={id} onClick={(e) => { e.preventDefault(); onClick(); }}><i className="icon-add"></i> {children}</button></div></div>;
function App() {
  const [jobs, setJobs] = useState(1), [schools, setSchools] = useState(1), up = (n) => n + 1;
  return <div className="container application citrus"><div id="pcty-wr-container">
    <div className="col-xs-12 section-wrapper" id="pcty-wr-apply-workhistory"><Heading>Work History</Heading>{[...Array(jobs).keys()].map((i) => <Work key={i} i={i} />)}<Add id="btnAddWorkHistory" onClick={() => setJobs(up)}>Add Work History</Add></div>
    <div className="col-xs-12 section-wrapper no-horizontal-padding" id="pcty-wr-apply-education"><Heading>Education History</Heading><Full><Tags id="educationHistory.certificationsAndAwards" label="Certifications & Awards Earned" placeholder="Type an award and press enter" /></Full>{[...Array(schools).keys()].map((i) => <School key={i} i={i} />)}<Add id="btnAddEducationHistory" onClick={() => setSchools(up)}>Add Education</Add></div>
    <Next onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }} /></div></div>;
}
mount(<App />);`, { title: 'Acme Risk Managers - Data Analyst Application' });

const w = (k, i) => `workHistory.${k}.${i}`, s = (k, i) => `educationHistory.${k}.${i}`, a = (k, i) => `public-candidate-work-history-address-${i}-${k}`;
const or = (...ok) => (v) => !v || ok.includes(v);
const block = (i, job, school) => ({
  expect: {
    [w('companyName', i)]: job.company, [w('position', i)]: job.title, [w('responsibilities', i)]: job.text, [w('startDate', i)]: job.start, ...(job.end ? { [w('endDate', i)]: job.end } : { [w('currentlyWorkingHere', i)]: 'true' }),
    [a('country', i)]: 'United States', [a('city', i)]: or(job.city), [a('us-state', i)]: or('TX'),
    [s('name', i)]: school.name, [s('areaOfStudy', i)]: school.area, [s('type', i)]: school.type, [s('gpa', i)]: school.gpa, [s('didYouGraduate', i)]: 'Yes', [s('degreeId', i)]: school.degree, [s('graduationDate', i)]: school.done,
    [s('country', i)]: 'UNITED STATES', [s('city', i)]: or(school.city), [s('state', i)]: or('Texas'),
  },
  blank: [...['companyUrl', 'companyPhone', 'reasonForLeaving', 'startingSalary', 'endingSalary', 'mayWeContactSupervisor'].map((k) => w(k, i)), ...['address-1', 'address-2', 'county', 'zip'].map((k) => a(k, i)), ...(job.end ? [w('currentlyWorkingHere', i)] : [w('endDate', i)])],
});
const first = block(0, { company: 'Northwind Analytics', title: 'Senior Data Analyst', text: /dashboards and forecasting/, start: '03/2021', city: 'Austin' }, { name: 'University of Texas at Austin', area: 'Statistics', type: /University|Graduate School/, gpa: '3.8', degree: "Master's Degree", done: '05/2018', city: 'Austin' });
const second = block(1, { company: 'Contoso Retail', title: 'Data Analyst', text: /weekly sales reporting/, start: '06/2018', end: '02/2021', city: 'Dallas' }, { name: 'Texas State University', area: 'Mathematics', type: /University/, gpa: '3.6', degree: "Bachelor's Degree", done: '05/2016', city: 'San Marcos' });
first.expect['educationHistory.certificationsAndAwards'] = ['AWS Certified Data Analytics'];
const add = (page, what) => page.click(`[data-automation-id="btnAdd${what}"]`);

export default {
  name: 'Paylocity — work history and education, two entries each', url, page,
  profile: { personal: { address: { line1: '48 Quarry Ln', line2: '', city: 'Round Rock', state: 'Texas', postalCode: '78664' } } },
  async steps(tab, { check }) {
    await tab.settle({ quiet: 5500 }); await check(first, 'as opened');
    await add(tab.page, 'WorkHistory'); await tab.settle({ quiet: 2500 }); await add(tab.page, 'EducationHistory'); await tab.settle({ quiet: 5500 });
  },
  ...second,
  async human(page) {
    await page.click('[id="educationHistory.certificationsAndAwards"]'); await page.keyboard.type('AWS Certified Data Analytics'); await page.keyboard.press('Enter');
    for (const [i, job, school] of [[0, ['Northwind Analytics', 'Senior Data Analyst', 'Built dashboards and forecasting models.', '03/2021', null], ['University of Texas at Austin', 'Statistics', 'Graduate School', '3.8', "Master's Degree", '05/2018']], [1, ['Contoso Retail', 'Data Analyst', 'Owned weekly sales reporting.', '06/2018', '02/2021'], ['Texas State University', 'Mathematics', 'College / University', '3.6', "Bachelor's Degree", '05/2016']]]) {
      if (i) { await add(page, 'WorkHistory'); await add(page, 'EducationHistory'); await page.waitForSelector(`[id="${s('name', 1)}"]`); }
      await type(page, w('companyName', i), job[0]); await type(page, w('position', i), job[1]); await type(page, w('responsibilities', i), job[2]); await choose(page, a('us-state', i), 'TX');
      await type(page, `txt-workHistory-startDate-${i}`, job[3]); if (job[4]) await type(page, `txt-workHistory-endDate-${i}`, job[4]); else await page.click(`label[for="${w('currentlyWorkingHere', i)}"]`);
      await type(page, s('name', i), school[0]); await type(page, s('areaOfStudy', i), school[1]); await pick(page, s('type', i), school[2]); await type(page, s('gpa', i), school[3]);
      await pick(page, s('didYouGraduate', i), 'Yes'); await pick(page, s('degreeId', i), school[4]); await type(page, `txt-educationHistory-graduationDate-${i}`, school[5]); await pick(page, s('state', i), 'Texas');
    }
  },
};
