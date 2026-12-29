/**
 * iCIMS, the two steps after the profile: "Candidate Questions", then "EEO". Every step is a new
 * document in the frame; pressing Submit posts the form and the server sends the next step. The
 * test checks what the server received for the first step and what the second one would send.
 * The questions step follows public captures (plain lists marked role=combobox whose first row is
 * "— Make a Selection —", ids like Q2414). No public capture of the EEO step exists: its lists are
 * a guess from other tools' notes, made of the same parts.
 * "Submit" here ends step 2 of 3, so the application must not be recorded as sent yet.
 */
import { area, frame, go, inner, put, ready, select, site, text, url, wait, JOB } from './_icims.mjs';

const E = 'CandProfileFields.';
const q = (id, label, control, required = true) => `<div class="iCIMS_OddRow iCIMS_TableRow"><label tabindex="-1" id="label_${id}" for="${id}">${label}${required ? '*' : ''}</label>${required ? '<span class="Field_Required"><span class="Field_RequiredStar">* </span></span>' : ''}<div class="iCIMS_InfoData iCIMS_InfoData_Questions iCIMS_TableCell">${control}</div></div>`;
const pick = (id, label, options) => q(id, label, select(id, label, options, { required: 1 }));
const DECLINE = ['Decline', 'I do not wish to self-identify'];
const page = () => {
  const server = {};
  return site('questions?back=&global=&csrf=a1b2c3', {
    questions(req) {
      if (req.method() === 'POST') { for (const [k, v] of new URLSearchParams(req.postData())) server[`sent.${k}`] = v; return go('eeo?back=&csrf=d4e5f6'); }
      return frame(1, `<h2 class="iCIMS_SubHeader">Candidate Questions</h2>
      <form method="post" accept-charset="UTF-8" id="questions" name="questions" action="${JOB}/questions?back=&amp;global=&amp;csrf=a1b2c3&amp;in_iframe=1"><input type="hidden" name="stage" value="0"><input type="hidden" name="login" value="">
      <div class="iCIMS_ProfileFormTable iCIMS_Table">
        ${pick('Q2414', 'Are you currently eligible to work in the United States?', ['Yes', 'No'])}
        ${pick('Q2415', 'Do you now or in the future require visa sponsorship to work in the United States?', ['Yes', 'No'])}
        ${pick('Q2418', 'Are you at least 18 years of age?', ['Yes', 'No'])}
        ${pick('Q2419', 'Have you previously been employed by Holloway Labs?', ['Yes', 'No'])}
        ${pick('Q2420', 'How many years of professional experience do you have?', ['0-2 years', '3-5 years', '6-10 years', 'More than 10 years'])}
        ${q('Q2416', 'What are your salary expectations for this role?', text('Q2416', { max: 255 }), false)}
        ${q('Q2421', 'If you were referred by an employee, please enter their name', text('Q2421', { max: 255 }), false)}
        ${q('Q2417', 'Which of our dashboards would you change first, and why?', area('Q2417'), false)}
      </div><div class="iCIMS_ButtonRow"><input type="submit" id="quesp_form_save_i" name="save" class="iCIMS_SecondaryButton" value="Finish Later"> <input type="submit" id="quesp_form_submit_i" class="iCIMS_PrimaryButton" value="Submit"></div></form>`);
    },
    eeo: (req) => (req.method() === 'POST' ? 'A person has to press the last Submit' : frame(2, `<h2 class="iCIMS_SubHeader">EEO</h2><p class="iCIMS_InfoMsg">Holloway Labs is an equal opportunity employer. Providing this information is voluntary.</p>
      <form method="post" accept-charset="UTF-8" id="eeoForm" name="eeoForm" action="${JOB}/eeo?back=&amp;csrf=d4e5f6&amp;in_iframe=1"><div class="iCIMS_ProfileFormTable iCIMS_Table">
        ${pick(E + 'Gender', 'Gender', ['Female', 'Male', DECLINE])}
        ${pick(E + 'Race', 'Race/Ethnicity', [['Hispanic', 'Hispanic or Latino'], ['White', 'White (Not Hispanic or Latino)'], ['Black', 'Black or African American (Not Hispanic or Latino)'], ['Asian', 'Asian (Not Hispanic or Latino)'], ['Two', 'Two or More Races (Not Hispanic or Latino)'], DECLINE])}
        ${pick(E + 'Veteran', 'Veteran Status', [['Protected', 'I identify as one or more of the classifications of protected veteran'], ['Not', 'I am not a protected veteran'], DECLINE])}
        ${pick(E + 'Disability', 'Disability Status', [['1', 'Yes, I have a disability, or have had one in the past'], ['2', 'No, I do not have a disability and have not had one in the past'], ['3', 'I do not want to answer']])}
        <div class="iCIMS_OddRow iCIMS_TableRow"><div class="iCIMS_InfoData iCIMS_TableCell"><input type="checkbox" id="eeo_decline" name="eeo_decline" value="1"><label for="eeo_decline">I do not wish to self-identify</label></div></div>
      </div><div class="iCIMS_ButtonRow"><input type="submit" id="eeo_form_submit_i" class="iCIMS_PrimaryButton" value="Submit"></div></form>`, { server })),
  });
};

const first = { Q2414: 'Yes', Q2415: 'No', Q2418: 'Yes', Q2420: '6-10 years', Q2416: '110000' };
const second = { [E + 'Gender']: 'Female', [E + 'Race']: 'Asian (Not Hispanic or Latino)', [E + 'Veteran']: 'I am not a protected veteran', [E + 'Disability']: 'No, I do not have a disability and have not had one in the past' };
/** The person presses Submit; the next step loads in the frame. */
const next = async (page) => {
  await inner(page).click('#quesp_form_submit_i');
  for (let i = 0; i < 200 && !/\/eeo/.test(inner(page)?.url() ?? ''); i++) await wait(50);
  await inner(page).waitForSelector('#eeoForm', { timeout: 5000 });
};

export default {
  name: 'iCIMS — candidate questions, then EEO as a new page in the frame', url, page, before: ready,
  settings: { preSubmitCheck: false }, // the reminder about open questions is not what this page is about
  expect: { ...Object.fromEntries(Object.entries(first).map(([k, v]) => [`sent.${k}`, v])), 'sent.Q2416': /^\$?110,?000/, 'sent.Q2419': /^(No)?$/, ...second },
  blank: ['sent.Q2417', 'sent.Q2421', 'sent.save', 'eeo_decline'],
  async steps(tab, { problems }) {
    await next(tab.page);
    await ready(tab);
    await tab.waitForRun();
    await tab.settle({ quiet: 5500 });
    const { 'hasanify.applications': apps = [] } = await tab.chrome.background(() => chrome.storage.local.get('hasanify.applications'));
    if (apps.some((a) => a.status === 'applied')) problems.push('the application was recorded as "applied" after step 2 of 3');
  },
  async human(page) {
    for (const [id, v] of Object.entries(first)) await put(page, id, v);
    await next(page);
    for (const [id, v] of Object.entries(second)) await put(page, id, v);
  },
};
