/**
 * The same questions, other applicants. questions.data.mjs is answered by a
 * U.S. citizen in Texas; these are people for whom the right answers differ:
 * visa and green-card holders, a student, applicants in Pakistan, Canada, the
 * UK and Germany, people who disclose or decline everything, and someone who
 * has only typed a name and an email address.
 *
 * All made up: example.com addresses, numbers reserved for fiction.
 * Each row: [question, control, expected, more], as in questions.data.mjs; `job` is where the job is
 * unless a row says otherwise. SAID, at the end, takes one detail of the profile through many wordings.
 */
import { BLANK, multi, COUNTRIES } from './questions.data.mjs';

const YN = ['Yes', 'No'];
/** One answer to many wordings of a question. */
const each = (questions, control, expected, more) => questions.map((question) => [question, control, expected, more]);
const PERMITS = ['U.S. Citizen', 'Lawful Permanent Resident (Green Card)', 'H-1B visa', 'F-1 visa (OPT/CPT)', 'Other work visa', 'I am not authorized to work in the U.S.'];
const US_PERSON = 'Are you a "U.S. person" as defined by ITAR (a U.S. citizen, lawful permanent resident, refugee or asylee)?';
const EXPORT = ['A United States citizen or national', 'A person lawfully admitted for permanent residence of the United States (i.e., "Green Card" holder)', 'A person admitted as a refugee to the United States under 8 U.S.C. 1157', 'A person admitted as an asylee to the United States under 8 U.S.C. 1158', 'None of the above'];
const NOTICE = ['Immediately available', '1 week', '2 weeks', '1 month', '2 months', '3 months or more'];
const DEGREES = ['High school or equivalent', "Associate's degree", "Bachelor's degree", "Master's degree", 'Doctorate', 'Other'];
const DIAL = ['Canada (+1)', 'Germany (+49)', 'India (+91)', 'Pakistan (+92)', 'United Kingdom (+44)', 'United States (+1)'];
const PROVINCES = ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Nova Scotia', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan'];

const address = (line1, city, state, postalCode, country) => ({ line1, line2: '', city, state, postalCode, country });
const job = (company, title, location, startDate, endDate, more = {}) => ({ company, title, location, employmentType: 'Full-time', startDate, endDate, current: !endDate, description: '', ...more });
const school = (name, degree, fieldOfStudy, startDate, endDate, more = {}) => ({ school: name, degree, fieldOfStudy, minor: '', gpa: '', location: '', startDate, endDate, current: false, ...more });
const IN_US = { country: 'United States', place: 'Austin, TX, United States' };

/** Published questions about the right to work "here": none of them names the country, the job does. */
const SOURCE = 'What is the source of your right to work where this role is listed?';
const SOURCES = ['Citizen or permanent resident where this role is listed', 'Citizen of a country with an unlimited right to work where this role is listed', 'Valid visa with permission to work with any employer where this role is listed',
  'I do not currently have an unlimited right to work where this role is listed and will require sponsorship'];
const RIGHT = 'Please confirm your Right to Work status in the location where this job is advertised.';
const RIGHTS = ["I'm a citizen or have permanent residency", 'I have a visa which gives me the permanent right to work', 'I have a visa which gives me temporary right to work', "I'd need Acme to sponsor my visa to work in this location"];
const POSITION = ['I am authorized to work for any employer in the country in which this position is based.', "I require/will require Acme's sponsorship to obtain work authorization in the country in which this position is based (e.g. H-1B, TN, etc.)",
  'My status to work in the country in which this position is based is unknown.'];
const LOCATED = 'Are you authorised to work in the country in which this role is located? (Acme sponsors immigration for some roles so we encourage you to still apply if you require sponsorship.)';
const LOCATED_LIST = ['I am authorised to work in the country which this role is located (citizen, permanent resident etc)', 'My current work authorisation requires sponsorship or renewal now or in the future.', 'My authorisation to work in this country is unknown'];
const BY_PERMIT = ['I am authorized to work in the country due to my nationality.', 'I am authorized to work in the country based on a valid work permit. I do not need a company to sponsor my visa.',
  'I am authorized to work in the country based on a valid work permit. I will need to be sponsored by the company I work for.', 'I am not authorized to work in the country and will need visa support.'];
const INDEFINITE = 'Are you currently eligible to work in the country outlined for this position, and authorized to work for Acme on an ongoing indefinite basis?';
const YNU = ['Yes', 'No', 'Unknown'];
const US_STATUS = ['United States Citizen', 'Green Card', 'H-1B', 'OPT, CPT, or similar', 'H4 EAD', 'TN', 'Other'];
const US_PERSONS = 'A “U.S. person” is a citizen, legal permanent resident, or legal temporary resident (i.e., a refugee or asylee) of the United States. Which of the following best describes your “U.S. person” status?';
const US_PERSON_LIST = ['I am a U.S. person', 'I am a citizen of Cuba, Iran, North Korea, or Syria AND I am NOT a U.S. person', 'None of the above; I am a citizen of a different country'];
const CITIZENSHIPS = ['(a) U.S. citizen or national of the United States', '(b) U.S. lawful permanent resident', '(c) Refugee under 8 U.S.C. 1157', '(d) Asylee under 8 U.S.C. 1158',
  '(e) Authorized to work in the United States under the Deferred Action for Childhood Arrivals (DACA) program', '(f) Other (please explain)'];
/** The answers to all of them, in this order. */
const workRights = (source, right, position, located, indefinite, status, person, citizenship) => [
  [SOURCE, SOURCES, source], [RIGHT, RIGHTS, right], ['Work Authorization', POSITION, position], [LOCATED, LOCATED_LIST, located], [INDEFINITE, YNU, indefinite],
  ['Which work authorization best describes you?', US_STATUS, status], [US_PERSONS, US_PERSON_LIST, person], ['Citizenship Status', CITIZENSHIPS, citizenship],
];

const CLAIMS = ['No, I am not claiming preference', 'Yes, 5 points', 'Yes, 10 points (service-connected disability)', 'Yes, 10 points (spouse of a disabled veteran)'];
const RECORDED = 'If you are invited to an interview, the interview may be recorded/transcribed. Interviews are confidential and privacy is very important to us. Opting out will not impact your application in any way. Please make a selection:';
const ONSITE = 'This position is based onsite at our Potrero Hill office in San Francisco, 4–5 days per week. Are you currently located in the Bay Area and open to this schedule?';
const ONSITE_LIST = ["Yes, I'm currently in the Bay Area and open to 4–5 days onsite", "I'm not currently in the Bay Area but am open to relocation and 4-5 days onsite", 'No, I am looking for remote opportunities'];
const MOVE_IF_NOT = 'Are you based in Madrid? If not, are you willing to relocate?';
const RUPEES = ['Below ₹40,00,000', '₹40,00,000 to ₹50,00,000', '₹50,00,000 to ₹60,00,000', '₹60,00,000 to ₹70,00,000', '₹90,00,000 to ₹100,00,000', '₹100,00,000 to ₹110,00,000', '₹110,00,000 to ₹120,00,000', 'Above ₹120,00,000'];
/** A list of states as pages write it: the code is the value. */
const STATE_CODES = [['Alabama', 'AL'], ['Arizona', 'AZ'], ['California', 'CA'], ['Colorado', 'CO'], ['Delaware', 'DE'], ['Georgia', 'GA'], ['Illinois', 'IL'], ['Indiana', 'IN'], ['Maine', 'ME'], ['Massachusetts', 'MA'], ['Pennsylvania', 'PA'], ['Tennessee', 'TN'], ['Texas', 'TX']].map(([text, value]) => ({ text, value }));
/** BambooHR's own list. */
const BAMBOO = ['GED or Equivalent', 'High School', 'Some College', 'College - Associates', 'College - Bachelor of Arts', 'College - Bachelor of Fine Arts', 'College - Bachelor of Science', 'College - Master of Arts', 'College - Master of Fine Arts', 'College - Master of Science',
  'College - Master of Business Administration', 'College - Doctorate', 'Medical Doctor', 'Other'];
const GPAS = ['3.8 - 4.0', '3.5 - 3.79', '3.0 - 3.49', 'Below 3.0'];
const TERMS = ['Spring 2025', 'Fall 2025', 'Winter 2026', 'Spring/Summer 2026', 'Fall 2026', 'Winter 2027', 'Spring/Summer 2027', 'Fall 2027', 'Winter 2028'];
const CONFERRED = 'Please provide the year in which your most recent university degree (referenced in the previous question) was conferred.';
const CONFERRED_LIST = ['2027', '2026', '2025', '2024', '2023', '2022', '2021', '2020 or earlier', 'I do not hold a university-level degree'];
const LEVELS = ['None', 'Basic', 'Conversational', 'Fluent', 'Native'];
const CANADIAN_FORCES = ['Yes - I am a Canadian Armed Forces Veteran/Reservist', 'Yes - I am the spouse of a Canadian Armed Forces Veteran/Reservist', 'Yes - I am both the spouse and a Canada Armed Forces Veteran/Reservist',
  'Yes - I am veteran or spouse of a veteran (non-Canadian Armed Services)', 'No', "I don't wish to answer"];
const HEARD = 'How did you hear about this opportunity?';

/**
 * The "Common questions" card of the profile. Each row: [question, control, answer of the person who says yes to work and
 * no to every restriction, answer of the one who says the opposite, more]. The answers are used for exactly what they say.
 */
const AGREEABLE = { onsite: true, remote: true, travel: true, travelShare: '25%', weekends: true, nights: true, onCall: true, driversLicense: true, ownVehicle: true, contactEmployer: true, backgroundCheck: true, drugTest: true,
  essentialFunctions: true, nonCompete: false, relatives: false, governmentOfficial: false, outsideBusiness: false, convicted: false, dismissed: false, accommodation: false };
const RESERVED = { ...Object.fromEntries(Object.entries(AGREEABLE).map(([k, v]) => [k, typeof v === 'boolean' ? !v : ''])), remote: true };
const IN_AUSTIN = { country: 'United States', place: 'Austin, TX' };
const IN_NEW_YORK = { country: 'United States', place: 'New York, NY' };
const NO_PLACE = { country: 'United States' };
const TRAVEL_LIST = ['0%', 'Up to 25%', '26% - 50%', '51% - 75%', '76% - 100%'];
const OFFICIAL_LIST = ['No, I am not a current or former Government Official', 'Yes, I am a current Government Official', 'Yes, I am a former Government Official'];
const AVAILABLE_ONSITE = ['Yes, available for on-site work and looking for more face to face time with the team', 'Yes, I’m willing to relocate to the office’s location and work on-site', 'Yes, I’m available for on-site work, but I will need some flexibility', 'No, I’m only looking for a remote role or not willing to relocate.'];
const TIED_TO_OFFICE = 'This role is tied to the office location listed in the job posting. Team members are expected to work from the office 3 days per week as part of Harvey’s hybrid work model. Are you currently based in the listed location and able to work in person 3 days per week?';
const TIED_LIST = ['Yes, I’m based in this location and able to work from the office 3 days per week', 'No, I’m not based in this location but willing to relocate', 'No, I’m only able to work remotely', 'Other (optional context)'];
const LISTED_OFFICE = ["Yes, I am based in one of Sierra's office locations.", "While I am not currently based in one of Sierra's office locations, I am open to relocation.", 'No, I am not able to work from a Sierra office.'];
const HERE_OR_MOVE = ['Yes, I’m currently located here', 'Yes, I’d relocate prior to the start of the role', 'No, I’m not located nearby'];
const SITUATION = ['I currently live within commuting distance of one of the listed locations and can be in the office 2-3 days per week.', 'I am willing to relocate to one of the listed locations and be in the office 2-3 days per week.', 'I am looking for fully remote roles only, or I am not willing to relocate.'];
const TRAVEL_NEEDS = ['Yes, I am willing to complete travel requirements.', 'No, I am not willing to complete travel requirements.'];
const DOWNTOWN = ['Yes and I am local to the Bay Area', 'Yes but I would need to relocate', 'No I am not willing to come into the office'];
const LINCOLN = ['I am already located within a commuting distance of Lincoln, Nebraska.', 'I am willing to relocate to Nebraska if selected for the role.', 'I am only interested in this role if I can work remotely.'];
const PACKAGE = 'If you do not currently reside in the San Jose/San Francisco Bay Area, Kansas City Metro Area, or the Greater Tampa/Sarasota Metro Area, please select what city you would be interested in a Company assisted relocation package?';
const PACKAGE_LIST = ['San Jose, CA/San Franscisco Bay Area', 'Kansas City MO/Overland Park KS Metro Area', 'Greater Tampa/Sarasota, FL Metro Area', 'I am unable to relocate, I can only work remotely from the city and state where I currently reside as stated on this application.'];
const same = (questions, a, b, more) => questions.map((q) => [q, YN, a, b, more]);
const STANDING = [
  // In an office they can get to
  ...same([
    'We have a hybrid work policy where you are expected to be in office 3 days a week (Mon, Tue, Wed). Are you open to this arrangement?',
    'Our office has a 3 day in office expectation. Are you able to meet this requirement?',
    'We work on a hybrid schedule where we come into office 3x/week and work remotely the remaining 2 days. Please confirm you can work in person on a hybrid schedule.',
    'We work on a hybrid schedule where we come into office 3x/week and work remotely the remaining 2 days. In office schedules are set by location and team. Please confirm you can work in person at the location(s) of the job listed above per this schedule.',
    'This role will be in-office on a hybrid schedule, can you commit to being in-office three days per week at the location where this position is posted?',
    'Our Account Executive team is in office 4 days/week. Are you open to working in our office 4 days/week?', 'Are you able to come into the office four days per week?', 'Are you able and willing to join us in the office 3 days/week?',
    'Are you willing to work from the office(s) listed on the job description?', 'Are you willing to work from the office location of the job?', 'Are you open to working in-person in one of our offices 25% of the time?',
    'We work under a hybrid in-office model. Are you willing to work from our office location 3 days per week?', 'This is a hybrid role, 3 days a week on site are required.',
    'Our offices work in a hybrid capacity are you able to meet the required number of days in the office indicated on the job listing?', 'Are you open to hybrid work? (3 days on-site)',
    'This role requires you to be in the office from 8 am-5 pm (local time). Are you able to fulfill this requirement if hired?', 'Are you okay with a hybrid in-office schedule of Mon, Tue, and Thu?',
    'Are you comfortable commuting to the office on a weekly basis (e.g., 1-3 days per week)?', 'Are you able to meet the 3 days in office per week per requirements for this role?', 'Are you able to work in office five days per week?',
    'Our Sentaurs enjoy a hybrid work model with 3 days a week in office, and 2 days working remotely. Are you willing to join us in office on Mondays, Tuesdays and Thursdays?',
    'Are you able and willing to work out of our Austin office location as directed by the business?', 'Will you be able to regularly commute and work in an office in job posting location?',
    'Justworks believes in a "flexwork" model where teammates have at least two days a week when they are expected to work in a global office. The exact schedule is at individual teams’ discretion. Does this requirement work for you?',
    'At HelloFresh, we know that flexible work arrangements are essential in enabling you to do your best work. This is why we have adopted a flexible hybrid work approach which would require you to work a minimum of 3 days in office per week. Is this something you are comfortable with?',
    'We work from our offices on Mondays, Tuesdays, and Thursdays (Anchor Days). If you need an accommodation, we’ll partner with you and explore reasonable options consistent with applicable law. Are you able to commit to working from one of our offices on Anchor Days each week?',
    'This role requires working from one of our hub offices three days per week. Are you able to accommodate this requirement?', 'Are you excited to work in-office five days a week?', 'Are you happy to work from our office at least 3 days a week?',
    'Are you able and excited to join us for in person, collaborative working sessions in office 3 days / week?', 'Are you comfortable working in an onsite setting?', 'Are you comfortable working in a hybrid setting?', 'Are you comfortable working on-site?',
    'Our working model is hybrid: you can work from anywhere for up to 90 days a year, and the rest of the year you work from the office. Are you happy with this working model?', 'Are you willing to work onsite?', 'Can you work on-site 5 days a week?',
  ], 'Yes', 'No', { review: false }),
  ['Are you able to work from our office in Austin, Texas?', 'text', 'Yes', 'No'],
  ['Are you available to work from our office?', AVAILABLE_ONSITE, [AVAILABLE_ONSITE[0], AVAILABLE_ONSITE[2]], AVAILABLE_ONSITE[3]],
  [TIED_TO_OFFICE, TIED_LIST, TIED_LIST[0], TIED_LIST[2]],
  ['Are you able to work from a Sierra office listed for this role?', LISTED_OFFICE, LISTED_OFFICE[0], LISTED_OFFICE[2], { company: 'Sierra' }],
  ['This role requires in-office work three days per week (Mon, Wed, Thurs). Do you acknowledge and agree to this requirement?', HERE_OR_MOVE, HERE_OR_MOVE[0], BLANK],
  ['This role requires in-office work three days per week (Mon, Wed, Thurs). Do you acknowledge and agree to this requirement?', HERE_OR_MOVE, HERE_OR_MOVE[2], HERE_OR_MOVE[2], { job: IN_NEW_YORK }],
  // "Located here": the page doesn't say where that is, so nobody can say it for them
  ['This role requires in-office work three days per week (Mon, Wed, Thurs). Do you acknowledge and agree to this requirement?', HERE_OR_MOVE, BLANK, BLANK, { job: NO_PLACE }],
  ['Most Method roles are hybrid, with team members in the office 2-3 days per week. This role will be based in one of the locations listed in the job description. Which of the following best describes your situation?', SITUATION, SITUATION[0], ['', SITUATION[2]]],
  // The page doesn't say where the office is: the answer, with a word to check it
  ...same(['Are you able to work in office five days per week?', 'Are you comfortable working in an onsite setting?', 'Are you able to work from our US office three days per week?'], 'Yes', 'No', { job: NO_PLACE, review: undefined }),
  ['Are you able to work in office five days per week?', YN, 'Yes', BLANK, { job: NO_PLACE, review: true, only: 'AGREEABLE' }],
  // It is far away, and they won't move
  ...same(['Are you able to work in office five days per week?', 'Are you willing to work from the office location of the job?', 'Are you able to work from our US office three days per week?'], BLANK, 'No', { job: IN_NEW_YORK }),
  [TIED_TO_OFFICE, TIED_LIST, TIED_LIST[2], TIED_LIST[2], { job: IN_NEW_YORK, review: true }], // fine with an office, but not with that move
  ...same(['Are you able to work from our Zurich office three days per week?', 'Are you ok with spending 3 days a week at the office in London?',
    'At Astranis, we value in-person collaboration and a strong work ethic. Are you comfortable with working onsite at our San Francisco HQ 5 days a week?',
    'This is a hybrid role and has an in-office requirement of Tuesday - Thursday in our London office. Are you comfortable commuting into the office to meet this requirement?',
    'Are you able to travel to London 3 days per week? The other days working from home (Hybrid Working)', 'Our HQ is in San Mateo and this role is not remote/hybrid. Are you able to come onsite as required for this role?',
    'This opportunity requires coming into the office in San Francisco. Can you commit to 3+ times a week in office?'], 'No', 'No', { job: NO_PLACE }),
  ['Are you willing and able to come into our downtown San Francisco office 3 days per week?', DOWNTOWN, DOWNTOWN[2], DOWNTOWN[2], { job: NO_PLACE }],
  // Neither there nor moving there: only the work from home is left
  ['In regard to work location, which of the following applies to you?', LINCOLN, LINCOLN[2], LINCOLN[2], { job: NO_PLACE }],
  [PACKAGE, PACKAGE_LIST, PACKAGE_LIST[3], PACKAGE_LIST[3], { job: NO_PLACE }],
  // A town in their own state, near or far
  ...same(['This is a hybrid position, which requires in person attendance a minimum of 3 days each week in Durham, NC; Addison, TX; Bellevue, WA; or Walnut Creek, CA. Are you able to meet this requirement?',
    'Are you able to work from our office in Addison, TX three days per week?', 'Our office is in Addison, TX. Can you come into the office three days per week?'], BLANK, 'No', { job: NO_PLACE }),
  // The page says Austin, the question only where the company sits
  ['Acme is headquartered in San Francisco with offices worldwide. Can you work in the office 3 days a week?', YN, BLANK, 'No'],
  // A place nobody can look up, or one the page forgot to fill in
  ...same(['Can you work in our Paddington office for 3 days per week?', 'Are you happy to work from our Old Street office 5 days a week?', 'Confirming that you’re willing and able to work from our Presidio-based office 4-5 days per week?', 'Can you regularly work from our Den Bosch office?',
    'Paraform is an in-person team and we work out of our North Beach office Monday-Friday. Are you able to do a daily commute?', 'This is a hybrid role. Are you able to commute and work within the [XXX] office (located at XXX) on Tuesdays and Wednesdays?'], BLANK, ['', 'No'], { job: NO_PLACE }),
  ['Can you work in our Barton Creek office for 3 days per week?', YN, 'Yes', 'No', { review: true }], // the job is in Austin, so this must be there
  // "Office" and "on site" in other questions
  ...same(['Do you have experience with Microsoft Office?', 'Have you previously worked in a hybrid environment?', 'Are you available on 7 January to attend an in-person fireside chat at the National University of Singapore campus? Please confirm your availability.',
    'Are you available to attend an in-person interview if requested as part of the hiring process?', 'Do you have experience working in a law office?', 'Have you managed an office before?', 'Do you prefer working in an office?', 'Do you have on-site construction experience?',
    'Are you comfortable leading a hybrid team?', 'Are you able to visit our office for an interview?', 'Can you manage office supplies?', 'Are you comfortable with hybrid cloud environments?', 'Have you worked in a back office?', 'Are you proficient in Office 365?'], BLANK, BLANK),
  ['This role is hybrid, in-office 3 days per week. Are you willing to accept a hybrid role? If so, which location?', ['Dallas in-office 3 days a week', 'LA in-office 3 days a week'], BLANK, BLANK],
  ['Have you previously worked in a remote or hybrid environment?', ['Yes, fully remote', 'Yes, hybrid', 'No'], BLANK, BLANK],

  // From home
  ...same(['Are you comfortable working in a remote setting?', 'Are you able to work remotely?', 'Are you comfortable working from home?', 'This is a fully remote position. Are you comfortable with this?'], 'Yes', 'Yes'),
  ['Are you only looking for remote roles?', YN, ['', 'No'], ['', 'Yes']],
  ...same(['Do you want to work in a 100% remote environment on a long-term basis?', 'Do you have experience working remotely as an HR Business Partner?', 'If this role offers the option to work from a remote location, do you plan to work remotely?',
    'Have you worked remotely before?', 'Do you have experience managing remote teams?', 'Do you prefer to work remotely?'], BLANK, BLANK),

  // Travel
  ...same(['Are you willing to travel?', 'Are you willing to travel up to 25% of the time?', 'Are you able to travel for work?', 'Are you comfortable traveling up to 20%?', 'Are you willing to travel as required for this position?', 'Are you comfortable with domestic or international trips visiting our datacenters and suppliers for up to 15% of the time?',
    'This position requires up to 10% travel. Are you able to meet this requirement?', 'Travel to customer sites is required up to 20% of the time. Is this something you are comfortable with?'], 'Yes', 'No'),
  ['This role requires up to 15-20% travel to Asia. Are you able to commit to this?', 'text', 'Yes', 'No'],
  ['Are you comfortable traveling at least 8 - 10 times / year?', YN, 'Yes', 'No', { review: undefined }],
  ['Travel to customer and prospect sites, industry events, and Greenhouse offices is an essential function of this role. Travel is expected to be approximately 10-15% of working time and may include overnight stays and domestic travel. Travel frequency and destinations may vary with territory, account needs, and business priorities. Please confirm your understanding of this requirement.', TRAVEL_NEEDS, TRAVEL_NEEDS[0], TRAVEL_NEEDS[1]],
  ...same(['Are you willing to travel up to 50% of the time?', 'Are you able to travel 75% or more?', 'This role requires 60-70% travel. Are you comfortable with this?'], BLANK, 'No'),
  ['How much are you willing to travel?', TRAVEL_LIST, 'Up to 25%', '0%'], ['What percentage of the time are you willing to travel?', ['None', '10%', '25%', '50%', '75%', '100%'], '25%', 'None'], ['What percentage of time are you willing to travel?', 'text', '25%', '0%'],
  ['Willing to Travel', ['No', 'Yes, 10 % of the Time', 'Yes, 25 % of the Time', 'Yes, 50 % of the Time', 'Yes, 75 % of the Time', 'Yes, 100 % of the Time'], 'Yes, 25 % of the Time', 'No'], ['Willingness to travel', YN, 'Yes', 'No'],
  ...same(['Have you ever traveled to Asia to support manufacturing?', 'Do you feel comfortable operating a corporate owned sprinter van 5 days a week to travel to different apartments in New York City?', 'Do you have experience in the travel industry?', 'Do you have a valid passport for international travel?', 'Do you like to travel?'], BLANK, BLANK),

  // Hours
  ...same(['Are you able to work evening shifts (not overnight shifts)?', 'Are you able to work weekends? Please note, both full-time and part-time employees are required to be able to work weekends.', 'Are you able to work holidays? Please note, both full-time and part-time employees are required to be able to work holidays.',
    'On-Call Requirements: Are you willing and able to participate in this job’s on-call requirements? (please refer to the job description’s on-call requirement section)', 'Are you comfortable with a schedule that consistently includes working Saturday, Sunday & Monday?',
    'Are you comfortable working night shifts on a roster basis, with shifts scheduled either from 3:00 PM – 11:00 PM or 8:00 PM – 4:00 AM?', 'Are you available to work overtime as needed?', 'Can you work nights and weekends?', 'Are you able to work a rotating on-call schedule?', 'Are you available to work evenings, weekends and holidays?'], 'Yes', 'No'),
  ...same(['Are you aware that this is a 24/7 shift?', 'Would you be willing to manage a sales territory that may shift and include different time zones?', 'Have you worked night shifts before?', 'Do you have experience with shift planning?',
    'Just a heads-up that Riot Games will be on our annual winter break from December 18th to January 4th. You can expect to hear from our Talent Acquisition team once we return in January. Thank you for your patience, and we wish you a wonderful holiday season!',
    'Do you have any holidays booked in the next three months?', 'Are you available for a call this weekend?'], BLANK, BLANK),

  // Driving
  ...same(['Do you have a valid driver\'s license?', 'Do you hold a valid U.S. driver\'s license?', 'Confirming that you have a valid US driver\'s license? (necessary for periodic travel)', 'Do you possess a current driver’s licence?', 'Do you have a valid driving licence?'], 'Yes', 'No'),
  ...same(['Do you have access to your own car?', 'Do you own a vehicle?', 'Do you have your own car?'], 'Yes', 'No'),
  ...same(['Do you have reliable transportation to and from work?', 'Do you have reliable transportation?'], 'Yes', BLANK),
  ...same(['Do you have a valid driver’s license and your own car?'], 'Yes', 'No'),
  ...same(['Do you have a commercial driver\'s license (CDL)?', 'Has your driver\'s license ever been suspended or revoked?', 'Do you hold a UK driving licence?', 'Do you have a forklift licence?', 'Do you have a clean driving record?'], BLANK, BLANK),
  ['Driver\'s license number', 'text', BLANK, BLANK], ['Driver\'s license state', 'text', BLANK, BLANK],

  // Checks, and calling the employer
  ...same(['Are you willing to undergo a background check as part of this hiring process?', 'Are you willing to undergo a background check, in accordance with local law/regulations?', 'Are you able to provide professional references and criminal record checks? As a regulated bank, we need to ask for it prior to your contract signing.',
    'Are you willing to submit to a background check and drug screening?', 'Are you willing to take a drug test, in accordance with local law/regulations?', 'Would you be willing to take a pre-employment drug test?'], 'Yes', 'No'),
  ...same(['Do you authorize Acme to run a background check?', 'I authorize Acme to carry out a background check.', 'Have you ever failed a drug test?', 'Have you had a background check in the last 12 months?', 'Do you have experience running background checks?'], BLANK, BLANK),
  ['May we contact your current employer?', YN, 'Yes', 'No'], ['May we contact your present employer?', YN, 'Yes', 'No'],
  ['May we contact this employer?', YN, 'Yes', BLANK, { section: 'experience', sectionIndex: 1 }], ['May we contact this employer?', YN, 'Yes', 'No', { section: 'experience', sectionIndex: 0 }], ['May we contact your previous employers?', YN, 'Yes', BLANK],
  ['Can you perform all of the essential functions of this role with or without reasonable accommodations?', YN, 'Yes', BLANK, { review: undefined }], ['Can you perform these essential functions of the job with reasonable accommodation?', YN, 'Yes', BLANK],
  ['Are you able to perform the essential functions of the job for which you are applying, with or without reasonable accommodation?', YN, 'Yes', BLANK],

  // Asked the other way round: a Yes would say that it does not work for them
  ...same(['Do you have any objection to working overtime?', 'Do you object to working overtime?', 'Would working weekends be a problem for you?', 'Is working weekends an issue for you?', 'Would it be a problem for you to work nights and weekends?', 'Do you have any issues with working on weekends?',
    'Are you opposed to being on call?', 'Do you mind working night shifts?', 'Would you mind working weekends?', 'Are you unwilling to travel?', 'Would you be unwilling to travel for work?', 'Are you unable to work weekends?', 'Are you unavailable to work weekends?', 'Do you have a problem with traveling up to 20% of the time?',
    'Do you object to a background check?', 'Would you object to taking a drug test?', 'Do you mind if we contact your current employer?', "Do you lack a valid driver's license?", "Are you without a valid driver's license?",
    'This position requires working on weekends. Would that be a problem?', 'Is there any reason you would be unwilling to work weekends?'], 'No', ['Yes', '']),
  ...same(['Would you have no problem working weekends?', 'Are you able to work weekends without any problem?', 'I have no objection to working weekends.', 'There is nothing that would prevent me from working weekends.'], 'Yes', ['No', '']),
  // Whether something keeps them from it doesn't follow from what they would rather not do
  ...same(['Is there anything that would prevent you from working nights or weekends?', 'Is there any reason why you could not travel for this position?', 'Is there any reason why you would not be able to perform the essential functions of this job?',
    'Is there any reason you would be unable to perform the essential functions of the position, with or without reasonable accommodation?', 'Do you have any commitments that would prevent you from working weekends?', 'Would you have any difficulty working night shifts?',
    'Are you without reliable transportation?', 'Is there anything that would keep you from coming into our office five days a week?', 'Would you have any trouble commuting to our office three days a week?'], 'No', BLANK),
  // They agreed to be checked; what the check would show, nobody asked them
  ...same(['Do you have any issues with a background check?', 'Is there any reason why you could not pass a background check?', 'Can you pass a background check?', 'Are you able to pass a drug test?', 'Would you have any problem passing a drug screen?', 'Would a drug test be a problem for you?',
    'Are there any shifts that you are not able to work?', 'Is there anything that would prevent you from working at a height or in confined spaces?', 'Do you have a medical condition that would prevent you from working nights?', 'Do you have any religious objections to working on Sundays?',
    'Have you ever refused a drug test?', 'Have you ever been barred from a workplace?', 'Is there any reason we should know about?', 'Do you have any concerns about this position?'], BLANK, BLANK),

  // What doesn't apply to them. The opposite is a matter of details, so the question stays theirs.
  ...same([
    'Are you subject to a non-competition agreement or other agreement that would preclude or restrict your employment at Amazon?',
    'Are you currently bound by any agreements with a current or former employer that may restrict your ability to work for Scale AI or perform the duties of the position for which you are applying? This includes, but is not limited to, non-compete agreements, non-solicitation agreements, confidentiality or non-disclosure agreements, or any other contractual obligations that could limit your employment activities.',
    'Have you agreed to any post-employment restrictions, such as non-competition or non-solicitation restrictions, with your current or any prior employer?', 'Does your current employer have any restrictions on your ability to work as a part time or full time employee at Flatiron Health?',
    'Are you subject to any active non-compete, non-solicitation, or similar restrictive agreement with a current or former employer?', 'Are you subject to any agreements that may restrict your ability to be employed in this position or perform the functions of this position?', 'Do you have a non-compete that is currently in effect?',
    'Are you currently subject to a non-compete agreement or an agreement not to solicit customers with your current or prior employer which may prevent you from performing the job for which you are applying?', 'Are you subject to a non-compete or any other agreements that may prohibit or restrict your employment with FanDuel?',
    'Do you have any contractual obligations, agreements, relationships, or commitments to another person or entity that would impact, impede or interfere with your ability to join Axon?', 'Are you currently subject to any non-compete, non-solicitation, or similar post-employment obligations that could affect your ability to perform this role?',
  ], 'No', BLANK),
  ['Are you subject to any contractual obligations or post-employment restrictions that may apply to or would limit your employment at Squarespace? (e.g., non-compete)?', ['Yes', 'No', 'Not Sure'], 'No', BLANK],
  ['Are you currently subject to any agreement with a former employer/third party (such as a non-solicitation or non-compete agreement) that may potentially limit your ability to perform the duties of the position you are applying for? If yes, you may be asked to provide a copy for review. Please note, answering "yes" will not disqualify your application from consideration.', ['No', 'Yes'], 'No', BLANK],
  ...same(['Are you willing to sign a non-compete agreement?', 'Do you agree to sign our confidentiality agreement?', 'Have you ever enforced a non-compete?', 'Do you have experience negotiating employment agreements?', 'Are you comfortable signing a non-disclosure agreement?'], BLANK, BLANK),
  ...same(['Do you have any relatives or domestic partners currently working for N26?', 'Do you have any relatives currently employed by Lucid?', 'Are you related to a current ZenBusiness employee?', 'Do you as a candidate have a personal relationship with a current Agoda employee?', 'Do you have any relatives currently working for Airwallex?',
    'Do you have any first-degree relatives (spouse, parent, child, sibling) that are currently employed by NICE or any of its subsidiaries?', 'Are you related to anyone who works here?', 'Do you have any friends or family members employed by Acme?',
    'Do you have any family relationship, economic and/or personal relationship with any staff member, Board member or shareholder of Wizeline?'], 'No', BLANK, { review: true }),
  ['Do you have relatives or other close personal relations (e.g., friends, roommates) currently employed at Enova?', 'text', 'No', BLANK, { review: true }],
  ...same(['Do you know anyone who works at Smartsheet?', 'Do you know any current or former employee or consultant of Point72 or any of its affiliates?', 'Have you previously completed an internship, academic project, or personal project related to the field of this position?', 'Are you a spouse or domestic partner to a veteran?', 'Do you have any relatives we can contact in an emergency?',
    'Do you or any of your immediate family members or close personal friends work (or have worked) for a government agency or significant commercial partners of Blend Labs or its subsidiaries?', 'Is your degree related to this position?', 'Do you have family members who depend on you?',
    'Do you have: a) any Personal/Familial Relationships (current Robinhood employees or employees of Robinhood’s vendors); b) any Outside Business Activities that you wish to continue; c) any investment that is greater than 5% of the outstanding shares of a publicly-traded company; d) any investment in a private company that has a business relationship or that is a current competitor of Robinhood; or e) any Intellectual Property Ownership (patents, trademarks, copyrights) that you wish to retain and/or create/develop while at Robinhood?'], BLANK, BLANK),
  ['Do you know anyone who currently works at Human Interest? If so, please provide the employee\'s name and your relationship to them.', 'text', BLANK, BLANK],
  ['Are you a current government official or were you a government official in the last five years (e.g., employee of a government agency or a government owned/controlled company, holder of public office or a civil service position)?', OFFICIAL_LIST, OFFICIAL_LIST[0], BLANK],
  ['Are you a close relative of a government official (i.e., child/step-child, spouse/partner, parent/guardian, aunt/uncle, first cousin, in-law)?', ['Yes, I am a relative of a government official.', 'No, I am not a relative of a government official.'], 'No, I am not a relative of a government official.', BLANK],
  ...same(['Do you have any relationship with any government entity and/or a government official?', 'Are you a politically exposed person (PEP)?', 'Have you been involved in procurement or contract award activities involving Zscaler as a government employee or official?',
    'Robinhood adheres to applicable laws and regulations in relation to government officials given inherent bribery and/or corruption risk. A government official is any person that performs a public function on any level or acts in any official capacity on behalf of a government or government owned entity. a) Do you currently hold or have you held, within the last 5 years, a position as a government official? b) Have you been referred or recommended for this position by a government official? c) Are you related to or have a close personal relationship with a government official?'], 'No', BLANK),
  ...same(['Do you have experience working with government officials?', 'Do you have experience in government contracting?'], BLANK, BLANK),
  ['Do you currently work for or have you ever worked for a U.S. government entity, either as a contractor or employee?', ['Yes, I do work/have worked for a U.S. government entity', 'No, I have never.'], BLANK, BLANK],
  ['Do you have any relatives that are currently employed by the Federal Government, a contractor (including subsidiaries, parents, and affiliates) that performs work for the U.S. Department of Health and Human Services, serves in the Military, and/or is a Political Appointee?', ['No', 'Yes, Employed by the Federal Government', 'Yes, Serves in the Military'], BLANK, BLANK],
  ['Are you currently engage in any side businesses, hold board positions, serve in nonprofit roles, maintain academic commitments, or have any other obligations that you anticipate continuing while employed with us? If yes, please provide details.', ['No', 'Yes'], 'No', BLANK],
  ...same(['To your knowledge, do you or a close relative currently hold a role, have a significant financial interest in, or maintain a close personal relationship with a senior leader at a company connected to Coinbase that could create an actual or perceived conflict of interest?', 'Do you have any outside employment or business activities you intend to continue?', 'Do you have any conflicts of interest we should know about?'], 'No', BLANK),
  ...same(['CONFLICT OF INTEREST', 'Outside Work and Advisory Disclosure', 'Have you read our conflict of interest policy?', 'Do you have experience with financial interest calculations?', 'Do you have experience reporting to a board of directors?'], BLANK, BLANK),
  ...same(['Have you ever been convicted of a felony?', 'Have you ever been convicted of a crime?', 'Have you been convicted of a felony or misdemeanor in the last 7 years?', 'Have you ever been convicted of, or entered a plea of guilty or no contest to, a crime?', 'Do you have any unspent criminal convictions?'], 'No', BLANK),
  ...same(['Do you have experience in criminal law?', 'Have you ever been arrested?', 'Are there any criminal charges pending against you?'], BLANK, BLANK),
  ...same(['Have you ever been terminated or asked to resign from a job?', 'Have you ever been fired from a job?', 'Have you ever been discharged or asked to resign from any position?', 'Have you ever been dismissed from employment?'], 'No', BLANK),
  ...same(['Have you ever had to dismiss an employee?', 'Have you ever terminated an employee?'], BLANK, BLANK),
  ['Do you require any reasonable adjustments to be made throughout our hiring process? (If you would prefer to share over email, please reach out to talentoperations@multiverse.io and we would be happy to assist)', 'textarea', 'No', BLANK],
  ...same(['Do you need any accommodations for the interview process?', 'Will you require any reasonable accommodations during the application process?', 'Do you require a reasonable accommodation to complete this application?'], 'No', BLANK),
  ['It is important to us to create an accessible and inclusive interview experience. Please let us know if there are any adjustments we can make to assist you during the hiring and interview process.', 'text', BLANK, BLANK],
  ...same(['Have you ever been provided with housing accommodation by an employer?', 'Do you have experience making adjustments to payroll?'], BLANK, BLANK),
];
/** "No" to everything that is asked of them, "yes" where the opposite would be a restriction: each keeps to what its owner said. */
const standing = (which) => STANDING.filter(([, , , , more]) => !more?.only || more.only === which)
  .map(([q, control, agreeable, reserved, { only, review, ...more } = {}]) => [q, control, which === 'AGREEABLE' ? agreeable : reserved, { ...more, ...(which === 'AGREEABLE' && review !== undefined && { review }) }]);

export const APPLICANTS = {
  'H-1B holder in New Jersey': {
    profile: {
      personal: { firstName: 'Asha', middleName: '', lastName: 'Examplar', preferredName: '', phone: '2015550147', phoneCountryCode: '+1', address: address('10 Sample St', 'Jersey City', 'NJ', '07302', 'United States') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: true, visaStatus: 'H-1B', citizenship: 'India', securityClearance: '' },
      preferences: { willingToRelocate: true },
    },
    rows: [
      ['Are you legally authorized to work in the United States?', YN, 'Yes'],
      ['Will you now or in the future require sponsorship for employment visa status (e.g., H-1B visa status)?', YN, 'Yes'],
      ['Are you authorized to work in the U.S. without sponsorship?', YN, 'No'],
      ['Are you authorized to work for any employer in the United States?', YN, 'No'],
      ['Can you work in the U.S. without visa sponsorship, now and in the future?', ['Yes', 'No, I will need sponsorship'], 'No, I will need sponsorship'],
      ['Are you legally authorized to work in that country without company support?', BY_PERMIT, BY_PERMIT[2]], ['Visa Sponsorship', YN, 'Yes'],
      ['Are you a U.S. citizen?', YN, 'No'],
      [US_PERSON, YN, 'No'],
      ['Which of the following best describes you?', EXPORT, 'None of the above'],
      ['What is your current work authorization status?', PERMITS, 'H-1B visa'],
      ['What is your visa status?', 'text', 'H-1B'],
      ['Do you require visa sponsorship to work in the U.S.?', ['I require H1B sponsorship or transfer', 'I require another visa (TN, OPT, etc.)', 'No visa requirements'], 'I require H1B sponsorship or transfer'],
      ['Visa Type (if applicable)', 'text', 'H-1B'],
      ['Country of citizenship', COUNTRIES, 'India'],
      ['Are you authorized to work in India?', YN, 'Yes'],
      ['Are you legally entitled to work in Canada?', YN, BLANK],
      ['Are you authorized to work in the U.S.? Do you now or will you in the future require sponsorship?', 'text', 'Yes, I am authorized to work in the United States. Yes, I require visa sponsorship.'],
      ['Do you live in New York or New Jersey?', YN, 'Yes'],
      ['Are you located in the San Francisco Bay Area, or willing to relocate?', YN, 'Yes'],
      ['Are you willing to relocate?', YN, 'Yes'],
      ['Are you able to work from our New York City office three days a week?', YN, BLANK],
      ['Work authorization', ['I am authorized to work in the U.S. for any employer', 'I am authorized to work in the U.S. for my present employer only', 'I require sponsorship to work in the U.S.'], ['', 'I require sponsorship to work in the U.S.', 'I am authorized to work in the U.S. for my present employer only']],
      ['State', ['Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York'], 'New Jersey'],
      ['Legal first name', 'text', 'Asha'],
      ['Preferred name (if different from legal name)', 'text', BLANK],
      ['Preferred First Name', 'text', 'Asha'],
      ['Middle Name', 'text', BLANK],
      // Nothing about an H-1B is permanent, indefinite or good for any employer.
      ...workRights(['', SOURCES[3]], ['', RIGHTS[2], RIGHTS[3]], ['', POSITION[1]], ['', LOCATED_LIST[1]], ['', 'No'], 'H-1B', US_PERSON_LIST[2], ['', CITIZENSHIPS[5]]),
      ['In what countries do you have the unrestricted right to work?', 'text', 'India'],
      ['Which countries are you authorized to work in?', 'text', 'United States, India'],
      [ONSITE, ONSITE_LIST, ONSITE_LIST[1]],
      [MOVE_IF_NOT, YN, 'Yes'],
      // Asked the other way round: an H-1B ends one day, and what else it allows only its holder knows
      ...each(['Are you a foreign national?', 'Are you a foreign citizen?', 'Are you a non-U.S. citizen?', 'Are you a foreign person as defined by the ITAR?', 'Is your work authorization temporary?', 'Does your work authorization have an expiration date?', 'Does your right to work in the United States expire?',
        'Are you an alien authorized to work in the United States?', 'Is there anything that prevents you from becoming a U.S. citizen?'], YN, ['Yes', '']),
      ...each(['Are you a foreign national?', 'Are you a non-U.S. citizen?', 'Are you a "foreign person" under the ITAR?', 'Is your work authorization temporary?', 'Does your work authorization have an expiration date?'], YN, 'Yes'),
      ...each(['Are you a noncitizen national of the United States?', 'Is your authorization to work in the U.S. permanent?', 'Can you work in the US without sponsorship?', 'Would relocation be a problem for you?', 'Do you have any objection to relocating to Austin?', 'Is there anything that would prevent you from relocating?', 'Are you unable to relocate?'], YN, 'No'),
      ...each(['Are you prevented from lawfully becoming employed in this country because of visa or immigration status?', 'Is there anything that prevents you from legally working in the United States?', 'Are there any restrictions on your right to work in the United States?',
        'Is your work authorization limited to a specific employer?', 'Has your work authorization expired?', 'Is your work authorization pending?', 'Will your work authorization expire within the next 12 months?', 'Has a visa of yours ever been denied?', 'Are you ineligible for a security clearance?'], YN, BLANK),
    ],
    job: IN_US,
  },

  'green-card holder in Brooklyn': {
    profile: {
      personal: { firstName: 'Bilal', middleName: '', lastName: 'Sampleton', preferredName: '', phone: '7185550162', phoneCountryCode: '+1', address: address('22 Test Ave', 'Brooklyn', 'New York', '11201', 'United States') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'Green Card', citizenship: 'Pakistan', securityClearance: '' },
      preferences: { willingToRelocate: true },
    },
    rows: [
      ['Are you a U.S. citizen?', YN, 'No'],
      ['Are you a U.S. citizen or permanent resident?', YN, 'Yes'],
      [US_PERSON, YN, 'Yes'],
      ['Which of the following best describes you?', EXPORT, EXPORT[1]],
      ['What is your current work authorization status?', PERMITS, 'Lawful Permanent Resident (Green Card)'],
      ['Will you now or in the future require visa sponsorship?', YN, 'No'],
      ['Are you authorized to work in the U.S. without sponsorship?', YN, 'Yes'],
      ['Are you authorized to work for any employer in the United States?', YN, 'Yes'],
      ['Citizenship', 'text', 'Pakistan'],
      ['Nationality', ['American', 'British', 'Indian', 'Pakistani'], 'Pakistani'],
      ['Do you currently live in New York City?', YN, 'Yes'],
      ['Are you located in Chicago or willing to relocate?', YN, 'Yes'],
      ['Are you currently located in the San Francisco Bay Area?', YN, 'No'],
      ['Are you based in the Greater New York Area?', ['Yes', 'No, but I am willing to relocate', 'No, and I am not willing to relocate'], 'Yes'],
      ['Are you based in Denver?', ['Yes', 'No, but I am willing to relocate', 'No, and I am not willing to relocate'], 'No, but I am willing to relocate'],
      ['Will you be able to reliably commute or relocate to Denver, CO for this job?', ['Yes, I can make the commute', 'Yes, I am planning to relocate', 'Yes, but I need relocation assistance', 'No'], 'Yes, I am planning to relocate'],
      ['Do you hold an active security clearance?', YN, BLANK],
      ...workRights(SOURCES[0], RIGHTS[0], POSITION[0], LOCATED_LIST[0], 'Yes', 'Green Card', US_PERSON_LIST[0], CITIZENSHIPS[1]),
      ['In what countries do you have the unrestricted right to work?', 'text', 'United States, Pakistan'],
      // Asked the other way round
      ...each(['Are there any restrictions on your right to work in the United States?', 'Is your work authorization temporary?', 'Does your right to work in the United States expire?', 'Are you prevented from lawfully becoming employed in this country because of visa or immigration status?',
        'Are you a "foreign person" as defined by the ITAR?', 'Would it be a problem for you to relocate to Austin?', 'Do you live more than 30 miles from Manhattan?'], YN, 'No'),
      ...each(['Are you a non-U.S. citizen?', 'Are you a noncitizen of the United States?'], YN, 'Yes'),
      ...each(['Are you a foreign national?', 'Do you live more than 50 miles from Newark, NJ?', 'Are you located within 120 miles of Philadelphia?', 'Do you live within a 2 hour drive of Boston?'], YN, BLANK), // Philadelphia is 95 miles away
      ['Are you located within 120 miles of Los Angeles?', YN, 'No'],
    ],
  },

  'student on OPT': {
    profile: {
      personal: { firstName: 'Wen', middleName: '', lastName: 'Placeholder', preferredName: 'Wendy', phone: '6175550188', phoneCountryCode: '+1', address: address('5 Fiction Rd', 'Boston', 'MA', '02115', 'USA') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: true, visaStatus: 'F-1 OPT', citizenship: 'China', securityClearance: '' },
      experience: [{ company: 'Sample Labs', title: 'Data Intern', location: 'Boston, MA', employmentType: 'Internship', startDate: '2026-06', endDate: '2026-08', current: false, description: '' }],
      education: [
        { school: 'Northeastern University', degree: "Master's", fieldOfStudy: 'Data Science', minor: '', gpa: '3.9', location: 'Boston, MA', startDate: '2025-09', endDate: '2027-05', current: true },
        { school: 'Fudan University', degree: "Bachelor's", fieldOfStudy: 'Computer Science', minor: '', gpa: '3.7', location: 'Shanghai', startDate: '2021-09', endDate: '2025-06', current: false },
      ],
      skills: { technical: ['Python'], certifications: [], spokenLanguages: [{ language: 'Mandarin', proficiency: 'Native' }, { language: 'English', proficiency: 'Fluent' }] },
    },
    rows: [
      ['Are you currently enrolled in a degree program?', YN, 'Yes'],
      ['Are you a current student?', YN, 'Yes'],
      ['What is the highest level of education you have completed?', DEGREES, "Bachelor's degree"],
      ['What degree are you currently pursuing?', DEGREES, "Master's degree"],
      ['Expected graduation date', 'month', '2027-05'],
      ['Expected graduation year', 'text', '2027'],
      ['Which university do you currently attend?', 'text', 'Northeastern University'],
      ['Will you now or in the future require sponsorship?', YN, 'Yes'],
      ['Are you legally authorized to work in the United States?', YN, 'Yes'],
      ['What is your current work authorization status?', PERMITS, 'F-1 visa (OPT/CPT)'],
      ['Are you a U.S. citizen or permanent resident?', YN, 'No'],
      ['Are you fluent in Mandarin?', YN, 'Yes'],
      ['Is English your native language?', YN, 'No'],
      ['How many years of professional experience do you have?', ['0-1 years', '2-4 years', '5+ years'], '0-1 years'],
      ['Preferred First Name', 'text', 'Wendy'],
      ['Are you currently employed?', YN, 'No'],
      ['Do you have a PhD?', YN, 'No'],
      ...workRights(['', SOURCES[3]], ['', RIGHTS[2], RIGHTS[3]], ['', POSITION[1]], ['', LOCATED_LIST[1]], ['', 'No'], 'OPT, CPT, or similar', US_PERSON_LIST[2], ['', CITIZENSHIPS[5]]),
      ['In what countries do you have the unrestricted right to work?', 'text', 'China'],
      // "Opt in" is not the OPT visa.
      [RECORDED, ['Yes, I opt-in and agree to a recorded meeting.', 'No, I opt-out and do not consent to a recorded interview'], BLANK],
      ['Interview Recording Consent', ['Yes, I consent to be recorded', 'Opt out of recording'], BLANK],
      ['AI-assisted interview notes', ['I opt in', 'I opt out'], BLANK],
      ...each(['Is your work authorization temporary?', 'Do you have fewer than 5 years of professional experience?', 'Do you have less than 1 year of work experience?', 'Do you have no more than 2 years of experience?', "Is a bachelor's degree the highest degree you have completed?", "Do you have less than a master's degree?", "Do you have a bachelor's degree or less?"], YN, 'Yes'),
      ...each(['Do you have between 1 and 3 years of experience?', "Do you have less than a bachelor's degree?", 'Do you have more than 1 year of work experience?', "Is a master's degree your highest completed level of education?"], YN, 'No'),
      // Three months of work are not "no experience".
      ['Total years of professional experience', ['No experience', 'Less than 1 year', '1-3 years', '3-5 years'], 'Less than 1 year'],
    ],
    job: IN_US,
  },

  'applicant in Pakistan': {
    profile: {
      personal: { firstName: 'Hamza', middleName: '', lastName: 'Mustermann', preferredName: '', phone: '3005550123', phoneCountryCode: '+92', address: address('14-B Model Lane', 'Lahore', 'Punjab', '54000', 'Pakistan') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'Citizen', citizenship: 'Pakistani', securityClearance: '' },
      preferences: { desiredSalary: '250000', salaryCurrency: 'PKR', salaryPeriod: 'month', noticePeriod: '1 month', willingToRelocate: null },
      skills: { technical: ['React'], certifications: [], spokenLanguages: [{ language: 'Urdu', proficiency: 'Native' }, { language: 'English', proficiency: 'Professional' }] },
    },
    rows: [
      ['Are you comfortable relocating to Boston?', YN, BLANK], ['Are you okay with relocating for this role?', YN, BLANK], ['This role requires relocation to Boston. Are you comfortable with this?', YN, BLANK],
      ['This role is based out of our Boston, MA office. You will need to be within a commutable distance to the office. Are you comfortable with this requirement?', YN, BLANK],
      ['Country', COUNTRIES, 'Pakistan'],
      ['Country', 'text', 'Pakistan'],
      ['Where are you currently located?', 'text', 'Lahore, Punjab, Pakistan'],
      ['Are you based in the United States?', YN, 'No'],
      ['Are you located in Pakistan?', YN, 'Yes'],
      ['Will you be based in London by the start date?', YN, BLANK], ['Will you be living in Lahore in 2027?', YN, 'Yes'],
      ['Are you legally authorized to work in the United States?', YN, BLANK],
      ['Do you require sponsorship to work in the United States?', YN, BLANK],
      ['Are you authorized to work in Pakistan?', YN, 'Yes'],
      ['Are you authorized to work in the country in which you reside?', YN, 'Yes'],
      ['Are you a U.S. citizen?', YN, 'No'],
      ['Nationality', ['American', 'British', 'Indian', 'Pakistani'], 'Pakistani'],
      ['Phone country code', DIAL, 'Pakistan (+92)'],
      ['What are your salary expectations? Please tell us', 'text', 'PKR 250000 per month'],
      ['What are your salary expectations? Please tell us', 'number', '250000'],
      ['Expected monthly salary (PKR)', 'text', '250000'],
      ['Expected annual salary (PKR)', 'text', '3000000'],
      ['What is your expected salary in USD?', 'text', BLANK],
      ['Desired salary ($)', 'text', BLANK],
      ['Notice period', NOTICE, '1 month'],
      ['State', ['Alabama', 'Alaska', 'Arizona', 'Texas', 'Wyoming'], BLANK],
      ['State', ['Alabama', 'Alaska', 'Arizona', 'Texas', 'Wyoming', 'Other / Outside the U.S.'], ['', 'Other / Outside the U.S.']],
      ['State / Province', 'text', 'Punjab'],
      ['Are you willing to relocate?', YN, BLANK],
      ['Are you based in Austin, TX or willing to relocate?', YN, BLANK],
      ['Are you located in Asia?', YN, 'Yes'],
      ['What is your time zone?', 'text', ['', 'PKT', 'GMT+5', 'UTC+5']],
      ['Do you speak Urdu?', YN, 'Yes'],
      ['Are you fluent in English?', YN, 'Yes'],
    ],
  },

  'Canadian in Toronto': {
    profile: {
      personal: { firstName: 'Riley', middleName: '', lastName: 'Specimen', preferredName: '', phone: '4165550133', phoneCountryCode: '+1', address: address('99 Demo St W', 'Toronto', 'ON', 'M5V 2T6', 'Canada') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'Citizen', citizenship: 'Canada', securityClearance: '' },
      preferences: { desiredSalary: '95000', salaryCurrency: 'CAD', noticePeriod: '3 weeks', willingToRelocate: false },
    },
    rows: [
      ['Are you legally entitled to work in Canada?', YN, 'Yes'],
      ['Are you legally authorized to work in the United States?', YN, BLANK],
      ['Will you require sponsorship to work in Canada?', YN, 'No'],
      ['Province', PROVINCES, 'Ontario'],
      ['Province', ['AB', 'BC', 'MB', 'ON', 'QC'], 'ON'],
      ['State / Province', ['Alabama', 'Ohio', 'Oklahoma', 'Ontario', 'Oregon'], 'Ontario'],
      ['Desired salary (CAD)', 'text', '95000'],
      ['Desired salary ($)', 'text', '95000'],
      ['Expected salary (USD)', 'text', BLANK],
      ['Postal code', 'text', 'M5V 2T6'],
      ['Country', ['Canada', 'United States', 'Other'], 'Canada'],
      ['Phone country code', DIAL, 'Canada (+1)'],
      ['Are you located in the Greater Toronto Area?', YN, 'Yes'],
      ['Are you located in the United States or Canada?', YN, 'Yes'],
      ['Are you currently located in the U.S.?', YN, 'No'],
      ['Are you able to work from our Toronto office three days a week?', YN, BLANK],
      ['Notice period', NOTICE, ['', '1 month', '2 weeks']],
      ['Are you a Canadian citizen or permanent resident?', YN, 'Yes'],
      ['Are you a U.S. person?', YN, 'No'],
      ['What time zone are you in?', ['Pacific', 'Mountain', 'Central', 'Eastern'], 'Eastern'],
    ],
  },

  'In the United States with a British phone': {
    profile: { personal: { phone: '7700900123', phoneCountryCode: '+44' } },
    rows: [
      ['Phone country code', DIAL, 'United Kingdom (+44)'],
      ['Country', ['United States +1', 'Canada +1', 'Guernsey +44', 'Isle of Man +44', 'United Kingdom +44'], 'United Kingdom +44'],
      ['Country', ['Canada', 'Isle of Man', 'United Kingdom', 'United States'], 'United States'],
      ['Country of residence', ['Canada', 'United Kingdom', 'United States'], 'United States'],
      ['In which country do you currently work?', ['Canada', 'United States of America - Alabama', 'United States of America - Texas', 'United States Minor Outlying Islands'], 'United States of America - Texas'],
    ],
  },

  'Briton in London': {
    profile: {
      personal: { firstName: 'Alex', middleName: '', lastName: 'Dummy', preferredName: '', phone: '7700900123', phoneCountryCode: '+44', address: address('1 Example Mews', 'London', '', 'SW1A 1AA', 'United Kingdom') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'British citizen', citizenship: 'United Kingdom', securityClearance: 'SC' },
      preferences: { desiredSalary: '55000', salaryCurrency: 'GBP', noticePeriod: '1 month', willingToRelocate: false },
      diversity: { race: 'White', gender: 'Male', sexualOrientation: 'Gay' },
    },
    rows: [
      ['Do you hold a British passport?', YN, 'Yes', { review: true }], ['Do you have a valid British passport?', YN, BLANK], ['Do you hold an Irish passport?', YN, 'No'],
      ['Do you have the right to work in the UK?', YN, 'Yes'],
      ['Do you have the right to work in the UK?', ['Yes, without restriction', 'Yes, with a visa', 'No, I would need sponsorship'], 'Yes, without restriction'],
      ['Do you require visa sponsorship to work in the UK?', YN, 'No'],
      ['Do you have the right to work in the EU?', YN, BLANK],
      ['Do you have the right to work in Ireland?', YN, ['', 'Yes']],
      ['Salary expectations (£)', 'text', '55000'],
      ['Salary expectations (€)', 'text', BLANK],
      ['Salary expectations', 'text', 'GBP 55000'],
      ['Notice period', NOTICE, '1 month'],
      ['Postcode', 'text', 'SW1A 1AA'],
      ['Nationality', ['American', 'British', 'Indian', 'Pakistani'], 'British'],
      ['Nationality', 'text', ['United Kingdom', 'British']],
      ['What is your ethnic group?', ['Asian or Asian British', 'Black, African, Caribbean or Black British', 'Mixed or multiple ethnic groups', 'White', 'Other ethnic group', 'Prefer not to say'], 'White'],
      ['Which best describes your ethnicity?', ['Asian / Asian British', 'White British', 'White Irish', 'Any other White background', 'Prefer not to say'], ['', 'White British', 'Any other White background']],
      ['Sexual orientation', ['Bisexual', 'Gay man', 'Gay woman / Lesbian', 'Heterosexual / Straight', 'Prefer not to say'], 'Gay man'],
      ['Are you based in the UK?', YN, 'Yes'],
      ['Are you based in London or within commuting distance?', YN, 'Yes'],
      ['Phone country code', DIAL, 'United Kingdom (+44)'],
      ['Country', ['United States of America', 'United Kingdom of Great Britain and Northern Ireland', 'Ukraine'], 'United Kingdom of Great Britain and Northern Ireland'],
      ['Country', ['England', 'Northern Ireland', 'Scotland', 'Wales', 'Outside the UK'], ['', 'England']],
    ],
  },

  'German in Berlin': {
    profile: {
      personal: { firstName: 'Jona', middleName: '', lastName: 'Beispiel', preferredName: '', phone: '3023125000', phoneCountryCode: '+49', address: address('Musterstraße 1', 'Berlin', 'Berlin', '10115', 'Germany') },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'Citizen', citizenship: 'Germany', securityClearance: '' },
      preferences: { desiredSalary: '75000', salaryCurrency: 'EUR', noticePeriod: '3 months', earliestStartDate: '2027-04-01', willingToRelocate: false },
      skills: { technical: ['SQL'], certifications: [], spokenLanguages: [{ language: 'German', proficiency: 'Native' }, { language: 'English', proficiency: 'Fluent' }] },
    },
    rows: [
      ['Do you have an EU passport or German work visa/permit?', YN, 'Yes'], ['Do you hold an EU passport?', YN, 'Yes', { review: true }], ['Do you have a valid passport?', YN, BLANK], ['Do you hold a valid German passport?', YN, BLANK],
      ['Are you authorized to work in the EU?', YN, 'Yes'],
      ['Are you eligible to work in the Netherlands?', YN, 'Yes'],
      ['Do you need a visa or work permit to work in France?', YN, 'No'],
      ['Do you hold EU citizenship?', YN, 'Yes'],
      ['Are you eligible to work in the UK?', YN, BLANK],
      ['Do you require visa sponsorship to work in the U.S.?', ['I require H1B sponsorship or transfer', 'I require another visa (TN, OPT, etc.)', 'No visa requirements'], BLANK],
      ['Do you require visa sponsorship to work in the UK?', ['I need a visa', 'I do not need a visa'], BLANK],
      ['Do you require visa sponsorship to work in France?', ['I need a visa', 'I do not need a visa'], 'I do not need a visa'],
      ['Do you require visa sponsorship to work in Germany?', ['I need a visa', 'I need another permit', 'No visa requirements'], 'No visa requirements'],
      ['What is your work authorization status in the United States?', ['I am authorized to work for any employer', 'I require sponsorship', 'Other'], BLANK],
      ['Gehaltsvorstellung', 'text', 'EUR 75000'],
      ['Gehaltsvorstellung', 'number', '75000'],
      ['Gehaltsvorstellung (brutto/Jahr in €)', 'text', '75000'],
      ['Postleitzahl', 'text', '10115'],
      ['Nachname', 'text', 'Beispiel'],
      ['Sprichst du fließend Deutsch?', YN, ['', 'Yes']],
      ['Do you speak German at a C1 level or above?', YN, 'Yes'],
      ['What is your level of German?', ['A1', 'A2', 'B1', 'B2', 'C1', 'C2 / Native'], 'C2 / Native'],
      ['Notice period', NOTICE, '3 months or more'],
      ['Are you based in Berlin or willing to relocate?', YN, 'Yes'],
      ['Are you based in Munich or willing to relocate?', YN, 'No'],
      ['This is a hybrid position, which requires in person attendance a minimum of 3 days each week in Durham, NC; Addison, TX; or Walnut Creek, CA. Are you able to meet this requirement?', YN, 'No'],
      ['This role is based in our Munich office and requires attending the office three days a week. Can you do that?', YN, 'No'],
      ['Would you attend an on-site interview at our office in Munich?', YN, BLANK],
      ['Bundesland', ['Bayern', 'Berlin', 'Brandenburg', 'Hessen'], 'Berlin'],
      ['Land', ['Deutschland', 'Österreich', 'Schweiz'], 'Deutschland'],
      ['Staatsangehörigkeit', 'text', ['Germany', 'German', 'Deutsch', 'Deutschland']],
    ],
  },

  'someone who says yes to office, travel, shifts and checks': { profile: { screening: AGREEABLE }, job: IN_AUSTIN, rows: standing('AGREEABLE') },
  'someone who says no to all of them': { profile: { screening: RESERVED }, job: IN_AUSTIN, rows: standing('RESERVED') },
  'someone who would move for a job in the office': {
    profile: { screening: { onsite: true, onsiteDays: '3' }, preferences: { willingToRelocate: true } }, job: IN_NEW_YORK,
    rows: [
      ['We don’t offer relocation assistance for this role. Are you comfortable with this?', YN, BLANK],
      ['Are you comfortable relocating to Boston?', YN, 'Yes'], ['Are you okay with relocating for this role?', YN, 'Yes'], ['This role requires relocation to Boston. Are you comfortable with this?', YN, 'Yes'],
      ['Are you able to work from our Zurich office three days per week?', YN, 'Yes', { review: true }],
      ['Are you able to come into the office three days per week?', YN, 'Yes', { review: true }],
      ['Are you able to work in office five days per week?', YN, BLANK], ['Are you able to work in office five days per week?', YN, BLANK, { job: IN_AUSTIN }],
      ['Are you able to work in office 2-3 days per week?', YN, 'Yes', { job: IN_AUSTIN, review: false }], ['Are you okay with working from the office Monday through Friday?', YN, BLANK, { job: IN_AUSTIN }], ['Are you comfortable working full-time in the office?', YN, BLANK, { job: IN_AUSTIN }],
      ['Our team is in the office on Mondays, Tuesdays, Wednesdays and Thursdays. Does this work for you?', YN, BLANK, { job: IN_AUSTIN }], ['Our team is in the office on Tuesdays and Thursdays. Does this work for you?', YN, 'Yes', { job: IN_AUSTIN }],
      [TIED_TO_OFFICE, TIED_LIST, TIED_LIST[1]], ['Are you able to work from a Sierra office listed for this role?', LISTED_OFFICE, LISTED_OFFICE[1], { company: 'Sierra' }],
      ['Are you available to work from our office?', AVAILABLE_ONSITE, AVAILABLE_ONSITE[1]],
      ['In regard to work location, which of the following applies to you?', LINCOLN, LINCOLN[1]],
      ['Are you willing and able to come into our downtown San Francisco office 3 days per week?', DOWNTOWN, DOWNTOWN[1]],
      ['This role requires in-office work three days per week (Mon, Wed, Thurs). Do you acknowledge and agree to this requirement?', HERE_OR_MOVE, HERE_OR_MOVE[1]],
      // Where they will be, for somebody who would move
      ['Will you be based in New York by the start date?', YN, 'Yes', { review: true }], ['Are you based in New York?', YN, 'No'],
      ['Will you be residing in the Netherlands for the entire duration of the internship (1 March 2027 – 31 August 2027), without the need for relocation during this period?', YN, 'No'],
    ],
  },
  'someone who only said how much travel is fine': {
    profile: { screening: { travel: true } }, job: IN_AUSTIN,
    rows: [
      ['Are you willing to travel up to 25% of the time?', YN, 'Yes', { review: true }], ['Are you willing to travel up to 50% of the time?', YN, BLANK], ['Are you willing to travel?', YN, 'Yes', { review: false }],
      ['What percentage of the time are you willing to travel?', ['None', '10%', '25%', '50%', '75%', '100%'], BLANK], ['Are you available to work weekends?', YN, BLANK],
    ],
  },
  'someone who wants to work in an office, full-time': {
    profile: { screening: { onsite: true, remote: false }, preferences: { currentSalary: '95000', employmentType: 'Full-time' } }, job: IN_AUSTIN,
    rows: [
      ['Are you comfortable working in a remote setting?', YN, 'No'], ['Are you able to work remotely?', YN, 'No'], ['Are you comfortable working in an onsite setting?', YN, 'Yes'],
      ['Preferred work arrangement', ['Remote', 'Hybrid', 'On-site', 'No preference'], BLANK], ['Preferred work arrangement', ['Remote', 'On-site'], 'On-site'], ['Which workplace types are you open to?', multi(['Remote', 'Hybrid', 'On-site']), 'Hybrid | On-site'],
      ['What is your current salary?', 'text', '95000'], ['Current salary', 'text', '95000'], ['What is your current CTC?', 'text', '95000'], ['Current Total salary - الراتب الإجمالي الحالي', 'text', '95000'], ['What is your present CTC', 'text', '95000'], ['Current base salary', 'number', '95000'],
      ['What is your current salary?', ['Below $50,000', '$50,000 - $90,000', '$90,000 - $120,000', 'Above $120,000'], '$90,000 - $120,000'],
      ...['Current salary (EUR)', 'What is your current CTC in Lacs?'].map((q) => [q, 'text', BLANK]), ['What is your current salary?', 'text', BLANK, { job: { country: 'Australia' } }], ['Current monthly salary', 'text', '7917'],
      ['Desired salary', 'text', '110000'], ['What are your current salary expectations?', 'text', '110000'],
      ['Current Variable Remuneration', 'text', BLANK], ['Current bonus', 'text', BLANK], ['Current salary currency', ['USD', 'EUR'], ['', 'USD']], ['Reason for leaving your current salary?', 'text', BLANK], ['What was your last salary?', 'text', BLANK], ['Salary', 'text', BLANK, { section: 'experience', sectionIndex: 1 }],
      ['Desired employment type', ['Full-time', 'Part-time', 'Contract'], 'Full-time'], ['What type of employment are you looking for?', ['Permanent', 'Fixed-term', 'Freelance'], ['', 'Permanent']], ['Employment type', ['Part Time', 'Full Time'], 'Full Time'],
      ['Are you looking for full-time or part-time work?', ['Full-time', 'Part-time', 'Either'], 'Full-time'], ['What type of position are you seeking?', multi(['Full Time', 'Part Time', 'Internship']), 'Full Time'], ['Employment type', ['Part Time', 'Full Time'], BLANK, { section: 'experience', sectionIndex: 0 }],
      ['Are you looking for a full-time position?', YN, 'Yes'], ['Are you interested in part-time work?', YN, BLANK],
      // Too far, not moving, and no wish to work from home: nothing on these lists is true
      ['In regard to work location, which of the following applies to you?', LINCOLN, BLANK, { job: NO_PLACE }], [PACKAGE, PACKAGE_LIST, BLANK, { job: NO_PLACE }],
    ],
  },
  'someone in the suburbs of a city in the next state': {
    profile: { personal: { address: { line1: '55 River Street', line2: '', city: 'Jersey City', state: 'New Jersey', zip: '07302', country: 'United States' } }, screening: { onsite: true, remote: true } }, job: IN_NEW_YORK,
    rows: [
      ['Are you able to work from our New York office three days per week?', YN, 'Yes', { review: true }], ['Are you able to work from our NYC HQ at least 2 days/week?', YN, 'Yes', { review: true, job: NO_PLACE }],
      ['Are you able to work in office five days per week?', YN, 'Yes', { review: true }], ['Are you able to work from our San Francisco office three days per week?', YN, 'No'],
    ],
  },
  'someone open to any place of work': {
    profile: { screening: { onsite: true, remote: true } }, job: IN_AUSTIN,
    rows: [
      ['Preferred work arrangement', ['Remote', 'Hybrid', 'On-site', 'No preference'], 'No preference'], ['Preferred work arrangement', ['Remote', 'Hybrid', 'On-site'], BLANK],
      ['Which workplace types are you open to?', multi(['Remote', 'Hybrid', 'On-site']), 'Remote | Hybrid | On-site'], ['What is your preferred work environment?', ['Fully remote', 'Hybrid', 'In-office', 'Flexible'], 'Flexible'],
      ['Work arrangement', ['Remote', 'Hybrid', 'On-site'], BLANK, { section: 'experience', sectionIndex: 0 }],
    ],
  },
  'someone who only works from home': {
    profile: { screening: { onsite: false, remote: true } }, job: IN_AUSTIN,
    rows: [
      ['Preferred work arrangement', ['Remote', 'Hybrid', 'On-site', 'No preference'], 'Remote'], ['Which workplace types are you open to?', multi(['Remote', 'Hybrid', 'On-site']), 'Remote'],
      ['Are you available to work from our office?', AVAILABLE_ONSITE, AVAILABLE_ONSITE[3]], ['Are you comfortable working in a hybrid setting?', YN, 'No'],
    ],
  },
  'someone who discloses': {
    profile: {
      personal: { pronouns: 'She/her' },
      diversity: { gender: 'Female', transgender: 'Yes', sexualOrientation: 'Bisexual', race: 'Two or More Races', hispanicOrLatino: 'Yes', veteranStatus: 'I am a protected veteran', disabilityStatus: 'Yes, I have a disability' },
    },
    rows: [
      ['Veteran Status', ['I am not a protected veteran', 'I identify as one or more of the classifications of a protected veteran', "I don't wish to answer"], 'I identify as one or more of the classifications of a protected veteran'],
      ['Are you a veteran?', YN, 'Yes'],
      ['Voluntary Self-Identification of Disability', ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'], 'Yes, I have a disability, or have had one in the past'],
      ['Are you Hispanic/Latino?', ['Yes', 'No', 'Decline To Self Identify'], 'Yes'],
      ['Race', ['American Indian or Alaska Native', 'Asian', 'Black or African American', 'Hispanic or Latino', 'White', 'Two or More Races', 'Decline To Self Identify'], ['Hispanic or Latino', 'Two or More Races']],
      ['Do you identify as transgender?', ['Yes', 'No', 'I prefer not to say'], 'Yes'],
      ['Do you identify as a member of the LGBTQ+ community?', ['Yes', 'No', 'Prefer not to say'], 'Yes'],
      ['Sexual orientation', ['Asexual', 'Bisexual', 'Gay', 'Heterosexual', 'Lesbian', 'I prefer to self-describe', 'I prefer not to say'], 'Bisexual'],
      ['Gender', ['Male', 'Female', 'Decline To Self Identify'], 'Female'],
      ['Pronouns', ['He/Him', 'She/Her', 'They/Them'], 'She/Her'],
      // A veteran: which preference is theirs, only they know
      ["Are you claiming veterans' preference points?", CLAIMS, BLANK],
      ...each(['Are you claiming veterans preference?', 'Do you have a service-connected disability rating from the VA?', 'Are you a disabled veteran?', 'Have you received a Purple Heart?'], YN, BLANK),
      ...each(['Branch of Service', 'Dates of Military Service', 'Rank at Discharge'], 'text', BLANK),
    ],
  },

  'someone with a disability who never served': {
    profile: { diversity: { disabilityStatus: 'Yes, I have a disability, or have had one in the past', veteranStatus: 'I am not a veteran' } },
    rows: [
      ['Do you have a disability?', YN, 'Yes'],
      ...each(['Do you have a severe disability?', 'Are you registered disabled?', 'Do you have a disability certificate?', 'Are you a person with a recognized disability?'], YN, BLANK),
      ...each(['Schwerbehinderung vorhanden?', 'Haben Sie eine Schwerbehinderung?'], ['Ja', 'Nein'], BLANK),
      ['¿Tienes alguna discapacidad?', ['Sí', 'No'], 'Sí'],
      ['Are you a veteran of the United States Armed Forces who was honorably discharged?', YN, 'No'],
      ['Veteran Status', ['Veteran', 'Non-Veteran', 'Decline to Answer'], 'Non-Veteran'],
      ['Select Your Veteran Status', ['Disabled Veteran', 'Other Protected Veteran', 'Not a Veteran', 'Prefer not to answer'], 'Not a Veteran'],
      // Preference is for those who served. One's own disability earns no points.
      ["Are you claiming veterans' preference points?", CLAIMS, CLAIMS[0]],
      ["Veterans' Preference Status", ['Veteran - DD214 Attached', 'Disabled Veteran - DD214 and letter from the VA attached', 'Surviving Spouse of a Disabled Veteran', 'None of the above'], 'None of the above'],
      ["Veterans' Preference", ['5 point preference', '10 point preference (service-connected disability)', '10 point preference (compensable disability of 30% or more)', 'Not applicable'], 'Not applicable'],
      ...each(['Are you claiming veterans preference?', 'Do you have a service-connected disability rating from the VA?', 'Are you a disabled veteran?', 'Do you have a VA disability rating of 30% or more?', 'Have you received a Purple Heart?'], YN, 'No'),
      ...each(['Are you the spouse of a disabled veteran or the unremarried widow or widower of a veteran?', 'Are you the child of a disabled veteran?'], YN, BLANK),
      ...each(['Branch of Service', 'Dates of Military Service', 'Rank at Discharge', 'Type of Discharge', 'Military Service (dates)', 'Branch of the Armed Forces', 'VA disability rating (percent)', 'Veterans preference points claimed'], 'text', BLANK),
      ...each(['Branch', 'Rank', 'Start Date', 'End Date'], 'text', BLANK, { section: 'military' }),
      ['Veteran Status', 'text', ['No', 'I am not a veteran']],
    ],
  },

  'someone who declines': {
    profile: {
      personal: { pronouns: 'Decline to self-identify' },
      diversity: { gender: 'Decline to self-identify', transgender: 'Decline to self-identify', sexualOrientation: 'Decline to self-identify', race: 'Decline to self-identify', hispanicOrLatino: 'Decline to self-identify', veteranStatus: 'Decline to self-identify', disabilityStatus: 'Decline to self-identify' },
    },
    rows: [
      ['Gender', ['Male', 'Female', 'Decline To Self Identify'], 'Decline To Self Identify'],
      ['Gender', ['Man', 'Woman', 'Non-binary', "I'd rather not say"], "I'd rather not say"],
      ['Gender', ['Male', 'Female'], BLANK],
      ['Race', ['Asian', 'Black or African American', 'White', 'I choose not to disclose'], 'I choose not to disclose'],
      ['Are you Hispanic/Latino?', ['Yes', 'No', 'Decline To Self Identify'], 'Decline To Self Identify'],
      ['Are you Hispanic/Latino?', YN, BLANK],
      ['Veteran Status', ['I am not a protected veteran', 'I identify as one or more of the classifications of a protected veteran', "I don't wish to answer"], "I don't wish to answer"],
      ['Voluntary Self-Identification of Disability', ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'], 'I do not want to answer'],
      ['Do you identify as transgender?', ['Yes', 'No', 'I prefer not to say'], 'I prefer not to say'],
      ['Do you identify as a member of the LGBTQ+ community?', ['Yes', 'No', 'Prefer not to say'], 'Prefer not to say'],
      ['Pronouns', ['He/Him', 'She/Her', 'They/Them', 'Prefer not to say'], 'Prefer not to say'],
      ['Gender', 'text', 'Prefer not to say'],
    ],
  },

  'engineer in Bengaluru': {
    blank: true,
    profile: {
      personal: { firstName: 'Ananya', lastName: 'Musterkar', email: 'ananya@example.com', phone: '9000000000', phoneCountryCode: '+91', address: address('14, 3rd Cross, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'India') },
      experience: [job('Kaveri Sample Works', 'Software Engineer II', 'Bengaluru, Karnataka', '2022-07', ''), job('Deccan Sample Labs', 'Software Engineer', 'Pune, IN', '2020-06', '2022-06')],
      education: [school('Example Technological University', "Bachelor's", 'Computer Science and Engineering', '2016-08', '2020-05', { gpa: '8.4' })],
      skills: { technical: ['Java'], certifications: [], spokenLanguages: [{ language: 'Kannada', proficiency: 'Native' }, { language: 'English', proficiency: 'Fluent' }, { language: 'Tamil', proficiency: '' }] },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: true, visaStatus: 'None', citizenship: 'India', securityClearance: 'None' },
      preferences: { desiredSalary: '3500000', salaryCurrency: 'INR', noticePeriod: '60 days', willingToRelocate: true, over18: true, howDidYouHear: 'LinkedIn' },
    },
    job: IN_US,
    rows: [
      ['This role is based out of our Boston, MA office. You will need to be within a commutable distance to the office. Are you comfortable with this requirement?', YN, 'Yes', { review: true }], ['Are you comfortable being based within commuting distance of our Boston office?', YN, 'Yes', { review: true }], ['Candidates must be located in the United States. Do you meet this requirement?', YN, 'No'],
      // A job in another country: what its people are, this applicant is not. The last choices say so and may be taken.
      ...workRights(['', SOURCES[3]], ['', RIGHTS[3]], ['', POSITION[1]], BLANK, ['', 'No'], BLANK, US_PERSON_LIST[2], ['', CITIZENSHIPS[5]]),
      ['Are you a citizen or permanent resident of the country where this job is based?', YN, ['', 'No']],
      ['What is your visa status?', 'text', BLANK],
      ['Are you legally authorized to work in the country where this job is located?', YN, BLANK],
      // The same questions at home
      [SOURCE, SOURCES, SOURCES[0], { job: { country: 'India' } }],
      [RIGHT, RIGHTS, RIGHTS[0], { job: { country: 'India' } }],
      ['Are you legally authorized to work in the country where this job is located?', YN, 'Yes', { job: { country: 'India' } }],
      ['Will you now or in the future require sponsorship to work in India?', YN, 'No'],
      ['Will you now or in the future require visa sponsorship?', YN, 'No', { job: { country: 'India' } }],
      // Nobody knows where the job is: what the applicant said about sponsorship counts, they had jobs abroad in mind.
      ...workRights(['', SOURCES[3]], ['', RIGHTS[3]], ['', POSITION[1]], ['', LOCATED_LIST[1]], ['', 'No'], BLANK, US_PERSON_LIST[2], ['', CITIZENSHIPS[5]]).map((row) => [...row, { job: {} }]),
      ['Are you legally authorized to work in the country where this job is located?', YN, ['', 'Yes'], { job: {}, review: true }],
      ['Will you now or in the future require visa sponsorship?', YN, 'Yes', { job: {}, review: true }],
      ['Will you now or in the future require sponsorship for work authorization?', ['Yes, I require sponsorship for work authorization', 'No, I can work for any employer in the offer location without sponsorship'], 'Yes, I require sponsorship for work authorization', { job: {}, review: true }],
      ['Are you legally authorized to work in the country where this role is located, for any employer?', YN, ['', 'No'], { job: {}, review: true }],
      ['If you have a current work authorization/status, when does it expire? (Please enter N/A if you do not require work authorization.)', 'text', BLANK, { job: {} }],
      // … unless the question is about the country they live in
      ['Do you, now or in the future, require sponsorship to work in the country you currently reside in?', YN, 'No', { job: {} }],
      ['Will you now or in the future require sponsorship for a visa to remain in your current location?', YN, 'No', { job: {} }],
      ['Do you now or in the future require visa sponsorship to continue working in your country of residence?', YN, 'No', { job: {} }],
      ['Are you legally authorized to work in the country where you live?', YN, 'Yes', { job: {} }],
      ['Do you require sponsorship to work in your desired location?', YN, 'Yes', { job: {}, review: true }],
      ['Visa Sponsorship', YN, 'Yes', { job: {}, review: true }], ['Visa Sponsorship', YN, 'No', { job: { country: 'India' } }],
      ['Are you legally authorized to work in that country without company support?', BY_PERMIT, ['', BY_PERMIT[3]], { job: {} }],
      ['Your authorization to work in the country where you live.', BY_PERMIT, BY_PERMIT[0], { job: {} }],
      [ONSITE, ONSITE_LIST, ONSITE_LIST[1]],
      [MOVE_IF_NOT, YN, 'Yes'],
      ['What is the minimum annual salary desired (in INR)?', RUPEES, 'Below ₹40,00,000', { job: { country: 'India' } }],
      // A box "in Lacs" wants 35 and not 3500000, which would be 35 billion rupees.
      ...['What is your expected CTC in Lacs per annum?', 'Expected CTC (in Lakhs)', 'Expected salary (LPA)', 'Expected annual CTC (INR Lakhs)', 'Minimum salary in lac'].flatMap((q) => [[q, 'text', '35', { job: { country: 'India' } }], [q, 'number', '35', { job: {} }]]),
      ['Expected CTC in crores', 'text', '0.35', { job: { country: 'India' } }], ['Expected monthly salary (INR)', 'text', '291667', { job: { country: 'India' } }],
      ['Expected CTC', ['0-15 Lacs', '15-30 Lacs', '30-50 Lacs', '50+ Lacs'], '30-50 Lacs', { job: { country: 'India' } }],
      ...['Expected salary', 'What is your expected CTC?'].map((q) => [q, 'text', '3500000', { job: { country: 'India' } }]), ['Expected salary', 'text', 'INR 3500000', { job: {} }], ['Expected salary', 'text', BLANK],
      ['State', STATE_CODES, BLANK],
      ['State/Province', ['Goa', 'Karnataka', 'Kerala', 'Maharashtra'], 'Karnataka'],
      ['Highest Education Obtained', BAMBOO, 'College - Bachelor of Science', { review: true }],
      ['GPA', GPAS, BLANK], ['GPA', 'number', BLANK], ['GPA', 'text', '8.4'], ['CGPA (out of 10)', 'number', '8.4'],
      ['City', 'text', 'Pune', { section: 'experience', sectionIndex: 1 }],
      ['State', ['Illinois', 'Indiana', 'Iowa'], BLANK, { section: 'experience', sectionIndex: 1 }],
      ['Country', COUNTRIES, 'India', { section: 'experience', sectionIndex: 1 }],
      ['Are you fluent in Tamil?', YN, BLANK], ['Do you speak Tamil?', YN, 'Yes'],
      ['What is your level of Tamil?', ['None', 'Basic', 'Conversational', 'Fluent', 'Native'], BLANK],
      ['Are you fluent in English?', YN, 'Yes'],
      ['Full address', 'text', '14, 3rd Cross, Indiranagar, Bengaluru, Karnataka 560038, India'],
    ],
  },

  'nurse in London': {
    blank: true,
    profile: {
      personal: { firstName: 'Siobhán', middleName: 'Mary', lastName: "O'Sample", email: 'siobhan@example.com', phone: '07700 900123', phoneCountryCode: '+44', address: address('14 Elm Grove', 'London', 'Greater London', 'SW9 8HE', 'United Kingdom') },
      experience: [job('St Agnes Sample Hospital', 'Staff Nurse', 'London', '2019-09', '')],
      education: [school('Sample College London', "Bachelor's", 'Adult Nursing', '2013-09', '2016-07', { gpa: '2:1' })],
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'British citizen', citizenship: 'British', securityClearance: 'None' },
      preferences: { desiredSalary: '42000', salaryCurrency: 'GBP', noticePeriod: '3 months', willingToRelocate: false, over18: true },
    },
    job: IN_US,
    rows: [
      ...workRights(['', SOURCES[3]], ['', RIGHTS[3]], ['', POSITION[1]], BLANK, ['', 'No'], BLANK, US_PERSON_LIST[2], ['', CITIZENSHIPS[5]]),
      [SOURCE, SOURCES, SOURCES[0], { job: { country: 'United Kingdom' } }],
      ['Are you a British citizen?', YN, 'Yes'],
      ['Will you now or in the future require sponsorship for employment?', YN, ['', 'No'], { job: {}, review: true }],
      ['GPA', GPAS, BLANK], ['GPA', 'number', BLANK], ['GPA', 'text', '2:1'],
      ['Degree classification', ['First class', 'Upper second class (2:1)', 'Lower second class (2:2)', 'Third class'], ['', 'Upper second class (2:1)']],
      ['Highest Education Obtained', BAMBOO, 'College - Bachelor of Science', { review: true }],
      [ONSITE, ONSITE_LIST, BLANK], // will not move, and never said "remote only"
      [MOVE_IF_NOT, YN, 'No'],
    ],
  },

  'permanent resident of Canada': {
    blank: true,
    profile: {
      personal: { firstName: 'Maricel', lastName: 'Dela Muestra', email: 'maricel@example.com', phone: '416-555-0132', phoneCountryCode: '+1', address: address('88 Example Ave', 'Toronto', 'ON', 'M5V 2T6', 'Canada') },
      experience: [job('Maple Sample Health', 'Registered Nurse', 'Toronto, CA', '2019-05', ''), job('Manila Sample Center', 'Staff Nurse', 'Manila, Philippines', '2014-06', '2018-12')],
      // Ticked "needs sponsorship" with jobs in the United States in mind
      workAuthorization: { authorizedToWork: true, requiresSponsorship: true, visaStatus: 'Permanent resident of Canada', citizenship: 'Philippines', securityClearance: 'None' },
      preferences: { desiredSalary: '95000', salaryCurrency: 'CAD', noticePeriod: '4 weeks', willingToRelocate: true, over18: true },
    },
    job: IN_US,
    rows: [
      ...workRights(['', SOURCES[3]], ['', RIGHTS[3]], ['', POSITION[1]], BLANK, ['', 'No'], BLANK, US_PERSON_LIST[2], ['', CITIZENSHIPS[5]]),
      ['Do you hold a U.S. green card?', YN, 'No'],
      ['Will you now or in the future require sponsorship for employment in Canada?', YN, 'No'],
      ['Will you today, or in the future, need employer assistance in obtaining Canadian work authorization?', YN, 'No'],
      ['Are you legally entitled to work in Canada?', YN, 'Yes'],
      ['Are you a Canadian citizen or permanent resident?', YN, 'Yes'],
      ['Are you a Canadian citizen?', YN, 'No'],
      [SOURCE, SOURCES, SOURCES[0], { job: { country: 'Canada' } }],
      ['Will you now or in the future require visa sponsorship?', YN, 'No', { job: { country: 'Canada' } }],
      ['Will you now or in the future require visa sponsorship?', YN, 'Yes', { job: {}, review: true }],
      ['In what countries do you have the unrestricted right to work?', 'text', 'Canada, Philippines'],
      ['State', STATE_CODES, BLANK],
      ['State', ['California', 'Ontario', 'Texas'], 'Ontario', { section: 'experience', sectionIndex: 0 }],
      ['Country', COUNTRIES, 'Canada', { section: 'experience', sectionIndex: 0 }],
    ],
  },

  'master electrician in Munich': {
    blank: true,
    profile: {
      personal: { firstName: 'Jürgen', lastName: 'Mustermann', email: 'juergen@example.com', phone: '0151 23456789', phoneCountryCode: '+49', address: address('Lindenstraße 12a', 'München', 'Bayern', '80331', 'Germany') },
      experience: [job('Elektro Beispiel GmbH', 'Elektromeister', 'München', '2015-04', '')],
      education: [school('Handwerkskammer Musterstadt', 'Other', 'Elektrotechnikermeister (Meisterbrief)', '2013-01', '2014-12'), school('Berufsschule Musterstadt', 'High School', 'Elektroniker (Ausbildung)', '2003-09', '2006-08')],
      skills: { technical: ['KNX'], certifications: [], spokenLanguages: [{ language: 'German', proficiency: 'Native' }, { language: 'Polish', proficiency: 'Grundkenntnisse' }] },
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'EU citizen', citizenship: 'German', securityClearance: '' },
      preferences: { desiredSalary: '62.000', salaryCurrency: 'EUR', noticePeriod: '3 Monate zum Quartalsende', willingToRelocate: false, over18: true, earliestStartDate: '2027-04-03' },
    },
    rows: [
      ['Highest Education Obtained', BAMBOO, ['', 'Other', 'High School'], { review: true }],
      ["Do you have a master's degree?", YN, ['', 'No']],
      [CONFERRED, CONFERRED_LIST, CONFERRED_LIST[8]],
      ['State', STATE_CODES, BLANK],
      ['Bundesland', ['Baden-Württemberg', 'Bayern', 'Berlin', 'Hessen'], 'Bayern'],
      ['Desired salary (EUR)', 'number', '62000'],
      ['Kündigungsfrist', ['1 Monat', '3 Monate', '6 Monate'], '3 Monate'],
      ['Notice period', ['Immediately', '1 month', '2 months', '3 months', 'More than 3 months'], '3 months'],
      ['Are you fluent in English?', YN, BLANK], // never said a word about English
      ['Are you fluent in Polish?', YN, ['', 'No']],
      ['Will you now or in the future require sponsorship for employment?', YN, ['', 'No'], { job: {}, review: true }],
      ['Will you now or in the future require sponsorship for employment?', YN, 'No', { job: { country: 'Germany' }, review: false }],
      ['Are you legally authorized to work in the European Union?', YN, 'Yes'],
      // One job and no degree of a university: there is no job before it, and no graduate school.
      ['Most recent employer', 'text', 'Elektro Beispiel GmbH'], ['Previous employer', 'text', BLANK], ['Previous job title', 'text', BLANK], ['Employer 2', 'text', BLANK],
      ['When did you graduate?', 'text', ['12/2014', 'December 2014', '2014-12', '12.2014']], ['High school name', 'text', 'Berufsschule Musterstadt'], ['Graduate school', 'text', BLANK],
      // Dates as the page wants them
      ['Eintrittsdatum', 'text', '03.04.2027', { placeholder: 'TT.MM.JJJJ' }], ['Eintrittsdatum (TT.MM.JJJJ)', 'text', '03.04.2027'], ['Gewenste startdatum', 'text', '03-04-2027', { placeholder: 'DD-MM-JJJJ' }],
      ['Date de disponibilité', 'text', '03/04/2027', { placeholder: 'jj/mm/aaaa' }], ['Fecha de incorporación', 'text', '03/04/2027', { placeholder: 'dd/mm/aaaa' }], ['Data di inizio', 'text', '03/04/2027', { placeholder: 'gg/mm/aaaa' }],
      ['Earliest start date', 'text', '03.04.2027', { placeholder: 'DD.MM.RRRR' }], ['Earliest start date', 'text', '2027-04-03', { placeholder: 'RRRR-MM-DD' }], ['Earliest start date', 'text', '03.04.2027', { placeholder: 'dd.mm.åååå' }],
      ['Earliest start date', 'text', '2027-04-03', { placeholder: 'ÅÅÅÅ-MM-DD' }], ['Earliest start date', 'text', '03.04.2027', { placeholder: 'ДД.ММ.ГГГГ' }], ['Earliest start date', 'text', '04/2027', { placeholder: 'MM/JJJJ' }],
      ['Earliest start date', 'text', '03.04.2027', { placeholder: 'DD.MM.YYYY' }], ['Earliest start date', 'text', '04/03/2027', { placeholder: 'MM/DD/YYYY' }],
      ['Earliest start date', 'text', '03/04/2027', { placeholder: 'e.g. 25/12/2026' }], ['Earliest start date', 'text', '03-04-2027', { placeholder: '31-12-2026' }], ['Earliest start date', 'text', '04/03/2027', { placeholder: 'e.g. 12/31/2026' }],
      ['Earliest start date', 'text', '2027-04-03', { placeholder: '2026-12-31' }],
      ['Earliest start date', 'text', '03/04/2027', { hint: 'Format: DD/MM/YYYY' }], ['Earliest start date', 'text', '04/03/2027', { hint: 'Format: MM/DD/YYYY' }], ['Earliest start date', 'text', '03/04/2027', { hint: 'For example 27/03/2026' }],
    ],
  },

  'technician from Nashik': {
    blank: true,
    profile: {
      personal: { firstName: 'Asha', lastName: 'Sample', email: 'asha@example.com', phone: '9820055501', phoneCountryCode: '+91', address: address('12 Sample Road', 'Nashik', 'Maharashtra', '422001', 'India') },
      experience: [job('Godavari Sample Tools', 'Technician', 'Nashik, IN', '2021-02', '')],
      education: [school('Sample Polytechnic', "Bachelor's Degree", 'Mechanical Engineering', '2016-07', '2020-05', { location: 'Nashik, IN' })],
      skills: { technical: [], certifications: [], spokenLanguages: [{ language: 'Marathi', proficiency: 'Native' }, { language: 'Hindi', proficiency: '' }] },
      preferences: { howDidYouHear: 'A friend' },
    },
    rows: [
      ['Country', ['Canada', 'India', 'United States'], 'India', { section: 'experience', sectionIndex: 0 }],
      ['State', STATE_CODES, BLANK, { section: 'experience', sectionIndex: 0 }],
      ['City', 'text', 'Nashik', { section: 'experience', sectionIndex: 0 }],
      ['Country', ['Canada', 'India', 'United States'], 'India', { section: 'education', sectionIndex: 0 }],
      ['What is your level of Marathi?', LEVELS, 'Native'],
      ['What is your level of Hindi?', LEVELS, BLANK], ['What is your level of Hindi?', 'text', BLANK], // listed, but never said how well
      ['What is your level of English?', LEVELS, BLANK], // not listed: nobody applies in English without speaking some
      ['Rate your English proficiency', LEVELS, BLANK],
      ['Were you referred by a friend?', YN, 'Yes'],
      ['Were you referred by someone who works here?', YN, BLANK],
    ],
  },

  'analyst in São Paulo': {
    blank: true,
    profile: { personal: { firstName: 'Ana', lastName: 'Exemplo', email: 'ana@example.com', phone: '11 91234 5678', phoneCountryCode: '+55', address: address('Rua Exemplo 100', 'São Paulo', 'São Paulo', '01310-100', 'Brazil') } },
    rows: [
      ['Home Address CEP (Brazil Only)', 'text', '01310-100'], ['CEP', 'text', '01310-100'], ['Home Address (Brazil Only)', 'text', /Rua Exemplo 100/], ['Home Address PIN code', 'text', '01310-100'],
    ],
  },

  'veteran in Ottawa': {
    blank: true,
    profile: {
      personal: { firstName: 'Robin', lastName: 'Sample', email: 'robin@example.com', phone: '6135550144', phoneCountryCode: '+1', address: address('5 Sample Ave', 'Ottawa', 'Ontario', 'K1A 0B1', 'Canada') },
      diversity: { veteranStatus: 'I am a protected veteran' },
    },
    rows: [
      ['Are you a Canadian Armed Forces Veteran/Reservist or the spouse of a Canadian Armed Forces Veteran/Reservist?', CANADIAN_FORCES, CANADIAN_FORCES[0]],
    ],
  },

  'seventeen-year-old': {
    blank: true,
    profile: {
      personal: { firstName: 'Tyler', lastName: 'Placeholder', email: 'tyler@example.com', phone: '4085550155', phoneCountryCode: '+1', address: address('3 Example Ct', 'San Jose', 'CA', '95112', 'United States') },
      education: [school('Example Valley High School', 'High School', '', '2023-08', '2027-06', { gpa: '3.7' })],
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'US Citizen', citizenship: 'United States', securityClearance: '' },
      preferences: { desiredSalary: '18', salaryCurrency: 'USD', noticePeriod: '', willingToRelocate: false, over18: false, howDidYouHear: 'A friend' },
    },
    rows: [
      ['Are you at least 18 years old?', YN, 'No'],
      ['Are you under 18?', YN, 'Yes'],
      ...each(['Are you a minor?', 'Are you 17 years of age or younger?', 'Are you under the age of eighteen (18)?', 'Are you under 21 years of age?', 'Do you have less than a high school diploma?', 'Do you lack a high school diploma?'], YN, 'Yes'),
      ...each(['Are you over 18?', 'Are you 18 to 25 years old?', 'Are you twenty-one (21) or older?', 'Are you no younger than 18?', "Do you have more than a high school diploma?"], YN, 'No'),
      ...each(['Are you at least 16 years old?', 'Are you between the ages of 14 and 17?', 'Are you 16 or 17 years old?', 'Are you under 16?', 'Can you work at least 20 hours per week?', 'Can you lift at least 20 pounds?'], YN, BLANK), // how old exactly, the profile doesn't say
      ['Are you of legal working age?', YN, BLANK],
      ['Are you of legal age to work in the United States?', YN, BLANK],
      ['If you are under 18, can you provide required proof of your eligibility to work?', YN, BLANK],
      ['If you are under 18, can you furnish a work permit?', YN, BLANK],
      ['What is your expected graduation date?', TERMS, 'Spring/Summer 2027'],
      ['Desired annual salary', 'number', BLANK], // 18 an hour, but the profile doesn't say so
      ['Desired hourly rate', 'text', '18'],
      ['Do you have a high school diploma or GED?', YN, 'No'],
      // Told by a friend is not told by an employee.
      [HEARD, ['LinkedIn', 'Acme employee', 'Other'], ['', 'Other'], { review: true }],
      [HEARD, ['Company Website (Acme Careers)', 'Social media (Facebook, LinkedIn, Twitter, Instagram)', 'Acme Employee', 'Friend, family, colleague', 'Other'], 'Friend, family, colleague'],
      [HEARD, ['Referred by a current Acme employee', 'Referred by someone outside Acme (friend or former coworker)', 'LinkedIn job post'], 'Referred by someone outside Acme (friend or former coworker)'],
      [HEARD, ['Blog or news article', 'Company website', 'Current employee', 'LinkedIn', 'Other', 'Podcast'], ['', 'Other'], { review: true }],
      [HEARD, ['Advisor or Faculty referral', 'Attended a talk or conference', 'Former employee', 'Alumni', 'LinkedIn'], BLANK],
      [HEARD, ['Job Board', 'Referral', 'Social Media', 'Other'], ['Referral', 'Other']],
      ['Were you referred to this position by an existing Acme employee?', YN, BLANK],
      ['How did you hear about us?', 'text', 'A friend'],
    ],
  },

  'operations director in Atlanta, a veteran with ten jobs': {
    blank: true,
    profile: {
      personal: { firstName: 'Marcus', middleName: 'T.', lastName: 'Sampleton', email: 'marcus@example.com', phone: '(404) 555-0119', phoneCountryCode: '+1', address: address('17 Example Peachtree Rd', 'Atlanta', 'Georgia', '30303', 'United States') },
      experience: [
        job('Peach Example Logistics', 'Operations Director', 'Atlanta, GA', '2022-05', ''), job('Sampleton Consulting', 'Freelance Consultant', 'Atlanta, GA', '2017-01', ''),
        job('Summit Example Freight', 'Operations Manager', 'Marietta, GA', '2019-03', '2022-04'), job('Riverbend Example Foods', 'Shift Manager', 'Macon, GA', '2016-02', '2018-06'),
      ],
      education: [school('Georgia Example College', "Associate's", 'Logistics', '2010-08', '2012-05')],
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'US Citizen', citizenship: 'United States', securityClearance: 'None' },
      preferences: { desiredSalary: '$135,000', salaryCurrency: 'USD', noticePeriod: '1 month', willingToRelocate: false, over18: true },
      diversity: { gender: 'Male', race: 'Black or African American', hispanicOrLatino: 'No', veteranStatus: 'I am a protected veteran', disabilityStatus: 'No, I do not have a disability' },
    },
    rows: [
      ['Where do you currently live?', ['France', 'Georgia', 'Germany', 'Ghana', 'United Kingdom', 'United States', 'Uruguay'], 'United States'],
      ['In which country do you currently work?', ['Georgia', 'United States of America - Alabama', 'United States of America - Georgia', 'United States of America - Virgin Islands', 'Uruguay'], 'United States of America - Georgia'],
      ['Country', ['Georgia', 'United States'], 'United States'],
      ['State', STATE_CODES, 'Georgia'],
      ['Are you located in Georgia?', YN, ['', 'Yes']],
      ['Are you a Canadian Armed Forces Veteran/Reservist or the spouse of a Canadian Armed Forces Veteran/Reservist?', CANADIAN_FORCES, ['', CANADIAN_FORCES[3], 'No']],
      ['Are you a veteran or active member of the United States Armed Forces?', ['I am a veteran or active member', 'No, I am not a veteran or active member', "I don't wish to answer", 'I prefer to self-describe'], 'I am a veteran or active member'],
      ['Veteran Status', ['Decline to Answer', 'Not a Veteran', 'Veteran'], 'Veteran'],
      ['Veteran Status', ['I am a veteran', 'I am not a veteran'], 'I am a veteran'],
      ['Which best describes your veteran status?', ['Vietnam Era Veteran', 'Disabled Veteran', 'Recently Separated Veteran', 'I am not a veteran'], BLANK], // which kind, only Marcus knows
      ['Highest Education Obtained', BAMBOO, 'College - Associates', { review: false }],
      [CONFERRED, CONFERRED_LIST, CONFERRED_LIST[8]],
      // Two jobs held today: the one before is the first that ended.
      ['Current employer', 'text', 'Peach Example Logistics'], ['Previous employer', 'text', 'Summit Example Freight'], ['Most recent previous employer', 'text', 'Summit Example Freight'],
    ],
  },

  'green-card holder who is non-binary': {
    profile: {
      workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'Green Card', citizenship: 'Germany, Turkey', securityClearance: 'None' },
      diversity: { gender: 'Non-binary', transgender: 'Yes', sexualOrientation: 'Queer', race: 'White' },
    },
    rows: [
      ['Gender Identity (optional)', ['Man', 'Woman', 'Non-binary or third gender', 'Genderqueer', "I don't wish to answer"], 'Non-binary or third gender'],
      ['How do you identify? (gender identity)', ['Agender', 'Cis-man', 'Cis-woman', 'Gender Fluid', 'Genderqueer', 'Man', 'Non-Binary', 'Transgender', 'Trans non-binary', 'Woman', 'I prefer to self describe', "I don't wish to answer"], ['Non-Binary', 'Trans non-binary']],
      ['What gender identity do you most closely identify with?', multi(['Agender', 'Genderfluid', 'Gender non-conforming', 'Genderqueer', 'Female', 'Male', 'Non-binary', 'Not listed', "I don't wish to answer"]), 'Non-binary'],
      ['Voluntary Self-Identification of Gender and Gender Identity (Select one)', ['Agender', 'Bigender', 'Female', 'Genderfluid', 'Genderqueer', 'Male', 'Nonbinary', 'Transgender', 'Transgender-Female', 'Transgender-Male', "I don't wish to answer"], 'Nonbinary'],
      ['Gender Identity', ['Man', 'Woman', 'Transgender', 'Genderqueer', 'Gender-fluid', 'Non-binary', 'I identify as a gender identity not listed', "I don't wish to answer"], 'Non-binary'],
      ['Gender', ['Female', 'Genderqueer', 'Male', 'Prefer not to disclose'], ['', 'Genderqueer'], { review: true }],
      ['Geschlecht', ['männlich', 'weiblich', 'divers'], 'divers'],
    ],
  },

  'someone whose newest job stands last': {
    profile: {
      experience: [job('Contoso Retail', 'Data Analyst', 'Dallas, TX', '2018-06', '2021-02'), job('Fabrikam Stores', 'Clerk', 'Waco, TX', '2015-01', '2018-05'), job('Northwind Analytics', 'Senior Data Analyst', 'Austin, TX', '2021-03', '')],
    },
    rows: [
      ['Current company', 'text', 'Northwind Analytics'], ['Current job title', 'text', 'Senior Data Analyst'], ['Current or most recent employer', 'text', 'Northwind Analytics'], ['Company', 'text', 'Northwind Analytics'],
      ['Who is your current employer?', 'text', 'Northwind Analytics'], ['Where do you currently work?', 'text', 'Northwind Analytics'],
      ['Previous employer', 'text', 'Contoso Retail'], ['Previous job title', 'text', 'Data Analyst'],
      ['How many years of professional experience do you have?', ['0-2 years', '3-5 years', '6-9 years', '10+ years'], '10+ years'],
    ],
  },

  'someone with one job of seven months': {
    profile: { experience: [job('Harbor Example Robotics', 'Intern', 'Austin, TX', '2026-01', '2026-08')] },
    rows: [
      ['Total years of professional experience', ['No experience', 'Less than 1 year', '1-2 years', '3-5 years', '10+ years'], 'Less than 1 year'],
      ['Years of experience', ['None', '0-1 years', '1-3 years'], '0-1 years'],
      ['How many years of professional experience do you have?', ['0', '1', '2', '3'], ['', '0', '1'], { review: true }],
      ['Do you have at least 1 year of professional experience?', YN, 'No'],
      ['Previous employer', 'text', ['Harbor Example Robotics', '']],
      ['Current employer', 'text', ['', 'Harbor Example Robotics']],
    ],
  },

  'someone who forgot when an old job ended': {
    profile: { experience: [job('Harbor Example Robotics', 'Engineer', 'Austin, TX', '2024-12', ''), { ...job('Camp Example Pines', 'Counselor', 'Austin, TX', '2012-06', ''), current: false }] },
    rows: [
      ['Total years of professional experience', ['No experience', 'Less than 1 year', '1-2 years', '3-5 years', '10+ years'], '1-2 years'],
      ['Do you have at least 10 years of professional experience?', YN, 'No'],
    ],
  },

  'someone whose only links are "other" ones': {
    profile: { links: { linkedin: '', github: '', portfolio: '', website: '', twitter: '', other: [{ label: 'Blog', url: 'https://blog.example.com' }, { label: 'Kaggle', url: 'https://kaggle.example.com/x' }] } },
    rows: [['Website', 'text', 'https://blog.example.com'], ['LinkedIn profile', 'text', BLANK], ['Portfolio', 'text', BLANK]],
  },

  'an almost empty profile': {
    blank: true,
    profile: { personal: { firstName: 'Sam', lastName: 'Stub', email: 'sam.stub@example.com' } },
    rows: [
      ['First Name', 'text', 'Sam'],
      ['Full name', 'text', 'Sam Stub'],
      ['Email', 'text', 'sam.stub@example.com'],
      ...['Are you legally authorized to work in the United States?', 'Will you now or in the future require sponsorship?', 'Are you a U.S. citizen?', US_PERSON, 'Are you willing to relocate?', 'Are you based in New York?', 'Are you at least 18 years old?',
        'Do you have a disability?', 'Are you a veteran?', 'Are you Hispanic or Latino?', "Do you have a bachelor's degree?", 'Do you have 5+ years of experience?', 'Are you currently employed?', 'Have you ever worked for Acme?', 'Do you speak Spanish?',
        'Do you have experience with Python?', 'Can you start immediately?', 'Do you hold an active security clearance?', 'Are you currently enrolled in school?'].map((q) => [q, YN, BLANK]),
      ...['Phone', 'Address', 'City', 'LinkedIn', 'Website', 'Current company', 'Current title', 'School', 'GPA', 'Desired salary', 'Notice period', 'Earliest start date', 'Years of experience', 'Visa status', 'Citizenship', 'Preferred name (if different)'].map((q) => [q, 'text', BLANK]),
      ['Country', COUNTRIES, BLANK],
      ['Phone country code', DIAL, BLANK],
      ['Highest level of education', DEGREES, BLANK],
      ['Gender', ['Male', 'Female', 'Decline To Self Identify'], 'Decline To Self Identify'], // the dashboard starts on "decline"
      ['Which languages do you speak?', multi(['English', 'French', 'Spanish']), BLANK],
      ['Resume/CV', 'file', BLANK],
    ],
  },
};

/**
 * One detail, as different people write it. `put` lays it into the profile; `asks` are the
 * questions; each line of `said`: [what was written, the expected answer to every question…].
 */
export const SAID = {
  'the visa status in the applicant’s own words': {
    put: (visaStatus, citizenship) => ({ workAuthorization: { visaStatus, citizenship, requiresSponsorship: false } }),
    asks: [['Are you a U.S. person (citizen, green card holder, refugee or asylee)?', YN], ['What is your current work authorization status?', PERMITS], ['Do you have a green card?', YN]],
    said: [
      [['Indian national on H-1B', 'India'], 'No', PERMITS[2], 'No'],
      [['Citizen of India, H1B visa', 'India'], 'No', PERMITS[2], 'No'],
      [['H-1B (green card pending)', 'India'], 'No', PERMITS[2], 'No'],
      [['H-1B, waiting for my green card', 'India'], 'No', PERMITS[2], 'No'],
      [['H-1B, applied for permanent residency', 'India'], 'No', PERMITS[2], 'No'],
      [['Green card application in process', 'Mexico'], BLANK, BLANK, ['', 'No']],
      [['GC (EB-2)', 'India'], 'Yes', PERMITS[1], 'Yes'],
      [['GC', 'India'], 'Yes', PERMITS[1], 'Yes'],
      [['LPR', 'Philippines'], 'Yes', PERMITS[1], 'Yes'],
      [['US PR', 'Philippines'], 'Yes', PERMITS[1], 'Yes'],
      [['Permanent Resident', 'Philippines'], 'Yes', PERMITS[1], 'Yes'],
      [['Conditional green card', 'Brazil'], 'Yes', PERMITS[1], 'Yes'],
      [['GC EAD', 'India'], ['', 'No'], ['', PERMITS[4]], ['', 'No']],
      [['H4 EAD', 'India'], 'No', ['', PERMITS[4]], 'No'],
      [['US citizen', 'United States'], 'Yes', PERMITS[0], 'No'],
      [['Naturalized citizen', 'United States'], 'Yes', PERMITS[0], 'No'],
      [['Citizen', ''], 'Yes', PERMITS[0], 'No'],
      [['American', 'United States'], 'Yes', PERMITS[0], 'No'],
      [['Asylum pending', 'Venezuela'], ['', 'No'], BLANK, ['', 'No']],
      [['', 'India'], BLANK, BLANK, BLANK],
      [['It is complicated', 'India'], BLANK, BLANK, BLANK],
    ],
  },
  'the desired salary in the applicant’s own words': {
    put: (desiredSalary, salaryPeriod = '') => ({ preferences: { desiredSalary, salaryPeriod } }),
    asks: [['Expected annual salary (USD)', 'number'], ['What is your desired annual salary?', ['Under $50,000', '$50,000 - $100,000', '$100,000 - $150,000', '$150,000+']], ['Expected monthly salary (USD)', 'number'], ['Desired hourly rate (USD)', 'number']],
    said: [
      ['110000', '110000', '$100,000 - $150,000', '9167'],
      ['80-90k', '80000', '$50,000 - $100,000', '6667'],
      ['$80,000 - $90,000', '80000', '$50,000 - $100,000', '6667'],
      ['110-120k', '110000', '$100,000 - $150,000', '9167'],
      ['between 80k and 95k', '80000', '$50,000 - $100,000', '6667'],
      ['120k', '120000', '$100,000 - $150,000', '10000'],
      ['120.000', '120000', '$100,000 - $150,000', '10000'],
      ['$135,000 plus bonus', '135000', '$100,000 - $150,000', '11250'],
      ['$45/hour', '93600', '$50,000 - $100,000', '7800', '45'],
      ['45 per hour', '93600', '$50,000 - $100,000', '7800', '45'],
      ['5000/month', '60000', '$50,000 - $100,000', '5000'],
      ['5,000 USD monthly', '60000', '$50,000 - $100,000', '5000'],
      [['5000', 'month'], '60000', '$50,000 - $100,000', '5000'],
      ['45', BLANK, BLANK, BLANK, '45'],
      ['Negotiable', BLANK, BLANK, BLANK, BLANK],
      ['depends on the role', BLANK, BLANK, BLANK, BLANK],
    ],
  },
  'the notice period in the applicant’s own words': {
    put: (noticePeriod) => ({ preferences: { noticePeriod } }),
    asks: [['Notice period (in weeks)', 'number'], ['Notice period', NOTICE], ['Notice period in days', 'number'], ['What is your notice period?', 'text'], ['Kündigungsfrist (Monate)', 'number'], ['Notice period in months', 'text']],
    said: [
      ['2 weeks', '2', '2 weeks', '14', '2 weeks', '0.5', '0.5'],
      ['1 week', '1', '1 week', '7', '1 week', '0.25', '0.25'],
      ['2 days', '0.25', undefined, '2', '2 days', BLANK, '2 days'], // too short for a part of a month
      ['30 days', '4', '1 month', '30', '30 days', '1', '1'],
      ['30 dias', '4', '1 month', '30', '30 dias'],
      ['4 Wochen', '4', '1 month', '28', '4 Wochen'],
      ['1 mois', '4', '1 month', '30', '1 mois'],
      ['3 Monate zum Quartalsende', '13', '3 months or more', '90', '3 Monate zum Quartalsende', '3', '3'],
      ['60 days', '9', '2 months', '60', '60 days', '2', '2'],
      ['15', BLANK, BLANK, BLANK, '15', BLANK], // of what?
      ['Immediately', '0', 'Immediately available', '0', 'Immediately', '0', '0'],
    ],
  },
  'a grade from any system': {
    put: (gpa) => ({ education: [school('Example University', 'Bachelor of Science', 'Physics', '2016-08', '2020-05', { gpa })] }),
    asks: [['GPA', GPAS], ['GPA', 'number'], ['GPA', 'text']],
    said: [
      ['3.7', '3.5 - 3.79', '3.7', '3.7'], ['3.6/4.0', '3.5 - 3.79', '3.6', '3.6/4.0'], ['3,8', '3.8 - 4.0', '3.8', '3,8'], ['3.9 / 4', '3.8 - 4.0', '3.9', '3.9 / 4'], ['2.8', 'Below 3.0', '2.8', '2.8'],
      ['8.4', BLANK, BLANK, '8.4'], ['8.4/10', BLANK, BLANK, '8.4/10'], ['2:1', BLANK, BLANK, '2:1'], ['1,3', BLANK, BLANK, '1,3'], ['1,3 (sehr gut)', BLANK, BLANK, '1,3 (sehr gut)'], ['85%', BLANK, BLANK, '85%'], ['First class', BLANK, BLANK, 'First class'], ['4.5/5', BLANK, BLANK, '4.5/5'],
    ],
  },
  'a degree as people name it, over BambooHR’s list': {
    put: (degree, fieldOfStudy) => ({ education: [school('Example University', degree, fieldOfStudy, '2016-08', '2020-05')] }),
    asks: [['Highest Education Obtained', BAMBOO]],
    said: [
      [['Bachelor of Science', 'Mathematics'], 'College - Bachelor of Science'], [['Master of Science', 'Statistics'], 'College - Master of Science'], [['BA', 'History'], 'College - Bachelor of Arts'], [['MBA', 'Finance'], 'College - Master of Business Administration'],
      [["Bachelor's", 'Computer Science'], 'College - Bachelor of Science'], [["Bachelor's", 'History'], 'College - Bachelor of Arts'], [["Bachelor's", ''], BLANK], [["Bachelor's", 'Hospitality'], ['', 'College - Bachelor of Science', 'College - Bachelor of Arts']],
      [["Master's", 'Data Science'], 'College - Master of Science'], [["Master's", 'Business Administration'], 'College - Master of Business Administration'],
      [['B.Tech (CSE)', 'Computer Science & Engineering'], 'College - Bachelor of Science'], [['B.E.', 'Mechanical'], ['', 'College - Bachelor of Science']], [['BEng', 'Civil Engineering'], 'College - Bachelor of Science'],
      [['BBA', 'Marketing'], ['', 'College - Bachelor of Science', 'College - Bachelor of Arts']], [['B.Com', 'Accounting'], ['', 'College - Bachelor of Science', 'College - Bachelor of Arts']], [['M.Tech', 'VLSI Design'], ['', 'College - Master of Science']],
      [["Associate's", 'Logistics'], 'College - Associates'], [['High School', ''], 'High School'], [['PhD', 'Physics'], 'College - Doctorate'],
    ],
  },
};
