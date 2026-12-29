/**
 * UKG Ready, start of an application: the job, "Apply", "Type it in myself", then name, e-mail and a picture code. This is
 * the part that was seen on a real page. Nothing in the address, the tab title or on the page names the employer; the
 * person writes the picture code, so that box stays empty. On the second page nobody presses the extension's button.
 */
import { app, press, type, url, wait, JOB, TITLE } from './_ukg.mjs';

const SOURCE = `
const Job = ({ go }) => <div className="c-career-search-container"><div className="c-career-search-header-image"></div><div className="c-career-search-details-view"><div className="c-career-search-details-view__title"><div className="c-career-search-details-view__title-heading"><span className="c-career-search-details-view__title-heading-text">${TITLE}</span></div>
  <div className="c-career-search-details-view__title-buttons-view"><button type="button" className="c-button m-rounded m-primary" title=""><span className="c-button__label">Show All Jobs</span></button><button type="button" className="c-button m-rounded m-primary" title="Apply" aria-label="Apply" onClick={go}><span className="c-button__label">Apply</span></button></div></div>
  <div className="c-one-column-layout"><ul><li className="c-one-column-layout__list-item"><span className="c-one-column-layout__label m-fixed">Location</span><span className="c-one-column-layout__value">Austin, TX, 78704, United States</span></li></ul></div><div className="c-career-search-details-view__details-heading">Description</div><p>You turn numbers from our stores into decisions.</p></div></div>;
const Way = ({ go }) => <Frame title="Apply for Job" job="${TITLE}" buttons={null}><div className="c-full-apply-resume-view"><div className="c-full-apply-resume-view__start-text">Hello, let’s start your application</div><div className="c-full-apply-resume-view__start-sub-text">What’s the best way to get your info?</div>
  <div className="c-full-apply-resume-view__button-container"><div className="c-direct-file-upload"><input accept="application/pdf,application/msword,text/plain,text/rtf" className="c-direct-file-upload__input-file" type="file" style={{ display: 'none' }} onChange={(e) => say('resume', e.target.files[0]?.name ?? '')} /><button type="button" className="c-button m-rounded m-primary m-full-width" title=""><span className="c-button__label">Use my resume</span></button></div>
  <button type="button" className="c-button m-rounded" title="" aria-label="Type it in myself" onClick={go}><span className="c-button__label">Type it in myself</span></button></div><div className="c-full-apply-resume-view__start-sub-text">Applied here before?</div><button className="c-inline-button">Log in</button></div></Frame>;
function Myself({ back }) {
  const [v, set] = useState({ first_name: '', last_name: '', email: '', captcha: '' }), [tried, setTried] = useState(false);
  const on = (k) => (x) => set((s) => ({ ...s, [k]: x })), missing = (k) => (tried && !v[k] ? 'This field is required.' : '');
  useEffect(() => { Object.assign(window.__site, v); });
  const buttons = <><Button label="Back" onClick={back} /><Button label="Continue" onClick={() => setTried(true)} /></>;
  return <Frame title="Apply for Job" job="${TITLE}" buttons={buttons}><div className="c-type-it-myself-container"><form noValidate className="react-form pristine" onSubmit={(e) => e.preventDefault()}>
    <div className="l-cols m-form m-cols-1 m-bottom-align"><ul><li><div className="legacy-f-do-not-use"><div className="c-sub-header legacy-f-do-not-use">Your Name</div></div></li><li><div className="legacy-f-do-not-use"><span className="m-same-size c-form-grid-item-combo"><Text label="First" name="first_name" required value={v.first_name} onChange={on('first_name')} error={missing('first_name')} /><Text label="Last" name="last_name" required value={v.last_name} onChange={on('last_name')} error={missing('last_name')} /></span></div></li></ul></div>
    <div className="l-cols m-form m-cols-1 m-bottom-align"><ul><li><div className="legacy-f-do-not-use"><div className="c-sub-header legacy-f-do-not-use">Email</div></div></li><li><div className="legacy-f-do-not-use"><Text label="Personal Email" name="email" type="email" required value={v.email} onChange={on('email')} error={missing('email')} /></div></li></ul></div>
    <div className="l-cols m-form m-cols-1 m-bottom-align"><ul><li><div className="c-captcha"><h3 className="c-captcha__heading">Quick security check</h3><div className="c-captcha__helper-text">Complete this check to continue to your application.</div><div className="c-captcha__label">Captcha</div><div className="c-captcha__challenge"><canvas width="160" height="50"></canvas><button aria-label="Play audio for captcha image" type="button" className="c-icon-button"><i aria-hidden="true">s</i></button><button aria-label="Generate a new captcha image" type="button" className="c-icon-button"><i aria-hidden="true">r</i></button></div>
      <Text label="Enter Captcha" name="captcha" max={6} required value={v.captcha} onChange={on('captcha')} error={missing('captcha')} /></div></li></ul></div></form></div></Frame>;
}
const App = () => { const [at, go] = useState(0); return [<Job go={() => go(1)} />, <Way go={() => go(2)} />, <Myself back={() => go(1)} />][at]; };
`;
export const page = () => app(SOURCE);
export const open = async (page) => { await page.waitForSelector('button[title="Apply"]'); await page.click('button[title="Apply"]'); await wait(80); await press(page, 'Type it in myself'); await page.waitForSelector('[name="first_name"]'); };

const start = {
  name: 'UKG Ready — name, e-mail and a picture code', url, page, before: (tab) => open(tab.page),
  expect: { first_name: 'Jordan', last_name: 'Testwell', email: 'jordan.testwell@example.com' }, blank: ['captcha'],
  async human(page) { await open(page); await type(page, 'First', 'Jordan'); await type(page, 'Last', 'Testwell'); await type(page, 'Personal Email', 'jordan.testwell@example.com'); },
};
/** What the extension puts into the applicant's list of applications: read while the form is open. */
const known = {
  name: 'UKG Ready — job and employer for the list of applications', url, page, before: (tab) => open(tab.page),
  expect: { title: TITLE, company: (v) => !/saashr|kronos|ukg|career search/i.test(v), link: (v) => String(v).includes(`ShowJob=${JOB}`) },
  async steps(tab) {
    const { info } = await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId);
    await tab.page.evaluate((i) => Object.assign(window.__site, { title: i.title ?? '', company: i.company ?? '', link: i.url ?? '' }), info);
  },
  human: (page) => page.evaluate((title, link) => Object.assign(window.__site, { title, company: '', link }), TITLE, url),
};
export default [start, { ...start, name: "UKG Ready — fills by itself on the board's own address", auto: true }, known];
