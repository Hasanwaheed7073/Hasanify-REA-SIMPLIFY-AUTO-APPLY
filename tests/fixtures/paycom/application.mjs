/**
 * Paycom applicant portal, later steps: address and referral, one employment entry, one
 * education entry. These steps come after an account is made, so they are rebuilt from
 * the portal's public script (ids, control types, defaults and behaviour are its own;
 * the English wording of the labels is a guess from its translation keys).
 */
import { appPage } from '../../harness/pages.mjs';
import { UILIB, url, type, choose, tick, date } from './_uilib.mjs';

const personal = () => appPage(`${UILIB}
const P = 'personal-information-';
function App() {
  const data = useStore(), listed = ['USA', 'CAN'].includes(data[P + 'country-field']);
  return <main><h1 className="uiLibTypography">Personal Information</h1><Form><Late id={P + 'previous-last-name-field'} label="Previous Last Name" /><Bold>Address</Bold>
    <LazySelect id={P + 'country-field'} label="Country" options={COUNTRIES} />{listed ? <LazySelect id={P + 'state-field'} label="State" options={USA_STATES} /> : <Late id={P + 'state-field'} label="State" />}
    <Late id={P + 'street-address-field'} label="Street Address" max={100} /><Late id={P + 'street-address-2-field'} label="Street Address 2" max={100} /><Late id={P + 'city-field'} label="City" max={40} /><Late id={P + 'county-field'} label="County" /><Late id={P + 'zipcode-field'} label="Zip Code" max={10} />
    <Bold>Additional Information</Bold><LazySelect id="documents-referral-source-field" label="Referral Source" options={[['1', 'Company Website'], ['2', 'Employee Referral'], ['3', 'Indeed'], ['4', 'LinkedIn'], ['5', 'Other']]} />
    <Late id="documents-referral-linked-in-profile-url-field" label="LinkedIn Profile URL" max={250} /><DateBoxes id="date-available-field" label="What date are you available?" /></Form>
    <button type="button"><span>Next</span></button></main>;
}
mount(<App />);`, { title: 'Application | Acme Risk Managers' });

const history = () => appPage(`${UILIB}
const E = 'employment-', S = 'education-';
function Address({ base }) {
  const data = useStore(), listed = ['USA', 'CAN'].includes(data[base + 'country-field']);
  return <><LazySelect id={base + 'country-field'} label="Country" options={COUNTRIES} />{listed ? <LazySelect id={base + 'state-field'} label="State" options={USA_STATES} /> : <Late id={base + 'state-field'} label="State" />}<Late id={base + 'city-field'} label="City" /></>;
}
function App() {
  const data = useStore(), here = data[E + 'current-employer-field'] === 'Yes';
  return <main><section><h2 className="uiLibTypography">Employment History</h2><Form>
      <Late id={E + 'employer-name-field'} label="Employer Name" /><Late id={E + 'job-title-field'} label="Job Title" /><YesNo id={E + 'current-employer-field'} question="Is this your current employer?" preset="No" />
      <DateBoxes id={E + 'start-date-field'} label="Date Started" />{!here && <DateBoxes id={E + 'end-date-field'} label="Date Ended" />}<Editor id={E + 'job-duties-field'} label="Job Duties" />
      <Late id={E + 'job-pay-rate-field'} label="Pay Rate" placeholder="0.00" /><LazySelect id={E + 'pay-period-field'} label="Pay Period" options={[['H', 'Hourly'], ['W', 'Weekly'], ['Y', 'Annually']]} />
      <Bold>Employer Details</Bold><Address base={E} /><Late id={E + 'street-address-field'} label="Street Address" /><Late id={E + 'zipcode-field'} label="Zip Code" />
      <Phone id={E + 'employer-phone-number-field'} label="Employer Phone Number" /><YesNo id={E + 'can-contact-field'} question="Can we call this number?" preset="No" /><Late id={E + 'supervisor-name-field'} label="Supervisor Name" />{!here && <Late id={E + 'reason-for-leaving-field'} label="Reason for Leaving" max={250} />}</Form></section>
    <section><h2 className="uiLibTypography">Education</h2><Form>
      <LazySelect id={S + 'institution-type-field'} label="Institution Type" options={[['1', 'High School'], ['2', 'College/University'], ['3', 'Trade School']]} /><Late id={S + 'institution-name-field'} label="Institution Name" />
      <LazySelect id={S + 'degree-field'} label="Degree" options={[['1', 'Associate'], ['2', "Bachelor's"], ['3', "Master's"], ['4', 'Doctorate']]} /><Late id={S + 'major-field'} label="Major" /><Late id={S + 'minor-field'} label="Minor" /><Late id={S + 'gpa-field'} label="Cumulative GPA" placeholder="0.00" />
      <YesNo id={S + 'currently-enrolled-field'} question="Currently enrolled?" preset="No" /><YesNo id={S + 'graduated-field'} aria="Graduated" question="Did you graduate?" preset="No" />
      <DateBoxes id={S + 'start-date-field'} label="Date Started" /><DateBoxes id={S + 'end-date-field'} label="Date Ended" /><Address base={S} /></Form></section>
    <button type="button"><span>Next</span></button></main>;
}
mount(<App />);`, { title: 'Application | Acme Risk Managers' });

const p = (k) => `personal-information-${k}-field`, w = (k) => `employment-${k}-field`, s = (k) => `education-${k}-field`;
export default [
  {
    name: 'Paycom — address, referral and start date', url, page: personal,
    expect: { [p('country')]: 'USA', [p('state')]: 'TX', [p('street-address')]: '1200 Barton Springs Rd', [p('street-address-2')]: 'Apt 4B', [p('city')]: 'Austin', [p('zipcode')]: '78704', 'documents-referral-source-field': '4', 'documents-referral-linked-in-profile-url-field': 'https://www.linkedin.com/in/jordan-testwell-example', 'date-available-field': '2027-03-15' },
    blank: [p('previous-last-name'), p('county')],
    async human(page) {
      await choose(page, p('country'), 'United States of America'); await choose(page, p('state'), 'Texas');
      for (const [k, v] of [['street-address', '1200 Barton Springs Rd'], ['street-address-2', 'Apt 4B'], ['city', 'Austin'], ['zipcode', '78704']]) await type(page, p(k), v);
      await choose(page, 'documents-referral-source-field', 'LinkedIn'); await type(page, 'documents-referral-linked-in-profile-url-field', 'https://www.linkedin.com/in/jordan-testwell-example'); await date(page, 'date-available-field', '03152027');
    },
  },
  {
    name: 'Paycom — one job and one school', url, page: history,
    expect: {
      [w('employer-name')]: 'Northwind Analytics', [w('job-title')]: 'Senior Data Analyst', [w('current-employer')]: 'Yes', [w('start-date')]: /^2021-03/, [w('job-duties')]: /dashboards and forecasting/, [w('city')]: /^Austin/, [w('state')]: 'TX',
      [s('institution-name')]: 'University of Texas at Austin', [s('degree')]: '3', [s('major')]: 'Statistics', [s('gpa')]: '3.8', [s('graduated')]: 'Yes', [s('start-date')]: /^2016-08/, [s('end-date')]: /^2018-05/, [s('institution-type')]: '2',
      // Pre-ticked by the site: right as they are, only "current employer" and "graduated" need changing.
      [s('currently-enrolled')]: 'No', [w('can-contact')]: 'No',
    },
    blank: [w('end-date'), w('job-pay-rate'), w('street-address'), w('zipcode'), w('employer-phone-number'), w('supervisor-name'), w('reason-for-leaving'), s('minor')],
    async human(page) {
      await type(page, w('employer-name'), 'Northwind Analytics'); await type(page, w('job-title'), 'Senior Data Analyst'); await tick(page, w('current-employer'), 'Yes'); await date(page, w('start-date'), '03012021');
      await page.click(`#${w('job-duties')} iframe`); await page.keyboard.type('Built dashboards and forecasting models.');
      await choose(page, w('country'), 'United States of America'); await choose(page, w('state'), 'Texas'); await type(page, w('city'), 'Austin');
      await choose(page, s('institution-type'), 'College/University'); await type(page, s('institution-name'), 'University of Texas at Austin'); await choose(page, s('degree'), "Master's"); await type(page, s('major'), 'Statistics'); await type(page, s('gpa'), '3.8');
      await tick(page, s('graduated'), 'Yes'); await date(page, s('start-date'), '08012016'); await date(page, s('end-date'), '05012018');
    },
  },
];
