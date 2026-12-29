/** HiBob: contact details, skills as tags, and jobs / schools / languages that each open a small form of their own. */
import { pickResume } from '../bamboohr/_person.mjs';
import { hibob } from './_form.mjs';

const url = 'https://acme-analytics.careers.hibob.com/jobs/7c1e3d52-90ab-4f6e-8b1d-2f4a6c8e0b13/apply';
const me = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /555.?0143$/, resume: 'Jordan_Testwell_Resume.pdf' };
const page = hibob({ title: 'Senior Data Analyst' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (p) => `[id="${p}"]`;

async function type(p, path, text) { await p.waitForSelector(at(path)); await p.click(at(path)); await p.keyboard.type(text); }
async function entry(p, kind, values) {
  await p.click(`[data-testid="efc-${kind}"] .addButton`);
  for (const [path, v] of Object.entries(values)) {
    if (v === true) await p.click(`label[for="${path}"]`);
    else if (await p.$eval(at(path), (e) => e.getAttribute('role') === 'button')) { await p.click(at(path)); await p.waitForSelector('.b-select-list input'); await p.keyboard.type(v); await wait(80); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); } else await type(p, path, v);
  }
  await p.click(`[data-testid="efc-${kind}"] .save-btn`);
}

/** Everything a person fills in here. */
async function person(p) {
  await p.waitForSelector(at('/candidate/firstName'));
  await type(p, '/candidate/firstName', 'Jordan'); await type(p, '/candidate/lastName', 'Testwell');
  await type(p, '/candidate/email', 'jordan.testwell@example.com'); await type(p, '/candidate/phone', '5125550143');
  for (const s of ['SQL', 'Python', 'Tableau', 'dbt']) { await type(p, '/candidate/skills', s); await p.keyboard.press('Enter'); }
  await entry(p, 'languages', { '/candidateLanguage/language': 'English', '/candidateLanguage/proficiency': 'Native' });
  await entry(p, 'education', { '/candidateEducation/school': 'University of Texas at Austin', '/candidateEducation/fieldOfStudy': 'Statistics', '/candidateEducation/degree': 'Master of Science', '/candidateEducation/startDate': '08/01/2016', '/candidateEducation/endDate': '05/01/2018' });
  await entry(p, 'education', { '/candidateEducation/school': 'Texas State University', '/candidateEducation/fieldOfStudy': 'Mathematics', '/candidateEducation/degree': 'Bachelor of Science', '/candidateEducation/startDate': '08/01/2012', '/candidateEducation/endDate': '05/01/2016' });
  await entry(p, 'experience', { '/candidateExperience/title': 'Senior Data Analyst', '/candidateExperience/company': 'Northwind Analytics', '/candidateExperience/startDate': '03/01/2021', '/candidateExperience/isCurrent': true });
  await entry(p, 'experience', { '/candidateExperience/title': 'Data Analyst', '/candidateExperience/company': 'Contoso Retail', '/candidateExperience/startDate': '06/01/2018', '/candidateExperience/endDate': '02/01/2021' });
  await p.click('careers-ui-upload-document-control button');
  await pickResume(p, '.uppy-Dashboard-input');
  await p.waitForSelector('#done', { visible: true }); await p.click('#done');
}
/** The newest one must be there and right; the older one is welcome. */
const holds = (first, rest) => (v) => v?.length > 0 && v.some((x) => first.test(x)) && v.every((x) => first.test(x) || rest.test(x));

export default [{
  name: 'HiBob — skills as tags, jobs and schools behind "Add" buttons, resume through an upload window',
  url, page,
  expect: {
    ...me, skills: (v) => ['SQL', 'Python', 'Tableau', 'dbt'].every((s) => v.includes(s)),
    education: holds(/^University of Texas at Austin; Statistics; Master of Science; 2016-08-\d\d; 2018-05-\d\d$/, /^Texas State University; Mathematics; Bachelor of Science; 2012-08-\d\d; 2016-05-\d\d$/),
    experience: holds(/^Senior Data Analyst; Northwind Analytics; [^;]*; [^;]*; 2021-03-\d\d; ; true$/, /^Data Analyst; Contoso Retail; [^;]*; [^;]*; 2018-06-\d\d; 2021-02-\d\d; (?:false)?$/),
    // The languages are in the profile, too. Left to the applicant is fine, a wrong one isn't.
    languages: (v) => v.every((x) => /^(?:English; Native|Spanish; (?:Intermediate|Upper Intermediate|Advanced).*)$/.test(x)), open: 0,
  },
  blank: ['volunteer', 'consent'],
  async steps(tab, { problems }) {
    const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
    if (info.company !== 'Acme Analytics' || info.title !== 'Senior Data Analyst' || info.ats !== 'HiBob') problems.push(`the page is read as ${JSON.stringify(info)}`);
  },
  human: person,
}, {
  name: 'HiBob — the applicant opens a job, changes what was filled, and nothing is brought back',
  url, page: hibob({ title: 'Senior Data Analyst', pro: ['experience', 'resume'] }),
  expect: { ...me, firstName: 'Jo', phone: '', // The older job of the profile may follow once the first one is saved.
    experience: (v) => v.length > 0 && /^Lead Data Analyst; Northwind Analytics; ; [^;]*; 2021-03-\d\d; ; true$/.test(v[0]) && v.slice(1).every((x) => /^Data Analyst; Contoso Retail; /.test(x)) },
  /** The applicant opens the first job before Autofill is pressed, so nobody has to open one for them. */
  async before(tab) { await tab.page.waitForSelector(at('/candidate/firstName')); await tab.page.click('[data-testid="efc-experience"] .addButton'); await tab.page.waitForSelector(at('/candidateExperience/title')); },
  async steps(tab, { check }) {
    const p = tab.page, over = async (path, text) => { await p.click(at(path), { count: 3 }); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
    await check({ expect: { firstName: 'Jordan', phone: /555.?0143$/ } }, 'filled');
    await over('/candidate/firstName', 'Jo'); await over('/candidate/phone', '');
    await over('/candidateExperience/title', 'Lead Data Analyst');
    await wait(1500); await tab.fill();
    await p.click('[data-testid="efc-experience"] .save-btn'); await tab.settle({ quiet: 1500 });
    // A form that is still open after that is closed again: only what the site keeps counts here.
    if (await p.$('.cancel-btn')) await p.click('.cancel-btn');
  },
  async human(p) {
    await p.waitForSelector(at('/candidate/firstName'));
    await type(p, '/candidate/firstName', 'Jo'); await type(p, '/candidate/lastName', 'Testwell'); await type(p, '/candidate/email', 'jordan.testwell@example.com');
    await entry(p, 'experience', { '/candidateExperience/title': 'Lead Data Analyst', '/candidateExperience/company': 'Northwind Analytics', '/candidateExperience/startDate': '03/01/2021', '/candidateExperience/isCurrent': true });
    await p.click('careers-ui-upload-document-control button'); await pickResume(p, '.uppy-Dashboard-input');
    await p.waitForSelector('#done', { visible: true }); await p.click('#done');
  },
}];
