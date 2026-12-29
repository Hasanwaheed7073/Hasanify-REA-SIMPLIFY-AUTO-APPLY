/**
 * Paylocity, step 1 "Candidate Information" (recruiting.paylocity.com), after two live
 * forms. Texting needs the applicant's consent. The two pages differ in what companies
 * can configure (one salary box, or a type list with a minimum and a maximum) and in
 * whether the site's address lookup knows the applicant's street. If it does, picking the
 * suggestion completes the address, county included; if not, the county is simply unknown.
 */
import { appPage } from '../../harness/pages.mjs';
import { PCTY, url, type, pick, choose, tick, suggest } from './_pcty.mjs';

const page = (range) => () => appPage(`${PCTY}
function App() {
  return <div className="container application citrus"><div id="pcty-wr-container"><div>Step 1 of 6</div><div className="col-xs-12 section-wrapper" id="pcty-wr-apply-info"><Heading>Information</Heading>
    <Half><Text id="info.firstName" label="First Name" required /><Text id="info.lastName" label="Last Name" required /><Text id="info.middleName" label="Middle Name" /><Text id="info.preferredName" label="Preferred First Name" /></Half>
    <Half><Text id="info.email" label="Email Address" required /><Text id="info.cellPhone" label="Mobile Number" /><Text id="info.phone" label="Home Phone Number" /><YesNo id="info.smsOptedIn" label="We may use SMS during the hiring process. Do you give us permission to text you?" required /></Half>
    <div className="col-xs-12 section-top-border"><Address base="public-site-address"${range ? ' known={[]}' : ''} /></div>
    <Half><DateBox id="info.dateAvailableToStart" label="Available to Start" /></Half>
    <Half>${range
      ? '<Text id="info.linkedIn" label="LinkedIn Profile URL" /><List id="info.desiredSalaryType" label="Desired Salary Type" options={[\'Hourly\', \'Yearly\']} /><div className="form-group"><label>Salary Range</label></div><Text id="info.minimumDesiredSalary" label="Minimum" /><Text id="info.maximumDesiredSalary" label="Maximum" />'
      : '<Text id="info.desiredSalaryDescription" label="Desired Salary" />'}
      <Full><Source options={['Online Job Board', 'Company Website', 'Friend or Family Member', 'Current Employee', ${range ? "'LinkedIn', " : ''}'Other']} /></Full><Full><Text id="info.referredBy" label="Referred by" /></Full></Half>
    <Full><Tags id="info.skills" label="Skills" /></Full><Half><YesNo id="info.haveYouWorkedWithUsBefore" label="Have you worked with us before?" /></Half></div>
    <Next onClick={() => { window.__submitted = (window.__submitted || 0) + 1; }} /></div></div>;
}
mount(<App />);`, { title: 'Acme Risk Managers - Data Analyst Application' });

const A = 'public-site-address';
const common = {
  'info.firstName': 'Jordan', 'info.lastName': 'Testwell', 'info.middleName': 'Lee', 'info.preferredName': 'Jo', 'info.email': 'jordan.testwell@example.com', 'info.cellPhone': /555.?0143/,
  [`${A}-country`]: 'United States', [`${A}-address-1`]: /^1200 Barton Springs/, [`${A}-address-2`]: 'Apt 4B', [`${A}-city`]: 'Austin', [`${A}-us-state`]: 'TX', [`${A}-zip`]: '78704',
  'info.dateAvailableToStart': '03/15/2027',
  // Each skill is one tag.
  'info.skills': ['SQL', 'Python', 'Tableau', 'dbt'],
  'info.haveYouWorkedWithUsBefore': (v) => !v || v === 'No',
};
const blank = ['info.smsOptedIn', 'info.referredBy'];
/** The site rewrites the address after the fill, and the extension re-checks its answers after 1.5, 4 and 9 seconds: look at the end of all that. */
const steps = (tab) => tab.settle({ quiet: 5500 });
async function byHand(page, known) {
  for (const [k, v] of [['firstName', 'Jordan'], ['lastName', 'Testwell'], ['middleName', 'Lee'], ['preferredName', 'Jo'], ['email', 'jordan.testwell@example.com'], ['cellPhone', '5125550143']]) await type(page, `info.${k}`, v);
  if (known) await suggest(page, A, '1200 Barton Springs Rd');
  else { await type(page, `${A}-address-1`, '1200 Barton Springs Rd'); await type(page, `${A}-city`, 'Austin'); await choose(page, `${A}-us-state`, 'TX'); await type(page, `${A}-zip`, '78704'); }
  await type(page, `${A}-address-2`, 'Apt 4B');
  // The first click turns the text box into a date box; the second one lands on its month part.
  const day = await page.$('[id="info.dateAvailableToStart"]'); await day.click(); await day.click({ offset: { x: 12, y: 10 } }); await page.keyboard.type('03152027'); await page.keyboard.press('Tab');
  await page.click('[id="info.skills"]'); for (const s of ['SQL', 'Python', 'Tableau', 'dbt']) { await page.keyboard.type(s); await page.keyboard.press('Enter'); }
  await pick(page, 'info.haveYouWorkedWithUsBefore', 'No');
}

export default [
  {
    name: 'Paylocity — candidate information, address known to the lookup', url, page: page(false),
    expect: { ...common, 'info.desiredSalaryDescription': /110,?000/, 'info.howDidYouHearAboutUs': (v) => !v || v === 'Online Job Board', [`${A}-county`]: (v) => !v || v === 'Travis' }, blank, steps,
    async human(p) { await byHand(p, true); await type(p, 'info.desiredSalaryDescription', '110000'); await tick(p, 'info.howDidYouHearAboutUs', 'Online Job Board'); },
  },
  {
    name: 'Paylocity — candidate information, address unknown to the lookup, salary range', url, page: page(true),
    expect: { ...common, 'info.linkedIn': 'https://www.linkedin.com/in/jordan-testwell-example', 'info.desiredSalaryType': 'Yearly', 'info.minimumDesiredSalary': /110,?000/, 'info.maximumDesiredSalary': (v) => !v || /110,?000/.test(v), 'info.howDidYouHearAboutUs': 'LinkedIn' }, blank: [...blank, `${A}-county`], steps,
    async human(p) { await byHand(p, false); await type(p, 'info.linkedIn', 'https://www.linkedin.com/in/jordan-testwell-example'); await pick(p, 'info.desiredSalaryType', 'Yearly'); await type(p, 'info.minimumDesiredSalary', '110000'); await tick(p, 'info.howDidYouHearAboutUs', 'LinkedIn'); },
  },
];
