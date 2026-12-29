/**
 * JobAdder: contact details, two phone numbers with a flag in front, resume, cover note as a file or as text.
 * What counts is the number the board makes of it: 512 555 0143 behind the flag of Pakistan is a number in Pakistan.
 */
import { AT, inside, jobadder } from './_form.mjs';
import { byHand, mustKnow, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NUMBERS = { 'CandidatePhone.NormalizedNumber': '+15125550143', 'CandidatePhone.CountryCode': 'US', 'CandidateMobile.NormalizedNumber': '+15125550143', 'CandidateMobile.CountryCode': 'US' };
const EXPECT = { CandidateFirstName: 'Jordan', CandidateLastName: 'Testwell', CandidateEmail: 'jordan.testwell@example.com', CandidateResume: 'Jordan_Testwell_Resume.pdf', ...NUMBERS };

/** The flag in front of a number: press it, type the country, press the row. */
async function flag(frame, nr, country, code) {
  await (await frame.$$('.select2-choice'))[nr].click();
  await (await frame.waitForSelector('#select2-drop .select2-input')).type(country);
  await (await frame.$(`#select2-drop [data-id="${code}"]`)).click();
}
async function person(page, { abroad = false, phone = '5125550143', mobile = phone } = {}) {
  const { frame, hands } = await inside(page);
  if (abroad) for (const nr of [0, 1]) await flag(frame, nr, 'United States', 'US');
  await byHand(hands, { '#CandidateResume': RESUME_FILE, '#CandidateFirstName': 'Jordan', '#CandidateLastName': 'Testwell', '#CandidateEmail': 'jordan.testwell@example.com', '#CandidatePhone_FormattedNumber': phone, '#CandidateMobile_FormattedNumber': mobile });
}
/** Employer and job as each frame knows them, and as they stand in the list of applications after "Apply Now" was pressed in the form's frame. */
async function employerIsKnown(tab, problems) {
  for (const f of await tab.engine((e) => ({ at: location.hostname, ...e.about() }))) {
    if (f.company !== 'Larkfield Search Group') problems.push(`${f.at}: company: expected Larkfield Search Group, got ${JSON.stringify(f.company)}`);
    if (f.title !== 'Senior Data Analyst') problems.push(`${f.at}: title: expected Senior Data Analyst, got ${JSON.stringify(f.title)}`);
  }
  await (await inside(tab.page)).frame.click('#btnSubmit'); await wait(1500);
  const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications'), noted = JSON.stringify(apps.map((a) => [a.title, a.company, a.status]));
  if (noted !== '[["Senior Data Analyst","Larkfield Search Group","applied"]]') problems.push(`the list of applications after "Apply Now": ${noted}`);
}

export default [
  {
    name: 'JobAdder — the form in its frame, a visitor in the United States', url: AT, page: () => jobadder(), submits: true, // the applicant presses the button
    expect: EXPECT, blank: ['Email'], human: (page) => person(page), steps: (tab, { problems }) => employerIsKnown(tab, problems),
  },
  {
    name: 'JobAdder — the flag in front of the numbers is that of another country', url: AT, page: () => jobadder({ visitor: 'PK' }),
    expect: EXPECT, human: (page) => person(page, { abroad: true }),
  },
  {
    name: 'JobAdder — filled by itself on the board\'s own address', url: AT, page: () => jobadder(), auto: true, expect: EXPECT, human: (page) => person(page),
  },
  {
    name: 'JobAdder — a number the applicant changed and one they took out stay as they are', url: AT, page: () => jobadder(),
    expect: { CandidateFirstName: 'Jordan', 'CandidateMobile.NormalizedNumber': '+15125550199', 'CandidateMobile.CountryCode': 'US' }, blank: ['CandidatePhone.FormattedNumber', 'CandidatePhone.NormalizedNumber'],
    human: (page) => person(page, { phone: '', mobile: '5125550199' }),
    steps: async (tab) => {
      const { hands } = await inside(tab.page);
      await retype(hands, '#CandidatePhone_FormattedNumber', '');
      await retype(hands, '#CandidateMobile_FormattedNumber', '5125550199');
      await wait(1500);
      await tab.fill();
    },
  },
  {
    // "Senior Data Analyst | Jobs at Larkfield Recruitment": in the names of agencies this word is no decoration, unlike in "Acme Recruitment" on Acme's own career page.
    name: 'JobAdder — an agency with "Recruitment" in its name keeps it', url: AT.replace('larkfield-search-group', 'larkfield-recruitment'), page: () => jobadder({ agency: 'Larkfield Recruitment' }),
    expect: EXPECT, human: (page) => person(page), steps: (tab, { problems }) => mustKnow(tab, problems, { title: 'Senior Data Analyst', company: 'Larkfield Recruitment' }),
  },
];
