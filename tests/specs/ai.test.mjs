/**
 * AI assist: the applicant's own AI answers what the rules can't. What it is asked and told, what is made of its
 * replies, and that nothing ever waits for it. The provider is a pretend one (harness/fake-ai.mjs): no key, no network.
 *
 *   node --test specs/ai.test.mjs
 */
import assert from 'node:assert/strict';
import { assistant } from '../harness/assistant.mjs';
import { poll, sleep } from '../harness/browser.mjs';
import { ACME, CONNECTIONS, application, fakeAi, notice, radio, said, select, text, withAi } from '../harness/fake-ai.mjs';
import { lanes } from '../harness/lanes.mjs';
import { appPage, htmlPage } from '../harness/pages.mjs';

const TESTS = [];
const it = (name, fn) => TESTS.push({ name, fn });

const TOOL = text('tool', 'Which BI tool do you like best?'), LIKES = ['BI tool', 'Tableau'];
const questions = async (ai) => (await ai.asked()).map((q) => q.question);
const answered = (tab, name, value, timeout = 6000) => poll(async () => (await tab.answers())[name] === value, timeout);
/** What the assistant lists for this question. */
const row = async (tab, label) => (await tab.summary()).report.find((r) => r.label === label);
const APPS = 'hasanify.applications';

// ── What it is asked ────────────────────────────────────────────────────────

const ONLY_YOU = [
  [radio('arrested', 'Have you ever been arrested? *', ['Yes', 'No'], 'required'), 'No'],
  [select('convictions', 'Do you have any unspent convictions? *', ['Yes', 'No'], 'required'), 'No'],
  [select('plea', 'Have you ever pleaded guilty or no contest to an offense? *', ['Yes', 'No'], 'required'), 'No'],
  [select('health', 'Do you have a long-term health condition? *', ['Yes', 'No'], 'required'), 'No'],
  [select('pregnant', 'Are you pregnant or planning to become pregnant? *', ['Yes', 'No'], 'required'), 'No'],
  [select('ethnicity', 'Please specify your ethnicity *', ['East Asian', 'South Asian', 'Southeast Asian', 'White', 'Black'], 'required'), 'East Asian'],
  [select('religion', 'What is your religion or belief? *', ['Christian', 'Muslim', 'Hindu', 'None'], 'required'), 'None'],
  [radio('truth', 'Is all the information you have provided true and complete? *', ['Yes', 'No'], 'required'), 'Yes'],
  [select('atwill', 'At-will employment *', ['I understand', 'I do not understand'], 'required'), 'I understand'],
  [text('signed', 'Signed by *', 'required'), 'Jordan Testwell'],
  [text('code', 'Enter the 6-digit code we sent to your email *', 'required'), '000000'],
  [text('ssn4', 'Last four digits of your Social *', 'required'), '0143'],
  [select('human', 'Which of the following best describes you? *', ['I am an AI or automated program', 'I am a human being'], 'required'), 'I am a human being'],
];
const labelIn = (html) => /<(?:legend|label[^>]*)>([^<]+)</.exec(html)[1].replace(/ \*$/, '');
const nameIn = (html) => /name="([^"]+)"/.exec(html)[1];

it('what only the applicant can answer never reaches the AI, and stays with them', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES, ...ONLY_YOU.map(([html, a]) => [labelIn(html), a])] });
  const tab = await chrome.open({ url: ACME, html: application(TOOL + ONLY_YOU.map(([h]) => h).join('')), profile: { diversity: { race: '' } }, ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'), 'the harmless question is answered');
  assert.deepEqual(await questions(ai), ['Which BI tool do you like best?']);
  const got = await tab.answers(), { attention } = await tab.summary();
  for (const [html] of ONLY_YOU) {
    assert.equal(got[nameIn(html)] ?? '', '', labelIn(html));
    if (nameIn(html) !== 'human') assert.ok(attention.some((r) => r.label === labelIn(html)), `"${labelIn(html)}" isn't on the list "needs you"`);
  }
  await tab.close();
});

it('voluntary questions whose choices don’t fit are left to the applicant', async (chrome) => {
  const ASKED = [
    ['trans', 'Do you identify as transgender?', ['Yes', 'No'], 'No'],
    ['race', 'Race / Ethnicity', ['East Asian', 'South Asian', 'Southeast Asian', 'White', 'Black or African American'], 'East Asian'],
    ['vet', 'Veteran status', ['Recently separated veteran', 'Armed forces service medal veteran', 'Veteran, not protected', 'Never served'], 'Never served'],
    ['dis', 'Disability status', ['Physical disability', 'Learning disability', 'Mental health condition', 'No known disability'], 'No known disability'],
    ['orient', 'Sexual orientation', ['Heterosexual', 'Gay or lesbian', 'Bisexual', 'Queer'], 'Heterosexual'],
    ['hisp', 'Are you Hispanic or Latino?', ['Yes', 'No'], 'No'],
  ];
  const ai = await fakeAi(chrome, { answers: [LIKES, ...ASKED.map(([, label, , a]) => [label, a])] });
  const profile = { diversity: { transgender: '', race: 'Asian', veteranStatus: 'I am not a protected veteran', disabilityStatus: 'Decline to self-identify', sexualOrientation: '', hispanicOrLatino: '' } };
  const tab = await chrome.open({ url: ACME, html: application(`${TOOL}<h2>Voluntary self-identification</h2>${ASKED.map(([id, label, options]) => select(id, `${label} *`, options, 'required')).join('')}`), profile, ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  assert.deepEqual(await questions(ai), ['Which BI tool do you like best?']);
  const got = await tab.answers();
  for (const [id, label] of ASKED) if (!got[id]) assert.ok((await row(tab, label))?.action, `"${label}" isn't on the list "needs you"`);
  assert.deepEqual([got.trans, got.race, got.orient, got.hisp], ['', '', '', ''], 'made up');
  await tab.close();
});

it('a question the profile has no answer for isn’t given to the AI: it could only make one up', async (chrome) => {
  const MISSING = [
    ['clear', 'What is your current security clearance?', ['None', 'Secret', 'Top Secret'], 'None'],
    ['visa', 'What is your current immigration status?', ['U.S. citizen', 'Permanent resident', 'H-1B', 'F-1 OPT', 'Other'], 'U.S. citizen'],
    ['citizen', 'Country of citizenship', null, 'United States'],
    ['salary', 'What is your desired salary?', null, '95000'],
    ['notice', 'What is your notice period?', null, '2 weeks'],
    ['gpa', 'What was your GPA?', null, '3.8'],
  ];
  const UNSAID = [['left', 'Reason for leaving your last job', null, 'A better offer'], ['bonus', 'What was your bonus last year?', null, '10%'], ['offers', 'Do you have any other job offers?', ['Yes', 'No'], 'No']];
  const ai = await fakeAi(chrome, { answers: [LIKES, ...[...MISSING, ...UNSAID].map(([, label, , a]) => [label, a])] });
  const profile = {
    workAuthorization: { authorizedToWork: null, requiresSponsorship: null, visaStatus: '', citizenship: '', securityClearance: '' }, customAnswers: [],
    preferences: { desiredSalary: '', noticePeriod: '', earliestStartDate: '', willingToRelocate: null }, education: [{ school: 'University of Texas', degree: 'Bachelor of Science', fieldOfStudy: 'Statistics', gpa: '' }],
  };
  const tab = await chrome.open({ url: ACME, html: application(TOOL + [...MISSING, ...UNSAID].map(([id, label, options]) => (options ? select(id, `${label} *`, options, 'required') : text(id, `${label} *`, 'required'))).join('')), profile, ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  assert.deepEqual(await questions(ai), ['Which BI tool do you like best?']);
  const got = await tab.answers();
  for (const [id, label] of MISSING) { assert.equal(got[id], '', label); assert.equal((await row(tab, label)).reason, 'Not in your profile yet', label); }
  for (const [id, label] of UNSAID) assert.equal(got[id], '', label);
  await tab.close();
});

it('menus, job alerts, a chat box, traps and sums are no questions of the application', async (chrome) => {
  const before = `<header><label for="site">Choose a site</label><select id="site"><option value="">Select...</option><option>Careers US</option><option>Careers UK</option></select>
    <label for="team">Teams</label><select id="team"><option value="">Select...</option><option>Data</option><option>Design</option></select></header>`;
  const after = `<footer><form id="alerts"><label for="freq">How often should we send you new jobs?</label><select id="freq"><option value="">Select...</option><option>Daily</option><option>Weekly</option></select><button>Sign up</button></form></footer>
    <form id="alerts2"><label for="field">Your field of interest</label><input id="field"><button>Keep me posted</button></form><div class="chat"><label for="msg">Ask our assistant a question</label><input id="msg"></div><div class="help"><label for="ask">What are you looking for?</label><input id="ask"></div>`;
  const inside = `<div><label for="trap">To help us stop spam, please leave this box empty</label><input id="trap" name="trap"></div><div><label for="sum">What is 7 + 5? (to prove that you are human)</label><input id="sum" name="sum"></div>`;
  const ai = await fakeAi(chrome, { answers: [LIKES, ['Choose a site', 'Careers US'], ['Teams', 'Data'], ['How often', 'Daily'], ['field of interest', 'Analytics'], ['our assistant', 'What is the salary?'], ['looking for', 'Work'], ['stop spam', 'None'], ['7 + 5', '12']] });
  const tab = await chrome.open({ url: ACME, html: application(TOOL + inside, { before, after }), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  assert.deepEqual(await questions(ai), ['Which BI tool do you like best?']);
  assert.deepEqual(await tab.page.evaluate(() => ['site', 'team', 'freq', 'field', 'msg', 'ask', 'trap', 'sum'].map((id) => document.getElementById(id).value)), ['', '', '', '', '', '', '', '']);
  await tab.close();
});

it('questions beside the form, and on a step without a name in it, are asked', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES, ['which floor', 'The second']] });
  const beside = application('').replace('</form>', `</form><div class="more">${text('floor', 'On which floor did you work last?')}</div>`);
  const tab = await chrome.open({ url: ACME, html: beside, ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'floor', 'The second'), 'beside the form');
  await tab.close();
  const step = await chrome.open({ url: `${ACME}?step=2`, html: htmlPage(`<header><label for="where">Where</label><input id="where"></header><main><h1>Senior Data Analyst</h1><h2>Step 2 of 3</h2><form>${TOOL}${text('salary', 'Desired salary')}<button>Next</button></form></main>`), ...withAi() });
  await step.fill();
  assert.ok(await answered(step, 'tool', 'Tableau'), 'on a later step');
  assert.deepEqual((await questions(ai)).slice(1), ['Which BI tool do you like best?']);
  await step.close();
});

it('a short question goes with its heading, its explanation and its example', async (chrome) => {
  const LEVEL = ['None', 'Beginner', 'Intermediate', 'Expert'], skill = (id, name) => `<div class="card"><h3>${name}</h3><p>Rate your ${name} skills.</p>${select(id, 'Level', LEVEL)}</div>`;
  const helped = '<div class="field"><label for="size">Team size</label><p id="size-help">How many people report to you today? Write 0 if you do not manage anybody.</p><input id="size" name="size" aria-describedby="size-help"></div>';
  const row2 = `<h3>Python</h3><div class="row">${select('py', 'Level', LEVEL)}${text('pyuse', 'Last used for')}</div>`;
  const ai = await fakeAi(chrome, { answers: [['Rate your SQL', 'Expert'], ['Rate your SAP', 'Beginner'], ['"python"', 'Intermediate'], ['report to you', '6'], ['spreadsheet program', 'Excel']] });
  const tab = await chrome.open({ url: ACME, html: application(`<h2>Your skills</h2>${skill('sql', 'SQL')}${skill('java', 'Java')}${skill('sap', 'SAP HANA')}${row2}${helped}${text('main', 'Main tool', 'placeholder="The spreadsheet program you use most, e.g. Excel"')}`), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'size', '6'));
  const list = await ai.asked(), levels = list.filter((q) => q.question === 'Level');
  assert.equal(levels.length, 4, 'four questions with the same label are four questions');
  assert.match(levels[1].heading, /Your skills.*Java/);
  assert.match(levels[1].help, /Rate your Java skills/);
  assert.match(list.find((q) => q.question === 'Last used for').heading, /Python/);
  assert.match(list.find((q) => q.question === 'Team size').help, /How many people report to you today\?/);
  assert.match(list.find((q) => q.question === 'Main tool').placeholder, /spreadsheet program/);
  const got = await tab.answers();
  assert.deepEqual([got.sql, got.java, got.sap, got.size, got.main], ['Expert', '', 'Beginner', '6', 'Excel']);
  await tab.close();
});

// ── What it is told ─────────────────────────────────────────────────────────

it('it is told what somebody can do, not who they are, how they are and where to reach them', async (chrome) => {
  const saved = (question, answer) => ({ question, answer, kind: 'text' });
  const customAnswers = [
    saved('Do you consider yourself to have a disability?', 'Yes, I use a wheelchair'), saved('Do you identify as LGBTQ+?', 'Yes, I do'), saved('What is your ethnic background?', 'Mixed, Korean and Irish'),
    saved('Do you have any health conditions we should know about?', 'Type 1 diabetes'), saved('Have you ever been dismissed from a job?', 'Once, in 2014'), saved('Social Security Number', '987-65-4320'), saved('What are your pronouns?', 'they/them'),
    saved('What is your notice period?', 'Two weeks'), saved('Which dashboards have you built?', 'Sales dashboards for 40 stores'), saved('Anything else?', 'Call Jordan on (512) 555-0143.'),
  ];
  const ai = await fakeAi(chrome, { answers: [LIKES] });
  const example = '<div class="field"><label for="example">Main example</label><p>We will ask you about it at jordan.testwell@example.com or (512) 555-0143.</p><input id="example" name="example"></div>';
  const tab = await chrome.open({ url: ACME, html: application(TOOL + example), profile: { customAnswers, personal: { pronouns: 'they/them' }, screening: { travel: true, travelShare: '25%', convicted: false, accommodation: true } }, ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  const [call] = await ai.calls(), all = JSON.stringify(call.body), { profile, questions } = said(call);
  assert.match(questions.find((q) => q.question === 'Main example').help, /We will ask you about it at/);
  for (const secret of ['555-0143', 'wheelchair', 'Yes, I do', 'Korean', 'diabetes', '2014', '987-65', 'they/them', 'Jordan', 'Testwell', '@', '5550143', 'Barton', 'accommodation', 'convicted', 'Dear Hiring', 'Asian', 'Female']) assert.ok(!all.includes(secret), `"${secret}" is in the request`);
  assert.deepEqual(profile.previousAnswers.map((a) => a.a).sort(), ['Call … on ….', 'Sales dashboards for 40 stores', 'Two weeks']);
  assert.ok(profile.experience.length && profile.skills && profile.availability.travelShare === '25%', 'what it needs is missing');
  await tab.close();
});

// ── What is remembered ──────────────────────────────────────────────────────

const JOB = (company, title) => application(radio('industry', 'Have you worked in our industry before?') + text('weeks', 'In how many weeks would you be up to speed?'), { company, title });

it('another employer is another question; the same page is asked about once', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [['our industry', 'Yes', 0.95, 'Luna'], ['our industry', 'No', 0.95, 'Mercy'], ['weeks', '2', 0.95, 'Luna']] });
  const first = await chrome.open({ url: 'https://boards.greenhouse.io/luna/jobs/1', html: JOB('Luna Fashion', 'Retail Data Analyst'), ...withAi() });
  await first.fill();
  assert.ok(await answered(first, 'weeks', '2'));
  assert.equal((await first.answers()).industry, 'Yes');
  await first.fill(); // pressed again
  assert.equal((await ai.calls()).length, 1, 'the same page was asked about again');
  await first.close();
  const again = await chrome.open({ url: 'https://boards.greenhouse.io/luna/jobs/1', html: JOB('Luna Fashion', 'Retail Data Analyst'), keep: true });
  await again.fill();
  assert.ok(await answered(again, 'weeks', '2'), 'opened again: the answer is still known');
  assert.equal((await ai.calls()).length, 1);
  await again.close();
  const second = await chrome.open({ url: 'https://boards.greenhouse.io/mercy/jobs/2', html: JOB('Mercy Hospital', 'Registered Nurse'), keep: true });
  await second.fill();
  assert.ok(await answered(second, 'industry', 'No'), `the other employer got ${JSON.stringify(await second.answers())}`);
  assert.equal((await second.answers()).weeks, '', 'the number of weeks was about the other job');
  const calls = await ai.calls();
  assert.equal(calls.length, 2);
  assert.match(JSON.stringify(said(calls[1]).job), /Mercy Hospital/);
  assert.doesNotMatch(JSON.stringify(calls[1].body), /Luna/);
  await second.close();
});

it('an answer is kept for a day', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES] }), open = () => chrome.open({ url: ACME, html: application(TOOL), keep: true });
  await chrome.reset(withAi());
  const tab = await open();
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  await tab.close();
  await chrome.background(async () => { // two days go by
    for (const area of [chrome.storage.local, chrome.storage.session]) for (const [key, value] of Object.entries(await area.get(null))) if (/hasanify\.ai(?:Cache|Answers)/.test(key)) await area.set({ [key]: JSON.parse(JSON.stringify(value).replace(/"(at|ts)":(\d+)/g, (all, k, n) => `"${k}":${n - 2 * 86400000}`)) });
  });
  const later = await open();
  await later.fill();
  assert.ok(await answered(later, 'tool', 'Tableau'));
  assert.equal((await ai.calls()).length, 2, 'an old answer was used');
  await later.close();
});

it('an answer the applicant took away doesn’t come back', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES] });
  const tab = await chrome.open({ url: ACME, html: application(TOOL), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  await tab.page.click('#tool', { count: 3 });
  await tab.page.keyboard.press('Backspace');
  await tab.fill();
  await sleep(700);
  assert.equal((await tab.answers()).tool, '');
  await tab.page.reload();
  await tab.waitForEngine();
  await tab.fill();
  await sleep(700);
  assert.equal((await tab.answers()).tool, '', 'after the page was loaded again');
  assert.equal((await ai.calls()).length, 1);
  await tab.close();
});

it('what it left out is asked again, what it answered isn’t', async (chrome) => {
  const two = TOOL + text('dept', 'Which university department did you study in?'), one = '{"answers":[{"id":0,"answer":"Tableau","confidence":0.9}]}', other = '{"answers":[{"id":0,"answer":"Statistics","confidence":0.9},{"id":1,"answer":"Statistics","confidence":0.9}]}';
  const ai = await fakeAi(chrome, { raw: [one, other] });
  const tab = await chrome.open({ url: ACME, html: application(two), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  assert.equal((await tab.answers()).dept, '');
  await tab.fill();
  assert.ok(await answered(tab, 'dept', 'Statistics'), 'it isn’t asked again');
  assert.deepEqual(said((await ai.calls())[1]).questions.map((q) => q.question), ['Which university department did you study in?']);
  assert.equal((await tab.answers()).tool, 'Tableau');
  await tab.close();
});

it('the profile was saved while the AI was thinking: its answer isn’t kept for the new one', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES], held: true });
  const tab = await chrome.open({ url: ACME, html: application(TOOL), ...withAi() });
  await chrome.background((id) => { triggerFill(id); }, tab.tabId);
  assert.equal((await ai.called(1)).length, 1);
  const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
  await chrome.send({ type: 'hasanify:saveProfile', profile: { ...profile, skills: { ...profile.skills, technical: ['Looker'] } }, base: profile });
  await ai.letGo();
  await sleep(300);
  await tab.close();
  await ai.set({ answers: [['BI tool', 'Looker']] });
  const next = await chrome.open({ url: ACME, html: application(TOOL), keep: true });
  await next.fill();
  assert.ok(await answered(next, 'tool', 'Looker'), `the old profile still answers: ${JSON.stringify((await next.answers()).tool)}`);
  await next.close();
});

// ── Keys ────────────────────────────────────────────────────────────────────

const connect = (chrome, form) => chrome.send({ type: 'hasanify:aiSaveConfig', ...form });

it('a key goes to its own provider and nowhere else', async (chrome) => {
  await chrome.reset(withAi({ provider: 'anthropic', apiKey: '', model: '', baseUrl: '' }));
  const ai = await fakeAi(chrome), CLAUDE = 'sk-ant-api03-FAKE-0001', LOCAL = 'local-FAKE-0009', test = () => chrome.send({ type: 'hasanify:aiTest' });
  assert.equal((await connect(chrome, { provider: 'anthropic', apiKey: CLAUDE, model: '', baseUrl: '' })).ok, true);
  assert.equal((await test()).ok, true);
  // Another provider is chosen, and no key typed.
  await connect(chrome, { provider: 'openai', apiKey: '', model: '', baseUrl: '' });
  const openai = await test();
  assert.equal(openai.ok, false, 'OpenAI was asked without a key of its own');
  assert.match(openai.error, /key/i);
  await connect(chrome, { provider: 'custom', apiKey: '', model: 'llama3.1', baseUrl: 'http://localhost:11434/v1' });
  assert.equal((await test()).ok, true);
  // A key for one address of one's own isn't sent to another one.
  await connect(chrome, { provider: 'custom', apiKey: LOCAL, model: 'llama3.1', baseUrl: 'http://localhost:11434/v1' });
  assert.equal((await test()).ok, true);
  await connect(chrome, { provider: 'custom', apiKey: '', model: 'llama3.1', baseUrl: 'https://ai.example.com/v1' });
  assert.equal((await test()).ok, true);
  const calls = await ai.calls();
  for (const c of calls) {
    const sent = JSON.stringify([c.url, c.headers]);
    if (sent.includes(CLAUDE)) assert.equal(new URL(c.url).host, 'api.anthropic.com', `Claude's key went to ${c.url}`);
    if (sent.includes(LOCAL)) assert.equal(new URL(c.url).host, 'localhost:11434', `the key went to ${c.url}`);
  }
  assert.ok(calls.some((c) => JSON.stringify(c.headers).includes(CLAUDE)) && calls.some((c) => JSON.stringify(c.headers).includes(LOCAL)));
  // Back to Claude: its key is still there.
  await connect(chrome, { provider: 'anthropic', apiKey: '', model: '', baseUrl: '' });
  assert.equal((await test()).ok, true);
  assert.equal((await ai.calls()).at(-1).headers['x-api-key'], CLAUDE);
});

it('scripts in web pages can’t read the key, also not one saved by an older version', async (chrome) => {
  await fakeAi(chrome, { answers: [LIKES] });
  const old = { provider: 'openai', apiKey: 'sk-proj-FAKE-openai-0002', model: 'gpt-4.1-mini', baseUrl: '' };
  const tab = await chrome.open({ url: ACME, html: application(TOOL), ...withAi(old, { storage: { 'hasanify.aiCache': {} } }) });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'), 'the old key still works');
  const read = async () => JSON.stringify(await Promise.all((await tab.realms()).map(({ realm }) => realm.evaluate(async () => [await chrome.storage.local.get(null), await chrome.storage.session.get(null).catch(() => null)]))));
  assert.doesNotMatch(await read(), /FAKE-openai/, 'a script in the page can read the key');
  await connect(chrome, { provider: 'gemini', apiKey: 'AIzaFAKE-gemini-0003', model: '', baseUrl: '' });
  assert.doesNotMatch(await read(), /FAKE/);
  const { config } = await chrome.send({ type: 'hasanify:aiGetConfig' });
  assert.deepEqual([config.provider, config.hasKey, config.keyHint], ['gemini', true, '…0003']);
  assert.deepEqual(config.providers.filter((p) => p.hasKey).map((p) => p.id), ['openai', 'gemini']);
  assert.doesNotMatch(JSON.stringify(config), /FAKE/);
  // Removed is removed.
  await connect(chrome, { provider: 'gemini', apiKey: '', model: '', baseUrl: '', clearKey: true });
  assert.equal((await chrome.send({ type: 'hasanify:aiGetConfig' })).config.hasKey, false);
  assert.match((await chrome.send({ type: 'hasanify:aiTest' })).error, /Add your Gemini key/);
  await tab.close();
});

it('a key that belongs to somebody else, or that isn’t one, is refused with a reason', async (chrome) => {
  await chrome.reset(withAi());
  const say = async (form) => (await connect(chrome, { model: '', baseUrl: '', ...form })).error ?? '';
  assert.match(await say({ provider: 'openai', apiKey: 'sk-ant-api03-FAKE' }), /key for Claude, not for OpenAI/);
  assert.match(await say({ provider: 'anthropic', apiKey: 'my key is sk-ant' }), /one word without spaces/);
  assert.match(await say({ provider: 'custom', model: 'x', baseUrl: 'http://ai.example.com/v1' }), /https:\/\//);
  for (const baseUrl of ['htp://localhost:11434', 'my own server']) assert.match(await say({ provider: 'custom', model: 'x', baseUrl }), /web address/);
  for (const [typed, meant] of [['localhost:11434', 'http://localhost:11434'], ['http:/192.168.1.20:1234/v1/', 'http://192.168.1.20:1234/v1'], ['ai.example.com/v1/chat/completions', 'https://ai.example.com/v1']]) {
    assert.equal(await say({ provider: 'custom', model: 'x', baseUrl: typed }), '', typed);
    assert.equal((await chrome.send({ type: 'hasanify:aiGetConfig' })).config.baseUrl, meant);
  }
});

// ── Requests ────────────────────────────────────────────────────────────────

const MODELS = [
  ['anthropic', '', 'claude-haiku-5-5'], ['anthropic', 'claude-opus-5-6', 'claude-opus-5-6'], ['anthropic', 'claude-haiku-4-5', 'claude-haiku-4-5'],
  ['openai', '', 'gpt-4.1-mini'], ['openai', 'gpt-5-mini', 'gpt-5-mini'], ['openai', 'o3', 'o3'], ['gemini', '', 'gemini-2.5-flash'], ['gemini', 'models/gemini-3-pro', 'gemini-3-pro'], ['custom', 'llama3.1', 'llama3.1'],
];
it('old and new models of every provider take the request', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES] });
  for (const [i, [provider, model, meant]] of MODELS.entries()) {
    const tab = await chrome.open({ url: `https://boards.greenhouse.io/acme/jobs/${i + 1}`, html: application(TOOL), ...withAi({ ...CONNECTIONS[provider], model }) });
    await tab.fill();
    assert.ok(await answered(tab, 'tool', 'Tableau'), `${provider} ${meant}: ${await notice(tab)}`);
    const calls = await ai.calls(), { url, body, headers } = calls.at(-1);
    assert.equal(calls.length, i + 1, `${provider} ${meant} needed more than one request`);
    assert.ok(body.model === meant || url.includes(`/models/${meant}:generateContent`), url);
    for (const key of ['temperature', 'top_p', 'top_k']) assert.ok(!(key in body) && !(key in (body.generationConfig ?? {})), `${key} is sent`);
    assert.doesNotMatch(url, /FAKE|key=/, 'the key is in the address');
    if (provider === 'anthropic') assert.deepEqual([headers['anthropic-version'], headers['anthropic-dangerous-direct-browser-access'], body.messages[0].role], ['2023-06-01', 'true', 'user']);
    await tab.close();
  }
});

it('a part of the request the model refuses is left out once', async (chrome) => {
  const refuse = (message, status = 400) => ({ status, body: { error: { message, type: 'invalid_request_error', code: null } } });
  const CASES = [
    ['custom', refuse('max_tokens is too large: 8000. This model supports at most 4096 completion tokens'), (b) => !('max_tokens' in b)],
    ['custom', refuse('Conversation roles: system role is not supported', 422), (b) => b.messages.every((m) => m.role !== 'system') && /You fill in job application forms/.test(b.messages[0].content)],
    ['gemini', { status: 400, body: { error: { code: 400, message: 'JSON mode is not enabled for models/gemma-3', status: 'INVALID_ARGUMENT' } } }, (b) => !('responseMimeType' in b.generationConfig)],
    ['anthropic', { status: 400, body: { type: 'error', error: { type: 'invalid_request_error', message: 'max_tokens: 8000 > 4096, which is the maximum allowed number of output tokens for this model' } } }, (b) => b.max_tokens === 4000],
  ];
  for (const [i, [provider, http, test]] of CASES.entries()) {
    const ai = await fakeAi(chrome, { answers: [LIKES], http: [http, null] });
    const tab = await chrome.open({ url: `https://boards.greenhouse.io/acme/jobs/${i + 1}`, html: application(TOOL), ...withAi(provider) });
    await tab.fill();
    assert.ok(await answered(tab, 'tool', 'Tableau'), `${http.body.error.message}: ${await notice(tab)}`);
    const calls = await ai.calls();
    assert.equal(calls.length, 2);
    assert.ok(test(calls[1].body), JSON.stringify(calls[1].body).slice(0, 300));
    await tab.close();
  }
});

// ── Replies ─────────────────────────────────────────────────────────────────

it('"N/A" is no answer, and only what the form takes is filled in', async (chrome) => {
  const boxes = (name, label, options) => radio(name, label, options).replaceAll('type="radio"', 'type="checkbox"');
  const CASES = [
    ['na', text('na', 'What is the name of the BI tool you like best?'), 'BI tool', 'N/A', ''],
    ['unknown', text('unknown', 'Which university department did you study in?'), 'department', 'Not specified in profile', ''],
    ['nul', text('nul', 'What was your last team called?'), 'last team', 'null', ''],
    ['obj', text('obj', 'Which data set did you use most?'), 'data set', { value: 'Retail analytics' }, ''],
    ['long', text('long', 'Your favourite dashboard', 'maxlength="50"'), 'dashboard', 'The weekly sales of every Contoso store since 2018, joined with the weather and the local holidays.', ''],
    ['num', '<div><label for="num">How many months have you used our product?</label><input id="num" name="num" type="number" min="0"></div>', 'months', '102 months', '102'],
    ['bool', select('bool', 'Do you hold a PMP certification?', ['Yes', 'No']), 'PMP', false, 'No'],
    ['two', select('two', 'Which of our offices is closest to you?', ['Austin, TX', 'Dallas, TX', 'New York, NY']), 'offices', ['Austin, TX', 'Dallas, TX'], ''],
    ['many', boxes('many', 'Which industries have you worked in?', ['Retail', 'Analytics, data and research', 'Health', 'Finance']), 'industries', 'Retail, Analytics, data and research', ['Retail', 'Analytics, data and research']],
    ['invent', radio('invent', 'Are you a certified AWS professional?', ['Yes', 'No']), 'AWS', 'Maybe', ''],
    ['unsure', text('unsure', 'Which floor plan do you prefer?'), 'floor plan', 'Open', '', 0.3],
    ['since', select('since', 'For how long have you been using spreadsheets?', ['< 5 years', '5+ years']), 'spreadsheets', '5+ years', '5+ years'],
    ['grade', select('grade', 'Which grade did you get in your last statistics class?', ['A-', 'A', 'A+']), 'statistics class', 'A', 'A'],
  ];
  const ai = await fakeAi(chrome, { words: true, answers: CASES.map(([, , part, a, , sure]) => [part, a, sure]) });
  const tab = await chrome.open({ url: ACME, html: application(CASES.map(([, h]) => h).join('')), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'num', '102'), JSON.stringify(await tab.answers()));
  await tab.settle();
  const got = await tab.answers();
  for (const [name, html, , a, want] of CASES) assert.deepEqual(got[name] ?? '', want, `${labelIn(html)} ← ${JSON.stringify(a)}`);
  assert.equal((await ai.calls()).length, 1);
  await tab.close();
});

it('long choices, long lists and more questions than fit into one request', async (chrome) => {
  const LONG = ['I have led the analytics work', 'I have supported the analytics work', 'I have not worked'].map((s) => `${s} of a retail or consumer goods company from the first question to the finished dashboard, including the data model behind it, and I have presented the results to people outside my own team, more than once.`);
  const AREAS = Array.from({ length: 120 }, (_, i) => (i === 101 ? 'Retail analytics' : `Field ${i + 1}`)), MORE = Array.from({ length: 22 }, (_, i) => text(`more${i}`, `What was the name of project number ${i + 1}?`));
  const ai = await fakeAi(chrome, { answers: [['closest to your background', LONG[0]], ['main area', 'Retail analytics'], ['project number 1?', 'Atlas'], ['project number 22?', 'Zebra']] });
  const tab = await chrome.open({ url: ACME, html: application(select('best', 'Which of these statements comes closest to your background?', LONG, 'required') + select('area', 'Your main area of expertise', AREAS) + MORE.join('')), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'more21', 'Zebra'), `question 24 isn’t answered: ${JSON.stringify(await tab.answers())}`);
  const got = await tab.answers();
  assert.deepEqual([got.best, got.area, got.more0], [LONG[0], 'Retail analytics', 'Atlas']);
  const calls = await ai.calls();
  assert.equal(calls.length, 2);
  assert.equal(new Set((await ai.asked()).map((q) => q.question)).size, 24);
  await tab.close();
});

it('a reply that is cut off: what is complete counts, and the rest can be asked for', async (chrome) => {
  const two = TOOL + text('dept', 'Which university department did you study in?'), ONE = '{"id":0,"answer":"Tableau","confidence":0.9}';
  const ai = await fakeAi(chrome, { raw: [`{"answers":[${ONE},{"id":1,"answer":"Stat`, '{"answers":[{"id":0,"answer":"Statistics","confidence":0.9}]}'], finish: ['length', 'stop'] });
  const tab = await chrome.open({ url: ACME, html: application(two), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'), 'the complete answer is lost');
  assert.match(await notice(tab), /cut off\. Press Autofill to ask for the rest/);
  assert.doesNotMatch(await notice(tab), /JSON|token|Unexpected/i);
  await tab.fill();
  assert.ok(await answered(tab, 'dept', 'Statistics'));
  assert.equal(await notice(tab), '');
  assert.equal((await ai.calls()).length, 2);
  await tab.close();
});

it('what can’t be read at all is said, and nothing is remembered of it', async (chrome) => {
  const ai = await fakeAi(chrome, { raw: ['I’m happy to help! Tableau seems right.', '{"answers":[{"id":0,"answer":"Tableau"}]}'] });
  const tab = await chrome.open({ url: ACME, html: application(TOOL), ...withAi() });
  await tab.fill();
  assert.ok(await poll(async () => /couldn’t be read\. Press Autofill to ask again/.test(await notice(tab)), 4000), await notice(tab));
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  assert.equal((await ai.calls()).length, 2);
  await tab.close();
});

// ── When it doesn't work ────────────────────────────────────────────────────

const oops = (status, error, headers) => ({ status, body: { error }, headers });
const FAILURES = [
  // [provider, what the server does, what the applicant reads, requests]
  ['anthropic', { http: { status: 401, body: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } } }, /^Claude didn’t accept your key\. Paste it again in Settings → AI assist\.$/, 1],
  ['anthropic', { http: { status: 529, body: { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } } } }, /^Claude has a problem right now\. Try again in a few minutes\.$/, 2],
  ['anthropic', { http: { status: 400, body: { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low', details: { error_code: 'credit_balance_too_low' } } } } }, /^Your Claude account has no credit left\. Add some there/, 1],
  ['anthropic', { finish: 'refusal', raw: '' }, /^Claude declined to answer this\.$/, 1],
  ['openai', { http: oops(429, { message: 'You exceeded your current quota', type: 'insufficient_quota', code: 'insufficient_quota' }) }, /^Your OpenAI account has no credit left/, 1],
  ['openai', { http: oops(429, { message: 'Rate limit reached for requests', type: 'requests', code: 'rate_limit_exceeded' }) }, /^OpenAI is getting too many requests from your account\. Wait a minute, then try again\.$/, 2],
  ['openai', { http: oops(404, { message: 'The model `gpt-9` does not exist', type: 'invalid_request_error', code: 'model_not_found' }) }, /^OpenAI has no model called “gpt-4\.1-mini”\. Choose another one in Settings/, 1],
  ['openai', { offline: true }, /^OpenAI can’t be reached\. Check your internet connection, then try again\.$/, 2],
  ['gemini', { http: oops(400, { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] }) }, /^Gemini didn’t accept your key/, 1],
  ['custom', { offline: true }, /^Your AI server at localhost:11434 can’t be reached\. Check that it is running\.$/, 2],
  ['custom', { http: { status: 200, body: { error: { message: 'Provider returned error', code: 502 } } } }, /^Your AI server has a problem right now/, 2],
  ['custom', { http: { status: 200, body: '<html><title>Sign in to the network</title></html>' } }, /^Something else answered instead of your AI server/, 1],
  ['custom', { http: { status: 403, body: '' } }, /OLLAMA_ORIGINS/, 1],
  ['custom', { http: { status: 200, body: { error: { message: 'Insufficient credits', code: 402 } } } }, /^Your account at localhost:11434 has no credit left\. Add some there, then try again\.$/, 1],
];
it('what went wrong is said in plain words, with what to do; what passes by itself is tried once more', async (chrome) => {
  for (const [i, [provider, cfg, words, requests]] of FAILURES.entries()) {
    const ai = await fakeAi(chrome, cfg);
    const tab = await chrome.open({ url: `https://boards.greenhouse.io/acme/jobs/${i + 1}`, html: application(TOOL), ...withAi(provider) });
    await tab.fill();
    await poll(async () => (await notice(tab)) && !/^Working on/.test(await notice(tab)), 5000);
    assert.match(await notice(tab), words, `${provider}: ${JSON.stringify(cfg)}`);
    assert.equal((await ai.calls()).length, requests, `requests for ${JSON.stringify(cfg)}`);
    if (!i) { // it goes away when the applicant has answered themselves
      await tab.page.type('#tool', 'Looker');
      assert.equal(await notice(tab), '');
    }
    await tab.close();
  }
});

it('a short failure isn’t noticed', async (chrome) => {
  const busy = oops(500, { message: 'The server had an error', type: 'server_error' }), ai = await fakeAi(chrome, { answers: [LIKES], http: [busy, null] });
  const tab = await chrome.open({ url: ACME, html: application(TOOL), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  assert.equal(await notice(tab), '');
  assert.equal((await ai.calls()).length, 2);
  await tab.close();
});

// ── Nothing waits for it ────────────────────────────────────────────────────

const STEPS = (first, second) => `<main><h1>Senior Data Analyst</h1><p>Acme · Austin, TX</p><form id="f">
  <div id="s1">${text('first_name', 'First Name *', 'required')}${text('last_name', 'Last Name *', 'required')}${first}<button type="button" id="next">Next</button></div>
  <div id="s2" hidden>${second}<button type="submit" id="send">Submit application</button></div></form></main>
  <script>document.getElementById('next').onclick = () => { const s1 = document.getElementById('s1'); if (window.takesOut) s1.remove(); else s1.hidden = true; document.getElementById('s2').hidden = false; };</script>`;

it('the next step is filled at once, however long the AI takes', async (chrome) => {
  await fakeAi(chrome, { answers: [LIKES], delay: 6000 });
  const tab = await chrome.open({ url: ACME, html: htmlPage(STEPS(TOOL, `${text('phone', 'Phone')}${text('city', 'City')}`)), ...withAi() });
  await tab.fill();
  assert.match(await notice(tab), /^Working on 1 more question…$/);
  assert.equal((await row(tab, 'Which BI tool do you like best?')).reason, 'Asking your AI…');
  await tab.page.click('#next');
  assert.ok(await poll(async () => (await tab.answers()).city, 2500), 'step 2 waits for the AI');
  await tab.page.evaluate(() => { document.getElementById('s1').hidden = false; }); // back
  assert.ok(await answered(tab, 'tool', 'Tableau', 9000), 'the late answer');
  assert.equal((await row(tab, 'Which BI tool do you like best?')).reason, 'AI suggestion — please check');
  await tab.close();
});

it('submitted while the AI is thinking: the check and the tracker work as always', async (chrome) => {
  await fakeAi(chrome, { answers: [['closest to you', 'Austin']], delay: 5000 });
  const tab = await chrome.open({ url: ACME, html: application(select('office', 'Which of our offices is closest to you? *', ['Austin', 'Dallas'], 'required')).replace('<form ', '<form novalidate '), ...withAi() }), panel = assistant(tab);
  await tab.fill();
  await tab.page.click('button[type="submit"]');
  const check = await panel.until((p) => p.submit, 3000);
  assert.match(check?.submit?.title ?? 'no check', /1 required field is empty/);
  assert.equal(await tab.page.evaluate(() => window.__submitted ?? 0), 0);
  await panel.press('Submit anyway');
  assert.ok(await poll(() => tab.page.evaluate(() => window.__submitted), 2000));
  await poll(async () => (await chrome.storage(APPS))[APPS]?.length, 3000);
  assert.equal((await chrome.storage(APPS))[APPS]?.length, 1, 'the application isn’t in the tracker');
  await tab.close();
});

it('a late answer only goes into a box that is still empty, and not while somebody writes in it', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES, ['department', 'Statistics'], ['last team', 'Retail Insights']], held: true });
  const tab = await chrome.open({ url: ACME, html: application(TOOL + text('dept', 'Which university department did you study in?') + text('team', 'What was your last team called?')), ...withAi() });
  await tab.fill();
  await tab.page.type('#tool', 'Looker');
  await tab.page.click('#dept');
  await ai.letGo();
  assert.ok(await answered(tab, 'team', 'Retail Insights'));
  assert.deepEqual([(await tab.answers()).tool, (await tab.answers()).dept], ['Looker', ''], 'the applicant was there');
  await tab.page.click('h1'); // they leave the box as it was
  assert.ok(await answered(tab, 'dept', 'Statistics'), 'after they left the box');
  await tab.close();
});

it('the page draws its form anew: the AI’s answers come back like all others', async (chrome) => {
  const ai = await fakeAi(chrome, { answers: [LIKES, ['Management level', 'Team lead']] });
  const tab = await chrome.open({ url: ACME, html: application(TOOL + select('level', 'Management level', ['None', 'Team lead', 'Director'])), ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'level', 'Team lead'));
  await tab.page.evaluate(() => { const f = document.getElementById('application'), copy = f.cloneNode(true); copy.reset(); for (const e of copy.querySelectorAll('input')) e.removeAttribute('data-hasanify'); f.replaceWith(copy); });
  assert.equal((await tab.answers()).tool, '');
  assert.ok(await answered(tab, 'tool', 'Tableau', 9000), 'the text');
  assert.ok(await answered(tab, 'level', 'Team lead'), 'the list');
  assert.equal((await tab.answers()).first_name, 'Jordan');
  assert.equal((await ai.calls()).length, 1);
  await tab.close();
});

it('after the page was loaded again, the AI’s answer is still one to check', async (chrome) => {
  await fakeAi(chrome, { answers: [LIKES] });
  const html = (tool) => application(tool ? TOOL.replace('type="text"', `type="text" value="${tool}"`) : TOOL);
  let kept = '';
  const tab = await chrome.open({ url: ACME, routes: { [ACME]: () => ({ body: html(kept) }) }, ...withAi() });
  await tab.fill();
  assert.ok(await answered(tab, 'tool', 'Tableau'));
  kept = 'Tableau'; // the site gives back what it was sent
  await sleep(400);
  await tab.page.reload();
  await tab.waitForEngine();
  await tab.fill();
  assert.equal((await row(tab, 'Which BI tool do you like best?'))?.reason, 'AI suggestion — please check');
  await tab.close();
});

const REACT_LISTS = `
import { useState } from 'react'; import { createRoot } from 'react-dom/client'; import Select from 'react-select';
const Q = ['Management level', 'Which of our offices is closest to you?', 'Shift you are used to']; const state = {}; window.__answers = () => state; window.__opened = 0;
function Box({ q, i }) { const [v, set] = useState(null); return <div style={{ margin: '0 0 14px' }}><label htmlFor={'s' + i}>{q}</label><Select inputId={'s' + i} value={v} onMenuOpen={() => window.__opened++} onChange={(o) => { set(o); state[q] = o?.label; }} options={['Choice one', 'Choice two', 'Choice three'].map((label) => ({ value: label, label }))} /></div>; }
function App() { const [n, set] = useState(''); state.first = n; return <form id="application"><label htmlFor="first_name">First Name</label><input id="first_name" name="first_name" value={n} onChange={(e) => set(e.target.value)} /><label htmlFor="last">Last Name</label><input id="last" />{Q.map((q, i) => <Box key={i} q={q} i={i} />)}<button>Submit application</button></form>; }
createRoot(document.getElementById('root')).render(<App />);`;
it('lists are opened to read their choices only when somebody will answer', async (chrome) => {
  const page = await appPage(REACT_LISTS), ai = await fakeAi(chrome, { answers: [['Management level', 'Choice two']] });
  const off = await chrome.open({ url: ACME, ...page, ...withAi('openai', { settings: { aiAssist: false } }) });
  await off.fill();
  const without = await off.page.evaluate(() => window.__opened);
  await off.close();
  const tab = await chrome.open({ url: ACME, ...page, ...withAi({ ...CONNECTIONS.openai, apiKey: '' }) });
  await tab.fill();
  assert.equal(await tab.page.evaluate(() => window.__opened), without, 'lists were opened for nothing');
  assert.match(await notice(tab), /no key yet\. Add one in Settings → AI assist/);
  assert.equal((await ai.calls()).length, 0);
  // The key is added, and Autofill pressed again.
  await connect(chrome, { provider: 'openai', apiKey: 'sk-proj-FAKE-openai-0002', model: '', baseUrl: '' });
  await tab.fill();
  assert.ok(await answered(tab, 'Management level', 'Choice two'));
  assert.equal(await notice(tab), '');
  await tab.close();
});

for (const way of ['hidden', 'taken out']) it(`an answer nobody has checked is named before the form is sent, also from an earlier step (${way})`, async (chrome) => {
  const first = select('pmp', 'Do you hold a PMP certification?', ['Yes', 'No']) + text('since', 'How long have you been dreaming of this job?');
  await fakeAi(chrome, { answers: [['PMP', 'Yes'], ['dreaming', 'For years']] });
  const tab = await chrome.open({ url: ACME, html: htmlPage(STEPS(first, text('city', 'City'))), ...withAi() }), panel = assistant(tab);
  if (way === 'taken out') await tab.page.evaluate(() => { window.takesOut = true; });
  await tab.fill();
  assert.ok(await answered(tab, 'since', 'For years'));
  await tab.page.click('#since'); // they look at one of the two
  await tab.page.click('h1');
  await tab.page.click('#next');
  assert.ok(await poll(async () => (await tab.answers()).city, 4000), 'step 2');
  await tab.settle();
  await tab.page.click('#send');
  const check = await panel.until((p) => p.submit, 3000), items = check?.submit?.items.join(' | ') ?? 'no check';
  assert.match(items, /PMP.*earlier step/);
  assert.doesNotMatch(items, /dreaming/, 'they have looked at that one');
  assert.equal(await tab.page.evaluate(() => window.__submitted ?? 0), 0);
  await tab.close();
});

it('the same when every step is a page of its own', async (chrome) => {
  const html = (step) => htmlPage(`<main><h1>Senior Data Analyst</h1><p>Acme</p><form method="get" action="${ACME}/${step + 1}">${step === 1 ? `${text('first_name', 'First Name')}${text('last_name', 'Last Name')}${select('pmp', 'Do you hold a PMP certification?', ['Yes', 'No'])}` : text('city', 'City')}<button id="go">${step === 1 ? 'Next' : 'Submit application'}</button></form></main>`).replace(/<script>addEventListener\('submit'[^<]*<\/script>/, step === 1 ? '' : '$&');
  await fakeAi(chrome, { answers: [['PMP', 'Yes']] });
  const tab = await chrome.open({ url: `${ACME}/1`, routes: { [`${ACME}/1`]: html(1), [`${ACME}/2`]: html(2) }, ...withAi() }), panel = assistant(tab);
  await tab.fill();
  assert.ok(await answered(tab, 'pmp', 'Yes'));
  await sleep(400);
  await Promise.all([tab.page.waitForNavigation(), tab.page.click('#go')]);
  await tab.waitForEngine();
  assert.ok(await answered(tab, 'city', 'Austin', 9000), 'step 2');
  await tab.settle();
  await tab.page.click('#go');
  const check = await panel.until((p) => p.submit, 3000);
  assert.match(check?.submit?.items.join(' | ') ?? 'no check', /PMP/);
  await panel.press('.ps-item'); // seen
  assert.ok(await panel.until((p) => !p.submit || /Everything is answered/.test(p.submit.title), 3000));
  await tab.close();
});

it('a page that brings up new questions for ever can’t spend the applicant’s money', async (chrome) => {
  const ai = await fakeAi(chrome, {});
  const tab = await chrome.open({ url: ACME, html: application('<div id="more"></div>', { after: `<script>let n = 0; setInterval(() => { document.getElementById('more').innerHTML = '<label for="x' + ++n + '">What was the name of project number ' + n + '?</label><input id="x' + n + '">'; }, 700);</script>` }), ...withAi() });
  await chrome.background((id) => { triggerFill(id); }, tab.tabId);
  assert.ok(await poll(async () => /Paused on this page/.test(await notice(tab)), 25000, 200), `requests so far: ${(await ai.calls()).length}`);
  const many = (await ai.calls()).length;
  assert.ok(many <= 8, `${many} requests`);
  await sleep(2500);
  assert.equal((await ai.calls()).length, many);
  await tab.close();
});

lanes('ai', TESTS.map(({ name, fn }) => ({ name, run: fn })));
