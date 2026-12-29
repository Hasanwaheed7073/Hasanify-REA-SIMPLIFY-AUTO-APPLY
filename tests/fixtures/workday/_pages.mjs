/** The steps of a Workday application as data for _app.jsx. Section and field names are the site's own; company and questions are invented. */
import { createHash } from 'node:crypto';
import { CERTIFICATIONS, COUNTRIES, DEGREES, ETHNICITY, FIELDS_OF_STUDY, FLUENCY, LANGUAGES, PHONE_CODES, SCHOOLS, SKILLS, SOURCES, STATES, VETERAN } from './_lists.mjs';

const text = (name, label, more) => ({ type: 'text', name, label, ...more });
const select = (name, label, options, more) => ({ type: 'select', name, label, options, ...more });
const prompt = (name, label, items, more) => ({ type: 'prompt', name, label, items, ...more });
const month = (name, label, more) => ({ type: 'date', name, label, parts: ['mm', 'yyyy'], ...more });
const year = (name, label, more) => ({ type: 'date', name, label, parts: ['yyyy'], ...more });
const day = (name, label, more) => ({ type: 'date', name, label, parts: ['mm', 'dd', 'yyyy'], ...more });
const required = { required: true };

/** What the site knows before the applicant does anything: the account's email, the country of the posting and its dial code. */
export const PREFILLED = {
  country: [{ country: 'United States of America' }], email: [{ email: 'jordan.testwell@example.com' }],
  phoneNumber: [{ countryPhoneCode: ['United States of America (+1)'] }],
};

export const myInformation = ({ sources = SOURCES, countryFirst = false, slow = {} } = {}) => ({
  name: 'My Information', page: 'applyFlowMyInfoPage',
  sections: [
    { id: 'source', fields: [prompt('source', 'How Did You Hear About Us?', sources, required)] },
    { id: 'previousWorker', fields: [{ type: 'yesno', name: 'candidateIsPreviousWorker', label: 'Have you previously been employed by Acme?', ...required }] },
    { id: 'country', fields: [select('country', 'Country', COUNTRIES, required)] },
    { id: 'name', title: 'Legal Name', fields: [text('legalName--firstName', 'First Name', required), text('legalName--middleName', 'Middle Name'), text('legalName--lastName', 'Last Name', required), { type: 'checkbox', name: 'preferredCheck', label: 'I have a preferred name' }] },
    { id: 'address', title: 'Address', ...(countryFirst && { after: ['country', 'country'] }), fields: [text('addressLine1', 'Address Line 1', required), text('addressLine2', 'Address Line 2'), text('city', 'City', required), select('countryRegion', 'State', STATES, { ...required, delay: slow.state }), text('postalCode', 'Postal Code', required)] },
    { id: 'email', title: 'Email Address', fields: [{ type: 'fixed', name: 'email', label: 'Email Address' }] },
    { id: 'phoneNumber', title: 'Phone', fields: [select('phoneType', 'Phone Device Type', ['Home', 'Mobile', 'Work'], required), prompt('countryPhoneCode', 'Country Phone Code', PHONE_CODES, required), text('phoneNumber', 'Phone Number', required), text('extension', 'Phone Extension')] },
  ],
});

/** @param {object} o  title: heading of the jobs section; school: 'prompt' | 'text'; briefEducation: school, degree and field only; more: also certifications, languages, websites */
export const myExperience = ({ title = 'Work Experience', school = 'prompt', degrees = DEGREES, jobRequired = false, briefEducation = false, more = false, slow = {} } = {}) => ({
  name: 'My Experience', page: 'applyFlowMyExpPage',
  sections: [
    { id: 'workExperience', title, list: { key: 'job', required: jobRequired }, fields: [
      text('jobTitle', 'Job Title', required), text('companyName', 'Company', required), text('location', 'Location'), { type: 'checkbox', name: 'currentlyWorkHere', label: 'I currently work here' },
      month('startDate', 'From', required), month('endDate', 'To', { ...required, unless: 'currentlyWorkHere', notBefore: 'startDate' }), { type: 'textarea', name: 'roleDescription', label: 'Role Description' }] },
    { id: 'education', title: 'Education', list: { key: 'school' }, fields: [
      school === 'text' ? text('schoolName', 'School or University', { ...required, key: 'school' }) : prompt('school', 'School or University', SCHOOLS, { ...required, firstPage: 100 }),
      select('degree', 'Degree', degrees, { ...required, delay: slow.degree }), prompt('fieldOfStudy', 'Field of Study', FIELDS_OF_STUDY),
      ...(briefEducation ? [] : [text('gradeAverage', 'Overall Result (GPA)'), year('firstYearAttended', 'From'), year('lastYearAttended', 'To (Actual or Expected)', { notBefore: 'firstYearAttended' })])] },
    ...(!more ? [] : [
      { id: 'certification', title: 'Certifications', list: { key: 'certificate', name: 'Certification' }, fields: [prompt('certification', 'Certification', CERTIFICATIONS, required), text('certificationNumber', 'Certification Number'), day('issuedDate', 'Issued Date'), day('expirationDate', 'Expiration Date')] },
      { id: 'language', title: 'Languages', list: { key: 'language' }, fields: [select('language', 'Language', LANGUAGES, required), { type: 'checkbox', name: 'native', label: 'I am fluent in this language.' }, select('overall', 'Overall', FLUENCY, required)] },
    ]),
    { id: 'skills', title: 'Skills', fields: [prompt('skills', 'Type to Add Skills', SKILLS, { many: true })] },
    { id: 'resumeAttachments', title: 'Resume/CV', fields: [{ type: 'files', name: 'attachments', key: 'resume', label: 'Upload a file (5MB max)' }] },
    ...(!more ? [] : [{ id: 'webAddress', title: 'Websites', list: { key: 'website' }, fields: [text('url', 'URL', { ...required, url: true })] }]),
    { id: 'socialNetworkAccounts', title: 'Social Network URLs', fields: [text('linkedInAccount', 'LinkedIn')] },
  ],
});

/** Questions a customer adds. Their ids are meaningless numbers, and the text sits in a legend instead of a label. */
export const questionName = (key) => createHash('md5').update(key).digest('hex');
export const questions = (name, page, id, list) => ({
  name, page, sections: [{ id, fields: list.map((q) => ({ rich: q.type !== 'checks', ...q, key: q.name, name: questionName(q.name) })) }],
});
const yesNo = (name, label, more) => ({ type: 'select', name, label, options: ['Yes', 'No'], ...more });

export const applicationQuestions1 = () => questions('Application Questions 1 of 2', 'applyFlowPrimaryQuestionsPage', 'primaryQuestionnaire', [
  yesNo('authorized', 'Are you legally authorized to work in the United States?', required),
  yesNo('sponsorship', 'Will you now or in the future require sponsorship for employment visa status (e.g., H-1B)?', required),
  yesNo('adult', 'Are you at least 18 years of age?', required),
  yesNo('relocate', 'Are you willing to relocate for this position?'),
  { type: 'textarea', name: 'salary', label: 'What are your annual salary expectations?' },
  { type: 'date', name: 'start', label: 'What is the earliest date you could start?', parts: ['mm', 'dd', 'yyyy'] },
  { type: 'select', name: 'degree', label: 'What is the highest level of education you have completed?', options: ['High School Diploma or GED', "Associate's Degree", "Bachelor's Degree", "Master's Degree", 'Doctorate'] },
  { type: 'select', name: 'relative', label: 'Do you have a relative who currently works for Acme?', options: ['Yes', 'No'] },
]);

export const applicationQuestions2 = () => questions('Application Questions 2 of 2', 'applyFlowSecondaryQuestionsPage', 'secondaryQuestionnaire', [
  { type: 'checks', name: 'tools', label: 'Which of these have you used at work? Select all that apply.', options: ['Python', 'SAS', 'SQL', 'Tableau', 'None of the above'] },
  yesNo('noncompete', 'Are you bound by a non-compete agreement that would limit your work for Acme?', required),
  { type: 'textarea', name: 'why', label: 'Why would you like to join Acme?' },
]);

export const voluntaryDisclosures = ({ veteran = VETERAN, ethnicity = ETHNICITY, hispanic = true } = {}) => ({
  name: 'Voluntary Disclosures', page: 'applyFlowVoluntaryDisclosuresPage', text: 'Acme is an equal opportunity employer. Answering these questions is voluntary.',
  sections: [
    { id: 'personalInfoUS', fields: [select('gender', 'Please select your gender.', ['Female', 'I choose not to disclose', 'Male'], required),
      ...(hispanic ? [select('hispanicOrLatino', 'Are you Hispanic or Latino?', ['Yes', 'No'], required)] : []),
      select('ethnicity', 'Please select the ethnicity (or ethnicities) which most accurately describe(s) how you identify yourself.', ethnicity, required),
      select('veteranStatus', 'Please select the veteran status which most accurately describes your status.', veteran, required)] },
    { id: 'termsAndConditions', title: 'Terms and Conditions', text: 'I confirm that the information in this application is true and complete.', fields: [{ type: 'checkbox', name: 'acceptTermsAndAgreements', label: 'Yes, I have read and consent to the terms and conditions', ...required }] },
  ],
});

export const DISABILITY = ['Yes, I have a disability, or have had one in the past', 'No, I do not have a disability and have not had one in the past', 'I do not want to answer'];
export const selfIdentify = () => ({
  name: 'Self Identify', page: 'applyFlowSelfIdentifyPage',
  sections: [{ id: 'selfIdentifiedDisabilityData', title: 'Voluntary Self-Identification of Disability', fields: [
    select('disabilityForm', 'Language', ['English', 'Español (Spanish)'], { key: 'formLanguage' }), text('name', 'Name', { ...required, key: 'signature' }), text('employeeId', 'Employee ID (if applicable)'), day('dateSignedOn', 'Date', { ...required, today: true, key: 'signedOn' }),
    { type: 'checks', name: 'disabilityStatus', key: 'disability', label: 'Please check one of the boxes below:', options: DISABILITY, single: true, required: true }] }],
});

export const review = () => ({ name: 'Review', page: 'applyFlowReviewPage', review: true, sections: [] });
