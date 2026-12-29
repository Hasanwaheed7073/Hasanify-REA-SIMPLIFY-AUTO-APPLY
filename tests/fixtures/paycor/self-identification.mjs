import { choose, CONTACT, expected, formPage, oneOf, questions, routes, typeContact } from './_paycor.mjs';

/**
 * Paycor — employers with federal contracts ask for self-identification BEFORE the application:
 * "Continue" posts a form and the server sends the next page (a full page load each time).
 *  - page "Gender, Ethnicity/Race": copied from a live page (labels, spans, ids, texts shortened);
 *  - page "Veteran" and page "Disability": NOT seen (they come only after posting the first one).
 *    Built from the same parts with the official wording of the two government forms; the names
 *    veteran, disability, yourName and todayDate are the hidden boxes of the live application form;
 *  - then the application form itself.
 * The test checks what the server received from every page.
 */
const QUERY = '?clientId=8a7883c60000aaaa0188000000000001&id=8a7885b50000aaaa0188000000000011&lang=en';
const radio = (name, id, value, label, more) => `<label for="${id}" class="radio"> <input type="radio" name="${name}" id="${id}" value="${value}"> <span class="radio-button"></span> <span class="radio-label">${label} </span>${more ? `<br> <span class="radio-description">${more}</span>` : ''} </label>`;
const RACES = [['Hispanic or Latino', 'A person of Cuban, Mexican, Puerto Rican, South or Central American, or other Spanish culture or origin regardless of race.'], ['White (Not Hispanic or Latino)', 'A person having origins in any of the original peoples of Europe, the Middle East, or North Africa.'],
  ['Black or African American (Not Hispanic or Latino)', 'A person having origins in any of the black racial groups of Africa.'], ['Native Hawaiian or Other Pacific Islander (Not Hispanic or Latino)', 'A person having origins in any of the peoples of Hawaii, Guam, Samoa, or other Pacific Islands.'],
  ['Asian (Not Hispanic or Latino)', 'A person having origins in any of the original peoples of the Far East, Southeast Asia, or the Indian Subcontinent, including, for example, Cambodia, China, India, Japan, Korea, Malaysia, Pakistan, the Philippine Islands, Thailand, and Vietnam.'],
  ['American Indian or Alaska Native (Not Hispanic or Latino)', 'A person having origins in any of the original peoples of North and South America (including Central America), and who maintains tribal affiliation or community attachment.'], ['Two or More Races (Not Hispanic or Latino)', 'All persons who identify with more than one of the above five races.'], ['I decline to identify']];
const PAGES = {
  GENDER: ['Invitation to Self-Identify Gender, Ethnicity/Race', `<div class="sub_section"> Gender: ${radio('gender', 'male', 1, 'Male')}${radio('gender', 'female', 2, 'Female')}${radio('gender', 'genderUnknown', 3, 'I decline to identify')} </div>
    <div class="sub_section"> Ethnicity/Race: ${RACES.map(([t, d], i) => radio('race', `race-${i + 1}`, i + 1, t, d)).join('')} </div>`],
  VETERAN: ['Invitation to Self-Identify Veteran Status', `<div class="sub_section"> <p>A "disabled veteran", a "recently separated veteran", an "active duty wartime or campaign badge veteran" and an "Armed forces service medal veteran" are protected veterans.</p>
    ${radio('veteran', 'veteran-1', 1, 'I identify as one or more of the classifications of protected veteran listed above')}${radio('veteran', 'veteran-2', 2, 'I am not a protected veteran')}${radio('veteran', 'veteran-3', 3, 'I decline to identify')} </div>`],
  DISABILITY: ['Voluntary Self-Identification of Disability', `<div class="sub_section"> <p>Please check one of the boxes below:</p>${radio('disability', 'disability-1', 1, 'Yes, I have a disability, or have had one in the past')}${radio('disability', 'disability-2', 2, 'No, I do not have a disability and have not had one in the past')}${radio('disability', 'disability-3', 3, 'I do not want to answer')} </div>
    <div class="sub_section"> <label for="yourName">Your Name</label> <input type="text" name="yourName" id="yourName" maxlength="100"> <label for="todayDate">Today's Date</label> <input type="text" name="todayDate" id="todayDate" placeholder="mm/dd/yyyy"> </div>`],
};
const ORDER = ['GENDER', 'VETERAN', 'DISABILITY'];
const selfIdentify = (step, sent) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Halden Grid</title><style>body{font:14px Arial}#gnewtonCareerBody{max-width:820px;margin:20px auto}label.radio{display:block;margin:8px 0}.radio-description{font-size:12px;margin-left:24px}.back{margin-left:12px}</style></head><body><div id="gnewtonCareerBody" class="gnewtonCareerBodyClass">
<form name="gnewton-vevraa-form" id="gnewton-vevraa-form" method="POST" class="gnewtonForm" action="/career/ShowVevraaForm.action${QUERY}&markedPage=${step}"><input type="hidden" name="lang" value="en"><input type="hidden" name="page" value="${step}"><input type="hidden" id="submitVevraaForm" name="submitVevraaForm" value="true">
<div class="gnewtonForm-title-bar gnewtonForm-header"><div class="gnewtonForm-title-bar-left">${PAGES[step][0]}</div></div><div class="gnewtonForm-body"><div class="gnewtonForm-body-inner"><p>Submission of this information is strictly voluntary and refusal to provide it will not subject you to any adverse treatment.</p></div><div>${PAGES[step][1]}</div></div>
<button id="gnewton-submit" type="submit" ns-qa="continueBtn" class="gnewtonBlueBtn gnewtonApplyBtn">Continue</button><a href="javascript:goBack()" class="back"> Go Back </a></form></div><footer><h4> Halden Grid </h4></footer>
<script>window.__step = '${step}'; window.__answers = () => ({ step: '${step}', ...${JSON.stringify(sent)}, ...Object.fromEntries(new FormData(document.querySelector('#gnewton-vevraa-form'))) });</script></body></html>`;

const names = {};
const body = questions(names, [{ key: 'authorized', label: 'Are you legally authorized to work in the United States?', options: ['Yes', 'No'], required: 1 }]);
const site = () => {
  const sent = {};
  const step = (req) => {
    if (req.method() !== 'POST') return selfIdentify('GENDER', sent);
    const posted = Object.fromEntries(new URLSearchParams(req.postData()));
    for (const [k, v] of Object.entries(posted)) if (!['lang', 'submitVevraaForm', 'page'].includes(k)) sent[`sent.${k}`] = v;
    const next = ORDER[ORDER.indexOf(posted.page) + 1];
    return next ? selfIdentify(next, sent) : formPage({ body, names, extra: `<script>window.__step = 'FORM'; addEventListener('DOMContentLoaded', () => { const own = window.__answers; window.__answers = () => ({ step: 'FORM', ...${JSON.stringify(sent)}, ...own() }); });</script>` });
  };
  return { routes: { '/career/ShowVevraaForm.action': step } };
};
const today = () => { const d = new Date(), two = (n) => String(n).padStart(2, '0'); return [`${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()}`, `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`]; };

/** The person presses Continue; the server sends the next page. */
const next = async (page) => { await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#gnewton-submit')]); };
const FIRST = { 'sent.gender': '2', 'sent.race': '5' }, SECOND = { 'sent.veteran': '2' }, THIRD = { 'sent.disability': '2', 'sent.yourName': oneOf(['', 'Jordan Testwell', 'Jordan Lee Testwell']), 'sent.todayDate': oneOf(['', ...today()]) };

export default {
  name: 'Paycor — self-identification pages first, then the application',
  url: `https://recruitingbypaycor.com/career/ShowVevraaForm.action${QUERY}`,
  page: site, routes,
  expect: { step: 'FORM', ...FIRST, ...SECOND, ...THIRD, ...expected({ ...CONTACT, authorized: 'Yes' }) },
  async steps(tab, { check, problems }) {
    for (const [step, spec] of [['VETERAN', FIRST], ['DISABILITY', { ...FIRST, ...SECOND }], ['FORM', { ...FIRST, ...SECOND, ...THIRD }]]) {
      await next(tab.page);
      await tab.waitForEngine();
      await tab.waitForRun().catch(() => problems.push(`filling did not go on by itself on page ${step}`));
      await tab.settle({ quiet: 1500 });
      await check({ expect: { step, ...spec } }, step);
    }
  },
  async human(page) {
    await page.click('label[for=female]'); await page.click('label[for=race-5]'); await next(page);
    await page.click('label[for=veteran-2]'); await next(page);
    await page.click('label[for=disability-2]'); await next(page);
    await typeContact(page);
    await choose(page, `[name=${names.authorized}]`, 'Yes');
  },
};
