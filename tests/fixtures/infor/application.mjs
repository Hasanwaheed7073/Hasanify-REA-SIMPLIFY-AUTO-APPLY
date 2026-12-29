/**
 * Infor CloudSuite, the form behind "Apply": contact details, questions, self-identification, all in one page of the site.
 * Country, state and source are lists of codes: their rows come from the server when the list opens, 25 at a time ("Refine search"
 * stands below when there are more), so "Texas" and "United States" are only there after typing. The state depends on the country.
 *  #0 filled and sent on with "Next": the site must have every answer, and the drawn lists must say the same.
 *  #1 a short step; the applicant changes a text, a date and two lists: nothing may come back, neither alone nor when filling again.
 *  #2 the applicant is a man: "Male" is also a part of "Female", which stands above it.
 * The applicant works at the same time: together.mjs.
 * What was seen and what is from memory: see _infor.mjs.
 */
import { choose, COMPANY, date, list, section, site, text, tick, type, url, wait } from './_infor.mjs';

const STATES = { 'United States of America': ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'], Canada: ['Alberta', 'British Columbia', 'Ontario', 'Quebec'] };
export const codes = {
  Country: ['Argentina', 'Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'Chile', 'China', 'Colombia', 'Denmark', 'Egypt', 'Finland', 'France', 'Germany', 'Greece', 'India', 'Ireland', 'Israel', 'Italy', 'Japan', 'Kenya', 'Mexico', 'Netherlands', 'New Zealand', 'Nigeria', 'Norway', 'Pakistan', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Singapore', 'South Africa', 'Spain', 'Sweden', 'Switzerland', 'Turkey', 'United Kingdom', 'United States Minor Outlying Islands', 'United States of America', 'Vietnam'],
  State: (country) => STATES[country] ?? [],
  Source: ['Career Fair', 'Employee Referral', 'Facebook', 'Glassdoor', 'Indeed', 'LinkedIn', 'Newspaper', 'Our Website', 'Radio', 'Walk-In', 'Other'],
};
const P = 'Candidate.', A = `${P}PostalAddress.`, YES = ['Yes', 'No'];
export const COUNTRY = list(`${A}Country`, 'Country', [], 1, { code: 'Country' });
const SOURCE = 'How did you hear about this position?';
export const GENDER = list('Gender', 'Gender', ['Female', 'Male', 'I do not wish to answer']), RACE = list('Ethnicity', 'Race/Ethnicity', ['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander', 'Two or More Races', 'White', 'I do not wish to answer']);
const DATE = date('DateAvailable', 'Date Available', 1), PAY = text('DesiredPay', 'Desired Annual Salary');
const body = section('Contact Information',
  text(`${P}Name.GivenName`, 'First Name', 1), text(`${P}Name.FamilyName`, 'Last Name', 1), text(`${P}Name.PreferredGivenName`, 'Preferred First Name'), text(`${P}EmailAddress`, 'Email Address', 1), text(`${P}MobilePhone.SubscriberNumber`, 'Mobile Phone', 1),
  COUNTRY, text(`${A}DeliveryAddress.AddressLine1`, 'Address 1', 1), text(`${A}DeliveryAddress.AddressLine2`, 'Address 2'), text(`${A}Municipality`, 'City', 1), list(`${A}StateProvince`, 'State/Province', [], 1, { code: 'State', after: `${A}Country` }), text(`${A}PostalCode`, 'Postal Code', 1))
  + section('Application', DATE, list('HowHeard', SOURCE, [], 1, { code: 'Source' }), PAY,
    list('AuthorizedToWork', 'Are you legally authorized to work in the United States?', YES, 1), list('RequiresSponsorship', 'Will you now or in the future require sponsorship for employment visa status?', YES, 1), list('Relatives', `Are any of your relatives employed by ${COMPANY}?`, YES))
  + section('Voluntary Self-Identification', GENDER, RACE,
    list('Veteran', 'Protected Veteran Status', ['I do not wish to answer', 'I am a protected veteran', 'I am not a protected veteran']), tick('Certify', 'I certify that the information in this application is true and complete.'));
/** A step with four questions, its lists have fixed rows. */
const short = section('Application', DATE, list('HowHeard', SOURCE, codes.Source, 1), PAY) + section('Voluntary Self-Identification', GENDER, RACE);

const words = { [`${P}Name.GivenName`]: 'Jordan', [`${P}Name.FamilyName`]: 'Testwell', [`${P}Name.PreferredGivenName`]: 'Jo', [`${P}EmailAddress`]: 'jordan.testwell@example.com', [`${A}DeliveryAddress.AddressLine1`]: '1200 Barton Springs Rd', [`${A}DeliveryAddress.AddressLine2`]: 'Apt 4B', [`${A}Municipality`]: 'Austin', [`${A}PostalCode`]: '78704' };
const lists = { [`${A}Country`]: 'United States of America', [`${A}StateProvince`]: 'Texas', HowHeard: 'LinkedIn', AuthorizedToWork: 'Yes', RequiresSponsorship: 'No', Gender: 'Female', Ethnicity: 'Asian', Veteran: 'I am not a protected veteran' };
const expect = { ...words, ...lists, [`${P}MobilePhone.SubscriberNumber`]: /^\(?512\)?[ -]?555[ -]?0143$/, DateAvailable: '3/15/2027', DesiredPay: /^\$?110,?000$/ };
const page = () => site({ body, codes });
export const same = async (tab, problems, when) => { const [says, knows] = await tab.page.evaluate(() => [window.__shown(), window.__answers()]); for (const k of Object.keys(says)) if (says[k] !== knows[k]) problems.push(`[${when}] ${k}: the list says "${says[k]}", the site has "${knows[k]}"`); };

async function byHand(p) {
  for (const [k, v] of Object.entries(words)) await type(p, k, v);
  await type(p, `${P}MobilePhone.SubscriberNumber`, '5125550143'); await type(p, 'DateAvailable', '3/15/2027'); await type(p, 'DesiredPay', '110000');
  for (const [k, v] of Object.entries(lists)) if (await choose(p, k, v)) throw new Error(`${k} had to be opened twice`);
}
/** A later start, more money, another source, another box of the survey. */
const changed = { DateAvailable: '5/3/2027', DesiredPay: '125000', HowHeard: 'Glassdoor', Ethnicity: 'Two or More Races' };
async function change(p) { await type(p, 'DateAvailable', '5/3/2027'); await type(p, 'DesiredPay', '125000'); await choose(p, 'HowHeard', 'Glassdoor'); await choose(p, 'Ethnicity', 'Two or More Races'); }
const onward = async (p) => { await p.click('.btn-next'); return p.evaluate(() => (window.__done ? '' : window.__refused.join(', '))); };
const base = { url, page, settings: { preSubmitCheck: false }, blank: ['Relatives'] };

export default [
  { ...base, name: 'Infor CloudSuite — application form', expect: { ...expect, Certify: false },
    async steps(tab, { problems }) { await tab.settle({ quiet: 1500 }); await same(tab, problems, 'filled'); const said = await onward(tab.page); if (said) problems.push(`the site refused the step, still missing: ${said}`); },
    async human(p) { await byHand(p); const said = await onward(p); if (said) throw new Error(said); } },
  { ...base, page: () => site({ body: short }), blank: [], name: 'Infor CloudSuite — short step, changed by the applicant', expect: { ...changed, Gender: 'Female' },
    async steps(tab, { check, problems }) { await check({ expect: { HowHeard: 'LinkedIn', DateAvailable: '3/15/2027', Gender: 'Female', Ethnicity: 'Asian' } }, 'filled'); await change(tab.page); await check({ expect: changed }, 'just changed'); await wait(3000); await check({ expect: changed }, 'a moment later'); await tab.fill(); await tab.settle({ quiet: 1500 }); await same(tab, problems, 'filled again'); },
    async human(p) { await choose(p, 'Gender', 'Female'); await change(p); } },
  { ...base, name: 'Infor CloudSuite — application form, a man', profile: { diversity: { gender: 'Male' } }, expect: { Gender: 'Male', Veteran: lists.Veteran, AuthorizedToWork: 'Yes' }, async human(p) { for (const k of ['AuthorizedToWork', 'Veteran']) await choose(p, k, lists[k]); await choose(p, 'Gender', 'Male'); } },
];
