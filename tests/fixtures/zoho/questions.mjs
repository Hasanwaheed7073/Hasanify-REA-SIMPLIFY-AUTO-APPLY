import { zohoPage, typeInto, pickFrom, choose } from './_zoho.mjs';

/**
 * Zoho Recruit: the employer's own form fields (drop-downs, number boxes) and
 * its screening questions (radio and tick lists). Question types, the education
 * lists and most wordings follow two live forms; the choices of "English Level"
 * are made up.
 */
const YN = ['Yes', 'No'];
const sections = [
  { title: 'Professional Details', fields: [
    { key: 'Total_Experience', label: 'Total Professional Experience in Years', kind: 'number', required: true },
    { key: 'Education_Level', label: 'Highest Education Level attained', kind: 'pick', api: 'Highest_Education_Level_attained', required: true, options: ['Highschool', 'Training Certificate (short courses)', 'Technical program (2 years)', "Unfinished Bachelor's degree", "Bachelor's degree", "Master's degree"] },
    { key: 'English_Level', label: 'English Level', kind: 'pick', api: 'English_Level', required: true, options: ['Basic', 'Intermediate', 'Advanced', 'Native'] },
    { key: 'Client_Experience', label: 'Experience interacting with clients in English', kind: 'pick', api: 'Experience_interacting', required: true, options: YN },
  ] },
  { title: 'Other Info', fields: [
    { key: 'Start', label: 'Date available to start', kind: 'text', required: true },
    { key: 'Current_Pay', label: 'Current Monthly Salary in USD', kind: 'number', required: true },
    { key: 'Expected_Pay', label: 'Expected Monthly Salary in USD', kind: 'number', required: true },
    { key: 'Benefits', label: 'Do you currently have any other benefits besides your salary? Which ones?', kind: 'area' },
  ] },
  { title: 'General Questions', fields: [
    { key: 'work_style', label: 'What are your work style requirements? (Multiple selections possible)', kind: 'ticks', required: true, options: ['On-site 100%', 'Hybrid: Mix of On-site and remote', 'Remote only'] },
    { key: 'clearance', label: 'Do you have an active security clearance at the Secret, Top Secret, or higher level?', kind: 'radio', required: true, options: YN },
    { key: 'work_type', label: 'What work type are you open to considering? (Multiple selections possible)', kind: 'ticks', required: true, options: ['W2 Employment', 'Independent contractor/ Consultant', 'Corp-to-Corp'] },
    { key: 'education', label: 'What is your highest level of education?', kind: 'radio', required: true, options: ['Unknown', 'HS Diploma', 'Associated Degree', 'Bachelors Degree', 'Masters Degree', 'Doctorate Degree'] },
    { key: 'employed', label: 'Are you currently employed?', kind: 'radio', required: true, options: YN },
    { key: 'authorized', label: 'Are you legally authorized to work in the United States for any employer?', kind: 'radio', required: true, options: YN },
    { key: 'sponsorship', label: 'Will you now or in the future require employer sponsorship for work authorization?', kind: 'radio', required: true, options: YN },
  ] },
  { title: 'Terms of Service', fields: [{ key: 'terms', label: 'Terms of Application 1', kind: 'tick', required: true }] },
];

export default {
  name: 'Zoho Recruit — screening questions, drop-downs and number boxes',
  url: 'https://kestrel-office.zohorecruit.com/jobs/careers/731122000000099002/Data-Analyst',
  page: () => zohoPage({ sections }),
  expect: {
    Total_Experience: /^[89](\.\d)?$/,
    Education_Level: "Master's degree",
    English_Level: 'Native',
    Start: /15.*2027|2027.*15/,
    // The saved salary is a yearly one: $110,000 a year is about $9,167 a month.
    Expected_Pay: (v) => v === '' || (Number(v) >= 9000 && Number(v) <= 9300),
    clearance: 'No',
    education: 'Masters Degree',
    // The profile has a current job, so "Yes" is a fact; leaving it open is fine too.
    employed: (v) => v === '' || v === 'Yes',
    authorized: 'Yes',
    sponsorship: 'No',
  },
  // Nothing in the profile says any of this.
  blank: ['Client_Experience', 'Current_Pay', 'Benefits', 'work_style', 'work_type', 'terms', 'captcha'],
  /** Required boxes that stay empty must at least be on the assistant's list. */
  async steps(tab, { problems }) {
    const a = await tab.answers();
    const { report } = await tab.summary();
    for (const f of sections.flatMap((s) => s.fields)) {
      if (f.required && !String(a[f.key]) && !report.some((r) => r.label.includes(f.label.slice(0, 40)))) problems.push(`assistant: "${f.label}" is required and empty, but not listed under "needs you"`);
    }
  },
  async human(page) {
    await typeInto(page, 'Total Professional Experience in Years', '8');
    await pickFrom(page, 'Highest Education Level attained', "Master's degree");
    await pickFrom(page, 'English Level', 'Native');
    await typeInto(page, 'Date available to start', '03/15/2027');
    await typeInto(page, 'Expected Monthly Salary in USD', '9167');
    for (const [key, answer] of [['clearance', 'No'], ['education', 'Masters Degree'], ['employed', 'Yes'], ['authorized', 'Yes'], ['sponsorship', 'No']]) {
      await choose(page, sections.flatMap((s) => s.fields).find((f) => f.key === key).label, answer);
    }
  },
};
