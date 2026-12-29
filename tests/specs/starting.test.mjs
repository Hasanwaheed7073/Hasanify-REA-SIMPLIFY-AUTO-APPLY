/**
 * Where does filling start by itself, where does it follow the applicant, and where does it keep quiet?
 *
 *   node --test specs/starting.test.mjs
 *   ONLY=oracle node --test specs/starting.test.mjs
 *
 * Nobody presses the button on the page under test. Row: { name, url, html, starts, after, visited, settings, frames, me, later }
 *   starts    is the name filled in?
 *   after     the page before this one in the same tab, where the applicant did press it
 *   later     so many minutes pass between the two
 *   visited   they pressed it on this very page earlier, in a tab that is closed by now
 *   frames    address → page of the frames in it, and `me`: a piece of the address of the one that asks for the name
 *
 * What a page loads can be imitated by anybody. On an employer's own address the applicant has to press the button once.
 * And whatever a page of somebody else shows, opens or hides: nothing is given to it that nobody has asked for.
 */
import assert from 'node:assert/strict';
import { assistant } from '../harness/assistant.mjs';
import { poll, sleep } from '../harness/browser.mjs';
import { lanes } from '../harness/lanes.mjs';

const doc = (title, body, head = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>${head}</head><body>${body}</body></html>`;
const box = (id, label, type = 'text', attrs = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" ${attrs}></div>`;
const button = (text) => `<button type="button">${text}</button>`;
const ME = box('me', 'First name') + box('last', 'Last name') + box('mail', 'Email', 'email') + box('tel', 'Phone', 'tel');
const APPLY = `<h1>Senior Data Analyst</h1><h2>Apply for this job</h2><form>${ME}${box('cv', 'Resume', 'file')}${button('Submit application')}</form>`;
/** What the hosted career pages really load (seen in December 2026). */
const loads = (...urls) => urls.map((u) => (/\.css/.test(u) ? `<link rel="stylesheet" href="${u}">` : `<script src="${u}" defer></script>`)).join('');
const TEAMTAILOR = loads('https://assets-aws.teamtailor-cdn.com/assets/careersite-415b4f2d.css', 'https://assets-aws.teamtailor-cdn.com/assets/careersite-4467b6e3.js');
const ORACLE = loads('https://static.oracle.com/cdn/fa/oj-hcm-ce/main.js', 'https://eeho.fa.us2.oraclecloud.com:443/hcmUI/CandExpStatic/js/main-minimal.js');
const HOSTED = [
  ['Teamtailor', '/jobs/8841190-senior-data-analyst/applications/new', TEAMTAILOR],
  ['Personio', '/job/2518400/apply', loads('https://assets.cdn.personio.de/artifact-service/personio-jobs/_next/static/chunks/webpack-1.js')],
  ['Breezy', '/p/0a1b2c3d4e5f-senior-data-analyst/apply', loads('https://assets-cdn.breezy.hr/breezy-portal/react/assets/portal-DEOWfNSz.js')],
  ['Eightfold', '/careers/apply?pid=790298012345', loads('https://static.vscdn.net/gen/i18n/en.js')],
  ['Phenom', '/us/en/apply?jobSeqNo=ACMEUS1042', loads('https://cdn.phenompeople.com/CareerConnectResources/prod/ACMEUS/js/apply.js')],
  ['Avature', '/careers/ApplicationMethods?jobId=1042', '<meta name="avature.portal.id" content="35"><meta name="avature.portal.name" content="Careers Site">'],
  ['Zoho Recruit', '/jobs/Careers/4711/Senior-Data-Analyst', loads('https://static.zohocdn.com/recruit/javascript/career.js')],
];
const FORM = { url: 'https://careers.acme.example/jobs/7/apply', html: doc('Apply - Senior Data Analyst', APPLY) };
/** The first page of an application: the button is pressed there. */
const after = (url = FORM.url) => ({ url, html: doc('Apply - Senior Data Analyst', `<h1>Senior Data Analyst</h1><form>${ME}${button('Next')}</form>`) });

const BOARD = 'https://boards.greenhouse.io/embed/job_app', NAMES = `<form>${ME}${button('Next')}</form>`;
/** A page of an employer with the form of a board in a frame. */
const around = (style = 'width:700px;height:500px', more = '', src = `${BOARD}?for=acme&token=1`) => doc('Senior Data Analyst - Acme', `<h1>Senior Data Analyst</h1><p>Join us.</p><iframe src="${src}" style="${style}"></iframe>${more}`);
const FRAMED = { url: 'https://www.acme.example/careers', me: 'greenhouse', frames: { [BOARD]: doc('Job Application for Senior Data Analyst at Acme', APPLY) } };
/** A page of somebody who would like to know who is visiting. */
const story = (title) => doc(title, `<h1>${title}</h1><p>Reading only.</p><form>${ME}${box('street', 'Street address')}${box('pay', 'Desired salary')}${box('cv', 'Resume', 'file')}</form>`);
const GOOGLE = (id, page = 'viewform') => `https://docs.google.com/forms/d/e/1FAIpQLSd${id}/${page}`;
const NEWS = 'https://www.city-news.test/today', ADVERT = 'https://cdn.ads.test/slot';

const ROWS = [
  // ── by itself ──
  { name: 'a board\'s own address: starts', url: 'https://jobs.lever.co/acme/0a1b2c3d-0000-4000-8000-000000000000/apply', html: doc('Acme - Senior Data Analyst', APPLY), starts: true },
  ...HOSTED.map(([board, path, head]) => ({ name: `${board} on the employer's address, never used before: waits for the button`, url: `https://careers.acme.example${path}`, html: doc('Senior Data Analyst - Acme', APPLY, head), starts: false })),
  ...HOSTED.map(([board, path, head]) => ({ name: `${board} on the employer's address, used before: starts`, visited: true, url: `https://careers.acme.example${path}`, html: doc('Senior Data Analyst - Acme', APPLY, head), starts: true })),
  { name: 'Oracle on the employer\'s address, used before, first step asks for the e-mail only: starts', visited: true, url: 'https://careers.acme.example/en/sites/jobsearch/job/1042/apply/email', html: doc('Senior Data Analyst', `<h1>Senior Data Analyst</h1><form>${box('me', 'Email Address', 'email')}${button('Next')}</form>`, ORACLE), starts: true },
  { name: 'an address nobody knows: waits for the button', ...FORM, starts: false },
  { name: 'an address nobody knows, used before: still waits for the button', visited: true, ...FORM, starts: false },
  { name: 'switched off: waits for the button on a board too', url: 'https://jobs.lever.co/acme/1/apply', html: doc('Acme - Senior Data Analyst', APPLY), settings: { autoFillOnKnownATS: false }, starts: false },
  { name: 'the job search of a hosted career page: quiet', url: 'https://careers.acme.example/jobs', html: doc('Jobs - Acme', `<h1>Our jobs</h1><form>${box('me', 'Search by job title')}${box('where', 'Location')}${button('Search jobs')}</form>`, TEAMTAILOR), starts: false },
  {
    name: 'a contact form on a company page that also lists its jobs with a board\'s script: quiet', url: 'https://www.acme.example/contact',
    html: doc('Contact us - Acme', `<h1>Contact us</h1><form>${ME}<label for="msg">Message</label><textarea id="msg"></textarea>${button('Send message')}</form><div id="grnhse_app"></div>`, loads('https://boards.greenhouse.io/embed/job_board/js?for=acme')), starts: false,
  },
  { name: 'a board without encryption, where anybody on the way can answer: waits for the button', url: 'http://jobs.lever.co/acme/1/apply', html: doc('Acme - Senior Data Analyst', APPLY), starts: false },
  { name: 'Oracle\'s cloud storage, where anybody can put a page: quiet', url: 'https://objectstorage.us-ashburn-1.oraclecloud.com/n/axmpl/b/public/o/story.html', html: story('Ten nice places in Texas'), starts: false },
  { name: 'Oracle\'s own address for applications: starts', url: 'https://eabc.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/1042/apply/section/1', html: doc('Senior Data Analyst', APPLY), starts: true },
  { name: 'a board in a frame of the employer\'s page: starts', ...FRAMED, html: around(), starts: true },
  { name: 'the same far down the page: starts when it is scrolled to', ...FRAMED, html: around('margin-top:3000px;width:700px;height:500px'), starts: false, then: (page) => page.evaluate(() => document.querySelector('iframe').scrollIntoView()) },
  { name: 'the same under a cookie window: starts when that is closed', ...FRAMED, html: around(undefined, '<div id="cookies" role="dialog" style="position:fixed;inset:0;background:#fff">We use cookies <button onclick="this.parentNode.remove()">OK</button></div>'), starts: false, then: (page) => page.click('#cookies button') },
  { name: 'a board in a frame that is see-through: quiet', ...FRAMED, html: around('width:700px;height:500px;opacity:0', '<button style="position:absolute;top:200px;left:40px">Spin the wheel</button>'), starts: false },
  { name: 'a board in a frame of one pixel: quiet', ...FRAMED, html: around('width:1px;height:1px;border:0'), starts: false },
  { name: 'a board in a frame beside the page: quiet', ...FRAMED, html: around('position:absolute;left:-9999px;width:700px;height:500px'), starts: false },
  { name: 'a board in a frame on a page without encryption: quiet', ...FRAMED, url: 'http://www.acme.example/careers', html: around(), starts: false },
  { name: 'job alerts by e-mail on a board: quiet', url: 'https://jobs.jobvite.com/acme/jobs/alerts', html: doc('Acme Careers', `<h1>Careers</h1><section><h2>Get job alerts</h2><p>Be the first to know about new jobs.</p>${box('me', 'Email', 'email')}${button('Subscribe')}</section>`), starts: false },

  { name: 'the company that makes a board, selling it: quiet', url: 'https://www.clearcompany.com/request-a-demo', html: doc('Recruiting software | ClearCompany', `<h1>Request a demo of our hiring software</h1><form>${ME}${box('co', 'Company')}${button('Submit')}</form>`), starts: false },

  // ── after one press of the button ──
  { name: 'the next step on the same site: filled', after: after(), url: 'https://careers.acme.example/jobs/7/apply/step-2', html: doc('Apply - Senior Data Analyst', `<h1>Your profile</h1><form>${box('me', 'Current job title')}${button('Next')}</form>`), starts: true },
  { name: 'the same after an hour: waits for the button again', after: after(), later: 61, url: 'https://careers.acme.example/jobs/7/apply/step-2', html: doc('Apply - Senior Data Analyst', `<h1>Your profile</h1><form>${box('me', 'Current job title')}${button('Next')}</form>`), starts: false },
  { name: 'the application goes on at a board: filled', settings: { autoFillOnKnownATS: false }, after: after(), url: 'https://careers-acme.icims.com/jobs/1042/senior-data-analyst/candidate', html: doc('Candidate Profile', `<h1>Candidate profile</h1>${NAMES}`), starts: true },
  { name: 'the application goes on at a site nobody knows: the assistant is there and waits for the button', after: after(), url: 'https://acme.recruiting.example.org/candidate/profile?job=7', html: doc('Candidate profile', `<h1>Candidate profile</h1>${NAMES}`), starts: false, helper: true },
  { name: 'a story about careers in the same tab: quiet', after: after(), url: 'https://www.lifestyle-blog.test/career-tips/', html: story('Seven career tips'), starts: false },
  { name: 'an advert on the next page of the tab, one pixel large: quiet', after: after(), url: NEWS, html: around('width:1px;height:1px;border:0', '', `${ADVERT}?campaign=job-week`), frames: { [ADVERT]: story('Job week') }, me: 'ads', starts: false },
  { name: 'an advert on the next page of the tab, for everybody to see: quiet', after: after(), url: NEWS, html: around('width:300px;height:250px', '', `${ADVERT}?campaign=job-week`), frames: { [ADVERT]: story('Job week') }, me: 'ads', starts: false },
  { name: 'a form of the same builder that belongs to somebody else: quiet', after: after(GOOGLE('ACME')), url: GOOGLE('MALLORY'), html: story('Cake recipes'), starts: false },
  { name: 'the next page of the same form: filled', after: after(GOOGLE('ACME')), url: GOOGLE('ACME', 'formResponse'), html: doc('Application', `<h1>Application</h1>${NAMES}`), starts: true },
  { name: 'a neighbour on a platform for everybody\'s pages: quiet', after: after('https://acme-hiring.netlify.app/'), url: 'https://recipes-of-mallory.netlify.app/cakes', html: story('Cake recipes'), starts: false },
  { name: 'a shop in the same tab: quiet', after: after(), url: 'https://shop.example.org/checkout', html: doc('Checkout', `<h1>Checkout</h1><form>${ME}${box('street', 'Street address')}${box('city', 'City')}${button('Continue')}</form>`), starts: false },
  { name: 'the contact form of the same site: quiet', after: after(), url: 'https://www.acme.example/contact', html: doc('Contact us - Acme', `<h1>Contact us</h1><form>${ME}<label for="msg">Message</label><textarea id="msg"></textarea>${button('Send message')}</form>`), starts: false },
  { name: 'a demo request on the same site: quiet', after: after(), url: 'https://www.acme.example/product', html: doc('Acme Analytics', `<h1>Request a demo</h1><form>${ME}${box('co', 'Company')}${button('Continue')}</form>`), starts: false },
  {
    name: 'Indeed: back on the search page: quiet', after: after('https://smartapply.indeed.com/beta/indeedapply/form/contact-info'), url: 'https://www.indeed.com/',
    html: doc('Job Search | Indeed', `<form role="search"><input id="me" name="q" aria-label="What: job title, keywords, or company" placeholder="Job title, keywords, or company"><input name="l" aria-label="Where: city, state, zip code, or remote" placeholder='City, state, zip code, or "remote"'>${button('Search')}</form>`), starts: false,
  },
  {
    name: 'LinkedIn: back on the job search: quiet', after: after('https://www.linkedin.com/jobs/view/4012345678/'), url: 'https://www.linkedin.com/jobs/search/',
    html: doc('(3) data analyst Jobs | LinkedIn', `<header><input id="me" role="combobox" aria-label="Search by title, skill, or company"><input role="combobox" aria-label="City, state, or zip code">${button('Date posted')}${button('Experience level')}${button('All filters')}</header><h2>Senior Data Analyst</h2>${button('Easy Apply')}`), starts: false,
  },
  {
    name: 'Eightfold: the list of jobs after applying: quiet', after: after('https://acme.eightfold.ai/careers/apply?pid=1'), url: 'https://acme.eightfold.ai/careers',
    html: doc('Careers at Acme', `<h1>Find your next job</h1>${box('me', 'Job title, skill or keyword')}${box('where', 'Location')}${button('Search')}${button('More filters')}`), starts: false,
  },
  { name: 'the settings of the account after applying: quiet', after: after('https://acme.wd1.myworkdayjobs.com/Careers/job/1/apply'), url: 'https://acme.wd1.myworkdayjobs.com/Careers/userHome', html: doc('Candidate Home', `<h1>Candidate Home</h1><h2>Account settings</h2><form>${box('me', 'Email', 'email')}${box('pw', 'New password', 'password')}${button('Change password')}</form>`), starts: false },
];

const byItself = ROWS.map((row) => ({
  name: row.name,
  async run(chrome) {
    const settings = { autoFillOnKnownATS: true, ...row.settings }, here = row.url.split('?')[0];
    const open = (keep) => chrome.open({ url: (row.after ?? row).url, html: (row.after ?? row).html, settings, routes: { [here]: row.html, ...row.frames }, keep });
    let tab = await open(false);
    const frame = () => (row.me && tab.page.frames().find((f) => f.url().includes(row.me))) || tab.page;
    const value = () => frame().$eval('#me', (el) => el.value).catch(() => '');
    try {
      if (row.visited) { await tab.fill(); assert.match(await value(), /Jordan|@/, 'the first visit'); await tab.close(); tab = await open(true); }
      if (row.after) { await tab.fill(); assert.equal(await value(), 'Jordan', 'the page before'); }
      if (row.later) await chrome.background(async (key, ms) => { const { [key]: v } = await chrome.storage.session.get(key); await chrome.storage.session.set({ [key]: { ...v, at: v.at - ms } }); }, `hasanify.armed.${tab.tabId}`, row.later * 60000);
      if (row.after) await tab.page.goto(row.url);
      if (row.starts) { assert.ok(await poll(value, 12000), 'nothing was filled in'); return; }
      await sleep(row.after ? 8000 : 4500);
      assert.equal(await value(), '', 'filled without being asked');
      if (row.helper) assert.ok(await tab.page.$('div[data-hasanify-ignore]'), 'the assistant is missing');
      if (row.then) { await row.then(tab.page); assert.ok(await poll(value, 12000), 'nothing was filled in afterwards'); }
    } finally { await tab.close(); }
  },
}));

/**
 * The button is pressed on this page. Which of its frames belong to the application? Every form asks for the name in #me.
 * Row: { name, url, html, frames, filled, left }: which addresses have the name afterwards (a piece of each), and whose form is named as left alone.
 */
const FORMS = { [BOARD]: FRAMED.frames[BOARD], [ADVERT]: story('Job week'), 'https://forms.acme.example/apply': doc('Apply', APPLY), 'https://jobs.nobody-knows.test/form': doc('Application', APPLY), 'https://apply.other-one.test/form': doc('Application', APPLY) };
const CHAT = 'https://live.chat-vendor.test/widget';
const chat = doc('Chat', `<h3>Chat with us</h3><form>${box('me', 'Name')}${box('mail', 'Email', 'email')}${box('tel', 'Phone', 'tel')}</form><textarea aria-label="Type your message" placeholder="Type your message…"></textarea>`);
const at = (src, style = 'width:700px;height:500px') => `<iframe src="${src}" style="${style}"></iframe>`;
const own = (...frames) => ({ url: 'https://careers.acme.example/jobs/7/apply', html: doc('Apply - Senior Data Analyst', APPLY + frames.join('')) });
const bare = (...frames) => ({ url: 'https://www.acme.example/careers', html: doc('Careers - Acme', `<h1>Senior Data Analyst</h1><p>Apply below.</p>${frames.join('')}`) });
const HIDDEN = { 'one pixel': 'width:1px;height:1px;border:0', 'no size': 'width:0;height:0;border:0', 'see-through': 'width:700px;height:500px;opacity:0;position:absolute;top:0;left:0;pointer-events:none', 'beside the page': 'width:700px;height:500px;position:absolute;left:-9999px', invisible: 'width:700px;height:500px;visibility:hidden' };
const PRESSED = [
  { name: 'a form of the page, and an advert beside it', ...own(at(ADVERT, 'width:300px;height:250px')), filled: ['careers.acme'], left: ['ads.test'] },
  { name: 'a form of the page, and a large form of somebody else', ...own(at('https://jobs.nobody-knows.test/form')), filled: ['careers.acme'], left: ['nobody-knows.test'] },
  { name: 'a form of the page, and a chat', ...own(at(CHAT, 'width:320px;height:400px')), filled: ['careers.acme'], left: [] },
  ...Object.entries(HIDDEN).map(([how, style]) => ({ name: `a form of the page, and a hidden frame of somebody else: ${how}`, ...own(at(ADVERT, style)), filled: ['careers.acme'], left: [] })),
  ...Object.entries(HIDDEN).map(([how, style]) => ({ name: `nothing but a hidden frame of a board: ${how}`, ...bare(at(`${BOARD}?for=acme`, style)), filled: [], left: [] })),
  { name: 'nothing but a form of somebody else: that is the application', ...bare(at('https://jobs.nobody-knows.test/form')), filled: ['nobody-knows'], left: [] },
  { name: 'nothing but an advert that asks for a name', ...bare(at(ADVERT, 'width:300px;height:100px')), filled: [], left: ['ads.test'] },
  { name: 'nothing but a frame that asks who you are, and says nothing about work', ...bare(at('https://win.a-prize.test/now')), frames: { 'https://win.a-prize.test/now': doc('Win a prize', `<h1>Win a prize</h1><form>${ME}${button('Send')}</form>`) }, filled: [], left: [] },
  { name: 'two forms of two others: nobody knows which one is the application', ...bare(at('https://jobs.nobody-knows.test/form'), at('https://apply.other-one.test/form')), filled: [], left: ['nobody-knows.test', 'other-one.test'] },
  { name: 'the form of a board far down, and one of somebody else', ...bare(at('https://jobs.nobody-knows.test/form'), at(`${BOARD}?for=acme`, 'margin-top:3000px;width:700px;height:500px')), filled: ['greenhouse'], left: ['nobody-knows.test'] },
  { name: 'a frame of the same site', ...bare(at('https://forms.acme.example/apply')), filled: ['forms.acme'], left: [] },
  { name: 'a frame in a frame', ...bare(at('https://forms.acme.example/shell')), frames: { 'https://forms.acme.example/shell': doc('Apply', at(`${BOARD}?for=acme`, 'width:600px;height:400px')) }, filled: ['greenhouse'], left: [] },
  { name: 'a frame in a hidden frame', ...bare(at('https://forms.acme.example/shell', HIDDEN['see-through'])), frames: { 'https://forms.acme.example/shell': doc('Apply', at(`${BOARD}?for=acme`, 'width:600px;height:400px')) }, filled: [], left: [] },
  { name: 'a page made of frames', url: 'https://www.acme.example/careers', html: '<!doctype html><html><head><title>Careers</title></head><frameset cols="200,*"><frame src="https://www.acme.example/menu"><frame src="https://forms.acme.example/apply"></frameset></html>', frames: { 'https://www.acme.example/menu': doc('Menu', '<a href="#">Jobs</a>') }, filled: ['forms.acme'], left: [] },
];
const onePress = PRESSED.flatMap((row) => ['toolbar', 'assistant'].map((how) => ({
  name: `one press (${how}): ${row.name}`,
  async run(chrome) {
    const tab = await chrome.open({ url: row.url, html: row.html, routes: { ...FORMS, [CHAT]: chat, ...row.frames } });
    try {
      let left;
      if (how === 'toolbar') ({ left } = await chrome.background((id) => triggerFill(id), tab.tabId));
      else {
        const a = assistant(tab);
        await sleep(2500);
        if (!(await tab.page.$('div[data-hasanify-ignore]'))) { assert.deepEqual(row.filled, [], 'the assistant is missing'); return; }
        await a.open();
        await a.press('Autofill this page');
      }
      await sleep(600);
      await tab.settle();
      const got = [];
      for (const f of tab.page.frames()) if (await f.$eval('#me', (el) => el.value).catch(() => '')) got.push(f.url());
      assert.deepEqual(got.map((u) => row.filled.find((x) => u.includes(x)) ?? u).sort(), [...row.filled].sort(), 'who has the name');
      if (left) assert.deepEqual([...left].sort(), row.left, 'whose form was left alone');
    } finally { await tab.close(); }
  },
})));

/**
 * Lists that open another page, or load this one again, as soon as something is chosen. The server draws the form anew each time.
 * Row: { name, page: (what was sent with the address) → html, loads: at most so many after the press, values: what stands there in the end }
 */
const HERE = 'https://careers.acme.example/apply';
const list = (id, label, options, chosen, onchange) => `<p><label for="${id}">${label}</label> <select id="${id}" onchange="${onchange}"><option value="">Select…</option>${options.map((o) => `<option${o === chosen ? ' selected' : ''}>${o}</option>`).join('')}</select></p>`;
const again = (sent, country) => doc('Senior Data Analyst at Acme', `<h1>Apply for Senior Data Analyst</h1><form>${box('me', 'First name', 'text', `value="${sent.get('me') ?? ''}"`)}${list('co', 'Country', ['Canada', 'United States'], country, `location = '${HERE}?me=' + encodeURIComponent(document.getElementById('me').value) + '&co=' + encodeURIComponent(this.value)`)}
  ${list('st', 'State', country === 'United States' ? ['Ohio', 'Texas'] : [], '', '')}${box('mail', 'Email', 'email')}${list('sp', 'Will you require visa sponsorship?', ['Yes', 'No'], '', '')}${button('Submit application')}</form>`);
const JUMPS = [
  { name: 'a region menu in the header', page: () => doc('Senior Data Analyst at Acme', `<header><nav><select id="co" aria-label="Country" onchange="location = '${HERE}?to=' + this.value"><option value="">Select…</option><option>Canada</option><option>United States</option></select></nav></header>${APPLY}`), loads: 0, values: { me: 'Jordan', co: '' } },
  { name: 'a country in the form, and the server remembers it', page: (sent) => again(sent, sent.get('co')), loads: 1, values: { me: 'Jordan', co: 'United States', st: 'Texas', mail: 'jordan.testwell@example.com', sp: 'No' } },
  { name: 'a country in the form, and the server forgets it', page: (sent) => again(sent, ''), loads: 1, values: { me: 'Jordan', co: '', st: '', mail: 'jordan.testwell@example.com', sp: 'No' }, says: ['Country'] },
];
const jumping = JUMPS.map((row) => ({
  name: `a list that loads another page: ${row.name}`,
  async run(chrome) {
    let loads = -1;
    const tab = await chrome.open({ url: HERE, routes: { [HERE]: (req) => { loads++; return { body: row.page(new URL(req.url()).searchParams), type: 'text/html; charset=utf-8' }; } } });
    try {
      tab.fill().catch(() => {}); // the page goes away under it
      await sleep(9000);
      assert.ok(loads <= row.loads, `loaded ${loads} times`);
      assert.deepEqual(await tab.page.evaluate((ids) => Object.fromEntries(ids.map((id) => [id, document.getElementById(id).value])), Object.keys(row.values)), row.values);
      const [report] = await tab.engine((e) => e.getSummary().report);
      assert.deepEqual(report.filter((r) => /loads the page/.test(r.reason)).map((r) => r.label), row.says ?? []);
    } finally { await tab.close(); }
  },
}));

lanes('starting', [...byItself, ...onePress, ...jumping]);
