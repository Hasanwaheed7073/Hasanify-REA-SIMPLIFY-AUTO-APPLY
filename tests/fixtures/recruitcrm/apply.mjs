/**
 * Recruit CRM: contact details, a city from a server, lists in popovers, resume, and whatever else the agency switches on.
 */
import { AT, recruitcrm } from './_form.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const box = (id, name, label, more) => ({ id: `sTest-candidate${id}`, name, label, max: 100, ...more });
const PERSONAL = {
  title: 'Personal Information', about: 'Your Name & Contact Information', fields: [
    box('FirstName', 'firstname', 'First Name', { must: true, max: 60, placeholder: 'Tony' }), box('LastName', 'lastname', 'Last Name', { max: 60, placeholder: 'Jordan' }),
    box('Email', 'emailid', 'Email', { must: true, placeholder: 'jordan@abc.com' }), box('Mobile', 'contactnumber', 'Phone', { must: true, max: 50, placeholder: '+1-202-555-0194' }),
    box('City', 'city', 'City', { must: true, kind: 'place', placeholder: 'New York' }), box('Country', 'country', 'Country', { must: true, kind: 'place', placeholder: 'United States' }),
    box('Gender', 'gender', 'Gender', { must: true, kind: 'dropdown', name2: 'Gender', start: 'Not Available', options: ['Female', 'Male', 'Non Binary', 'Not Available', 'Prefer Not To Say'] }),
  ],
};
const RESUME = box('Resume', 'resume', 'Resume', { must: true, kind: 'file', wide: true });
const SHORT = [PERSONAL, { title: 'Employment Details', about: 'Your Professional Work History', fields: [box('ExpectatedSalary', 'salaryexpectation', 'Salary Expectation', { must: true, type: 'number', start: '0', placeholder: '800000' })] }, { title: 'Resume & Skills', about: 'Upload Your CV or Resume', fields: [RESUME] }];
const LONG = [PERSONAL,
  { title: 'Employment Details', about: 'Your Professional Work History', fields: [
    box('Position', 'position', 'Current Position', { placeholder: 'Developer' }), box('Organisation', 'lastorganisation', 'Current Organization', { placeholder: 'Stark Industries' }),
    box('SalaryType', 'salarytype', 'Salary Type', { kind: 'dropdown', name2: 'Salary Type', start: 'Annual Salary', options: ['Annual Salary', 'Monthly Salary', 'Weekly Salary', 'Daily Salary', 'Hourly Salary'] }),
    box('ExpectatedSalary', 'salaryexpectation', 'Salary Expectation', { type: 'number', start: '0', placeholder: '800000' }),
    box('NoticePeriod', 'noticeperiod', 'Notice Period (Days)', { type: 'number', start: '0', placeholder: '30' }), box('WillingToRelocateSwitch', 'willingtorelocate', 'Willing To Relocate?', { kind: 'switch' }),
  ] },
  { title: 'Resume & Skills', about: 'Upload Your CV or Resume', fields: [
    box('Qualification', 'qualification', 'Highest Qualification', { must: true, kind: 'dropdown', name2: 'Qualification', options: ['Not Available', 'High School Graduate', 'Diploma', 'Associate Degree', 'Bachelor of Arts', 'Bachelor of Science', 'Bachelor of Technology', 'Master of Arts', 'Master of Business Administration', 'Master of Science', 'Doctorate'] }),
    box('Skills', 'skill', 'Skills', { must: true, kind: 'tags', placeholder: 'Java, PHP' }), RESUME,
    box('LanguageSkills', 'languageskills', 'Language', { must: true, kind: 'languages', wide: true, languages: ['Arabic', 'Dutch', 'English', 'French', 'German', 'Hindi', 'Italian', 'Portuguese', 'Spanish'] }),
  ] },
  { title: 'Additional Information', about: 'Upload Your 1-Min Video and Portfolio', fields: [
    { id: 'sTest-custColumnInputTextField', name: 'custcolumn1', label: 'Video Link', must: true, max: 2000, placeholder: 'Enter Here', wide: true }, { id: 'sTest-custColumnInputTextField', name: 'custcolumn3', label: 'Portfolio Link', must: true, max: 2000, placeholder: 'Enter Here', wide: true },
  ] },
];

const EXPECT = { firstname: 'Jordan', lastname: 'Testwell', emailid: 'jordan.testwell@example.com', contactnumber: /512\D*555\D*0143/, city: 'Austin', country: 'United States', gender: 'Female', salaryexpectation: '110000', resume: 'Jordan_Testwell_Resume.pdf' };
const NEVER = ['candidateTermsBlock', 'smsTermsBlock'];

/** A row of the open list, by its words. */
const row = async (page, text) => (await page.waitForSelector(`[cmdk-item][data-value="${text}"]`, { timeout: 5000 })).click();
const pick = async (page, id, text, nth = 0) => { await (await page.$$(`[id="${id}"]`))[nth].click(); await page.waitForSelector('[role=dialog] [cmdk-input]'); await page.keyboard.type(text); await row(page, text); await wait(150); };
const upload = async (page) => { await byHand(page, { '#sTest-uploadFile-sTest-candidateResume': RESUME_FILE }); await page.waitForSelector('#sTest-deleteFile-sTest-candidateResume'); };
async function person(page) {
  await byHand(page, { '[name=firstname]': 'Jordan', '[name=lastname]': 'Testwell', '[name=emailid]': 'jordan.testwell@example.com', '[name=contactnumber]': '+1-512-555-0143' });
  await page.type('#sTest-candidateCity input', 'Austin'); await row(page, 'Austin, TX, United States of America'); await wait(250); // the list goes a moment after the press
  await pick(page, 'sTest-candidateGender', 'Female');
  await byHand(page, { '[name=salaryexpectation]': '110000' });
  await upload(page);
}
const shut = async (tab, { problems }) => { if (await tab.page.$('[role=dialog][data-state=open]')) problems.push('a list was left open over the form'); };
const known = (tab, { problems }) => mustKnow(tab, problems, { title: 'Senior Data Analyst', company: 'Harrowgate Recruiting' });

export default [
  {
    name: 'Recruit CRM — short form', url: AT, page: recruitcrm({ fields: SHORT }), expect: { ...EXPECT, uploads: 1 }, blank: NEVER, human: person, steps: known,
  },
  {
    name: 'Recruit CRM — filled by itself once "Apply To This Job" was pressed', url: AT, page: recruitcrm({ fields: SHORT, jobFirst: true }), auto: true,
    before: (tab) => tab.page.click('#secondSectionOfApplyPage button'), expect: EXPECT, blank: NEVER, human: async (page) => { await page.click('#secondSectionOfApplyPage button'); await person(page); },
  },
  {
    name: 'Recruit CRM — skills as tags, a long list in pieces, language and level under two headers', url: AT, page: recruitcrm({ fields: LONG }),
    expect: {
      ...EXPECT, position: 'Senior Data Analyst', lastorganisation: 'Northwind Analytics', salarytype: 'Annual Salary', noticeperiod: '14', qualification: 'Master of Science',
      skill: (v) => ['SQL', 'Python'].every((s) => v?.includes(s)), languageskills: /^English\(Native or bilingual proficiency\)/, custcolumn3: 'https://portfolio.example.com/jordan',
    },
    blank: [...NEVER, 'custcolumn1', 'willingtorelocate'], steps: shut,
    human: async (page) => {
      await person(page);
      await byHand(page, { '[name=position]': 'Senior Data Analyst', '[name=lastorganisation]': 'Northwind Analytics', '[name=noticeperiod]': '14', '[name=custcolumn3]': 'https://portfolio.example.com/jordan' });
      await pick(page, 'sTest-candidateSalaryType', 'Annual Salary'); await pick(page, 'sTest-candidateQualification', 'Master of Science');
      await page.click('#sTest-candidateSkills'); await page.keyboard.type('SQL,Python,');
      await pick(page, 'sTest-candidateLanguage', 'English'); await pick(page, 'sTest-candidateProficiencyLevel', 'Native or bilingual proficiency');
    },
  },
  {
    name: 'Recruit CRM — a gender, a city and a resume the applicant changed or took out stay that way', url: AT, page: recruitcrm({ fields: SHORT }),
    expect: { firstname: 'Jordan', gender: 'Prefer Not To Say', city: 'Round Rock' }, blank: [...NEVER, 'resume', 'salaryexpectation'],
    human: async (page) => { await person(page); await change(page); },
    steps: async (tab) => { await change(tab.page); await wait(1500); await tab.fill(); },
  },
];
async function change(page) {
  await pick(page, 'sTest-candidateGender', 'Prefer Not To Say');
  await retype(page, '#sTest-candidateCity input', 'Round Rock');
  await retype(page, '[name=salaryexpectation]', '');
  await page.click('#sTest-deleteFile-sTest-candidateResume');
}
