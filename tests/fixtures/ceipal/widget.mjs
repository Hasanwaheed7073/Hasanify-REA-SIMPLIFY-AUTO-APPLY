/**
 * Ceipal's job widget on an agency's own website: a window, inside a frame, inside the agency's page.
 * Contact details, an address whose states come from the server, work authorization, skills as tags, resume; then an agency's own questions.
 */
import { AT, QUESTIONS, ceipalWidget, easyApply, inside } from './_widget.mjs';
import { byHand, mustAskAbout, retype } from '../wordpress/_site.mjs';
import { RESUME_FILE } from '../bullhorn/_resume.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SKILLS = ['SQL', 'Python', 'Tableau', 'dbt'], holds = (all) => (tags) => all.every((s) => tags.includes(s));
const EXPECT = {
  firstname: 'Jordan', lastname: 'Testwell', email: 'jordan.testwell@example.com', mobile_number: /512\D*555\D*0143$/, address: /^1200 Barton Springs R/, country: 'United States', state: 'Texas', city: 'Austin', zipcode: '78704',
  work_authorization: /^(?:US )?Citizen$/, technology: holds(SKILLS), resume: 'Jordan_Testwell_Resume.pdf',
};
const ANSWERS = { field_11: "Master's Degree", field_12: ['LinkedIn'], field_14: /^(?:5[23](?:\.\d+)?)?$/, field_15: '2027-03-15', question_71: 'Yes', question_72: 'No' };
const NEVER = ['captcha', 'terms', 'elsewhere']; // the picture, the terms, and the boxes of the window nobody opened

// ── a person ────────────────────────────────────────────────────────────────
async function tick(frame, key, ...rows) {
  const button = await frame.$(`#error_${key} .ms-choice`);
  await button.click();
  for (const row of rows) await (await frame.waitForSelector(`#error_${key} input[value="${row}"]`, { visible: true })).click();
  await button.click();
}
const press = (frame, key, value) => frame.click(`input[name="questions.${key}"][value="${value}"]`); // the words beside it are no part of the button
async function person(page) {
  const { frame, hands } = await easyApply(page);
  await byHand(hands, { '#firstname': 'Jordan', '#lastname': 'Testwell', '#email': EXPECT.email, '#mobile_number': '5125550143', '#address': '1200 Barton Springs Rd, Apt 4B', '#countryformlist': 'United States' });
  await wait(700); // the states come from the server
  await byHand(hands, { '#stateformlist': 'Texas', '#cityformlist': 'Austin', '#zipcode': '78704', '#work_authorization': 'US Citizen' });
  await frame.click('#technology1_tag'); await page.keyboard.type(SKILLS.map((s) => `${s},`).join(''));
  await byHand(hands, { '#resume': RESUME_FILE });
}
async function questions(page) {
  const { frame, hands } = await inside(page);
  await byHand(hands, { '#field_11': "Master's Degree", '#field_14': '53', '#field_15': '2027-03-15' });
  await tick(frame, 'field_12', 'LinkedIn');
  await press(frame, 'question_71', 'Yes'); await press(frame, 'question_72', 'No');
}
/** Another town, one skill less, another answer. */
async function change(page) {
  const { frame, hands } = await inside(page);
  await retype(hands, '#cityformlist', 'Round Rock'); await retype(hands, '#zipcode', '78664');
  for (let n = 0; n < 3; n++) { // the x of the tag with SQL in it, once more when it is still there
    const nr = await frame.$$eval('#technology1_tagsinput .tag', (tags) => tags.findIndex((t) => t.textContent.includes('SQL')));
    if (nr >= 0) await (await frame.$$('#technology1_tagsinput .tag a'))[nr].click();
  }
  await press(frame, 'question_72', 'Yes');
}

/** Employer and job as each frame knows them. The agency's page names itself, only the frame names the job. Nothing was sent. */
async function employerIsKnown(tab, problems) {
  for (const f of await tab.engine((e) => ({ at: location.hostname, ...e.about() }))) {
    if (f.company !== 'Northbarrow Technologies') problems.push(`${f.at}: company: expected Northbarrow Technologies, got ${JSON.stringify(f.company)}`);
    if (f.at !== 'www.northbarrow.example' && f.title !== 'Senior Data Analyst') problems.push(`${f.at}: title: expected Senior Data Analyst, got ${JSON.stringify(f.title)}`);
  }
  const { 'hasanify.applications': noted = [] } = await tab.chrome.storage('hasanify.applications');
  if (noted.length) problems.push(`noted as sent, but nobody has sent anything: ${JSON.stringify(noted.map((a) => [a.title, a.company, a.status]))}`);
}

const before = (tab) => easyApply(tab.page), all = { ...EXPECT, ...ANSWERS };
export default [
  { name: 'Ceipal job widget — the window in the frame on an agency\'s own page', url: AT, page: () => ceipalWidget(), before, expect: EXPECT, blank: NEVER, human: person, steps: (tab, { problems }) => employerIsKnown(tab, problems) },
  { name: 'Ceipal job widget — starts by itself', url: AT, page: () => ceipalWidget(), before, auto: true, expect: EXPECT, blank: NEVER, human: person },
  {
    name: 'Ceipal job widget — an agency\'s own questions: lists with several answers, a calendar, an answer that is ticked beforehand', url: AT, page: () => ceipalWidget({ more: QUESTIONS }), before,
    expect: all, blank: [...NEVER, 'field_13'], human: async (page) => { await person(page); await questions(page); },
    steps: (tab, { problems }) => mustAskAbout(tab, problems, /employment types/i, 'W2, C2C or 1099 is up to the applicant'),
  },
  {
    name: 'Ceipal job widget — what the applicant changed stays as it is', url: AT, page: () => ceipalWidget({ more: QUESTIONS }), before,
    expect: { firstname: 'Jordan', country: 'United States', state: 'Texas', city: 'Round Rock', zipcode: '78664', technology: (tags) => !tags.some((t) => /SQL/.test(t)), question_72: 'Yes' }, blank: NEVER,
    human: async (page) => { await person(page); await questions(page); await change(page); },
    steps: async (tab) => { await change(tab.page); await wait(1500); await tab.fill(); },
  },
];
