/**
 * Oracle Recruiting Cloud, experience step. Only ONE record is open at a time: "Add Experience"
 * opens an empty form, "Save" folds it into a tile (plain text, no inputs) and removes the
 * form, and the next "Add Experience" opens a new empty form with new control ids. So when the
 * second job is entered, the first one is on the page only as words. Same for education.
 */
import { appPage } from '../../harness/pages.mjs';
import { CX, url, write, choose, mark } from './_cx.mjs';

const page = () => appPage(`${CX}
function Items({ list, title, add, Form, words }) {
  const data = useStore(), [saved, setSaved] = useState([]), [open, setOpen] = useState(false), draft = list + '.open.';
  const save = () => {
    const n = saved.length, now = Object.entries(store.data).filter(([k]) => k.startsWith(draft)), rec = Object.fromEntries(now.map(([k, v]) => [k.slice(draft.length), v]));
    put(Object.fromEntries(now.flatMap(([k, v]) => [[list + '.' + n + '.' + k.slice(draft.length), v], [k, undefined]]))); setSaved([...saved, rec]); setOpen(false);
  };
  const drop = () => { put(Object.fromEntries(Object.keys(store.data).filter((k) => k.startsWith(draft)).map((k) => [k, undefined]))); setOpen(false); };
  return <Block title={title}><div className="profile-item-container"><div className="standard-apply-flow-profile-item">
    {saved.length > 0 && <ul className="profile-item-list" role="group">{saved.map((r, i) => <li key={i} className="apply-flow-profile-item-tile" id={list + '-' + i}><div className="apply-flow-profile-item-tile__summary" data-profile-item-tile="true" role="group" tabIndex="0" aria-label={words(r)[0]}><div className="apply-flow-profile-item-tile__summary-content"><div className="apply-flow-profile-item-tile__summary-title"><span>{words(r)[0]}</span></div><div className="apply-flow-profile-item-tile__summary-subtitle text-color-secondary">{words(r)[1]}</div></div></div><button type="button" className="edit-item-icon" aria-label={'Edit ' + words(r)[0]}></button><button type="button" className="delete-icon" aria-label={'Delete ' + words(r)[0]}></button></li>)}</ul>}
    {!open && <div className="profile-add-item"><button type="button" className="button apply-flow-profile-item-tile__new-tile" onClick={() => setOpen(true)}><span className="button__label">{add}</span></button></div>}
    {open && <div className="profile-item-content"><div className="profile-item-content--header" role="heading" aria-level="3">{add}</div><div className="profile-item-content--form"><form-builder><Form base={draft} /></form-builder></div><div className="profile-item-footer"><div className="app-dialog__buttons-bar"><button type="button" className="button cancel-btn" onClick={drop}>Cancel</button><button type="button" className="button save-btn" data-qa="profileItemInlineSaveButton" onClick={save}>Save</button></div></div></div>}
  </div></div></Block>;
}
const Job = ({ base: b }) => <><Text name="employerName" k={b + 'employerName'} label="Employer Name" required /><Text name="jobTitle" k={b + 'jobTitle'} label="Job Title" required /><MonthYear name="startDate" k={b + 'startDate'} label="Start Date" required /><MonthYear name="endDate" k={b + 'endDate'} label="End Date" />
  <Tick name="currentJobFlag" k={b + 'currentJobFlag'} label="Current Job" /><Text name="responsibilities" k={b + 'responsibilities'} label="Responsibilities" area /></>;
const School = ({ base: b }) => <><Select name="degreeId" k={b + 'degreeId'} label="Degree" required options={["Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate', 'High School Diploma']} /><Text name="educationalEstablishment" k={b + 'educationalEstablishment'} label="School" required /><Text name="major" k={b + 'major'} label="Major" /><MonthYear name="startDate" k={b + 'startDate'} label="Start Date" /><MonthYear name="endDate" k={b + 'endDate'} label="End Date" /><Text name="gpa" k={b + 'gpa'} label="GPA" /></>;
mount(<Page><Items list="work" title="Work Experience" add="Add Experience" Form={Job} words={(r) => [r.jobTitle ?? 'Unnamed Experience', [r.employerName, r.startDate, r.endDate].filter(Boolean).join(' ')]} />
  <Items list="school" title="Education History" add="Add Education" Form={School} words={(r) => [r.degreeId ?? 'Unnamed Education', [r.educationalEstablishment, r.endDate].filter(Boolean).join(' ')]} /></Page>);`, { title: 'Senior Data Analyst - Apply | Acme Careers' });

const W = (i, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`work.${i}.${k}`, v])), S = (i, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`school.${i}.${k}`, v]));
const press = async (page, words) => (await page.waitForSelector(`::-p-xpath(//button[normalize-space(.)=${JSON.stringify(words)}])`, { visible: true })).click();
const add = (list) => (list === 'work' ? 'Add Experience' : 'Add Education');
export default {
  name: 'Oracle — experience and education, one record at a time', url: url('section/3'), page,
  expect: {
    ...W(0, { employerName: 'Northwind Analytics', jobTitle: 'Senior Data Analyst', startDate: '2021-03', currentJobFlag: 'Y', responsibilities: /dashboards and forecasting/ }),
    ...W(1, { employerName: 'Contoso Retail', jobTitle: 'Data Analyst', startDate: '2018-06', endDate: '2021-02', responsibilities: /weekly sales reporting/ }),
    ...S(0, { degreeId: "Master's Degree", educationalEstablishment: 'University of Texas at Austin', major: 'Statistics', startDate: '2016-08', endDate: '2018-05', gpa: '3.8' }),
    ...S(1, { degreeId: "Bachelor's Degree", educationalEstablishment: 'Texas State University', major: 'Mathematics', startDate: '2012-08', endDate: '2016-05', gpa: '3.6' }),
  },
  blank: ['work.0.endDate', 'work.1.currentJobFlag'],
  /** The user opens each form, waits for the extension, and saves. */
  async steps(tab) {
    for (const list of ['work', 'work', 'school', 'school']) { await press(tab.page, add(list)); await tab.settle({ quiet: 5500 }); await press(tab.page, 'Save'); }
  },
  async human(page) {
    const date = async (words, m, y) => { await choose(page, words, m); await choose(page, words, y, y, 2); };
    for (const [org, title, from, to, text] of [['Northwind Analytics', 'Senior Data Analyst', ['March', '2021'], null, 'Built dashboards and forecasting models for the retail team.'], ['Contoso Retail', 'Data Analyst', ['June', '2018'], ['February', '2021'], 'Owned weekly sales reporting and A/B test analysis.']]) {
      await press(page, add('work')); await write(page, 'Employer Name', org); await write(page, 'Job Title', title); await date('Start Date', ...from);
      if (to) await date('End Date', ...to); else await page.click('label.apply-flow-input-checkbox');
      await write(page, 'Responsibilities', text); await press(page, 'Save');
    }
    for (const [degree, school, major, from, to, gpa] of [["Master's Degree", 'University of Texas at Austin', 'Statistics', ['August', '2016'], ['May', '2018'], '3.8'], ["Bachelor's Degree", 'Texas State University', 'Mathematics', ['August', '2012'], ['May', '2016'], '3.6']]) {
      await press(page, add('school')); await choose(page, 'Degree', degree.slice(0, 5), degree); await write(page, 'School', school); await write(page, 'Major', major); await date('Start Date', ...from); await date('End Date', ...to); await write(page, 'GPA', gpa); await press(page, 'Save');
    }
  },
};
