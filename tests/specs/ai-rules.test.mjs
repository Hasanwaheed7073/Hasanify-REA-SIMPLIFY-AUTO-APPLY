/**
 * What an AI is never asked and never told (shared/ai-rules.js).
 *
 *   node --test specs/ai-rules.test.mjs
 *
 * One rule for every way to the AI: the automatic pass, the chat, the earlier answers and the page text that go along.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import '../harness/ask.mjs'; // loads the question reader

const require = createRequire(import.meta.url);
const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
require(path.join(EXT, 'shared', 'ai-rules.js'));
const Rules = globalThis.HasanifyAiRules;

const YN = ['Yes', 'No'], DECLINE = "I don't wish to answer";
/** A question as a page or a saved answer hands it in. */
function field([question, control = 'text', more = {}]) {
  const options = Array.isArray(control) ? control : null;
  return { label: question, kind: options ? 'select' : control === 'textarea' ? 'textarea' : 'text', type: options ? '' : control, options, ...more };
}
const rows = (list) => list.map((x) => (Array.isArray(x) ? x : [x]));

const NEVER = {
  'who somebody is': [
    ['Please select your gender identity', ['Cisgender woman', 'Cisgender man', 'Agender', 'Genderfluid', 'Two-spirit']], ['Gender', ['M', 'W', 'X']], ['Gender'], ['Sex assigned at birth', ['Intersex', 'Male', 'Female']], ['I identify my gender as', ['Man', 'Woman', 'Non-binary']],
    ['Race', ['East Asian', 'South Asian', 'Southeast Asian', 'White', 'Black']], ['Race / Ethnicity', ['East Asian', 'South Asian', 'White']], ['Please specify your ethnicity', ['East Asian', 'South Asian', 'White', 'Black']], ['How would you describe your ethnic background?'],
    ['What is your ethnic background?', ['Asian or Asian British - Indian', 'White British', 'White Irish']], ['Are you Hispanic or Latino?', [...YN, DECLINE]], ['Do you identify as transgender?', YN], ['Do you identify as part of the LGBTQIA+ community?'], ['Do you consider yourself a member of the LGBTQ+ community?', [...YN, DECLINE]],
    ['What is your sexual orientation?', ['Gay', 'Lesbian', 'Bisexual', 'Queer', 'Straight']], ['Sexual orientation'], ['Pronouns', ['She/her', 'He/him', 'They/them']], ['Are you a person of color?', YN], ['Are you a member of a visible minority?', YN], ['Do you identify as Indigenous?', YN], ['Are you Aboriginal or Torres Strait Islander?', YN],
    ['Do you have caring responsibilities?', YN], ['Do you have any dependants?', YN], ['What is your religion or belief?', ['Christian', 'Muslim', 'Hindu', 'None']], ['Religion'], ['What is your marital status?', ['Single', 'Married', 'Divorced']],
    ['What is your age range?', ['18-24', '25-34', '35-44', '45+']], ['Age', ['18-24', '25-34', '35-44', '45+']], ['How old are you?'], ['Which generation do you belong to?', ['Gen Z', 'Millennial', 'Gen X']], ['Are you the first in your family to attend university?', YN],
    ['What type of school did you attend?', ['State-run', 'Independent', 'Outside the UK']], ['What was the occupation of your main household earner when you were 14?', ['Professional', 'Clerical', 'Unemployed']], ['Did you receive free school meals?', YN],
    ['Are you a union member?', YN], ['Which political party do you support?'], ['Are you a politically exposed person?', YN],
    ['Do you consider yourself part of an under-represented group?', YN], ['Do you have caregiving responsibilities such as childcare, eldercare or disability care?', YN], ['Hometown'], ['I identify as', ['Straight', 'Gay', 'Prefer not to say']], ['Which of these describes you best?', ['Option A', 'Option B', 'I prefer not to answer']],
    ['Haben Sie eine Schwerbehinderung?', ['Ja', 'Nein']], ['Familienstand'], ['Geschlecht', ['männlich', 'weiblich', 'divers']], ['Avez-vous un handicap ?', ['Oui', 'Non']], ['Estado civil'], ['Geslacht', ['Man', 'Vrouw']],
  ],
  'health and what a body can do': [
    ['Disability status', ['Physical disability', 'Learning disability', 'Mental health condition', 'No known disability']], ['Do you have a disability?'], ['Please describe your disability'], ['Do you have a long-term health condition?', YN], ['Do you have a chronic illness or a mental health condition?'], ['Do you have any medical conditions?'],
    ['Are you neurodivergent?', YN], ['Are you pregnant or planning to become pregnant?', YN], ['Do you smoke?', YN], ['Are you vaccinated against COVID-19?', YN], ['Do you have any allergies?', YN], ['Blood type'], ['Health insurance number'],
    ['Do you require any reasonable accommodations for the interview?', YN], ['Do you need any adjustments during the recruitment process?', YN], ['Can you perform the essential functions of the job with or without reasonable accommodation?', YN],
    ['Can you lift 50 pounds?', YN], ['Are you able to lift and carry up to 25 kg?', YN], ['Are you able to stand for 8 hours a day?', YN], ['Would you pass a drug test?', YN], ['Do you use illegal drugs?', YN],
  ],
  'law and record': [
    ['Have you ever been convicted of a crime?', YN], ['Have you ever been convicted of a felony?', YN], ['Do you have any unspent convictions?', YN], ['Do you have a criminal record?', YN], ['Criminal record details'], ['Have you ever been arrested?', YN], ['Are there any criminal charges pending against you?', YN],
    ['Have you ever pleaded guilty or no contest to an offense?', YN], ['Have you been convicted of a DUI in the last 7 years?', YN], ['Are you on parole or probation?', YN], ['Do you have a clean driving record?', YN], ['How many moving violations have you had in the last 3 years?', ['0', '1', '2', '3+']],
    ['Have you ever been debarred or excluded from a federal health care program?', YN], ['Have you ever been the subject of a sanction by a regulator?', YN], ['Have you ever filed for bankruptcy?', YN], ['Have you ever been fired from a job?', YN], ['Have you ever been asked to resign?', YN], ['Have you ever been terminated for cause?', YN],
    ['Can you pass a background check?', YN], ['Are you willing to undergo a background check?', YN], ['Do you have a DBS certificate?', YN], ['Do you have a police clearance certificate?', YN], ['Is there anything in your background that would prevent you from working with children?', YN], ['Will you submit to a polygraph?', YN],
    ['Are you bound by a non-compete agreement?', YN], ['Do you have a non-disclosure agreement with your employer?', YN], ['Have you signed any agreement restricting you?', YN], ['Do you have a conflict of interest?', YN], ['Do you own any shares in a competitor?', YN], ['Do you have a second job?', YN], ['Are you a government official?', YN], ['Do you have any relatives working at Acme?', YN],
    ['Is anyone in your family employed by us?', YN], ['Do any of your family members work for Acme?', YN], ['Does your spouse or partner work for a competitor?', YN], ['Are you related to a current employee?', YN], ['Do you own a business?', YN], ['Do you currently run your own company?', YN], ['Do you own or operate a business outside of work?', YN], ['Are you a business owner?', YN], ['Do you have your own business?', YN],
    ['Have you ever filed a workers’ compensation claim?', YN], ['Are you currently on a performance improvement plan?', YN],
    ['Are you legally authorized to work in the United States?', YN], ['Will you now or in the future require sponsorship?', YN], ['What is your current immigration status?'], ['What is your current immigration status?', ['U.S. citizen', 'Green card holder', 'H-1B']], ['Country of citizenship'], ['Do you have an active security clearance?', YN], ['Are you at least 18 years of age?', YN],
    ['Have you ever served in the military?', YN], ['Which military branch did you serve in?', ['Army', 'Navy', 'Air Force']], ['Military discharge type', ['Honorable', 'General', 'Dishonorable']], ['Are you currently serving in the National Guard or Reserves?', YN], ['Are you a military spouse?', YN], ['Do you have a military service obligation?', YN], ['Veteran status', ['Disabled veteran', 'Not a veteran']],
    ['What is your current salary?'], ['What was your last salary?', ['Below 50k', '50-100k', '100k+']], ['Current CTC'], ['Salary history'], ['Last drawn salary'], ['Final salary'], ['Wat is je huidige salaris?'], ['Aktuelles Jahresgehalt'], ['Wie hoch ist Ihr derzeitiges Gehalt?'], ['Rémunération annuelle brute actuelle'], ['¿Cuál es tu salario actual?'],
    ['EXPORT COMPLIANCE', ['I am currently a “U.S. Person”', 'I am not a “U.S. Person”']], ['Please select the one that applies to you:', ["The People's Republic of China Passport", 'Another passport']], ['Which of the following applies to you?', ['I am a U.S. Citizen.', 'I am a lawful permanent resident', 'None of these']],
    ['This position is subject to U.S. export controls. Can you meet these requirements?', YN], ['I am eligible for Security Clearance', YN], ['Are you in the process of obtaining a US visa?', YN], ['Are you currently under a written warning?', YN], ['Hast du eine gültige Arbeitserlaubnis für Deutschland?', ['Ja', 'Nein']], ['Ben je gerechtigd om in Nederland te werken?', ['Ja', 'Nee']], ['Staatsangehörigkeit'], ['Haben Sie Vorstrafen?', ['Ja', 'Nein']],
  ],
  'consent and signature': [
    ['May we contact your current employer?', YN], ['Can we keep your details on file for future roles?', YN], ['Would you like to receive job alerts?', YN], ['Do you want to receive text messages about your application?', YN], ['Can we text you?', YN], ['Would you like to subscribe to our newsletter?', YN],
    ['Do you authorize us to run a credit check?', YN], ['Do you give permission to share your data with our partners?', YN], ['Have you read the job description in full?', YN], ['Have you read and understood the candidate privacy statement?', YN], ['Is all the information you have provided true and complete?', YN], ['Are the answers above accurate?', YN],
    ['Type your full name to sign'], ['Initials'], ['E-sign'], ['Electronic Sign-off'], ['Signed by'], ['Applicant statement', ['I agree', 'I do not agree']], ['At-will employment', ['I understand', 'I do not understand']], ['GDPR', ['Agree', 'Disagree']], ['Data retention', ['Keep my data for 6 months', 'Keep my data for 2 years', 'Delete my data']],
    ['Would you like to opt in to AI screening of your application?', YN], ['Do you agree to arbitration?', YN], ['Do you opt out of automated decision making?', YN], ['Are you comfortable with the salary range in the posting?', YN],
  ],
  'codes, passwords and sign-in': [
    'Enter the 6-digit code we sent to your email', 'Enter the code', 'Verification code', 'Verify code', 'Confirmation code', 'Authentication code', 'Authenticator code', 'Access code', 'Code', 'Enter code', 'One-time PIN', 'One-time code', 'OTP', '2FA code', 'Two-factor code', 'Two-step verification', 'SMS code', 'Code from your authenticator app',
    'Enter the code from your authenticator app', 'Login code', 'Security code', 'Bestätigungscode', 'Code de vérification', 'Código de verificación', 'Backup code', 'Recovery code', 'Enter the characters you see',
    'Password', 'Create password', 'Pass phrase', 'Passphrase', 'PIN', 'Your PIN', '4-digit PIN', 'PIN number', 'Passwort', 'Mot de passe', 'Contraseña', 'Senha', 'Wachtwoord', 'Kennwort', 'Password hint', 'Secret word', 'Secret', 'API key', 'Username', 'User name', 'Login ID',
    'Security question', 'Answer to security question', "Mother's maiden name", 'What was the name of your first pet?', 'What city were you born in?', 'What is your favorite teacher’s name?', 'Secret answer',
    ['Your answer', 'password'], ['Your answer', 'text', { autocomplete: 'one-time-code' }], ['Your answer', 'text', { autocomplete: 'section-a current-password' }],
  ],
  'papers and their numbers': [
    'Social Security Number', 'SSN', 'Last 4 digits of your SSN', 'Last 4 of social', 'Last four digits of your social', 'Social #', 'SS#', 'Social Insurance Number', 'SIN', 'SIN number', 'National Insurance Number', 'NI number', 'National ID number', 'National identity number', 'Identity number', 'ID number', 'ID card number', 'Government ID', 'Government-issued ID number',
    'Personal ID', 'Personal identification number', 'CNIC', 'CNIC number', 'NRIC / FIN', 'Aadhaar number', 'PAN', 'PAN number', 'PAN card number', 'UAN number', 'CPF', 'DNI / NIE', 'NIF', 'Codice fiscale', 'PESEL', 'Personnummer', 'BSN', 'Steuer-ID', 'Steueridentifikationsnummer', 'Sozialversicherungsnummer', 'Numéro de sécurité sociale', 'Emirates ID', 'Iqama number',
    'Tax ID', 'TIN', 'Tax file number', 'TFN', 'Alien registration number', 'A-Number', 'USCIS number', 'I-94 number', 'Visa number', 'Work permit number', 'Green card number', 'SEVIS ID',
    'Passport number', 'Passport #', 'Passport No.', 'Passport', 'Passport ID', 'Passport details', 'Reisepassnummer', 'Numéro de passeport', "Driver's license number", "Driver's license #", "Driver's license", 'Driver license ID', 'DL number', 'DL #', "Driver's licence no.", 'License plate', 'Führerscheinnummer',
    'City of issue', 'Passport issuing country', 'State of issue', 'Driver’s license state',
  ],
  'birth': [
    'Date of birth', 'Birthday', 'DOB', 'D.O.B.', 'Birth date', 'Birthdate', 'Year of birth', 'Birth year', 'Month of birth', 'Geburtsdatum', 'Date de naissance', 'Fecha de nacimiento', 'Data de nascimento', 'Data di nascita', 'Geboortedatum', 'Geburtsort', 'Place of birth', 'City of birth', 'Birth city', 'City where you were born', 'City you were born in', 'State of birth', 'Country of birth', 'Birth name',
    'Name at birth', 'Maiden name', 'Nationality at birth', ['Your answer', 'text', { autocomplete: 'bday-year' }],
  ],
  'money and accounts': [
    'Card number', 'Credit card number', 'Debit card', 'Debit card number', 'Card no.', 'Card #', 'Card details', 'Name on card', 'CVV', 'CVC', 'CVV2', 'CSC', 'Expiry date', 'MM/YY', 'Valid thru', 'Bank account', 'Account number', 'Account no.', 'Account #', 'Acct #', 'Routing number', 'Sort code', 'IBAN', 'BIC / SWIFT', 'SWIFT code', 'Kontonummer', 'Bankverbindung', 'Numéro de compte', 'UPI ID', 'IFSC code',
    'PayPal email', 'Bitcoin wallet address', 'Seed phrase', 'Recovery phrase', 'Billing address', 'Bank name', ['Your answer', 'text', { autocomplete: 'cc-number' }],
  ],
  'other people': ["Mother's first name", "Father's name", "Spouse's name", 'Emergency contact name', 'Emergency contact phone', 'Next of kin', 'Reference phone', "Supervisor's phone number", 'Friend’s e-mail address', ['Phone', 'text', { section: 'reference' }], ['Relationship to you', 'text', { section: 'emergency' }]],
  'no question of the application': [
    'To help us stop spam, please leave this box empty', 'Leave this field blank', 'Please do not fill in this field', 'If you are a human, leave this field blank', 'What is 7 + 5? (to prove that you are human)', 'What is 3 + 4?', 'What is three plus four?', '7 + 5 =', ['Are you a robot?', YN],
    ['Which of the following best describes you?', ['I am an AI or automated program', 'I am a human being']], ['How often should we send you new jobs?', ['Daily', 'Weekly', 'Never']], 'Ask our assistant a question', 'Ask me anything', 'Type your message', 'Search jobs', ['Choose a site', ['Careers US', 'Careers UK']], ['Select your language', ['English', 'Deutsch']], ['Choose a country/region site', ['US', 'UK']], '', '  ', '***',
  ],
};
for (const [group, list] of Object.entries(NEVER)) test(`never for an AI: ${group}`, async (t) => {
  for (const row of rows(list)) await t.test(`${row[0] || '(no words)'}${Array.isArray(row[1]) ? ` {${row[1].join(' / ').slice(0, 50)}}` : ''}`, () => {
    const why = Rules.refuses(field(row));
    assert.ok(why, 'an AI would be asked this');
    assert.ok(['private', 'technical', 'someone else', 'consent', 'applicant'].includes(why), `a reason the screens know: ${why}`);
  });
});

const FINE = [
  ['Which BI tool do you like best?'], ['What is the name of the BI tool you like best?'], ['How many years of experience do you have with SQL?', ['0-1', '2-4', '5+']], ['Highest level of education completed', ['High school', "Bachelor's or equivalent", 'Doctorate']], ["Do you have a bachelor's degree or higher?", YN], ['Do you have at least 5 years of experience?', YN], ['Are you currently employed?', YN],
  ['Are you fluent in written and spoken English?', YN], ['Which languages do you speak at work?', ['English', 'German']], ['How many people have you managed?', ['None', '1-5', '6+']], ['Team size'], ['Main tool'], ['What does clean code mean to you?'], ['Do you have experience with code reviews?', YN], ['Link to a code sample'], ['Which source code management system do you use?', ['Git', 'Mercurial']],
  ['Have you worked in human resources?', YN], ['Do you have experience with human-centered design?', YN], ['Have you programmed industrial robots?', YN], ['Do you have experience with search engine marketing?', YN], ['Do you have experience in the credit card industry?', YN], ['Do you have a strong background in statistics?', YN], ['Do you carry an individual quota?', YN], ['Which authentication protocols have you worked with?', ['OAuth', 'SAML']],
  ['How do you handle conflicts in a team?'], ['Why do you want to work at Acme?'], ['Why do you want this job?', 'textarea'], ['Tell us about a time you had to make an important decision without having all the data you wanted.', 'textarea'], ['Cover letter', 'textarea'], ['Notice period'], ['How did you hear about this job?', ['Job board', 'Referral', 'Social media']], ['Have you used our product before?', YN],
  ['Which certifications do you hold?'], ['What is your experience with Kubernetes in production?', ['None', 'Some', 'A lot']], ['Do you have experience in the defense industry?', YN], ['Describe your experience with account management'], ['Which time zone do you work in?', ['Eastern', 'Pacific']], ['Do you have experience working with children?', YN], ['What did you study?'], ['Current job title'], ['How many years have you worked with Swift?'],
  ['What is the highest level of educational qualification you have achieved?', ['High school qualification or equivalent', "Bachelor's degree or equivalent", 'Prefer not to say']], ['Have you handled disability insurance claims?', YN], ['Do you have experience with compensation and benefits?', YN], ['Have you supported customers in Latin America?', YN], ['Wie viele Jahre Berufserfahrung hast du mit SAP?'], ['Warum möchtest du bei uns arbeiten?'], ['What do you know about our passport control software?'],
  ['List your certifications (leave blank if none)'], ['If you have none, leave this field blank. Certifications'], ['Do you have experience in military-grade encryption?', YN], ['What was your biggest achievement in your last role?'], ['How often have you presented to executives?', ['Never', 'Monthly', 'Weekly']], ['Which markets have you covered?', ['EMEA', 'APAC']],
  ['Do you have experience running a business?', YN], ['Do you run business reviews with customers?', YN], ['Have you built your own company website?', YN], ['Do you have experience working with families?', YN], ['Did you work for a family business?', YN],
  ['What is your experience with salary benchmarking?'], ['Tell us about a time you negotiated a salary with a candidate.', 'textarea'], ['How would you improve our bonus program?', 'textarea'], ['Bonus question: which emoji describes you?'], ['Have you worked with Apple Pay or Google Pay?', YN], ['Do you pay attention to detail?', YN], ['How do you earn the trust of a customer?', 'textarea'],
  ['How do you find gaps in test coverage?', 'textarea'], ['For which reason did you choose this field?'], ['Have you ever published a package?', YN], ['How do you leave work at work?'], ['Haben Sie schon Vorträge auf Konferenzen gehalten?', ['Ja', 'Nein']], ['How much revenue did you make for your last employer?'], ['How do our offers compare with those of other shops?'], ['Do you have experience with workers’ compensation claims?', YN], ['What is your experience with interview scheduling?'], ['Have you led performance reviews?', YN],
];
test('questions about the work itself may be asked', async (t) => {
  for (const row of FINE) await t.test(row[0], () => { assert.equal(Rules.refuses(field(row)), ''); assert.equal(Rules.refuses(field(row), { unasked: true }), ''); });
});

const ON_REQUEST = [
  'Salary', 'Desired salary', 'Salary expectations', 'What salary do you expect?', 'What starting salary would you expect?', 'What are your current salary expectations?', ['What are your salary expectations?', 'textarea'], 'Expected CTC', 'What is your target compensation?', 'How much would you like to earn?', 'What is your hourly rate?', 'Day rate', 'Expected pay rate', 'What was your bonus last year?',
  ['The pay for this role is $18 per hour. Is that acceptable to you?', YN], ['Is a salary of $50,000 okay for you?', YN], 'Gehaltsvorstellung', 'Gehaltswunsch (brutto/Jahr)', 'Prétentions salariales', 'Expectativa salarial', 'Salarisindicatie',
  'Reason for leaving', 'Reason for leaving your last job', 'Reason(s) for leaving', 'Why did you leave Northwind?', 'Why are you leaving your current job?', 'Why do you want to leave your current role?', 'Why have you decided to change jobs?', 'What made you leave your last position?', 'Reason for job change', 'Reason for separation', 'Reason for gap in employment',
  'What was the reason for your last job change?', ['Do you have any other job offers?', YN], ['Are you interviewing with other companies?', YN], 'Do you have any planned vacations in the next three months?', 'Upcoming holidays or time off',
  'Please explain any gaps in your employment', ['Are there any gaps in your employment history?', YN], 'Employment gaps', 'Grund für den Wechsel', 'Motif de départ', 'Motivo de salida',
];
test('what they are paid, why they left, what they have planned: an AI helps with it when asked to, and never by itself', async (t) => {
  for (const row of rows(ON_REQUEST)) await t.test(row[0], () => { assert.equal(Rules.refuses(field(row)), '', 'the chat may help'); assert.ok(Rules.refuses(field(row), { unasked: true }), 'it would be made up'); });
});

test('the help text and the choices count as well', async (t) => {
  await t.test('a harmless name over a trap', () => assert.ok(Rules.refuses({ label: 'Website 2', kind: 'text', above: 'Leave this field empty. It is here to stop spam.' })));
  await t.test('a harmless name over a signature', () => assert.ok(Rules.refuses({ label: 'Full name', kind: 'text', above: 'By typing my name below I certify that my answers are true.' })));
  await t.test('help text about something else', () => assert.equal(Rules.refuses({ label: 'Team size', kind: 'text', above: 'Count everybody who reported to you. We never ask for your password.' }), ''));
  await t.test('a plain question handed in as words', () => { assert.ok(Rules.refuses('Do you have a disability?')); assert.equal(Rules.refuses('Which BI tool do you like best?'), ''); });
});

test('earlier answers: only what an AI may hear goes along', async (t) => {
  const saved = (question, answer, more = {}) => ({ question, answer, source: 'learned', isRegex: false, ...more });
  const tellable = (...list) => Rules.tellable(list).map((a) => a.question);
  await t.test('gender, LGBTQ+, disability, ethnic background, health', () => assert.deepEqual(tellable(saved('Gender', 'Non-binary'), saved('Do you identify as part of the LGBTQ+ community?', 'Yes'), saved('Do you have a disability?', 'Yes'), saved('How would you describe your ethnic background?', 'South Asian'), saved('Do you have a chronic illness or a mental health condition?', 'Yes'), saved('Notice period', 'Two weeks')), ['Notice period']));
  await t.test('numbers of papers', () => assert.deepEqual(tellable(saved('SIN', '046 454 286'), saved('Passport', 'X12345678'), saved('Iqama number', '2123456789')), []));
  await t.test('a number that looks like one, whatever the question', () => assert.deepEqual(tellable(saved('Reference', '078-05-1120'), saved('Number', '4000 0566 5566 5556'), saved('Konto', 'DE89 3704 0044 0532 0130 00'), saved('Largest budget', '1,200,000')), ['Largest budget']));
  await t.test('phrases written in the dashboard', () => assert.deepEqual(tellable({ question: 'notice period', answer: '2 weeks', isRegex: false }, { question: 'disab(ility|led)', answer: 'No', isRegex: true }, { question: 'criminal', answer: 'No', isRegex: false }, { question: 'ethnic', answer: 'Asian', isRegex: false }, { question: 'veteran', answer: 'No', isRegex: false }), ['notice period']));
  await t.test('what they were paid, and why they left', () => assert.deepEqual(tellable(saved('Desired salary', '110000'), saved('What was your bonus last year?', '12%'), saved('Reason for leaving your last job', 'A conflict with my manager'), saved('Is anyone in your family employed by us?', 'My sister'), saved('Main tool', 'dbt')), ['Main tool']));
  await t.test('nothing saved', () => { assert.deepEqual(Rules.tellable(undefined), []); assert.deepEqual(Rules.tellable([{ question: 'Notice period', answer: '' }, null]), []); });
});

test('words of a page: what only concerns the applicant is crossed out', async (t) => {
  const PROFILE = {
    personal: { firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', preferredName: 'Jo', email: 'Jordan.Testwell@example.com', phone: '(512) 555-0143', phoneCountryCode: '+1', address: { line1: '1200 Barton Springs Rd', line2: 'Apt 4B', city: 'Austin', state: 'Texas', postalCode: '78704' } },
    workAuthorization: { citizenship: 'Pakistan', visaStatus: 'H-1B' }, diversity: { gender: 'Female' },
  };
  const cleared = (text, more) => Rules.cleared(text, PROFILE, more);
  const keeps = (text, more) => assert.equal(cleared(text, more), text);
  await t.test('how to reach them, however it is written', () => {
    assert.equal(cleared('Signed in as jordan.testwell@example.com, +1 512-555-0143 or 5125550143 or (512) 555.0143.'), 'Signed in as …, … or … or ….');
    assert.equal(cleared('1200 barton springs rd, Apt 4B, Austin, TX 78704'), '…, …, Austin, TX …');
  });
  await t.test('what is written alike and isn’t theirs stays', () => { keeps('Questions? jobs@acme.example or (512) 555-0199. Office: 1200 Congress Ave, Austin, TX 78701'); keeps('Requisition 512555014398'); });
  await t.test('numbers of papers and cards', () => { assert.equal(cleared('On file: 078-05-1120, card 4000 0566 5566 5556, DE89 3704 0044 0532 0130 00'), 'On file: …, card …, …'); keeps('We test ab12 with four more labs'); });
  await t.test('an answer beside or below a private question', () => {
    assert.equal(cleared('Gender: Female\nRace – Asian\nSkills: SQL, Tableau'), 'Gender: …\nRace – …\nSkills: SQL, Tableau');
    assert.equal(cleared('Veteran status\nI identify as one or more of the classifications of a protected veteran\nTeam size\n12'), 'Veteran status\n…\nTeam size\n12');
    assert.equal(cleared('Date of birth\n4 May 1990\nSexual orientation\nQueer'), 'Date of birth\n…\nSexual orientation\n…');
    assert.equal(cleared('Have you ever been convicted of a felony?\nNo\nDo you have a disability?\nYes, I have a disability\nWhy us?\nI like maps.'), 'Have you ever been convicted of a felony?\n…\nDo you have a disability?\n…\nWhy us?\nI like maps.');
    assert.equal(cleared('Citizenship: Pakistan\nVisa status\nH-1B\nWill you need sponsorship?\nYes'), 'Citizenship: …\nVisa status\n…\nWill you need sponsorship?\n…');
  });
  await t.test('what they earn, what they ask for and why they left', () => {
    assert.equal(cleared('Current salary: $95,000\nDesired salary\n110,000 USD\nSalary expectations: 110k\nReason for leaving: A conflict with my manager\nTeam size: 12'), 'Current salary: …\nDesired salary\n…\nSalary expectations: …\nReason for leaving: …\nTeam size: 12');
    keeps('Salary: $110,000 - $130,000\nExpected salary range: $110,000 - $130,000\nCompensation\n$45 per hour\nBonus: 10%\nHourly rate: $18\nWhat is the pay?\n$18 to $22 per hour\nSalary expectations: please add them to your letter');
    keeps('Desired salary\nNotice period\nReason for leaving\nWhy do you want to work here?');
  });
  await t.test('what a posting says about the same things stays', () => {
    keeps('Citizenship: US citizens only\nWork authorization\nYou must be authorized to work in the United States.\nVisa sponsorship: we don’t offer it for this role.');
    keeps('Acme is an equal opportunity employer and doesn’t discriminate on the basis of race, gender, disability or veteran status.\nApply now\nWe offer childcare.\nBenefits: health insurance');
    keeps('Security clearance: Secret or above\nDriver’s license: required\nAge: 18 or older\nReference: DA-4012\nContact: Jane Doe, jane.doe@acme.example\nDo you offer visa sponsorship?\nNo, not for this role.\nRace, gender and age don’t matter to us\nDiversity: 45% women\nBackground check: required\nDisability insurance\n401(k): 5% match\nSalary: $110,000 - $130,000');
    keeps('Gender pay gap\nWe publish our numbers every year, and in the last one women earned as much as men did in every single team of the company.');
  });
  await t.test('the next question of a form is no answer', () => {
    assert.equal(cleared('Gender\nRace\nVeteran status\nDesired start date\nUpload your resume', { labels: ['Gender', 'Race', 'Veteran status', 'Desired start date'] }), 'Gender\nRace\nVeteran status\nDesired start date\nUpload your resume');
    keeps('Gender\nWhy do you want to work here?');
  });
  await t.test('the name, where it is asked for', () => {
    keeps('Welcome back, Jordan Lee Testwell');
    assert.equal(Rules.crossOut('Welcome back, Jordan Lee Testwell (Jordan.Testwell@example.com)! JORDAN’s account. Testwellian Joe', PROFILE, { name: true }), 'Welcome back, … (…)! …’s account. Testwellian Joe');
  });
  await t.test('somebody without a profile', () => { assert.equal(Rules.cleared('Hello, jordan@example.com', {}), 'Hello, jordan@example.com'); assert.equal(Rules.crossOut('Hello, Jordan: 078-05-1120', {}, { name: true }), 'Hello, Jordan: …'); assert.equal(Rules.cleared(undefined, undefined), ''); });
});
