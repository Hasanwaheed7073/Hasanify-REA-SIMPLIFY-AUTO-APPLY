import { ashby, system } from './_form.mjs';

/**
 * Ordinary questions whose words invite a wrong answer. Each one stands for a
 * type of question that several employers publish on Ashby (checked against
 * some 900 published questions), shortened and with an invented company.
 * The boxes and lists are the plain ones: only the wording is difficult.
 */
const email = system('email', { type: 'email', title: 'Email', want: 'jordan.testwell@example.com' });

/** The profile holds the answer to all of these. */
const known = [
  system('name', { type: 'text', title: 'First and Last Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  email,
  { key: 'cityState', type: 'text', title: 'Which city and state do you currently live in?', want: /^Austin,? (Texas|TX)\b/, enter: 'Austin, Texas' },
  { key: 'heard', type: 'text', title: 'How did you learn about this role?', want: 'LinkedIn' },
  { key: 'source', type: 'select', title: 'How did you hear about us?', options: ['News article', 'Job board', 'Social media (LinkedIn, Instagram, X)', 'Referral', 'Other'], want: 'Social media (LinkedIn, Instagram, X)' },
  { key: 'pay', type: 'text', title: 'What is your expected yearly salary for the role, in USD?', want: /110[,.]?000/, enter: '110000' },
  { key: 'jobTitle', type: 'text', title: 'Current job title', want: 'Senior Data Analyst' },
  { key: 'proof', type: 'select', title: 'If hired, can you show proof that you are authorized to work in the United States? We are unable to sponsor visas for this job.', options: ['Yes', 'No'], want: 'Yes' },
  { key: 'rightToWork', type: 'text', title: 'Do you have the right to work in this region?', want: /^yes\b/i, enter: 'Yes' },
  { key: 'relocate', type: 'select', title: 'If you are not based in Berlin, would you consider relocating?', options: ['N/A - already based in Berlin', 'Yes', 'No'], want: 'No' },
];

/** Nothing in the profile answers these. Each one only mentions a word that belongs to some fact in it. */
const unknown = [
  system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
  email,
  { key: 'built', type: 'longtext', title: 'Tell us about something you have built. How did it address the need?' },
  { key: 'suited', type: 'longtext', title: 'How do you recognize people who are well suited to a small team?' },
  { key: 'aiTools', type: 'longtext', title: 'Which AI tools do you use today, and what do you use them for?' },
  { key: 'adjustments', type: 'longtext', title: 'Do you need any adjustments for the interviews? You can also let us know by email.', required: false },
  { key: 'relatives', type: 'text', title: 'If yes, please state their name here:', required: false },
  // Far from Austin, and the applicant doesn't want to move: "No" is as good as leaving it blank.
  { key: 'officeCity', type: 'text', title: 'Are you willing to work from our office in Jersey City?', want: (v) => !v || /^no\b/i.test(v), enter: 'No' },
  { key: 'mobileApp', type: 'url', title: 'Please share a mobile app you have worked on', required: false },
  { key: 'pronounce', type: 'text', title: 'How do you pronounce your name?', required: false },
  { key: 'travel', type: 'text', title: 'This role requires up to 20% travel. Are you able to commit to this?' },
  { key: 'referredBy', type: 'text', title: 'Has someone at Acme referred you for this role? If so, please add their name:', required: false },
  { key: 'portfolioLogin', type: 'text', title: 'If your portfolio is protected, please share the login details here.', required: false },
  // The desired salary is in US dollars.
  { key: 'payInEuro', type: 'text', title: 'What are your yearly pay expectations? Please answer in EUR.' },
  // Eight years of work as an analyst say nothing about sales.
  { key: 'salesYears', type: 'select', title: 'How many years of experience do you have in sales?', options: ['None', 'Less than 1 year', '1 to 2 years', '3 to 5 years', 'More than 5 years'] },
  // Citizen of, and authorized to work in, the United States only.
  { key: 'spainWork', type: 'select', title: 'Are you legally authorised to work in Spain?', options: ['Yes', 'No'] },
  { key: 'spainVisa', type: 'select', title: 'Will you now or in the future require visa sponsorship to work in Spain?', options: ['Yes', 'No'] },
];

/** Nothing on this page has to be searched for, so all answers should be there at once. Typing them by hand takes no longer. */
const LIMIT = 5000;
const plainLocation = ashby({
  name: 'Ashby — a plain location box does not hold up the rest',
  url: 'https://jobs.ashbyhq.com/acme/4d6f8a0c-2e4b-4a6c-8e0f-1a3c5e7b9d2f/application',
  questions: [
    system('name', { type: 'text', title: 'Full Name', want: /^Jordan( Lee)? Testwell$/, enter: 'Jordan Testwell' }),
    { key: 'based', type: 'text', title: 'Where are you based?', want: /^Austin,? (Texas|TX)\b/, enter: 'Austin, Texas' },
    { key: 'linkedin', type: 'url', title: 'LinkedIn', want: 'https://www.linkedin.com/in/jordan-testwell-example' },
  ],
  extra: {
    before: (tab) => tab.page.evaluate(() => {
      const start = performance.now();
      const timer = setInterval(() => { if (window.__answers().linkedin) { window.__lastAnswerAfter = Math.round(performance.now() - start); clearInterval(timer); } }, 50);
    }),
    steps: async (tab, { problems }) => {
      const ms = await tab.page.evaluate(() => window.__lastAnswerAfter);
      if (!(ms < LIMIT)) problems.push(`the question after the location box was answered after ${ms} ms, expected less than ${LIMIT}`);
    },
  },
});

export default [
  ashby({ name: 'Ashby — difficult wordings the profile answers', url: 'https://jobs.ashbyhq.com/acme/8e1f3a5c-7d9b-4c2e-a4f6-1b3d5f7a9c0e/application', questions: known }),
  ashby({ name: 'Ashby — difficult wordings only the applicant can answer', url: 'https://jobs.ashbyhq.com/acme/0c2e4a6b-8d1f-4b3d-9f5a-7c9e1a3b5d7f/application', questions: unknown }),
  plainLocation,
];
