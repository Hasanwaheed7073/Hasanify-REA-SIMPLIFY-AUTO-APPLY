import { htmlPage } from '../../harness/pages.mjs';
import { act } from '../taleo/_act.mjs';
import { STATES, readAs, retype } from '../hirebridge/_webforms.mjs';

/**
 * Frontline Recruitment (AppliTrack), used by school districts: www.applitrack.com/<district>/onlineapp/…
 *
 * NOT SEEN: the site gave no answer from here (December 2026). From published guides for applicants: the address
 * (_application.aspx?posJobCodes=…&posFirstChoice=…&posSpecialty=…), a menu of pages at the side that begins with
 * personal information, one page after the other with a whole page load between them, "Next Page", "Save as Draft",
 * "Finish and Submit". From search results: the title "<District> - Frontline Recruitment". From memory: the words of
 * the questions and the table they stand in (words in the left cell, the box in the right one, no <label>), names of
 * the boxes. Judge the engine by the words, not by the markup. Invented: district, job.
 */
const DISTRICT = 'Fernwood Community School District', JOB = 'Data Analyst', PATH = '/fernwood/onlineapp/_application.aspx';
const NAMES = ['Personal Info', 'Employment Experience', 'References', 'Employment Questions', 'Disclaimer'], LAST = NAMES.length - 1;
const row = (words, control) => `<tr><td class="label" align="right" valign="top" width="230">${words}</td><td>${control}</td></tr>`;
const text = (id, size = 30) => `<input type="text" id="${id}" name="${id}" size="${size}" maxlength="80" value="">`;
const area = (id) => `<textarea id="${id}" name="${id}" rows="4" cols="60"></textarea>`;
const list = (id, options, first = '') => `<select id="${id}" name="${id}"><option value="">${first}</option>${options.map((o) => `<option value="${o}">${o}</option>`).join('')}</select>`;
const yesNo = (id) => ['Yes', 'No'].map((v) => `<input type="radio" name="${id}" id="${id}_${v}" value="${v}"> ${v} &nbsp;`).join('');
const table = (heading, rows) => `${heading && `<h3>${heading}</h3>`}<table border="0" cellpadding="3">${rows.join('')}</table>`;

const personal = `<h3>Name</h3><table border="0"><tr><td class="label">Title</td><td class="label">First</td><td class="label">Middle Initial</td><td class="label">Last</td></tr><tr><td>${list('AppTitle', ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.'])}</td><td>${text('AppFirst', 16)}</td><td>${text('AppMI', 3)}</td><td>${text('AppLast', 20)}</td></tr></table>
${table('Contact', [row('Other name(s) under which transcripts, certificates, and former applications may be listed:', text('AppOther')), row('Email Address:', text('AppEmail'))])}
${table('Present Address', [row('Number &amp; Street:', text('AddrStreet')), row('Apt. Number:', text('AddrApt', 8)), row('City:', text('AddrCity')), row('State/Province:', list('AddrState', STATES.map((s) => s.name))), row('Zip/Postal Code:', text('AddrZip', 10)), row('Daytime Phone:', text('PhoneDay', 16)), row('Home/Cell Phone:', text('PhoneHome', 16))])}`;
const job = (n) => table('', [
  row('School District, School or Employer:', text(`E${n}Employer`)), row('Address of Employer:', text(`E${n}Address`)), row('Position Held:', text(`E${n}Position`)), row('Name of Last Supervisor:', text(`E${n}Super`)), row("Supervisor's Phone:", text(`E${n}SuperPhone`, 16)),
  row('May we contact this employer?', yesNo(`E${n}Contact`)), row('Date From (mm/yyyy):', text(`E${n}From`, 10)), row('Date To (mm/yyyy):', text(`E${n}To`, 10)), row('Full or Part Time:', list(`E${n}Time`, ['Full Time', 'Part Time'])), row('Last Annual Salary:', text(`E${n}Salary`, 10)), row('Reason for Leaving:', text(`E${n}Reason`)),
]);
const reference = (n) => table('', [row('Name:', text(`R${n}Name`)), row('Current Position:', text(`R${n}Position`)), row('School/Organization:', text(`R${n}School`)), row('Home Phone:', text(`R${n}Home`, 16)), row('Cell Phone:', text(`R${n}Cell`, 16)), row('Email Address:', text(`R${n}Email`)), row('Relationship to Candidate:', text(`R${n}Relation`)), row('Years Known:', text(`R${n}Years`, 4))]);
const questions = table('Employment Questions', [
  row('Are you eligible to work in the United States?', yesNo('QEligible')), row('Have you ever been employed by this school district?', yesNo('QBefore')), row('Do you have any relatives employed by the district?', yesNo('QRelatives')), row('Are you currently under contract with a school district?', yesNo('QContract')),
  row('Have you ever been asked to resign, or resigned to avoid termination?', yesNo('QResign')), row('Have you ever been convicted of a crime other than a minor traffic offense?', yesNo('QCrime')), row('If yes, please explain:', area('QCrimeText')),
  row('What is your highest level of education?', list('QEducation', ['High School Diploma', 'Associate Degree', 'Bachelors Degree', 'Masters Degree', 'Doctorate'], 'Please select')), row('How did you hear about this position?', text('QHeard')), row('What would you contribute to the students of our district?', area('QEssay')),
]);
const disclaimer = `<h3>Disclaimer</h3><p>I certify that the information given is true and complete.</p><table>${row('I agree with these statements', '<input type="checkbox" name="DAgree" id="DAgree" value="1">')}</table>`;
const PAGES = [personal, `<h3>Employment Experience</h3><p>List your work experience, beginning with the most recent.</p>${job(0)}<hr>${job(1)}`, `<h3>References</h3>${reference(0)}<hr>${reference(1)}`, questions, disclaimer];

const CSS = 'body{font:12px Verdana}.label{font-weight:bold}#menu{float:left;width:180px}#menu .on{font-weight:bold}#body{margin-left:200px}h3{background:#dde;padding:3px}td{font-size:12px}';
const sheet = (at, sent) => htmlPage(`<div id="top"><img src="data:," alt="${DISTRICT}"></div><div id="menu"><ul>${NAMES.map((n, i) => `<li class="${i === at ? 'on' : ''}"><a href="#">${n}</a></li>`).join('')}</ul></div>
<div id="body"><h2>Online Application</h2><p>Vacancy Desired: ${JOB} (JobID 1482)</p><form name="AppForm" id="AppForm" method="post" action="${PATH}?posJobCodes=1482"><input type="hidden" name="PageNumber" value="${at}">${PAGES[at]}<br><input type="submit" name="cmdDraft" value="Save as Draft"> <input type="submit" name="cmdNext" value="${at === LAST ? 'Finish and Submit' : 'Next Page'}"></form></div>
<script>
const SENT = ${JSON.stringify(sent)};
for (const [k, v] of Object.entries(SENT)) for (const el of document.getElementsByName(k)) if (el.type === 'radio') el.checked = el.value === v; else el.value = v;
window.__answers = () => { const out = { ...SENT, ...Object.fromEntries(new FormData(document.forms.AppForm)) }; delete out.PageNumber; return out; };
</script>`, { title: `${DISTRICT} - Frontline Recruitment`, head: `<style>${CSS}</style>` })
  .replace(/addEventListener\('submit'.*?\}\);/, `addEventListener('submit', (e) => { if (${at === LAST}) { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; } });`); // "Next Page" really posts; the last button must never be pressed

/** The district's server: keeps what was posted, sends the next page. */
const site = () => {
  const sent = {};
  return { routes: { [PATH]: (req) => {
    if (req.method() !== 'POST') return sheet(0, sent);
    const posted = Object.fromEntries(new URLSearchParams(req.postData() ?? '')), at = Number(posted.PageNumber);
    for (const [k, v] of Object.entries(posted)) if (!/^(?:PageNumber|cmd)/.test(k)) sent[k] = v;
    return sheet(Math.min(at + 1, LAST), sent);
  } } };
};
const URL_ = `https://www.applitrack.com${PATH}?posJobCodes=1482&posFirstChoice=Technology&posSpecialty=Data+Analyst`;
const next = (page) => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('[name=cmdNext]')]);

const oneOf = (...ok) => (v) => ok.includes(v ?? ''), PHONE = /512.*555.*0143/;
const each = (list_, ...names) => list_.flatMap((p) => names.map((n) => p + n));
const mine = { AppFirst: 'Jordan', AppMI: oneOf('', 'L', 'Lee'), AppLast: 'Testwell', AppEmail: 'jordan.testwell@example.com', AddrStreet: /^1200 Barton Springs Rd$/, AddrApt: /4B/, AddrCity: 'Austin', AddrState: 'Texas', AddrZip: '78704', PhoneDay: PHONE, PhoneHome: (v) => !v || PHONE.test(v) };
const jobs = {
  E0Employer: 'Northwind Analytics', E0Position: 'Senior Data Analyst', E0From: /^0?3\/(0?1\/)?2021$/, E0To: oneOf('', 'Present'),
  E1Employer: 'Contoso Retail', E1Position: 'Data Analyst', E1From: /^0?6\/(0?1\/)?2018$/, E1To: /^0?2\/(\d+\/)?2021$/,
};
const answers = { QEligible: 'Yes', QBefore: oneOf('', 'No'), QEducation: 'Masters Degree', QHeard: 'LinkedIn' };
const blank = [
  ['AppTitle', 'AppOther'], each(['E0', 'E1'], 'Address', 'Super', 'SuperPhone', 'Contact', 'Salary', 'Reason'), each(['R0', 'R1'], 'Name', 'Position', 'School', 'Home', 'Cell', 'Email', 'Relation', 'Years'),
  ['QRelatives', 'QResign', 'QCrime', 'QCrimeText', 'QEssay'], ['DAgree'],
];

async function person(page, change = async () => {}) {
  const type = async (values) => { for (const [k, v] of Object.entries(values)) { const el = await page.$(`#${k}`); if (!el) await page.click(`#${k}_${v}`); else if (await el.evaluate((x) => x.localName === 'select')) await page.select(`#${k}`, v); else await el.type(v); } };
  await type({ AppFirst: 'Jordan', AppLast: 'Testwell', AppEmail: 'jordan.testwell@example.com', AddrStreet: '1200 Barton Springs Rd', AddrApt: '4B', AddrCity: 'Austin', AddrState: 'Texas', AddrZip: '78704', PhoneDay: '512-555-0143' });
  await change(page); await next(page);
  await type({ E0Employer: 'Northwind Analytics', E0Position: 'Senior Data Analyst', E0From: '03/2021', E1Employer: 'Contoso Retail', E1Position: 'Data Analyst', E1From: '06/2018', E1To: '02/2021' }); await next(page);
  await next(page);
  await type({ QEligible: 'Yes', QEducation: 'Masters Degree', QHeard: 'LinkedIn' }); await next(page);
}

export default [
  {
    name: 'AppliTrack — a school district’s application, page after page', url: URL_, page: site, expect: { ...mine, ...jobs, ...answers }, blank: blank.flat(), human: (page) => person(page),
    async steps(tab, { check, problems }) {
      await readAs(tab, problems, { title: (v) => !/Frontline|Fernwood|Online Application/.test(v ?? ''), company: DISTRICT, ats: /AppliTrack|Frontline/ });
      const want = [mine, jobs, {}, answers, {}];
      for (let i = 0; i <= LAST; i++) { await check({ expect: want[i], blank: blank[i] }, NAMES[i]); if (i < LAST) await act(tab, () => next(tab.page)); }
    },
  },
  {
    name: 'AppliTrack — the applicant corrects his answers and fills again', url: URL_, page: site,
    expect: { AddrCity: 'Round Rock', PhoneDay: '', AddrState: 'Oklahoma', AppFirst: 'Jordan' },
    async change(page) { await retype(page, '#AddrCity', 'Round Rock'); await retype(page, '#PhoneDay', ''); await page.focus('#AddrState'); await page.keyboard.type('Okl'); await page.keyboard.press('Tab'); },
    human(page) { return person(page, this.change); },
    async steps(tab, { check }) {
      await this.change(tab.page); await tab.settle(); await tab.fill(); await check({ expect: this.expect }, 'filled again');
      await act(tab, () => next(tab.page));
    },
  },
];
