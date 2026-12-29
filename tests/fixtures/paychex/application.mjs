import { htmlPage } from '../../harness/pages.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Paychex recruiting (AppOne): classic ASP pages on `recruiting.myapps.paychex.com/appone/` (older addresses: `www.appone.com/`).
 *
 * A RECONSTRUCTION: both hosts did not answer, the newer portal (jobs.appone.com) refused the visit, and nobody has published the markup.
 * Known (search results and the public index of the web archive, 2026-12-29): the hosts, the steps `MainInfoReq.asp?R_ID=<job>` (the job) →
 * `BioInfo.asp?JobCode=…&A_ID=…&S=2&…&R_ID=<job>` → `AdditionalInfo.asp?…&ResumeID=…&R_ID=<job>` with these parameters, each one a new page,
 * and the page title "Job Information: <job> Job". Made up, in the manner of such pages: everything inside the forms — tables with the words in the
 * cell on the left, short names, <font> stars, jobs and references as tables that only name their columns once, "Desired pay" with "per" before the
 * list, a box for the resume as text beside the upload, a typed signature.
 */
const Q = 'JobCode=1000001&L_ID=300000001&As_ID=0&A_ID=100000001&S=2&SourceID=&S_ID=2000001&Msg=&Lo_ID=600001&PID=300001&B_ID=91&Ad=&JID=100001&R_ID=7000001';
const url = `https://recruiting.myapps.paychex.com/appone/BioInfo.asp?${Q}&ResumeID=`;
const COMPANY = 'Halden Grid', JOB = 'Data Analyst';
const STATES = ['Arizona', 'California', 'Nevada', 'New York', 'Oklahoma', 'Texas', 'Utah'];
const YES_NO = ['Yes', 'No'];

const star = '<font color="red">*</font>';
const row = (words, control, must) => `<tr><td align="right" valign="top" width="35%"><font face="Arial" size="2">${words}:${must ? star : ''}</font></td><td><font face="Arial" size="2">${control}</font></td></tr>`;
const text = (name, size = 25, more = '') => `<input type="text" name="${name}" size="${size}"${more}>`;
const list = (name, options, first = '-- Select --') => `<select name="${name}"><option value="">${first}</option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select>`;
const radios = (name, options) => options.map((o, i) => `<input type="radio" name="${name}" value="${i + 1}">${o}&nbsp;&nbsp;`).join('');
const bar = (words) => `<tr><td colspan="2" bgcolor="#273A5B"><font face="Arial" size="2" color="#FFFFFF"><b>${words}</b></font></td></tr>`;
const grid = (name, columns, rows) => `<tr><td colspan="2"><table border="1" cellpadding="2" cellspacing="0" width="100%"><tr bgcolor="#DDDDDD">${columns.map(([, words]) => `<td><font face="Arial" size="1"><b>${words}</b></font></td>`).join('')}</tr>${Array.from({ length: rows }, (_, i) => `<tr>${columns.map(([key, , size]) => `<td>${text(`${name}${key}${i + 1}`, size)}</td>`).join('')}</tr>`).join('')}</table></td></tr>`;
const screen = (step, body, next, script = '') => htmlPage(`<center><table width="760" border="0"><tr><td><font face="Arial" size="4"><b>${COMPANY}</b></font></td><td align="right"><font face="Arial" size="1">Step ${step} of 3</font></td></tr><tr><td colspan="2"><font face="Arial" size="3"><b>${JOB}</b></font><br><font face="Arial" size="1">Austin, TX</font></td></tr></table>
<form name="frmApp" method="post" enctype="multipart/form-data" action="${next}"><input type="hidden" name="R_ID" value="7000001"><input type="hidden" name="A_ID" value="100000001"><table width="760" border="0" cellpadding="3">${body}
<tr><td colspan="2" align="center"><input type="button" name="btnBack" value="&lt;&lt; Back"> <input type="submit" name="btnNext" value="Continue &gt;&gt;"></td></tr></table></form><font face="Arial" size="1">Powered by Paychex</font></center>
<script>
document.forms.frmApp.addEventListener('submit', (e) => { // the old check before sending: one message at a time
  const missing = [...document.querySelectorAll('font[color=red]')].map((s) => s.closest('tr').querySelector('input:not([type=button]), select, textarea')).find((n) => n && (n.type === 'radio' ? !document.querySelector('input[name="' + n.name + '"]:checked') : !n.value));
  if (missing) { window.__said = missing.name; missing.focus(); return; }
  sessionStorage.setItem('answers', JSON.stringify(window.__answers())); location.href = '${next}';
});
window.__answers = () => {
  const out = JSON.parse(sessionStorage.getItem('answers') || '{}');
  for (const n of document.forms.frmApp.elements) {
    if (!n.name || /hidden|button|submit/.test(n.type)) continue;
    if (n.type === 'radio') { out[n.name] ??= ''; if (n.checked) out[n.name] = n.nextSibling.textContent.replace(/\\u00a0/g, ' ').trim(); }
    else out[n.name] = n.type === 'file' ? n.files[0]?.name ?? '' : n.localName === 'select' ? (n.value ? n.selectedOptions[0].textContent : '') : n.value;
  }
  out.step = '${step}'; return out;
};
${script}
</script>`, { title: `Job Information: ${JOB} Job` });

const JOBS = [['Emp', 'Employer', 18], ['Pos', 'Position Held', 16], ['From', 'From (mm/yyyy)', 8], ['To', 'To (mm/yyyy)', 8], ['Why', 'Reason for Leaving', 14]];
const REFS = [['Name', 'Name', 18], ['Rel', 'Relationship', 14], ['Ph', 'Phone', 12], ['Yrs', 'Years Known', 5]];
const first = `${bar('Biographical Information')}${row('First Name', text('FName'), 1)}${row('Middle Initial', text('MI', 2, ' maxlength="1"'))}${row('Last Name', text('LName'), 1)}${row('Street Address', text('Addr1', 35), 1)}${row('Apt/Suite', text('Addr2', 10))}${row('City', text('City'), 1)}${row('State', list('St', STATES), 1)}${row('Zip Code', text('Zip', 10), 1)}${row('Home Phone', text('HPhone', 14), 1)}${row('E-mail Address', text('EMail', 35), 1)}${row('Confirm E-mail Address', text('EMail2', 35), 1)}
${bar('Position')}${row('Desired Pay', `$ ${text('DPay', 8)} per ${list('DPayPer', ['Hour', 'Week', 'Year'], '--')}`, 1)}${row('Date Available', text('AvDate', 12, ' placeholder="mm/dd/yyyy"'), 1)}${row('How did you hear about this position?', list('Src', ['Company Web Site', 'Employee Referral', 'Indeed', 'LinkedIn', 'Newspaper', 'Other']), 1)}${row('Total years of work experience', text('YrsExp', 4))}
${bar('Resume')}${row('Attach your resume', '<input type="file" name="ResFile" size="30">')}${row('Or paste the text of your resume here', '<textarea name="ResText" cols="50" rows="6"></textarea>')}`;
const second = `${bar('Employment History')}${grid('J', JOBS, 3)}${bar('References')}${grid('Ref', REFS, 3)}
${bar('Questions')}${row('Are you at least 18 years of age?', radios('Q1', YES_NO), 1)}${row('Are you legally authorized to work in the United States?', radios('Q2', YES_NO), 1)}${row('Have you ever been convicted of a crime?', radios('Q3', YES_NO))}${row('Will you now or in the future require sponsorship to work in the United States?', radios('Q4', YES_NO), 1)}
${bar('Voluntary Information')}${row('Gender', radios('Sex', ['Male', 'Female', 'Decline to answer']))}${row('Race', list('Race', ['White', 'Black or African American', 'Hispanic or Latino', 'Asian', 'Two or more races', 'Decline to answer']))}
${bar('Signature')}<tr><td colspan="2"><font face="Arial" size="2">I certify that the information in this application is true and complete.</font></td></tr>${row('Type your full name', text('Sig', 30), 1)}${row("Today's Date", text('SigDate', 12))}`;
const FIRST = screen(2, first, `/appone/AdditionalInfo.asp?${Q}&ResumeID=86247950`), SECOND = screen(3, second, '/appone/Thanks.asp');
const routes = { '/appone/AdditionalInfo.asp': SECOND };

const either = (...values) => Object.assign((v) => values.includes(v ?? ''), { toString: () => values.map((x) => `"${x}"`).join(' or ') });
const page1 = { FName: 'Jordan', LName: 'Testwell', MI: either('L', ''), Addr1: /^1200 Barton Springs Rd(?:,? (?:Apt|Unit|#) ?4B)?$/i, City: 'Austin', St: 'Texas', Zip: '78704', HPhone: /512\D*555\D*0143$/, EMail: 'jordan.testwell@example.com', EMail2: 'jordan.testwell@example.com', DPay: /^110[,.]?000$/, DPayPer: 'Year', AvDate: '03/15/2027', Src: 'LinkedIn', YrsExp: /^(?:8|9|8\.5)$/, ResFile: 'Jordan_Testwell_Resume.pdf' };
const jobs = { JEmp1: 'Northwind Analytics', JPos1: 'Senior Data Analyst', JFrom1: '03/2021', JTo1: /^(?:Present|Current)?$/i, JEmp2: 'Contoso Retail', JPos2: 'Data Analyst', JFrom2: '06/2018', JTo2: '02/2021' };
const page2 = { ...jobs, Q1: 'Yes', Q2: 'Yes', Q4: 'No', Sex: 'Female', Race: 'Asian' };
const mine = ['JWhy1', 'JWhy2', 'JEmp3', 'JPos3', 'JFrom3', 'JTo3', 'JWhy3', 'Q3', 'Sig', ...[1, 2, 3].flatMap((i) => ['Name', 'Rel', 'Ph', 'Yrs'].map((k) => `Ref${k}${i}`))];

const at = (name) => `[name="${name}"]`;
const type = async (page, name, words) => { await page.click(at(name), { count: 3 }); if (words) await page.keyboard.type(words); else await page.keyboard.press('Backspace'); await page.keyboard.press('Tab'); };
const choose = async (page, name, words) => { await page.focus(at(name)); await page.keyboard.type(words); await page.keyboard.press('Tab'); };
const next = (page) => Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click(at('btnNext'))]);
async function firstByHand(page) {
  for (const [k, v] of [['FName', 'Jordan'], ['LName', 'Testwell'], ['Addr1', '1200 Barton Springs Rd'], ['Addr2', 'Apt 4B'], ['City', 'Austin'], ['Zip', '78704'], ['HPhone', '512-555-0143'], ['EMail', 'jordan.testwell@example.com'], ['EMail2', 'jordan.testwell@example.com'], ['DPay', '110000'], ['AvDate', '03/15/2027'], ['YrsExp', '8']]) await type(page, k, v);
  await choose(page, 'St', 'Texas'); await choose(page, 'DPayPer', 'Year'); await choose(page, 'Src', 'LinkedIn'); await pickResume(page, at('ResFile'));
}

export default [
  {
    name: 'Paychex (AppOne), rebuilt — two pages of a classic table form', url, page: FIRST, routes,
    steps: async (tab, { check, problems }) => {
      const [info] = await tab.engine(() => { globalThis.HasanifyPage.forget(); return globalThis.HasanifyPage.info(); });
      if (info.title !== JOB) problems.push(`job title: expected "${JOB}" (page title "Job Information: ${JOB} Job"), got "${info.title}"`);
      if (![COMPANY, ''].includes(info.company)) problems.push(`company: expected "${COMPANY}" or nothing, got "${info.company}"`);
      await check({ expect: page1, blank: ['ResText'] }, 'first page');
      for (const [k, v] of [['DPay', '110000'], ['AvDate', '03/15/2027']]) if (!(await tab.page.$eval(at(k), (n) => n.value))) await type(tab.page, k, v);
      for (const [k, v] of [['DPayPer', 'Year'], ['Src', 'LinkedIn']]) if (!(await tab.page.$eval(at(k), (n) => n.value))) await choose(tab.page, k, v);
      await next(tab.page); await tab.waitForEngine(); await tab.waitForRun().catch(() => problems.push('nothing was filled on the second page by itself')); await tab.settle({ quiet: 2000 });
    },
    expect: { ...page2, step: '3' }, blank: mine,
    async human(page) {
      await firstByHand(page); await next(page);
      for (const [k, v] of [['JEmp1', 'Northwind Analytics'], ['JPos1', 'Senior Data Analyst'], ['JFrom1', '03/2021'], ['JTo1', 'Present'], ['JEmp2', 'Contoso Retail'], ['JPos2', 'Data Analyst'], ['JFrom2', '06/2018'], ['JTo2', '02/2021']]) await type(page, k, v);
      for (const [k, v] of [['Q1', 1], ['Q2', 1], ['Q4', 2], ['Sex', 2]]) await page.click(`${at(k)}[value="${v}"]`); await choose(page, 'Race', 'Asian');
    },
  },
  {
    name: 'Paychex (AppOne), rebuilt — answers changed by the applicant stay', url, page: FIRST, routes,
    steps: async (tab, { check }) => {
      await changes(tab.page); await tab.settle({ quiet: 5000 }); await check(changed, 'changed by hand');
      await tab.fill(); await tab.settle({ quiet: 3000 });
    },
    get expect() { return changed.expect; }, get blank() { return changed.blank; },
    async human(page) { await firstByHand(page); await changes(page); },
  },
];
async function changes(page) { await type(page, 'City', 'Round Rock'); await type(page, 'Zip', ''); await type(page, 'DPay', '45'); await choose(page, 'DPayPer', 'Hour'); await choose(page, 'Src', 'Indeed'); }
const changed = { expect: { City: 'Round Rock', DPay: '45', DPayPer: 'Hour', Src: 'Indeed', FName: 'Jordan' }, blank: ['Zip', 'ResText'] };
