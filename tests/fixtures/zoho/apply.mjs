import { zohoPage, typeInto, pickFrom } from './_zoho.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Zoho Recruit's standard application form: contact details, address, skills,
 * links and files. The second variant starts with the dial code of another
 * country, as the site does for visitors who seem to be abroad. In the third one
 * the site offers to read the resume and overwrites the boxes with what it found
 * about two seconds after the upload.
 */
const sections = [
  { title: 'Candidate Basic Info', fields: [
    { key: 'First_Name', label: 'First Name', kind: 'name', required: true },
    { key: 'Email', label: 'Email', kind: 'email', required: true },
    { key: 'Last_Name', label: 'Last Name', kind: 'text', required: true },
    { key: 'Mobile', label: 'Mobile', kind: 'phone', required: true },
    { key: 'SMS_Consent', label: 'SMS Consent', kind: 'tick' },
  ] },
  { title: 'Candidate Profile Info', fields: [
    { key: 'Current_Job_Title', label: 'Current Job Title', kind: 'pick', api: 'Current_Job_Title', options: ['Fresher', 'Project-Lead', 'Project-Manager'] },
    { key: 'Skill_Set', label: 'Skill Set', kind: 'skills' },
  ] },
  { title: 'Address Information', fields: [
    { key: 'Street', label: 'Street', kind: 'text' },
    { key: 'Zip_Code', label: 'Zip/Postal Code', kind: 'place', required: true },
    { key: 'City', label: 'City', kind: 'place' },
    { key: 'State', label: 'State/Province', kind: 'place' },
    { key: 'Country', label: 'Country', kind: 'text' },
  ] },
  { title: 'Social Links', fields: [
    { key: 'LinkedIn', label: 'Linkedin', kind: 'link' },
    { key: 'Facebook', label: 'Facebook', kind: 'link' },
  ] },
  { title: 'Attachment Information', fields: [
    { key: 'Photo', label: 'Photo', kind: 'file' },
    { key: 'Resume', label: 'Resume', kind: 'file', required: true },
  ] },
];
const SKILLS = ['SQL', 'Python', 'Tableau', 'dbt'];

const FOUND = { First_Name: 'Jordan', Last_Name: 'Testwell', Email: 'jordan.testwell@example.com', Mobile: '512-555-0143', Skill_Set: 'SQL, Python' };

/** Type a skill, wait for the list under the box, click it. */
async function addSkill(page, skill) {
  await page.click('#addSkills');
  await page.keyboard.type(skill);
  const li = await page.waitForFunction((t) => [...document.querySelectorAll('#competencySkillsSuggestedList li')].find((x) => x.textContent === t), {}, skill);
  await li.click();
}

const variant = (name, visitor, reader) => ({
  name,
  url: 'https://kestrel-office.zohorecruit.com/jobs/careers/731122000000099001/Data-Analyst',
  page: () => ({ html: zohoPage({ sections, visitor, reader }), routes: { '/recruit/v2/public/parseresume': { body: JSON.stringify({ data: [FOUND] }), type: 'application/json', delay: 1800 } } }),
  expect: {
    First_Name: 'Jordan',
    Last_Name: /^(Lee )?Testwell$/,
    Email: 'jordan.testwell@example.com',
    // What the site sends: the dial code beside the box, then the text in the box.
    Mobile: (v) => v.replace(/[^+\d]/g, '') === '+15125550143',
    Skill_Set: (v) => SKILLS.every((s) => v.includes(s)) && v.length === SKILLS.length,
    Street: /1200 Barton Springs R(oa)?d/,
    Zip_Code: '78704',
    City: 'Austin',
    State: /^(Texas|TX)$/,
    Country: /^United States/,
    LinkedIn: /linkedin\.com\/in\/jordan-testwell-example/,
    Resume: 'Jordan_Testwell_Resume.pdf',
  },
  // No saved title, no fitting job title in the list, a consent, a photo, a CAPTCHA.
  blank: ['Salutation', 'SMS_Consent', 'Current_Job_Title', 'Facebook', 'Photo', 'captcha'],
  /** Required boxes that stay empty must at least be on the assistant's list. */
  async steps(tab, { problems }) {
    const a = await tab.answers();
    const { report } = await tab.summary();
    for (const [key, label] of [['Email', 'Email'], ['Last_Name', 'Last Name'], ['Mobile', 'Mobile'], ['Zip_Code', 'Zip/Postal Code']]) {
      if (!a[key] && !report.some((r) => r.label.includes(label))) problems.push(`assistant: "${label}" is required and empty, but not listed under "needs you"`);
    }
  },
  async human(page) {
    if (reader) {
      await pickResume(page, 'input[name="rec-easyresume_file"]');
      await page.waitForSelector('.crc-resume-progress:not(.disN)');
      for (const s of SKILLS.slice(2)) await addSkill(page, s);
    } else {
      await typeInto(page, 'First Name', 'Jordan', { sel: '[id$="_s"] ~ * input' });
      await typeInto(page, 'Email', 'jordan.testwell@example.com');
      await typeInto(page, 'Last Name', 'Testwell');
      if (visitor !== 'US') await pickFrom(page, 'Mobile', 'United States');
      await typeInto(page, 'Mobile', '(512) 555-0143', { sel: '.cxDropdownInputGroup > lyte-input input' });
      for (const s of SKILLS) await addSkill(page, s);
      await pickResume(page, '[aria-label="Attachment Information"] .crc-form-row:nth-child(2) input[type=file]');
    }
    await typeInto(page, 'Street', '1200 Barton Springs Rd, Apt 4B');
    await typeInto(page, 'Zip/Postal Code', '78704');
    await typeInto(page, 'City', 'Austin');
    await typeInto(page, 'State/Province', 'Texas');
    await typeInto(page, 'Country', 'United States');
    await typeInto(page, 'Linkedin', 'https://www.linkedin.com/in/jordan-testwell-example');
  },
});

export default [
  variant('Zoho Recruit — contact details, address and skills, visitor in the United States', 'US'),
  variant('Zoho Recruit — contact details, address and skills, visitor who seems to be in another country', 'IE'),
  variant('Zoho Recruit — the site reads the uploaded resume and fills part of the form', 'US', true),
];
