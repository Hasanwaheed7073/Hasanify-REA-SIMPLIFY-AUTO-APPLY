/**
 * The small rules under every answer: how people write numbers, phones, pay,
 * degrees and grades, and which choice of a list says the same thing.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import '../harness/ask.mjs'; // loads the engine's modules

const { HasanifyOptions: O, HasanifyQuestions: Q } = globalThis;

/** One test per row: [input, expected]. */
const table = (name, rows, run) => test(name, async (t) => {
  for (const [input, expected] of rows) await t.test(`${[input].flat().join(' · ').slice(0, 110) || '(nothing)'} → ${expected ?? 'nothing'}`, () => assert.deepEqual(run(input), expected));
});
const pick = (answer, list) => { const hit = O.choose(list.map((text) => ({ text, value: '' })), answer); return hit ? list[hit.picks[0]] : null; };

table('money and other large numbers', [
  ['$100k – $120,000', '100000 - 120000'], ['80-90k', '80000 - 90000'.replace(/ /g, '')], ['80k to 90k', '80000 to 90000'], ['between 80 and 95k', 'between 80000 and 95000'], ['120.000 €', '120000'], ['1.250.000', '1250000'],
  ['₹40,00,000', '4000000'], ['35 lakh', '3500000'], ['35-40 LPA', '3500000-4000000'], ['1.2 crore', '12000000'], ["CHF 120'000", "chf 120000"], ['55 000 €', '55000'], ['1.2m', '1200000'], ['3,8', '3.8'], ['six months', '6 months'],
  ['5 to 7 years', '5 to 7 years'], ['2020', '2020'],
], O.digits);

// What a list shows before anybody chose something. It is no answer, and no choice either.
table('nothing is chosen yet', [
  ...['Select…', '-- Please select --', 'Select an option', 'Choose one', '- None Selected -', '-None-', '', '--', 'Yes / No', 'Yes or no', 'Nothing selected', 'Not answered yet', 'Not selected', 'Click to choose', 'Tap to select an answer',
    'Bitte wählen', 'Bitte auswählen', 'Anrede wählen...', 'Bitte wählen Sie eine Option', '(Kein Wert)', 'Keine Auswahl', 'Nichts ausgewählt', 'Choisissez une option', 'Elija una opción', 'Selecione', 'Kies een optie', 'Seleziona'].map((t) => [t, true]),
  ...['Yes', 'No', 'None', 'Nothing', 'Keine Angabe', 'Not specified', 'Not selected for service', 'No answer', 'Prefer not to say', 'Ich möchte nicht wählen', 'Kiel', 'Yes, no sponsorship needed'].map((t) => [t, false]),
], (text) => O.isPlaceholder({ text }));

// ── Phones ──────────────────────────────────────────────────────────────────
// [the number as people write it, the country code of the profile] → what is dialled after the code, and the code
table('phone numbers as people write them', [
  [['5125550143', '+1'], ['1', '5125550143']], [['(512) 555-0143', '+1'], ['1', '5125550143']], [['1-512-555-0143', '+1'], ['1', '5125550143']], [['+1 512 555 0143', '+1'], ['1', '5125550143']], [['+1 512 555 0143', ''], ['1', '5125550143']],
  [['512.555.0143 ext. 12', '+1'], ['1', '5125550143']], [['512-555-0143 x12', '1'], ['1', '5125550143']], [['512-555-0143x12', '1'], ['1', '5125550143']], [['512-555-0143 Ext: 12', '1'], ['1', '5125550143']],
  [['07700 900123', '+44'], ['44', '7700900123']], [['+44 7700 900123', '+44'], ['44', '7700900123']], [['+44 (0)7700 900123', '+44'], ['44', '7700900123']], [['0044 7700 900123', '+44'], ['44', '7700900123']], [['447700900123', '+44'], ['44', '7700900123']],
  [['0151 23456789', '+49'], ['49', '15123456789']], [['+49 (0) 151 23456789', '+49'], ['49', '15123456789']], [['4915123456789', '+49'], ['49', '15123456789']],
  [['03001234567', '+92'], ['92', '3001234567']], [['0812-3456-7890', '+62'], ['62', '81234567890']], [['919876543210', '+91'], ['91', '9876543210']], [['09876543210', '+91'], ['91', '9876543210']], [['+91 98765 43210', '91'], ['91', '9876543210']],
  [['06 12 34 56 78', '+33'], ['33', '612345678']], [['0 532 123 45 67', '+90'], ['90', '5321234567']], [['8 (916) 123-45-67', '+7'], ['7', '9161234567']], [['+7 916 123-45-67', '+7'], ['7', '9161234567']], [['06 30 123 4567', '+36'], ['36', '301234567']],
  [['4791234567', '+47'], ['47', '91234567']], [['4712 3456', '+47'], ['47', '47123456']], [['11 98765-4321', '+55'], ['55', '11987654321']], [['55 98765-4321', '+55'], ['55', '55987654321']], [['5511987654321', '+55'], ['55', '11987654321']],
  // Italy keeps its zero
  [['06 1234 5678', '+39'], ['39', '0612345678']], [['+39 347 123 4567', '+39'], ['39', '3471234567']], [['3912345678', '+39'], ['39', '3912345678']],
  // The number itself says which country
  [['+44 7700 900123', '+1'], ['44', '7700900123']], [['+92 300 1234567', '+1'], ['92', '3001234567']], [['+353 85 012 3456', '+44'], ['353', '850123456']],
  [['', '+1'], ['1', '']], [['5550143', ''], ['', '5550143']],
], ([phone, phoneCountryCode]) => { const { code, digits } = Q.phoneOf({ phone, phoneCountryCode }); return [code, digits]; });

const caller = (phone, more = {}) => ({ personal: { firstName: 'Kim', lastName: 'Lee', phone, phoneCountryCode: '+1', address: { country: 'United States' }, ...more } });
const planned = (profile, field) => { const { status, answer } = Q.plan({ kind: 'text', ...field }, { profile, company: '', job: {}, now: new Date(2026, 11, 1), index: () => 0 }); return status === 'answer' ? answer.text : status; };
table('the extension of a phone number goes into its own box, and only there', [
  [['512.555.0143 ext. 12', 'Phone Extension'], '12'], [['(512) 555-0143 x7', 'Ext.'], '7'], [['(512) 555-0143x7', 'Ext.'], '7'], [['512-555-0143 ext12', 'Extension'], '12'], [['030 901820 Durchwahl 5', 'Extension'], '5'], [['512 555 0143 # 401', 'Phone extension (optional)'], '401'],
  [['(512) 555-0143', 'Phone Extension'], 'no-value'], [['512.555.0143 ext. 12', 'Name extension (Jr., Sr.)'], 'unknown'],
], ([phone, label]) => planned(caller(phone), { label }));

// ── Pay, grades ─────────────────────────────────────────────────────────────
table('a salary in the applicant’s own words', [
  ['110000', [110000, null]], ['$110,000', [110000, null]], ['80-90k', [80000, null]], ['$45/hour', [45, 'hour']], ['$45/hr', [45, 'hour']], ['45 an hour', [45, 'hour']], ['5,000 USD monthly', [5000, 'month']], ['3200 €/Monat', [3200, 'month']], ['55k p.a.', [55000, 'year']],
  ['40 LPA', [4000000, 'year']], ['$600 a day', [600, 'day']], ['Negotiable', [null, null]], ['', [null, null]], ['62.000', [62000, null]], ['60 000 PLN per year', [60000, 'year']],
  ['85 000', [85000, null]], ['1 250 000', [1250000, null]], ['85 000 - 95 000', [85000, null]], ['2 500 per month', [2500, 'month']], ['$45 100% remote', [45, null]],
], (x) => { const { amount, period } = Q.payOf(x); return [amount, period]; });

table('a grade and its scale', [
  ['3.8', [3.8, 4]], ['3.6/4.0', [3.6, 4]], ['3.9 / 4', [3.9, 4]], ['3,8', [3.8, 4]], ['3.8 GPA', [3.8, 4]], ['8.4', [8.4, null]], ['8.4/10', [8.4, 10]], ['8.4 CGPA', [8.4, null]], ['4.5 out of 5', [4.5, 5]], ['1,3', [1.3, null]], ['1.3', [1.3, null]], ['85%', [null, null]], ['2:1', [null, null]], ['First class', [null, null]],
], (x) => { const g = Q.gradeOf(x); return [g?.n ?? null, g?.scale ?? null]; });

// ── Jobs and schools ────────────────────────────────────────────────────────
const JOB = (title, startDate = '', endDate = '', more = {}) => ({ title, company: title && `${title} Inc`, location: '', startDate, endDate, current: false, ...more });
table('the newest job comes first, and a card that was left empty is no job', [
  [[JOB('A', '2018-01', '2020-01'), JOB('B', '2020-02', '', { current: true })], ['B', 'A']],
  [[JOB(''), JOB('A', '2018-01', '2020-01'), JOB(''), JOB('B', '2020-02', '', { current: true })], ['B', 'A']],
  [[JOB('', '', '', { location: 'Austin' }), JOB('A')], ['A']], [[JOB('', '2026-01', '', { current: true }), JOB('A', '2018-01')], ['A']], [[JOB('', '', '', { company: ' ' })], []], [[], []],
], (list) => Q.newestFirst(list).map((e) => e.title));
test('a school is one with its name or its degree alone', () => assert.deepEqual(Q.newestFirst([{ school: '', degree: '' }, { school: 'Lakeside College', degree: '' }, { school: '', degree: "Bachelor's" }]).map((e) => e.school || e.degree), ['Lakeside College', "Bachelor's"]));

// ── Degrees ─────────────────────────────────────────────────────────────────
table('how high is a degree', [
  ['Bachelor of Science', 3], ["Bachelor's", 3], ['B.Sc.', 3], ['BSc (Hons)', 3], ['B.Tech', 3], ['B.E. (Mechanical)', 3], ['BE', 3], ['LLB', 3], ['MBBS', 3], ['BSN', 3], ['BFA', 3], ['B.Arch', 3], ['Undergraduate', 3], ['Undergraduate degree', 3], ['4-year degree', 3], ['College degree', 3], ['Some graduate school', 3],
  ['Master of Science', 4], ["Master's", 4], ['Masters', 4], ['Master', 4], ['Master in Data Science', 4], ['M.S.', 4], ['MSc', 4], ['MBA', 4], ['MFA', 4], ['MPH', 4], ['MSW', 4], ['LL.M.', 4], ['Diplom', 4], ['Diplom-Ingenieur', 4], ['Staatsexamen', 4], ['Graduate degree', 4], ['Postgraduate', 4], ['BS/MS', 4],
  ['Master Electrician', null], ['Certified Scrum Master', null], ['Handwerksmeister', 1.5], ['Berufsausbildung', 1.5], ['Diploma in Nursing', 1.5], ['Vocational training', 1.5], ['Coding bootcamp', 1.5], ['Some college', 1.5], ['Some college, no degree', 1.5],
  ['PhD', 6], ['Ph.D.', 6], ['Doctorate', 6], ['Dr. rer. nat.', 6], ['Promotion', 6], ['EdD', 6], ['DBA', 6], ['JD', 5], ['Juris Doctor', 5], ['MD', 5], ['PharmD', 5], ['PGCE', 3.5], ['Postgraduate Diploma', 3.5], ['PGDM', 3.5], ['Graduate Certificate', 3.5],
  ['Associate of Applied Science', 2], ["Associate's degree", 2], ['A.S.', 2], ['A.A. in Liberal Arts', 2], ['HND', 2], ['2-year degree', 2],
  ['High School Diploma', 1], ['High School Diploma/GED', 1], ['High school graduate', 1], ['Diploma', 1], ['Abitur', 1], ['A Levels', 1], ['Realschulabschluss', 1], ['Secondary', 1],
  ['Some high school', 0.5], ['Less than high school', 0.5], ['No high school diploma', 0.5], ['None', 0], ['No formal education', 0], ['', null], ['Other', null], ['Certificate', 1.5],
], O.degreeLevel);

const LEVELS = ['High School Diploma', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'MBA', 'JD', 'PhD', 'Other'];
const NAMED = ['High School', 'Bachelor of Arts', 'Bachelor of Science', 'Master of Arts', 'Master of Science', 'Doctorate'];
table('a degree in a list', [
  [['Bachelor of Science', '', LEVELS], "Bachelor's Degree"], [['MSc', '', LEVELS], "Master's Degree"], [['Master of Business Administration', '', LEVELS], 'MBA'], [['MBBS', '', LEVELS], "Bachelor's Degree"], [['Juris Doctor', '', LEVELS], 'JD'], [['EdD', '', LEVELS], 'PhD'],
  [["Bachelor's", 'Computer Science', NAMED], 'Bachelor of Science'], [["Bachelor's", 'History', NAMED], 'Bachelor of Arts'], [["Bachelor's", '', NAMED], null], [["Bachelor's", 'Economics', NAMED], null], [['B.Tech', 'Civil Engineering', NAMED], 'Bachelor of Science'], [['Master of Science', 'Statistics', NAMED], 'Master of Science'],
  [['Handwerksmeister', '', LEVELS], 'High School Diploma'], [['Master Electrician', '', LEVELS], null],
], ([degree, field, list]) => pick(O.make.degree(degree, { field }), list));

// ── Choices about the person ────────────────────────────────────────────────
const G1 = ['Man', 'Woman', 'Non-binary or third gender', 'Genderqueer', "I don't wish to answer"];
const G2 = ['Agender', 'Cis-man', 'Cis-woman', 'Gender Fluid', 'Genderqueer', 'Man', 'Non-Binary', 'Transgender', 'Trans non-binary', 'Woman', 'I prefer to self describe', "I don't wish to answer"];
const G3 = ['Agender', 'Genderfluid', 'Gender non-conforming', 'Genderqueer', 'Female', 'Male', 'Non-binary', 'Not listed', "I don't wish to answer"];
const G4 = ['Agender', 'Bigender', 'Female', 'Genderfluid', 'Genderqueer', 'Male', 'Nonbinary', 'Transgender', 'Transgender-Female', 'Transgender-Male', "I don't wish to answer"];
const G5 = ['Female', 'Genderqueer', 'Male', 'Prefer not to disclose'];
const G6 = ['Cisgender man', 'Cisgender woman', 'Transgender man', 'Transgender woman', 'Non-binary'];
table('gender', [
  [['Female', G1], 'Woman'], [['Male', G1], 'Man'], [['Non-binary', G1], 'Non-binary or third gender'], [['Genderqueer', G1], 'Genderqueer'], [['Prefer not to say', G1], "I don't wish to answer"],
  [['Female', G2], 'Woman'], [['Male', G2], 'Man'], [['Non-binary', G2], 'Non-Binary'], [['Genderfluid', G2], 'Gender Fluid'], [['Agender', G2], 'Agender'],
  [['Female', G3], 'Female'], [['Woman', G3], 'Female'], [['Genderqueer', G3], 'Genderqueer'], [['Non-binary', G3], 'Non-binary'], [['Gender non-conforming', G3], 'Gender non-conforming'],
  [['Female', G4], 'Female'], [['Male', G4], 'Male'], [['Non-binary', G4], 'Nonbinary'], [['Non-binary', G5], 'Genderqueer'], [['Agender', G5], null],
  [['Female', G6], 'Cisgender woman'], [['Female', G6, true], 'Transgender woman'], [['Male', G6], 'Cisgender man'],
  [['Female', ['Herr', 'Frau', 'Divers']], 'Frau'], [['Non-binary', ['Herr', 'Frau', 'Divers']], 'Divers'], [['Female', ['M', 'F', 'X']], 'F'],
], ([value, list, trans = false]) => pick(O.make.gender(value, { trans }), list));
test('gender: the closest choice of a short list is pointed out', () => {
  assert.ok(O.choose(G5.map((text) => ({ text })), O.make.gender('Non-binary')).review);
  assert.equal(O.choose(G1.map((text) => ({ text })), O.make.gender('Non-binary')).review, '');
});

const V1 = ['Yes - I am a Canadian Armed Forces Veteran/Reservist', 'Yes - I am the spouse of a Canadian Armed Forces Veteran/Reservist', 'Yes - I am both the spouse and a Canada Armed Forces Veteran/Reservist', 'Yes - I am veteran or spouse of a veteran (non-Canadian Armed Services)', 'No', "I don't wish to answer"];
const V2 = ['I am a veteran or active member', 'No, I am not a veteran or active member', "I don't wish to answer", 'I prefer to self-describe'];
table('military service', [
  [['I am a veteran, but not a protected veteran', V1], V1[3]], [['I am not a veteran', V1], 'No'], [['I am a protected veteran', V2], V2[0]], [['I am a veteran, but not a protected veteran', V2], V2[0]], [['I am not a veteran', V2], V2[1]], [['I am not a protected veteran', V2], V2[1]],
], ([value, list]) => pick(O.make.veteran(value), list));

// ── Dates in lists ──────────────────────────────────────────────────────────
const TERMS = ['Spring 2025', 'Fall 2025', 'Winter 2026', 'Spring/Summer 2026', 'Fall 2026', 'Winter 2027', 'Spring/Summer 2027', 'Fall 2027', 'Winter 2028', 'Spring/Summer 2028'];
const QUARTERS = ['Q1 2027', 'Q2 2027', 'Q3 2027', 'Q4 2027', 'Q1 2028'];
const MONTHS = ['January 2027', 'February 2027', 'March 2027', 'April 2027', 'May 2027', 'June 2027'];
const SPANS = ['Before 2026', 'Dec 2026 - Feb 2027', 'Mar - May 2027', 'June - August 2027', 'September - November 2027', 'After 2027'];
/** A winter that follows its fall, and one that comes before its spring */
const LATE = ['Available to Start Immediately', 'Fall 2026', 'Winter 2026', 'Spring 2027', 'Summer 2027', 'Fall 2027', 'Winter 2027', 'Spring 2028'];
const NEWEST = ['Spring 2028', 'Winter 2027', 'Fall 2027', 'Summer 2027', 'Spring 2027', 'Winter 2026', 'Fall 2026'];
const AROUND = ['Before Fall 2027', 'Fall 2027', 'Spring 2028', 'Summer 2028', 'After Summer 2028'];
const HALVES = ['First half of 2027', 'Second half of 2027', '2028'];
table('a date among terms, quarters and months', [
  [['2027-05', TERMS], 'Spring/Summer 2027'], [['2026-10', TERMS], 'Fall 2026'], [['2028-02', TERMS], 'Winter 2028'], [['2027-12', TERMS], null], [['2025-05', TERMS], 'Spring 2025'], [['2030-05', TERMS], null],
  [['2027-08', QUARTERS], 'Q3 2027'], [['2028-01', QUARTERS], 'Q1 2028'], [['2027-03', MONTHS], 'March 2027'], [['2027-09', MONTHS], null], [['2027-04', SPANS], 'Mar - May 2027'], [['2027-07', SPANS], 'June - August 2027'],
  [['2027-02', HALVES], 'First half of 2027'], [['2027-11', HALVES], 'Second half of 2027'], [['2027-05', ['2026', '2027', '2028']], '2027'],
  [['2027-02', LATE], 'Winter 2026'], [['2027-04', LATE], 'Spring 2027'], [['2028-01', LATE], 'Winter 2027'], [['2026-12', LATE], null], [['2027-02', NEWEST], 'Winter 2026'], [['2028-01', NEWEST], 'Winter 2027'],
  [['2027-02', ['Winter 2026/27', 'Spring 2027', 'Summer 2027']], 'Winter 2026/27'], [['2027-02', ['Winter 2026-2027', 'Spring 2027', 'Summer 2027']], 'Winter 2026-2027'],
  [['2027-06', AROUND], 'Before Fall 2027'], [['2025-05', AROUND], 'Before Fall 2027'], [['2027-10', AROUND], 'Fall 2027'], [['2028-07', AROUND], 'Summer 2028'], [['2029-05', AROUND], 'After Summer 2028'],
  [['2027-01', SPANS], 'Dec 2026 - Feb 2027'], [['2026-12', SPANS], 'Dec 2026 - Feb 2027'], [['2026-02', SPANS], null], [['2025-06', SPANS], 'Before 2026'], [['2028-03', SPANS], 'After 2027'],
], ([day, list]) => { const [y, m] = day.split('-').map(Number); return pick(O.make.date({ y, m, d: 0 }), list); });

// ── Where, and heard from whom ──────────────────────────────────────────────
const LANDS = ['Canada - Ontario', 'France', 'Georgia', 'India', 'Mexico', 'South Georgia and the South Sandwich Islands', 'Tanzania, United Republic of', 'United States of America - Florida', 'United States of America - Georgia', 'United States of America - Texas', 'United States Minor Outlying Islands'];
const AT = (city, state, country = 'United States') => ({ line1: '', line2: '', city, state, postalCode: '', country });
table('a list of countries that is split by state', [
  [[AT('Atlanta', 'Georgia'), LANDS], 'United States of America - Georgia'], [[AT('Austin', 'TX'), LANDS], 'United States of America - Texas'], [[AT('Toronto', 'ON', 'Canada'), LANDS], 'Canada - Ontario'], [[AT('Tbilisi', '', 'Georgia'), LANDS], 'Georgia'], [[AT('Pune', '', 'India'), LANDS], 'India'],
], ([address, list]) => pick(O.make.place(address, 'country'), list));

table('no fitting source: the plain "other", never another board or event', [
  [['A friend', ['LinkedIn', 'Employee Referral', 'Other Job Board Site']], null], [['A friend', ['LinkedIn', 'Other - Event', 'Other']], 'Other'], [['A friend', ['LinkedIn', 'Other online job boards', 'Other (please specify)']], 'Other (please specify)'],
  [['Naukri', ['LinkedIn', 'Other Job Board', 'Other']], 'Other Job Board'], [['Naukri', ['LinkedIn', 'Other - Event', 'Other']], 'Other'],
], ([value, list]) => pick(O.make.source(value), list));

// ── Look-alikes ─────────────────────────────────────────────────────────────
table('the same words with another sign are another answer', [
  [['5+ years', ['< 5 years', '5+ years']], '5+ years'], [['5+ years', ['< 5 years', '5 to 9 years']], null], [['5+ years', ['< 5 years', '1 to 2 years']], null], [['2 weeks', ['1 week', '4 weeks']], null], [['A-', ['A+', 'A', 'A-']], 'A-'], [['A-', ['A+', 'B+']], null], [['C++', ['C', 'C#', 'C++']], 'C++'], [['C', ['C++', 'C#', 'C']], 'C'],
], ([value, list]) => pick(O.make.text(value), list));

table('years of work, with their months', [
  [[0, 7 / 12, ['No experience', 'Less than 1 year', '1-2 years']], 'Less than 1 year'], [[0, 0, ['No experience', 'Less than 1 year', '1-2 years']], 'No experience'], [[0, 7 / 12, ['None', '0-1 years', '1-3 years']], '0-1 years'], [[2, 2.6, ['1', '2', '3', '4+']], '2'], [[4, 4.9, ['1-2 years', '3-4 years', '5+ years']], '3-4 years'],
  [[5, 5, ['0-2', '3-5', '5-10', '10+']], '5-10'],
], ([years, exact, list]) => pick(O.make.number(years, { exact }), list));
