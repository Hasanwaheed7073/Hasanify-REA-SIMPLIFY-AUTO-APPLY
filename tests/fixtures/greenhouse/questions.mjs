/**
 * Company questions as they are worded on real boards (shortened), shown with the
 * board's own controls. Every page is one application form:
 *   1. free-text questions that merely CONTAIN a word from the profile
 *   2. known facts asked for another country, another unit or another scope
 *   3. questions the profile answers, asked in a slightly different way
 *   4. the same, where the ANSWERS are worded differently
 *   5. an earlier question about some other employer / role
 */
import { BASICS, basics, board, choose, maybe, services, write } from './_board.mjs';

const YES_NO = ['Yes', 'No'];
const numbered = (list, from, more) => list.map((q, i) => ({ id: from + i, ...more, ...q }));
const answered = (list) => Object.fromEntries(list.filter((q) => q.want !== undefined).map((q) => [q.key, q.want]));
const empty = (list) => list.filter((q) => q.want === undefined).map((q) => q.key);
/** By hand: type or pick what `by` says (default: the expected answer). */
const byHand = (list) => async (page) => {
  await basics(page);
  for (const q of list) {
    const v = q.by ?? (Array.isArray(q.want) ? q.want[0] : q.want);
    if (typeof v !== 'string') continue;
    if (q.options) await choose(page, q.type === 'multi' ? `${q.id}[]` : String(q.id), v, q.options.length > 6 ? v.slice(0, 6) : '');
    else await write(page, String(q.id), v);
  }
};
const test = (say, fn) => Object.assign((v) => fn(String(v ?? '')), { toString: () => say });

const mentions = numbered([
  { key: 'pay', label: 'What is your expected total base pay compensation for your next role?', type: 'text', want: '110000' },
  { key: 'referrer', label: "If an employee referred you, please state the employee's name.", type: 'text' },
  { key: 'referred_by', label: 'If you were referred for this role, please share the name of the person that referred you', type: 'text' },
  { key: 'if_unauthorized', label: 'If you are not authorized to work at the stated location, what sponsorship would you require?', type: 'text' },
  { key: 'certify', label: 'I certify that my answers are true and authorize the Employer to verify them. Type your initials to agree.', type: 'text', required: true },
  { key: 'pronounce', label: 'How do you pronounce your name?', type: 'text' },
  { key: 'gpa_school', label: 'What was your GPA at your undergraduate school?', type: 'text', want: '3.6' },
  { key: 'gpa', label: 'What is your undergraduate GPA?', type: 'text', want: '3.6' },
  { key: 'countries', label: 'In which countries do you have the unrestricted right to work?', type: 'text', required: true, want: test('United States', (v) => /United States|^USA?$/.test(v)), by: 'United States' },
  { key: 'open_source', label: 'Please share links of any open source projects you have contributed to', type: 'textarea', want: maybe('https://github.com/jordan-testwell-example') },
  { key: 'workflow', label: 'Give one example of a workflow you built: which tools did you use and what changed?', type: 'textarea', required: true },
  { key: 'motivation', label: 'Please summarise your motivation for Acme and this role.', type: 'textarea', required: true },
  { key: 'challenges', label: 'Describe a tool you built. What challenges did you face, and how did you address them?', type: 'textarea', required: true },
  { key: 'licensed', label: 'Where are you licensed?', type: 'text', required: true },
  { key: 'exams', label: 'Are you a fully qualified lawyer who has passed both State Examinations?', type: 'text', required: true },
  { key: 'plans', label: 'If not, tell us more about your location or relocation plans', type: 'textarea' },
  { key: 'old_email', label: '(Required if you worked here before) What was your Acme work email?', type: 'text' },
  { key: 'city_state', label: 'If located in the US, in what city and state do you reside?', type: 'text', required: true, want: test('Austin, Texas', (v) => /^Austin, (Texas|TX)/.test(v)), by: 'Austin, Texas' },
], 45000001);

const scope = numbered([
  { key: 'spain', label: 'Do you now or in the future require sponsorship for employment visa status in Spain?', required: true, options: YES_NO },
  { key: 'ireland', label: 'Are you legally authorised to work in Ireland where this job is located?', required: true, options: YES_NO },
  { key: 'china', label: 'Are you legally authorized to work in China?', required: true, options: YES_NO },
  { key: 'needs_auth', label: 'Do you require work authorization?', required: true, options: ['Yes', 'No', 'Unknown'], want: 'No' },
  { key: 'moving', label: 'Do you plan to move out of the state or country in which you currently reside within the next 12 months?', required: true, options: ['I have no plans to move at this time', 'Australia', 'California', 'Canada', 'New York', 'Texas', 'United Kingdom'], want: maybe('I have no plans to move at this time') },
  { key: 'work_country', label: 'In which country do you currently work?', required: true, options: ['Canada', 'United States of America - Alabama', 'United States of America - California', 'United States of America - Texas', 'United States Minor Outlying Islands', 'Uruguay'], want: 'United States of America - Texas' },
  { key: 'monthly', label: 'What is your expected monthly salary?', type: 'text', required: true, want: test('about 9,167 a month, or nothing', (v) => !v || (Number(v.replace(/[^\d.]/g, '')) > 9000 && Number(v.replace(/[^\d.]/g, '')) < 9400)) },
  { key: 'years_payable', label: 'How many years of professional experience do you have in accounts payable?', type: 'text', required: true },
  { key: 'years_saas', label: 'How many years of experience do you have working at a software company?', type: 'text' },
  { key: 'member_years', label: 'How many years have you been active on our platform?', required: true, options: ['Less than 6 months', '6 months - 1 year', '1-2 years', '3-5 years', '5+ years', 'Not applicable'] },
  { key: 'full_address', label: 'What is your current full address?', type: 'text', required: true, want: test('street, city, state and postal code', (v) => /1200 Barton Springs.*Austin.*(Texas|TX).*78704/.test(v)), by: '1200 Barton Springs Rd, Apt 4B, Austin, Texas 78704' },
  { key: 'relies', label: 'I understand that Acme relies on my answers about work authorization and sponsorship.', required: true, options: ['I acknowledge and agree', 'I do not agree'] },
], 45100001, { type: 'select' });

const wording = numbered([
  { key: 'auth_us', label: 'Are you legally authorized to work in the United States for our Company?', required: true, options: YES_NO, want: 'Yes' },
  { key: 'auth_position', label: 'Are you legally authorized to work in the country where this position is located?', required: true, options: YES_NO, want: 'Yes' },
  { key: 'eligible', label: 'Are you eligible to work in the country you have applied to?', required: true, options: YES_NO, want: 'Yes' },
  { key: 'sponsor_employer', label: 'Will you now or at any point in the future require employer visa sponsorship (e.g. H-1B, TN, O-1)?', required: true, options: YES_NO, want: 'No' },
  { key: 'sponsor_position', label: 'Do you now or in the future require visa sponsorship to continue working in the country where this position is located?', required: true, options: YES_NO, want: 'No' },
  { key: 'sponsor_location', label: 'Do you now, or will you in the future, require sponsorship to legally work in the location associated with this job posting?', required: true, options: YES_NO, want: 'No' },
  { key: 'in_us', label: 'Are you currently located in the US?', required: true, options: YES_NO, want: 'Yes' },
  { key: 'in_berlin', label: 'Do you live in or around Berlin?', required: true, options: YES_NO, want: 'No' },
  { key: 'local', label: 'Are you based in or willing to relocate to Los Angeles or New York for this position?', required: true, options: YES_NO, want: 'No' },
  { key: 'live_in', label: 'Where do you currently live?', required: true, options: ['Canada', 'Germany', 'India', 'Ireland', 'Mexico', 'United Kingdom', 'United States', 'Uruguay'], want: 'United States' },
  { key: 'sanctioned', label: 'Are you a citizen or resident of Cuba, Iran, North Korea, Syria or the Crimea region?', required: true, options: YES_NO, want: 'No' },
  { key: 'first_learned', label: 'How did you first learn about Acme as an employer?', required: true, options: ['Company website', 'Employee', 'LinkedIn', 'News article', 'Other'], want: 'LinkedIn' },
  { key: 'first_heard', label: 'How did you first hear about this role?', required: true, options: ['Careers site', 'Newsletter', 'LinkedIn', 'On campus', 'Other'], want: 'LinkedIn' },
  { key: 'first_hear', label: 'How did you first hear about Acme?', required: true, options: ['Careers site', 'Newsletter', 'LinkedIn', 'On campus', 'Other'], want: 'LinkedIn' },
  { key: 'earliest', label: 'When is the earliest you would want to start working with us?', type: 'text', want: test('March 2027', (v) => /2027/.test(v) && /3|mar/i.test(v)), by: '2027-03-15' },
], 46000001, { type: 'select' });

const answers = numbered([
  { key: 'auth_sentence', label: 'Are you legally authorized to work in the United States?', required: true, options: ['I am authorized to work in the United States for any employer', 'I am authorized to work in the United States for my present employer only', 'I require sponsorship to work in the United States', 'Unknown'], want: 'I am authorized to work in the United States for any employer' },
  { key: 'education_level', label: 'Which of the following best describes your highest level of completed education?', required: true, options: ['High school', "Bachelor's degree", "Master's degree", 'Doctorate', 'None of the above'], want: "Master's degree" },
  { key: 'gpa_under', label: 'GPA (Undergraduate)', required: true, options: ['Not applicable', '4.0 out of 4.0', '3.9 out of 4.0', '3.8 out of 4.0', '3.7 out of 4.0', '3.6 out of 4.0', '3.5 out of 4.0', 'Below 3.5'], want: '3.6 out of 4.0' },
  { key: 'gpa_grad', label: 'GPA (Graduate)', required: true, options: ['Not applicable', '4.0 out of 4.0', '3.9 out of 4.0', '3.8 out of 4.0', '3.7 out of 4.0', '3.6 out of 4.0', '3.5 out of 4.0', 'Below 3.5'], want: '3.8 out of 4.0' },
  { key: 'clearance', label: 'What is your current security clearance level?', options: ['Secret', 'Top Secret', 'I have never held a clearance'], want: 'I have never held a clearance' },
  { key: 'citizenship', label: 'What is your country of citizenship? If you hold several, choose the one obtained last.', options: ['Canada', 'India', 'Mexico', 'Spain', 'United Kingdom', 'United States of America (USA)', 'Uruguay', 'Vietnam'], want: 'United States of America (USA)' },
  { key: 'nationality', label: 'Please indicate your nationality:', type: 'multi', required: true, options: ['American', 'Australian', 'British', 'Canadian', 'Indian', 'Irish', 'Mexican', 'Spanish'], want: ['American'] },
  { key: 'fluent', label: 'In which languages are you business fluent?', type: 'multi', required: true, options: ['Cantonese', 'Czech', 'English', 'French', 'German', 'Greek', 'Hindi', 'Spanish'], want: test('English (Spanish is fine too)', (v) => /^English(,Spanish)?$/.test(v)), by: 'English' },
], 46100001, { type: 'select' });

const employers = numbered([
  { key: 'agency', label: 'If you worked for Acme through another firm, please give the name of that employer and the dates.', type: 'textarea' },
  { key: 'employer', label: 'What is the name of your current or most recent employer?', type: 'text', required: true, want: 'Northwind Analytics' },
  { key: 'other_role', label: 'If you would also consider another role at Acme, please specify.', type: 'text' },
  { key: 'job_title', label: 'What is your current or most recent job title?', type: 'text', required: true, want: 'Senior Data Analyst' },
], 47000001);

export default [
  ['questions that only mention a profile word', mentions], ['another country, unit or scope', scope],
  ['known answers, question worded differently', wording], ['known answers, options worded differently', answers],
  ['an earlier question about another employer', employers],
].map(([name, list], i) => ({
  name: `Greenhouse — ${name}`, url: `https://job-boards.greenhouse.io/acme/jobs/555010900${i + 1}`,
  page: board({ resume: false, questions: list }), routes: services(),
  expect: { ...BASICS, ...answered(list) }, blank: empty(list), human: byHand(list),
}));
