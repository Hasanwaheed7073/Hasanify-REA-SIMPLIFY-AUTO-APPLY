/**
 * The applicant used by every test. Entirely made up: reserved example.com
 * addresses, a 555-01xx phone number, invented employers. Never put a real
 * person's details here.
 */

/** A small but valid one-page PDF, so uploaders that sniff the type accept it. */
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<<>>>>endobj
4 0 obj<</Length 0>>stream

endstream endobj
trailer<</Root 1 0 R>>
%%EOF`;

export const RESUME = {
  fileName: 'Jordan_Testwell_Resume.pdf',
  mimeType: 'application/pdf',
  dataUrl: `data:application/pdf;base64,${Buffer.from(PDF).toString('base64')}`,
};

export const PROFILE = {
  schemaVersion: 1,
  personal: {
    firstName: 'Jordan', middleName: 'Lee', lastName: 'Testwell', preferredName: 'Jo', pronouns: 'They/them',
    email: 'jordan.testwell@example.com', phone: '5125550143', phoneCountryCode: '+1',
    address: { line1: '1200 Barton Springs Rd', line2: 'Apt 4B', city: 'Austin', state: 'Texas', postalCode: '78704', country: 'United States' },
  },
  links: {
    linkedin: 'https://www.linkedin.com/in/jordan-testwell-example', github: 'https://github.com/jordan-testwell-example',
    portfolio: 'https://portfolio.example.com/jordan', website: 'https://jordan.example.com', twitter: 'https://x.com/jordan_testwell_ex', other: [],
  },
  experience: [
    { company: 'Northwind Analytics', title: 'Senior Data Analyst', location: 'Austin, TX', employmentType: 'Full-time', startDate: '2021-03', endDate: '', current: true,
      description: 'Built dashboards and forecasting models for the retail team.' },
    { company: 'Contoso Retail', title: 'Data Analyst', location: 'Dallas, TX', employmentType: 'Full-time', startDate: '2018-06', endDate: '2021-02', current: false,
      description: 'Owned weekly sales reporting and A/B test analysis.' },
  ],
  education: [
    { school: 'University of Texas at Austin', degree: 'Master of Science', fieldOfStudy: 'Statistics', minor: '', gpa: '3.8', location: 'Austin, TX', startDate: '2016-08', endDate: '2018-05', current: false },
    { school: 'Texas State University', degree: 'Bachelor of Science', fieldOfStudy: 'Mathematics', minor: '', gpa: '3.6', location: 'San Marcos, TX', startDate: '2012-08', endDate: '2016-05', current: false },
  ],
  skills: {
    technical: ['SQL', 'Python', 'Tableau', 'dbt'],
    certifications: ['AWS Certified Data Analytics'],
    spokenLanguages: [{ language: 'English', proficiency: 'Native' }, { language: 'Spanish', proficiency: 'Conversational' }],
  },
  workAuthorization: { authorizedToWork: true, requiresSponsorship: false, visaStatus: 'U.S. Citizen', citizenship: 'United States', securityClearance: 'None' },
  preferences: {
    desiredSalary: '110000', salaryCurrency: 'USD', noticePeriod: '2 weeks', earliestStartDate: '2027-03-15',
    willingToRelocate: false, over18: true, howDidYouHear: 'LinkedIn',
  },
  diversity: {
    gender: 'Female', transgender: 'No', sexualOrientation: 'Heterosexual', race: 'Asian',
    hispanicOrLatino: 'No', veteranStatus: 'I am not a protected veteran', disabilityStatus: 'No, I do not have a disability',
  },
  documents: { resume: RESUME, coverLetterText: 'Dear Hiring Team,\n\nI would love to help your analytics team grow.\n\nJordan Testwell' },
  customAnswers: [],
};

/** Settings used by default: production defaults, except that filling starts when the test says so. */
export const SETTINGS = { autoFillOnKnownATS: false };

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Deep-merge a partial override into a copy of `base` (arrays are replaced). */
export function withOverrides(base, over) {
  if (!isObject(over)) return structuredClone(base);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over)) out[k] = isObject(v) && isObject(out[k]) ? withOverrides(out[k], v) : structuredClone(v);
  return out;
}
