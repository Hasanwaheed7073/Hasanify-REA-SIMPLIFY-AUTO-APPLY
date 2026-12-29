/**
 * The background worker is the only one that writes. Several screens and pages report to it at the same
 * moment, Chrome puts it to sleep whenever it likes, and what older versions stored must keep working.
 *
 *   node --test specs/worker.test.mjs
 */
import assert from 'node:assert/strict';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';
import { PROFILE, RESUME } from '../harness/profile.mjs';

const TESTS = [];
const it = (name, fn) => TESTS.push({ name, fn });
const JOB = { url: 'https://jobs.example.com/acme/7', title: 'Senior Data Analyst', company: 'Acme Outdoor' };
const APPS = 'hasanify.applications', stored = async (chrome, key) => (await chrome.storage(key))[key];
const form = (more = '') => `<!doctype html><title>Senior Data Analyst - Acme Outdoor</title><h1>Senior Data Analyst</h1><form><label for="n">First name</label><input id="n" name="n"><label for="l">Last name</label><input id="l" name="l"><label for="e">Email</label><input id="e" name="e" type="email">${more}</form>`;

// ── The profile and the files ──

it('a profile stored by an older version: the resume moves out of it, once, and is still attached', async (chrome) => {
  await chrome.reset(); // the test applicant is stored the old way: the file inside the profile
  const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
  assert.equal(profile.documents.resume.fileName, RESUME.fileName);
  assert.equal(profile.documents.resume.dataUrl, undefined, 'the bytes travel with the profile');
  await poll(async () => !(await stored(chrome, 'hasanify.profile')).documents.resume.dataUrl);
  assert.equal((await stored(chrome, 'hasanify.profile')).documents.resume.dataUrl, undefined, 'the bytes are still in the profile');
  assert.equal((await chrome.send({ type: 'hasanify:getFile', kind: 'resume' })).file.dataUrl, RESUME.dataUrl);
  const tab = await chrome.open({ url: JOB.url, html: form('<label for="cv">Resume</label><input id="cv" name="cv" type="file">'), keep: true });
  await tab.fill();
  assert.equal((await tab.answers()).cv, RESUME.fileName);
  assert.equal((await tab.engine((e) => JSON.stringify(e.getProfile()).includes('data:')))[0], false, 'the page keeps the bytes of the resume');
  await tab.close();
});

it('a resume is stored, replaced and removed on its own', async (chrome) => {
  await chrome.reset({ profile: { documents: { resume: null } } });
  assert.equal((await chrome.send({ type: 'hasanify:getFile', kind: 'resume' })).file, null);
  const file = { fileName: 'Neu.pdf', mimeType: 'application/pdf', dataUrl: 'data:application/pdf;base64,AAAA' };
  await chrome.send({ type: 'hasanify:saveFile', kind: 'resume', file });
  const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
  assert.deepEqual([profile.documents.resume.fileName, profile.documents.resume.size, profile.documents.resume.dataUrl], ['Neu.pdf', 3, undefined]);
  await chrome.send({ type: 'hasanify:saveProfile', profile: { ...profile, personal: { ...profile.personal, firstName: 'Kim' } }, base: profile });
  assert.equal((await chrome.send({ type: 'hasanify:getFile', kind: 'resume' })).file.dataUrl, file.dataUrl, 'saving the profile lost the file');
  await chrome.send({ type: 'hasanify:saveFile', kind: 'resume', file: null });
  assert.equal((await chrome.send({ type: 'hasanify:getProfile' })).profile.documents.resume, null);
  assert.equal((await chrome.send({ type: 'hasanify:getFile', kind: 'resume' })).file, null);
  assert.equal(await stored(chrome, 'hasanify.file.resume'), undefined, 'a removed resume must be gone');
});

it('export has the files in it, and importing that brings everything back', async (chrome) => {
  await chrome.reset();
  const { profile: out } = await chrome.send({ type: 'hasanify:exportProfile' });
  assert.equal(out.documents.resume.dataUrl, RESUME.dataUrl);
  await chrome.reset({ profile: { personal: { firstName: 'Nobody' }, documents: { resume: null } } });
  assert.equal((await chrome.send({ type: 'hasanify:saveProfile', profile: out })).ok, true);
  const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
  assert.deepEqual([profile.personal.firstName, profile.documents.resume.fileName], ['Jordan', RESUME.fileName]);
  assert.equal((await chrome.send({ type: 'hasanify:getFile', kind: 'resume' })).file.dataUrl, RESUME.dataUrl);
});

it('two screens change the profile at once, and a page learns an answer: nothing is lost', async (chrome) => {
  await chrome.reset({ profile: { customAnswers: [{ question: 'Favourite editor', answer: 'Vim' }, { question: 'T-shirt size', answer: 'M' }] } });
  const { profile: base } = await chrome.send({ type: 'hasanify:getProfile' }), mine = (fn) => { const p = structuredClone(base); fn(p); return { type: 'hasanify:saveProfile', profile: p, base }; };
  await chrome.send(
    mine((p) => { p.personal.firstName = 'Kim'; p.customAnswers[1].answer = 'L'; p.skills.technical = ['SQL', 'Go', 'Tableau', 'dbt']; p.experience[0].title = 'Lead'; }),
    { type: 'hasanify:learnAnswer', question: 'What is your favourite colour?', answer: 'Green', kind: 'text', host: 'jobs.example.com' },
    mine((p) => { p.personal.address.city = 'Dallas'; p.skills.technical.push('Rust'); p.customAnswers.shift(); p.experience[1].title = 'Analyst'; }),
  );
  const { profile: p } = await chrome.send({ type: 'hasanify:getProfile' });
  assert.deepEqual([p.personal.firstName, p.personal.address.city], ['Kim', 'Dallas']);
  assert.deepEqual([...p.skills.technical].sort(), ['Go', 'Rust', 'SQL', 'Tableau', 'dbt'], 'added here, added there, removed there');
  assert.deepEqual(p.experience.map((e) => e.title), ['Lead', 'Analyst'], 'two entries of one list');
  assert.deepEqual(p.customAnswers.map((c) => `${c.question}: ${c.answer}`).sort(), ['T-shirt size: L', 'What is your favourite colour?: Green']);
});

it('an impossible profile is refused and nothing is changed', async (chrome) => {
  await chrome.reset();
  const { profile } = await chrome.send({ type: 'hasanify:getProfile' });
  const res = await chrome.send({ type: 'hasanify:saveProfile', profile: { ...profile, experience: 'none' }, base: profile });
  assert.equal(res.ok, false);
  assert.equal((await chrome.send({ type: 'hasanify:getProfile' })).profile.experience.length, PROFILE.experience.length);
});

// ── Settings ──

it('the disk is full: it is said in words that help, nothing is lost, and the next attempt works', async (chrome) => {
  const app = { ...JOB, title: 'Editor' }, tries = [['hasanify:saveProfile', { profile: { personal: { firstName: 'Robin' } }, base: { personal: { firstName: 'Jordan' } } }], ['hasanify:changeSettings', { patch: { dailyGoal: 5 } }], ['hasanify:saveApplication', { app, status: 'saved' }], ['hasanify:saveFile', { kind: 'resume', file: { fileName: 'New.pdf', mimeType: 'application/pdf', dataUrl: 'data:application/pdf;base64,TkVX' } }]];
  await chrome.reset();
  await chrome.send({ type: 'hasanify:getProfile' }); // moves the resume out of it
  const before = await chrome.storage();
  await chrome.background(() => { const { local } = chrome.storage, set = local.set; local.set = () => Promise.reject(new Error('IO error: .../000003.log: FILE_ERROR_NO_SPACE')); self.repair = () => { local.set = set; }; });
  for (const [type, msg] of tries) { const res = await chrome.send({ type, ...msg }); assert.equal(res.ok, false, type); assert.match(res.error, /couldn’t be saved.*disk.*try again/i, type); }
  await chrome.background(() => self.repair());
  assert.deepEqual(await chrome.storage(), before);
  for (const [type, msg] of tries) assert.equal((await chrome.send({ type, ...msg })).ok, true, type);
  assert.equal((await stored(chrome, 'hasanify.profile')).personal.firstName, 'Robin');
});

it('popup and side panel change different switches at once: both stay', async (chrome) => {
  await chrome.reset();
  await chrome.send({ type: 'hasanify:changeSettings', patch: { highlightFields: false } }, { type: 'hasanify:changeSettings', patch: { showWidget: false } }, { type: 'hasanify:changeSettings', patch: { dailyGoal: 25 } });
  const { settings: s } = await chrome.send({ type: 'hasanify:getSettings' });
  assert.deepEqual([s.highlightFields, s.showWidget, s.dailyGoal, s.preSubmitCheck], [false, false, 25, true]);
});

// ── Applications ──

it('one application is logged while another one is changed in the tracker: both stay', async (chrome) => {
  await chrome.reset({ storage: { [APPS]: [{ id: 'a', url: 'https://jobs.example.com/x/1', title: 'Analyst', company: 'Old Co', status: 'applied', savedAt: 1, appliedAt: 1, history: [] }] } });
  await chrome.send({ type: 'hasanify:changeApplication', id: 'a', patch: { status: 'interview' } }, { type: 'hasanify:logApplication', app: JOB }, { type: 'hasanify:changeApplication', id: 'a', patch: { notes: 'Call Kim' } });
  const apps = await stored(chrome, APPS), a = apps.find((x) => x.id === 'a');
  assert.equal(apps.length, 2);
  assert.deepEqual([a.status, a.notes, a.history.map((h) => `${h.status} ${h.by}`)], ['interview', 'Call Kim', ['interview you']]);
  await chrome.send({ type: 'hasanify:removeApplication', id: 'a' });
  assert.deepEqual((await stored(chrome, APPS)).map((x) => x.company), ['Acme Outdoor']);
});

it('"Save for later", then the application is sent from another step of the same job: one entry', async (chrome) => {
  await chrome.reset();
  await chrome.send({ type: 'hasanify:saveApplication', app: JOB, status: 'saved' });
  const res = await chrome.send({ type: 'hasanify:saveApplication', app: { ...JOB, url: `${JOB.url}?utm_source=x` }, status: 'saved' });
  assert.equal(res.created, false);
  assert.equal((await stored(chrome, APPS))[0].appliedAt, undefined);
  await chrome.send({ type: 'hasanify:saveApplication', app: { ...JOB, url: `${JOB.url}/apply`, title: 'Senior Data Analyst (m/f/d)' }, status: 'applied' });
  const apps = await stored(chrome, APPS);
  assert.deepEqual(apps.map((a) => [a.status, a.title, !!a.appliedAt, !!a.followUpAt, a.history.map((h) => h.status).join()]), [['applied', 'Senior Data Analyst (m/f/d)', true, true, 'applied']]);
});

/** [address, title, company, what is done with it] twice, one after the other. */
const SF = 'https://career8.successfactors.com/portalcareer?company=', INDEED = 'https://smartapply.indeed.com/beta/indeedapply/form/review-module', CAREERS = 'https://careers.acme.com';
const TWO_JOBS = [
  [[`${SF}acme`, 'Data Analyst', 'Acme'], [`${SF}globexinc`, 'Finance Manager', 'Globexinc']],
  [['https://sjobs.brassring.com/TGnewUI/Search/Home/Home?partnerid=25037&siteid=5243#jobDetails=1001_5243', 'Data Analyst', 'Northpeak'], ['https://sjobs.brassring.com/TGnewUI/Search/Home/Home?partnerid=26059&siteid=5016#jobDetails=2002_5016', 'Data Analyst', 'Globex']],
  [[`${CAREERS}/apply`, 'Data Analyst', 'Acme'], [`${CAREERS}/apply`, 'Senior Data Analyst', 'Acme']],
  [[`${CAREERS}/apply`, 'Data Analyst (Austin)', 'Acme'], [`${CAREERS}/apply`, 'Data Analyst (Denver)', 'Acme']],
  [[`${CAREERS}/apply?gh_jid=5550106001`, 'Data Analyst', 'Acme'], [`${CAREERS}/apply?gh_jid=5550106777`, 'Data Analyst', 'Acme']],
  [['https://boards.greenhouse.io/acme/jobs/4100001', 'Data Analyst', 'Acme'], ['https://boards.greenhouse.io/acme/jobs/4100002', 'Data Analyst', 'Acme']],
  [['https://boards.greenhouse.io/acme/jobs/4100001', 'Data Analyst', 'Acme', 'saved'], ['https://boards.greenhouse.io/acme/jobs/4100002', 'Data Analyst', 'Acme', 'saved']],
  [['https://recruiting.myapps.paychex.com/appone/MainInfoReq.asp?R_ID=7000001', 'Data Analyst', 'Halden Grid', 'saved'], ['https://recruiting.myapps.paychex.com/appone/MainInfoReq.asp?R_ID=7000002', 'Data Analyst', 'Halden Grid', 'saved']],
  [[INDEED, '', ''], [INDEED, '', '']], // nothing says which job it was, and one application isn't recorded twice
];
const ONE_JOB = [
  [[`${CAREERS}/apply`, 'Data Analyst (m/w/d)', 'Acme'], [`${CAREERS}/apply`, 'Data Analyst', 'Acme GmbH']],
  [[`${CAREERS}/apply`, 'Data Analyst', 'Acme', 'saved'], [`${CAREERS}/apply`, '', 'Acme Outdoor']],
  [[`${CAREERS}/jobs/3187/x/questions`, 'Data Analyst', 'Acme'], [`${CAREERS}/jobs/3187/x/eeo`, 'Equal opportunity', 'Acme']],
  [['https://acme.isolvedhire.com/jobs/1921275', 'Data Analyst', 'Acme', 'saved'], ['https://acme.isolvedhire.com/apply/1921275-0.php', 'Data Analyst', 'Acme']],
  [['https://www.linkedin.com/jobs/view/4012345678', 'Data Analyst', 'Acme', 'saved'], [`${CAREERS}/jobs/3187`, 'Data Analyst', 'Acme']],
];
it('which applications are one, and which are two', async (chrome) => {
  const said = [];
  for (const [want, rows] of [[2, TWO_JOBS], [1, ONE_JOB]]) for (const pair of rows) {
    await chrome.reset();
    for (const [url, title, company, status = 'applied'] of pair) await chrome.send(status === 'saved' ? { type: 'hasanify:saveApplication', app: { url, title, company }, status } : { type: 'hasanify:logApplication', app: { url, title, company } });
    const apps = await stored(chrome, APPS);
    if (apps.length !== want) said.push(`${apps.length} instead of ${want}: ${pair.map((p) => p.join(', ')).join('  |  ')}`);
  }
  assert.deepEqual(said, []);
});

/** A screen of the extension at another moment, in another time zone. */
async function screenAt(chrome, path, zone, moment) {
  const page = await chrome.screen(path);
  await page.emulateTimezone(zone);
  await page.evaluateOnNewDocument((then) => {
    const Real = Date, start = Real.now(), now = () => Real.now() - start + then;
    globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } };
  }, moment);
  await page.reload({ waitUntil: 'load' });
  return page;
}
const SENT = (n, at, more = {}) => ({ id: `a${n}`, url: `https://jobs.example.com/acme/${n}`, title: `Analyst ${n}`, company: `Acme ${n}`, status: 'applied', savedAt: at, appliedAt: at, history: [], ...more });
const DASHBOARD = 'options/options.html#applications', BERLIN = 'Europe/Berlin';

it('a follow-up is due from the morning of its day on, in the dashboard as in the side panel', async (chrome) => {
  const AT = (day, time) => Date.parse(`2027-01-${day}T${time}:00-06:00`), ZONE = 'America/Chicago';
  await chrome.reset({ storage: { [APPS]: [SENT(1, AT('06', '17:00'), { followUpAt: AT('13', '17:00') }), SENT(2, AT('05', '10:00'), { followUpAt: AT('14', '09:00') }), SENT(3, AT('01', '10:00'), { followUpAt: AT('08', '10:00'), followedUpAt: AT('09', '10:00') }), SENT(4, AT('01', '10:00'), { followUpAt: AT('08', '10:00'), status: 'interview' })] } });
  const due = async (now) => {
    const dashboard = await screenAt(chrome, DASHBOARD, ZONE, now), panel = await screenAt(chrome, 'sidepanel/sidepanel.html', ZONE, now);
    await poll(() => dashboard.$('#appTally .tally-cell'));
    await poll(() => panel.$('#recent .app'));
    const said = [await dashboard.$$eval('#appFollowups .follow b', (all) => all.map((b) => b.textContent.slice(0, 6))), await dashboard.$eval('#navFollowups', (n) => Number(n.textContent)), await panel.$eval('#followLine', (l) => (l.hidden ? 0 : parseInt(l.textContent)))];
    await dashboard.close();
    await panel.close();
    return said;
  };
  assert.deepEqual(await due(AT('12', '23:50')), [[], 0, 0], 'the evening before');
  assert.deepEqual(await due(AT('13', '00:10')), [['Acme 1'], 1, 1], 'on its day');
  assert.deepEqual(await due(AT('14', '08:00')), [['Acme 1', 'Acme 2'], 2, 2], 'and until it is done');
});

it('days and weeks are those of the calendar, also when the clocks change in between', async (chrome) => {
  // In Berlin the clocks went one hour ahead on Sunday, March 28: that week has 167 hours.
  const AT = (day, time, zone = '+01:00') => Date.parse(`2027-03-${day}T${time}:00${zone}`);
  await chrome.reset({ storage: { [APPS]: [SENT(1, AT('21', '23:30')), SENT(2, AT('22', '00:30')), SENT(3, AT('28', '23:30', '+02:00')), SENT(4, AT('29', '00:30', '+02:00'))] } });
  let page = await screenAt(chrome, DASHBOARD, BERLIN, AT('31', '12:00', '+02:00'));
  await poll(() => page.$('#appWeeks .week'));
  assert.deepEqual((await page.$$eval('#appWeeks .week', (all) => all.map((w) => w.title))).slice(-4), ['Week of Mar 8: 0 applications', 'Week of Mar 15: 1 application', 'Week of Mar 22: 2 applications', 'Week of Mar 29: 1 application']);
  await page.close();
  // Friday evening, "In 3 days": that is Monday, not the first minutes of Tuesday
  await chrome.reset({ storage: { [APPS]: [SENT(1, AT('19', '10:00'), { followUpAt: AT('26', '10:00') })] } });
  page = await screenAt(chrome, DASHBOARD, BERLIN, AT('26', '23:30'));
  await poll(() => page.$('#appFollowups [data-act="later"]'));
  await page.$eval('#appFollowups [data-act="later"]', (b) => b.click());
  await poll(async () => (await stored(chrome, APPS))[0].followUpAt !== AT('26', '10:00'));
  assert.equal(await page.evaluate((at) => new Date(at).toDateString(), (await stored(chrome, APPS))[0].followUpAt), 'Mon Mar 29 2027');
  await poll(async () => !(await page.$('#appFollowups .follow')));
  await page.close();
});

// ── Numbers of a tab ──

it('the worker slept: the numbers of the page, the badge and the last field are still known', async (chrome) => {
  const tab = await chrome.open({ url: JOB.url, html: form() });
  await tab.fill();
  await tab.page.click('#e');
  await poll(async () => (await chrome.send({ type: 'hasanify:getFocusTarget', tabId: tab.tabId })).target);
  await chrome.stopWorker();
  const { status } = await chrome.send({ type: 'hasanify:tabStatus', tabId: tab.tabId });
  assert.deepEqual([status.filled, status.title, status.company], [3, 'Senior Data Analyst', 'Acme Outdoor']);
  assert.match((await chrome.send({ type: 'hasanify:getFocusTarget', tabId: tab.tabId })).target?.label ?? '', /email/i);
  assert.equal(await chrome.background((id) => chrome.action.getBadgeText({ tabId: id }), tab.tabId), '3');
  await tab.close();
});

it('Chrome puts the tab to sleep, and it comes back under another number: what is known about it comes along', async (chrome) => {
  const tab = await chrome.open({ url: JOB.url, html: form() }), known = (id) => chrome.background(async (n) => Object.entries(await chrome.storage.session.get()).filter(([key]) => key.endsWith(`.${n}`)).map(([key, value]) => [key.split('.')[1], JSON.stringify(value)]).sort(), id);
  await tab.fill();
  await tab.page.click('#e', { count: 3 });
  await tab.page.keyboard.press('Backspace');
  await poll(async () => (await known(tab.tabId)).some(([what, value]) => what === 'notes' && /"answers":\{[^}]*:0/.test(value))); // the box they emptied
  const front = await chrome.screen('popup/popup.html'), before = await known(tab.tabId);
  await front.bringToFront(); // the tab in front never sleeps
  const asleep = await chrome.background(async (id) => (await chrome.tabs.discard(id)).id, tab.tabId);
  await poll(async () => (await known(asleep)).length === before.length);
  assert.deepEqual(await known(asleep), before);
  assert.ok(before.length >= 3, JSON.stringify(before));
  if (asleep !== tab.tabId) assert.deepEqual(await known(tab.tabId), [], 'nothing is left under the old number');
  await chrome.background((id) => chrome.tabs.remove(id), asleep);
  await front.close();
});

it('a form inside a frame counts: what was filled, and by which board', async (chrome) => {
  const tab = await chrome.open({
    url: 'https://www.acme.example/careers', html: '<!doctype html><title>Careers - Acme</title><h1>Senior Data Analyst</h1><input aria-label="Search this site"><iframe src="https://boards.greenhouse.io/embed/job_app?for=acme&token=1" width="700" height="600"></iframe>',
    routes: { 'https://boards.greenhouse.io/embed/job_app': form() },
  });
  const res = await chrome.send({ type: 'hasanify:fillTab', tabId: tab.tabId });
  assert.deepEqual([res.ok, res.stats?.filled], [true, 3], JSON.stringify(res));
  const { status } = await chrome.send({ type: 'hasanify:tabStatus', tabId: tab.tabId });
  assert.deepEqual([status.filled, status.ats], [3, 'Greenhouse']);
  await tab.close();
});

/** Older systems load the page again when a country is chosen. Chrome tells nobody that the page a call was sent to is gone. */
for (const [what, framed] of [['the page', false], ['the frame with the form', true]]) it(`${what} is replaced while it is being filled: whoever pressed the button is told`, async (chrome) => {
  const html = form(`<label for="c">Country</label><select id="c" name="c" onchange="location.search = '?country=' + this.value"><option value="">Select</option><option>Canada</option><option>United States</option></select><label for="t">City</label><input id="t" name="t">
    <script>document.getElementById('c').value = new URLSearchParams(location.search).get('country') ?? '';</script>`);
  const tab = await chrome.open(framed
    ? { url: 'https://www.acme.example/careers', html: '<!doctype html><title>Careers - Acme</title><h1>Senior Data Analyst</h1><iframe src="https://forms.example.org/apply/7" width="700" height="600"></iframe>', routes: { 'https://forms.example.org/apply/7': html } }
    : { url: JOB.url, html });
  const doc = () => (framed ? tab.page.frames().find((x) => /forms\.example/.test(x.url())) : tab.page.mainFrame());
  await poll(async () => !!(await doc()?.$('#t').catch(() => null)));
  const answer = await Promise.race([chrome.send({ type: 'hasanify:fillTab', tabId: tab.tabId }), sleep(9000)]);
  assert.deepEqual([answer?.ok, answer?.moved], [true, true], JSON.stringify(answer ?? 'no answer'));
  await poll(async () => (await doc().$eval('#t', (b) => b.value).catch(() => '')) === 'Austin', 8000);
  assert.equal(await doc().$eval('#t', (b) => b.value), 'Austin', 'filling goes on in the new page');
  await tab.close();
});

it('a page that was open before the extension: the button works there', async (chrome) => {
  const tab = await chrome.open({ url: JOB.url, html: form() });
  await tab.engine(() => { for (const name of ['HasanifyEngine', '__hasanifyAlive', '__hasanifyLoaded']) delete globalThis[name]; }); // as if nothing had been injected
  const res = await chrome.send({ type: 'hasanify:fillTab', tabId: tab.tabId });
  assert.deepEqual([res.ok, (await tab.answers()).n], [true, 'Jordan'], JSON.stringify(res));
  await tab.close();
});

it('the extension is updated while an application is open: the page goes on working', async (chrome) => {
  const tab = await chrome.open({ url: JOB.url, html: form() });
  await tab.fill();
  await tab.page.$eval('#n', (el) => { el.value = ''; });
  await chrome.update();
  await poll(async () => (await tab.engine(() => globalThis.__hasanifyAlive?.()))[0]);
  const res = await chrome.send({ type: 'hasanify:fillTab', tabId: tab.tabId });
  assert.deepEqual([res.ok, (await tab.answers()).n], [true, 'Jordan'], JSON.stringify(res));
  await tab.close();
});

it('the numbers belong to the page: another page in the tab starts at zero, a frame that was faster than its page keeps its own', async (chrome) => {
  const badge = (tab) => chrome.background((id) => chrome.action.getBadgeText({ tabId: id }), tab.tabId);
  const tab = await chrome.open({ url: JOB.url, html: form(), routes: { 'https://jobs.example.com/acme/8': form() } });
  await tab.fill();
  assert.equal(await badge(tab), '3');
  await tab.page.goto('https://jobs.example.com/acme/8');
  await tab.waitForEngine();
  await poll(async () => (await badge(tab)) === '', 3000);
  assert.equal(await badge(tab), '', 'the number of the page before');
  await chrome.background((id) => recordReport(id, 7, { filled: 2 }), tab.tabId);
  await tab.fill();
  assert.equal(await badge(tab), '5');
  await tab.close();
});

it('a page where nothing can run says so', async (chrome) => {
  const page = await chrome.browser.newPage();
  await page.goto('chrome://version');
  const id = await chrome.background(async () => (await chrome.tabs.query({})).find((t) => t.active)?.id);
  const res = await chrome.send({ type: 'hasanify:fillTab', tabId: id });
  assert.equal(res.ok, false);
  assert.match(res.error, /can.?t (?:fill|run)|cannot/i);
  await page.close();
});

it('an AI is told what somebody can do, and nothing about convictions, dismissals or health', async (chrome) => {
  await chrome.reset({ profile: { screening: { travel: true, travelShare: '25%', convicted: false, dismissed: false, accommodation: false, drugTest: true } } });
  const { prompt } = await chrome.send({ type: 'hasanify:aiHandoffPrompt', messages: [{ role: 'user', content: 'Would I have to travel more than I want to?' }], usePage: false });
  assert.match(prompt, /travelShare/);
  assert.doesNotMatch(prompt, /convicted|dismissed|accommodation|drugTest/);
});

// ── What is learned from the applicant ──

const box = (id, label) => `<label for="${id}">${label}</label><input id="${id}" name="${id}">`;
const area = (id, label) => `<label for="${id}">${label}</label><textarea id="${id}" name="${id}"></textarea>`;
const list = (id, label, ...options) => `<label for="${id}">${label}</label><select id="${id}" name="${id}"><option value="">Select…</option>${options.map((o) => `<option>${o}</option>`).join('')}</select>`;
let openings = 1000;
/** An opening on a job board, with these questions under the usual ones. Hasanify has filled it. */
async function opening(chrome, company, questions, { title = 'Data Analyst', path = '', ...more } = {}) {
  const url = `https://boards.greenhouse.io/${company.toLowerCase()}/jobs/${path || ++openings}`;
  const tab = await chrome.open({ url, html: form(questions).replaceAll('Acme Outdoor', company).replaceAll('Senior Data Analyst', title), keep: true, ...more });
  await tab.fill();
  return tab;
}
const clear = async (page) => { await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); };
/** The applicant answers this question, and goes on to the next one. */
async function answer(page, id, text, frame = page) {
  if (await frame.$eval(`#${id}`, (el) => el.localName === 'select')) await frame.focus(`#${id}`); else { await frame.click(`#${id}`); await clear(page); }
  if (text) await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}
const learned = async (chrome) => ((await stored(chrome, 'hasanify.profile')).customAnswers ?? []).filter((c) => c.source === 'learned');
/** This, and nothing else, is remembered. */
async function remembers(chrome, ...want) {
  const says = async () => (await learned(chrome)).map((c) => `${c.question} ${c.answer}`).sort();
  await poll(async () => (await says()).join() === [...want].sort().join(), 4000);
  assert.deepEqual(await says(), [...want].sort());
}
const some = (answers, ...ids) => ids.map((id) => answers[id]);
const EDITOR = 'Which editor do you use?', SHIRT = 'T-shirt size', AUTO = { settings: { learningMode: 'auto' } };

it('an answer is changed and put back as it was: nothing is learned from what stood there in between', async (chrome) => {
  const OFFICE = 'Which office would you prefer?', VISA = 'Will you require visa sponsorship?';
  await chrome.reset({ ...AUTO, profile: { customAnswers: [{ question: OFFICE, answer: 'Dublin', isRegex: false, source: 'learned', key: 'x', learnedFrom: 'jobs.example.com', updatedAt: 5 }] } });
  const tab = await opening(chrome, 'Initech', list('visa', VISA, 'Yes', 'No') + box('notice', 'Notice period') + box('office', OFFICE) + box('editor', EDITOR) + box('shirt', SHIRT)), { page } = tab;
  assert.deepEqual(some(await tab.answers(), 'visa', 'notice', 'office', 'editor'), ['No', '2 weeks', 'Dublin', '']);
  for (const [id, text] of [['visa', 'Yes'], ['notice', '3 months'], ['office', 'Berlin'], ['editor', 'Vim']]) await answer(page, id, text);
  await remembers(chrome, `${VISA} Yes`, 'Notice period 3 months', `${OFFICE} Berlin`, `${OFFICE} Dublin`, `${EDITOR} Vim`);
  for (const [id, text] of [['visa', 'No'], ['notice', '2 weeks'], ['office', 'Dublin'], ['editor', ''], ['shirt', 'M']]) await answer(page, id, text);
  await remembers(chrome, `${OFFICE} Dublin`, `${SHIRT} M`);
  assert.equal((await learned(chrome)).find((c) => c.answer === 'Dublin').updatedAt, 5, 'the old answer is as it was');
  await page.goto('about:blank');
  const pages = await poll(async () => (await stored(chrome, 'hasanify.siteStats'))?.['boards.greenhouse.io']?.pages.filter((p) => p.filled && !p.corrected));
  assert.equal(pages?.length, 1, 'an answer that was put back is no mistake of Hasanify');
  await tab.close();
});

it('asked first: the offer goes when the answer is put back, and so does one that was saved already', async (chrome) => {
  await chrome.reset({ settings: { learningMode: 'ask' } });
  const tab = await opening(chrome, 'Initech', box('notice', 'Notice period') + box('editor', EDITOR)), { page } = tab;
  const offers = async () => (await tab.summary()).report.filter((r) => r.learn).map((r) => `${r.label} ${r.learn.answer} ${r.learn.status}`).sort();
  const until = async (...want) => { await poll(async () => (await offers()).join() === want.join(), 3000); assert.deepEqual(await offers(), want); };
  await answer(page, 'notice', '3 months');
  await answer(page, 'editor', 'Vim');
  await until('Notice period 3 months pending', `${EDITOR} Vim pending`);
  await remembers(chrome);
  await tab.engine((e) => e.saveLearned(e.getSummary().report.find((r) => r.learn?.answer === 'Vim').id));
  await remembers(chrome, `${EDITOR} Vim`);
  await answer(page, 'notice', '2 weeks');
  await answer(page, 'editor', '');
  await until();
  await remembers(chrome);
  await tab.close();
});

it('what was between the applicant and one employer stays with that employer, their reasons go along', async (chrome) => {
  await chrome.reset(AUTO);
  const asks = (by) => box('uses', `Which ${by} product do you use?`) + box('heard', 'How did you hear about this position?') + area('why', `Why do you want to work at ${by}?`);
  const at = async (by) => { const tab = await opening(chrome, by, asks(by)), said = some(await tab.answers(), 'uses', 'heard', 'why'); await tab.close(); return said; };
  const tab = await opening(chrome, 'Initech', asks('Initech'));
  for (const [id, text] of [['uses', 'The planner'], ['heard', 'Sam Rivera'], ['why', 'Initech builds tools that I like.']]) await answer(tab.page, id, text);
  await remembers(chrome, 'Which Initech product do you use? The planner', 'How did you hear about this position? Sam Rivera', 'Why do you want to work at {company}? {company} builds tools that I like.');
  await tab.close();
  assert.deepEqual(await at('Globex'), ['', 'LinkedIn', 'Globex builds tools that I like.']);
  assert.deepEqual(await at('Initech'), ['The planner', 'Sam Rivera', 'Initech builds tools that I like.']);
});

it('"If yes, please explain" and "Comments" say nothing without the question above them', async (chrome) => {
  await chrome.reset(AUTO);
  const MORE = 'If yes, please explain', DRONE = 'Do you own a drone?', asks = (question) => area('comments', 'Comments') + list('q', question, 'Yes', 'No') + area('more', MORE) + box('shirt', SHIRT);
  const first = await opening(chrome, 'Initech', asks(DRONE));
  for (const [id, text] of [['comments', 'Call me after five'], ['q', 'Yes'], ['more', 'A small one, for holidays'], ['shirt', 'M']]) await answer(first.page, id, text);
  await remembers(chrome, `${DRONE} Yes`, `${MORE} A small one, for holidays`, `${SHIRT} M`);
  await first.close();
  const again = await opening(chrome, 'Globex', asks(DRONE));
  assert.deepEqual(some(await again.answers(), 'comments', 'q', 'more', 'shirt'), ['', 'Yes', 'A small one, for holidays', 'M']);
  await again.close();
  const other = await opening(chrome, 'Umbrella', asks('Have you ever been dismissed from a job?'));
  await answer(other.page, 'q', 'Yes');
  await other.settle();
  assert.deepEqual(some(await other.answers(), 'comments', 'q', 'more', 'shirt'), ['', 'Yes', '', 'M']);
  await remembers(chrome, `${DRONE} Yes`, `${MORE} A small one, for holidays`, `${SHIRT} M`, 'Have you ever been dismissed from a job? Yes');
  await other.close();
});

it('of two salaries, the one given for a job of the same kind is used, not the one given last on that board', async (chrome) => {
  await chrome.reset(AUTO);
  const PAY = box('pay', 'Salary expectations');
  for (const [by, title, pay] of [['Globex', 'Senior Data Analyst', '150000'], ['Initech', 'Junior Data Analyst', '75000']]) {
    const tab = await opening(chrome, by, PAY, { title });
    await answer(tab.page, 'pay', pay);
    await poll(async () => (await learned(chrome)).some((c) => c.answer === pay));
    await tab.close();
  }
  await remembers(chrome, 'Salary expectations 150000', 'Salary expectations 75000');
  for (const [by, title, pay] of [['Umbrella', 'Senior Reporting Analyst', '150000'], ['Hooli', 'Junior Reporting Analyst', '75000'], ['Initech', 'Senior Reporting Analyst', '150000']]) {
    const tab = await opening(chrome, by, PAY, { title });
    assert.equal((await tab.answers()).pay, pay, `${title} at ${by}`);
    await tab.close();
  }
});

it('a pause while writing is not the end of an answer, and neither is a look at another window', async (chrome) => {
  await chrome.reset({ ...AUTO, profile: { customAnswers: [{ question: EDITOR, answer: 'Emacs', isRegex: false, source: 'learned', key: 'x', learnedFrom: 'jobs.example.com', updatedAt: 5 }] } });
  const tab = await opening(chrome, 'Initech', box('editor', EDITOR) + box('shirt', SHIRT)), { page } = tab;
  await page.click('#editor');
  await clear(page);
  await page.keyboard.type('Well, at');
  const other = await chrome.browser.newPage(); // the cursor stays where it is
  await sleep(1200);
  await remembers(chrome, `${EDITOR} Emacs`);
  await other.close();
  await page.bringToFront();
  const value = () => page.$eval('#editor', (el) => el.value);
  await page.keyboard.down('Control');
  for (let i = 0; i < 12 && await value() !== 'Emacs'; i++) await page.keyboard.press('z');
  await page.keyboard.up('Control');
  assert.equal(await value(), 'Emacs');
  await answer(page, 'shirt', 'M');
  await remembers(chrome, `${EDITOR} Emacs`, `${SHIRT} M`);
  assert.equal((await learned(chrome)).find((c) => c.answer === 'Emacs').updatedAt, 5);
  await tab.close();
});

it('the page is gone right after the last word, with Enter or with a link: the answer is remembered', async (chrome) => {
  await chrome.reset(AUTO);
  const next = { body: '<!doctype html><title>Step 2</title><h1>Step 2</h1>' };
  const tab = await opening(chrome, 'Initech', `${box('editor', EDITOR) + box('shirt', SHIRT)}<button>Continue</button><a id="on" href="/initech/next">Later</a>`, { path: '77', routes: { 'https://boards.greenhouse.io/initech/next': next } }), { page } = tab;
  await page.click('#editor');
  await page.keyboard.type('Vim');
  await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
  await remembers(chrome, `${EDITOR} Vim`);
  await tab.waitForEngine();
  await tab.fill();
  await page.click('#shirt');
  await page.keyboard.type('M');
  await Promise.all([page.waitForNavigation(), page.click('#on')]);
  await remembers(chrome, `${EDITOR} Vim`, `${SHIRT} M`);
  await tab.close();
});

for (const learningMode of ['auto', 'ask']) {
  it(`numbers of papers, codes and what is written into a chat are not remembered, and not offered (${learningMode})`, async (chrome) => {
    await chrome.reset({ settings: { learningMode } });
    const chat = `<!doctype html><title>Chat</title><h2>Initech support</h2>${area('m', 'Type your message')}${box('topic', 'What is your question about?')}<button>Send</button>`;
    const secrets = [['pass', 'Reisepassnummer'], ['code', 'Enter the 6-digit code we sent to your email'], ['hint', 'Mot de passe']];
    const tab = await opening(chrome, 'Initech', `${secrets.map(([id, label]) => box(id, label)).join('')}<iframe src="https://chat.widgets.example/w"></iframe>${box('editor', EDITOR)}`, { routes: { 'https://chat.widgets.example/w': { body: chat } } }), { page } = tab;
    for (const [id] of secrets) await answer(page, id, 'C01X00T47');
    const frame = page.frames().find((f) => f.url().includes('chat.widgets'));
    await answer(page, 'm', 'Please keep it private, but I was in hospital in May', frame);
    await answer(page, 'topic', 'My last application', frame);
    await answer(page, 'editor', 'Vim');
    if (learningMode === 'auto') { await remembers(chrome, `${EDITOR} Vim`); await tab.close(); return; }
    const offers = async () => (await tab.summary()).report.filter((r) => r.learn).map((r) => `${r.label} ${r.learn.answer}`);
    await poll(async () => (await offers()).length);
    assert.deepEqual(await offers(), [`${EDITOR} Vim`]);
    await tab.close();
  });
}

/** What a page sends when the applicant has answered a question there. */
const said = (question, answer, employer, more = {}) => ({ type: 'hasanify:learnAnswer', question, answer, kind: 'text', host: 'boards.greenhouse.io', ctx: { site: 'greenhouse.io', employer, seniority: 'senior', remote: '', country: '' }, ...more });

it('several pages learn at once, one of them changes its answer and takes it back: each has its own', async (chrome) => {
  await chrome.reset();
  await chrome.send(said('Have you ever worked for Initech?', 'Yes', 'Initech', { draft: 'a' }), said('Have you ever worked for Globex?', 'No', 'Globex', { draft: 'b' }), said(EDITOR, 'Vim', 'Initech', { draft: 'c' }));
  await remembers(chrome, 'Have you ever worked for Initech? Yes', 'Have you ever worked for Globex? No', `${EDITOR} Vim`);
  await chrome.send(said(EDITOR, 'Emacs', 'Globex', { draft: 'd' }), said(EDITOR, 'Nano', 'Globex', { draft: 'd' }));
  await remembers(chrome, 'Have you ever worked for Initech? Yes', 'Have you ever worked for Globex? No', `${EDITOR} Nano`);
  await chrome.stopWorker(); // it doesn't have to be awake for all of that
  await chrome.send({ type: 'hasanify:unlearnAnswer', draft: 'a' }, { type: 'hasanify:unlearnAnswer', draft: 'd' }, { type: 'hasanify:unlearnAnswer', draft: 'never heard of' });
  await remembers(chrome, 'Have you ever worked for Globex? No', `${EDITOR} Vim`);
});

it('what can’t be used again is refused, in plain words', async (chrome) => {
  await chrome.reset();
  for (const question of ['Reisepassnummer', 'Job ID', 'If yes, please explain']) {
    const res = await chrome.send({ type: 'hasanify:learnAnswer', question, answer: 'C01X00T47', kind: 'text', host: 'dashboard' });
    assert.equal(res.ok, false, question);
    assert.match(res.error, /^[A-Z][^{}]{20,}\.$/, question);
  }
  await remembers(chrome);
  assert.equal((await chrome.send({ type: 'hasanify:learnAnswer', question: 'Have you ever worked for {company}?', answer: 'No', kind: 'text', host: 'dashboard' })).ok, true);
  const tab = await opening(chrome, 'Globex', box('worked', 'Have you ever worked for Globex?'));
  assert.equal((await tab.answers()).worked, 'No', 'an answer from the dashboard goes for every employer');
  await tab.close();
});

it('the dashboard saves the profile while two employers on one board teach the same question: all three stay', async (chrome) => {
  await chrome.reset();
  await chrome.send(said('Have you ever worked for Initech?', 'Yes', 'Initech'));
  const { profile: base } = await chrome.send({ type: 'hasanify:getProfile' }), mine = structuredClone(base);
  mine.customAnswers[0].answer = 'Yes, in 2019';
  await chrome.send(said('Notice period', '2 weeks', 'Globex'), said('Notice period', '1 month', 'Hooli', { ctx: { site: 'greenhouse.io', employer: 'Hooli', seniority: 'junior', remote: '', country: '' } }));
  mine.customAnswers.push({ ...base.customAnswers[0], question: 'Notice period', answer: '3 months', ctx: { site: 'greenhouse.io', employer: 'Umbrella', seniority: 'staff', remote: '', country: '' } });
  assert.equal((await chrome.send({ type: 'hasanify:saveProfile', profile: mine, base })).ok, true);
  await remembers(chrome, 'Have you ever worked for Initech? Yes, in 2019', 'Notice period 2 weeks', 'Notice period 1 month', 'Notice period 3 months');
});

it('questions without an answer: labels that mean nothing alone are not on the list, and a damaged entry does no harm', async (chrome) => {
  const MISSED = 'hasanify.missed', row = (question, more) => ({ question, count: 1, firstSeen: 1, lastSeen: 1, hosts: [], ...more });
  await chrome.reset({ storage: { [MISSED]: { 'which editor do you use': row(EDITOR, { hosts: undefined }), 'if yes please explain': row('If yes, please explain') } } });
  const res = await chrome.send({ type: 'hasanify:recordMissed', host: 'jobs.example.com', items: [{ key: 'which editor do you use', question: EDITOR, reason: 'x' }, { key: 'comments', question: 'Comments', reason: 'x' }, { key: 't shirt size', question: SHIRT, reason: 'x' }] });
  assert.equal(res.ok, true);
  assert.deepEqual(Object.values(await stored(chrome, MISSED)).map((r) => [r.question, r.count, r.hosts]).sort(), [[SHIRT, 1, ['jobs.example.com']], [EDITOR, 2, ['jobs.example.com']]]);
});

it('an AI is not told what was between the applicant and another employer, nor what makes no sense alone', async (chrome) => {
  await chrome.reset();
  await chrome.send(said('Have you ever worked for Initech?', 'Yes, in 2019', 'Initech'), said('Which project are you proud of?', 'The churn model', 'Initech'), said('If yes, please explain', 'Knee surgery', 'Initech', { under: { question: 'Do you need any adjustments?', answer: 'Yes' } }));
  assert.equal((await learned(chrome)).length, 3);
  const { prompt } = await chrome.send({ type: 'hasanify:aiHandoffPrompt', messages: [{ role: 'user', content: 'What should I write?' }], usePage: false });
  assert.match(prompt, /The churn model/);
  assert.doesNotMatch(prompt, /in 2019|Knee surgery/);
});

lanes('worker', TESTS.map(({ name, fn }) => ({ name, run: fn })));
