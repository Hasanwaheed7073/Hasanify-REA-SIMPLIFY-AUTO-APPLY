/**
 * Which job is this, and at which company? Read from the address, the title and
 * the headings of a page, the way the boards really write them. The company ends
 * up in saved answers ("I have followed {company} for years"), in the list of
 * applications and in the wrong-company warning, so "Embed" or "LinkedIn" would hurt.
 *
 *   node --test specs/page.test.mjs
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from '../harness/browser.mjs';

const ld = (o) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'JobPosting', ...o })}</script>`;
const doc = (title, body = '', head = '') => `<!doctype html><html><head><title>${title}</title>${head}</head><body>${body}</body></html>`;
const JOB = 'Senior Data Analyst';

/** [what, address, html, { company, title, ats, country, place, remote, seniority, site, employer, shared: jobs of many employers at one address }] */
const PAGES = [
  ['Greenhouse board', 'https://job-boards.greenhouse.io/acme/jobs/4010001001', doc(`Job Application for ${JOB} at Acme`, `<h1>${JOB}</h1><div class="job__location"><div>Austin, TX</div></div>`), { company: 'Acme', title: JOB, ats: 'Greenhouse', place: 'Austin, TX', country: 'US', site: 'greenhouse.io', seniority: 'senior', employer: 'Acme', shared: true }],
  ['Greenhouse token run together', 'https://job-boards.greenhouse.io/northpeaklabs/jobs/5550106002', doc(`Job Application for ${JOB} at Northpeak Labs`, `<h1>${JOB}</h1>`), { company: 'Northpeak Labs', title: JOB }],
  ['Greenhouse embed', 'https://job-boards.greenhouse.io/embed/job_app?for=northpeak&token=5550106001', doc(`Job Application for ${JOB} at Northpeak`, '<h2>Apply for this job</h2>'), { company: 'Northpeak', title: JOB }],
  ['Greenhouse embed without a title', 'https://boards.greenhouse.io/embed/job_app?for=northpeak&token=1', doc('', '<h2>Apply for this job</h2>'), { company: 'Northpeak', title: '' }],
  ['title with "at" inside the job', 'https://job-boards.greenhouse.io/acme/jobs/1', doc('Job Application for Analyst, Data at Scale at Acme', '<h1>Analyst, Data at Scale</h1>'), { company: 'Acme', title: 'Analyst, Data at Scale' }],
  ['Lever', 'https://jobs.lever.co/acme-outdoor/0a1b2c3d-0000-4000-8000-000000000000/apply', doc(`Acme Outdoor - ${JOB}`, `<div class="posting-headline"><h2>${JOB}</h2><div class="posting-categories"><div class="location">Austin, TX</div> <div class="workplaceTypes">Hybrid</div></div></div>`), { company: 'Acme Outdoor', title: JOB, ats: 'Lever', place: 'Austin, TX', remote: 'hybrid' }],
  ['Ashby', 'https://jobs.ashbyhq.com/Acme%20Outdoor/0c2e4a6b-8d1f-4b3d-9f5a-7c9e1a3b5d7f/application', doc(`${JOB} @ Acme Outdoor`, `<h1>${JOB}</h1>`, '<meta property="og:site_name" content="Acme Outdoor">'), { company: 'Acme Outdoor', title: JOB, ats: 'Ashby' }],
  ['Workable', 'https://apply.workable.com/acme-outdoor/j/A1B2C3D4E5/apply/', doc(`${JOB} - Acme Outdoor`, `<h1 data-ui="job-title">${JOB}</h1><span data-ui="job-location">Austin, Texas, United States</span>`), { company: 'Acme Outdoor', title: JOB, ats: 'Workable', country: 'US' }],
  ['SmartRecruiters one-click', 'https://jobs.smartrecruiters.com/oneclick-ui/company/AcmeOutdoor1/publication/3c3b2a10-0000-4000-8000-000000000001?dcr_ci=AcmeOutdoor1', doc(`Easy apply - ${JOB} - Acme Outdoor`, '<h1>Easy apply</h1>'), { company: 'Acme Outdoor', title: JOB, ats: 'SmartRecruiters' }],
  ['Workday: the h1 is the career site', 'https://acme.wd5.myworkdayjobs.com/en-US/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042/apply/applyManually', doc('Acme Careers', `<h1>Acme Careers</h1><h2>${JOB}</h2><h3>My Information</h3>`), { company: 'Acme', title: JOB, ats: 'Workday', place: 'Austin TX', country: 'US' }],
  ['Workday: shared host', 'https://wd5.myworkdaysite.com/en-US/recruiting/acme/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042/apply', doc('Careers', `<h1>Careers</h1><h2>${JOB}</h2>`), { company: 'Acme', title: JOB, ats: 'Workday' }],
  ['Workday: nothing but the address', 'https://acme.wd1.myworkdayjobs.com/Careers/job/Remote/Senior-Data-Analyst_R-1/apply/useMyLastApplication', doc('', '<h2>My Experience</h2>'), { company: 'Acme', title: JOB }],
  ['JOIN: company before the job', 'https://join.com/companies/acmeoutdoor/16967914/apply/cv', doc(`Acme Outdoor: ${JOB}`, '<h2>Your CV</h2>', `<meta property="og:title" content="Acme Outdoor: ${JOB}">`), { company: 'Acme Outdoor', title: JOB, ats: 'JOIN' }],
  ['Personio', 'https://acme-outdoor.jobs.personio.de/job/2518400/apply?language=en', doc(`${JOB} (f/m/d) | Jobs at Acme Outdoor GmbH`, `<h1>${JOB} (f/m/d)</h1>`), { company: 'Acme Outdoor GmbH', title: `${JOB} (f/m/d)`, ats: 'Personio' }],
  ['Personio in German', 'https://acme-medien.jobs.personio.de/job/1766929/apply?language=de', doc('Datenanalyst (m/w/d) | Jobs bei Acme Medien GmbH', '<h1>Datenanalyst (m/w/d)</h1>'), { company: 'Acme Medien GmbH', title: 'Datenanalyst (m/w/d)' }],
  ['Teamtailor', 'https://acme.teamtailor.com/jobs/8619108-senior-data-analyst/applications/new', doc(`${JOB} - Acme`, `<h1>${JOB}</h1>`, '<meta property="og:site_name" content="Acme">'), { company: 'Acme', title: JOB, ats: 'Teamtailor' }],
  ['Recruitee', 'https://acme-berlin.recruitee.com/o/data-analyst-mwd/c/new', doc('Data Analyst (m/w/d) - Acme Berlin', '<h1>Data Analyst (m/w/d)</h1>'), { company: 'Acme Berlin', title: 'Data Analyst (m/w/d)', ats: 'Recruitee' }],
  ['JazzHR', 'https://acme.applytojob.com/apply/a1B2c3D4e5/Senior-Data-Analyst', doc(`${JOB} - Acme Analytics - Career Page`, `<h1>${JOB}</h1>`), { company: 'Acme Analytics', title: JOB, ats: 'JazzHR' }],
  ['iCIMS', 'https://careers-acme.icims.com/jobs/1042/senior-data-analyst/candidate', doc(`${JOB} in Austin, Texas | Careers at Acme Outdoor`, '<h1>Candidate Profile</h1>'), { company: 'Acme Outdoor', title: JOB, ats: 'iCIMS' }],
  ['Taleo Business Edition', 'https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACMEMED&cws=39&rid=1234', doc(`Career Opportunities: ${JOB}`, '<h1>Your Information</h1>'), { company: 'Acmemed', title: JOB, ats: 'Taleo' }],
  ['SuccessFactors', 'https://career2.successfactors.eu/careers?company=acmegroup&career_ns=job_application&career_job_req_id=54021', doc(`Career Opportunities: ${JOB} (54021)`), { company: 'Acmegroup', title: JOB, ats: 'SuccessFactors' }],
  ['Dayforce: the board names itself', 'https://jobs.dayforcehcm.com/en-US/acme/CANDIDATEPORTAL/jobs/1042/apply', doc(`${JOB} | Dayforce Jobs`, `<h1>${JOB}</h1>`), { company: 'Acme', title: JOB, ats: 'Dayforce' }],
  ['CATS', 'https://haldengrid.catsone.com/careers/4711/jobs/16600001-Data-Analyst/apply', doc('Application to Data Analyst job at Halden Grid', '<h1>Data Analyst</h1>'), { company: 'Halden Grid', title: 'Data Analyst', ats: 'CATS' }],
  ['Rippling', 'https://ats.rippling.com/acme/jobs/5a0f6c3e-7d21-4b98-9e54-1c2b3a4d5e6f/apply?step=application', doc(`${JOB} - Acme`, `<h2>${JOB}</h2>`), { company: 'Acme', title: JOB, ats: 'Rippling' }],
  ['Comeet', 'https://www.comeet.com/jobs/acme/A1.00B/senior-data-analyst/C2.33D', doc(`${JOB} at Acme`, `<h1>${JOB}</h1>`), { company: 'Acme', title: JOB, ats: 'Comeet' }],
  ['Oracle: only the site name', 'https://eabc.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/1042/apply/email', doc(JOB, `<h1>${JOB}</h1>`, '<meta property="og:site_name" content="Acme Outdoor Careers">'), { company: 'Acme Outdoor', title: JOB, ats: 'Oracle' }],
  ['Paylocity', 'https://recruiting.paylocity.com/Recruiting/Jobs/Apply/3042001', doc(`Acme Risk Managers - ${JOB} Application`, '<h1>Job Application</h1>'), { company: 'Acme Risk Managers', title: JOB, ats: 'Paylocity' }],
  ['LinkedIn job page', 'https://www.linkedin.com/jobs/view/4012345678/', doc(`(1) ${JOB} | Halden Grid | LinkedIn`, `<h1>${JOB}</h1><div class="job-details-jobs-unified-top-card__company-name">Halden Grid</div>`), { company: 'Halden Grid', title: JOB, ats: 'LinkedIn' }],
  ['LinkedIn window over a job search', 'https://www.linkedin.com/jobs/search/?currentJobId=4012345678', doc('(3) data analyst Jobs | LinkedIn', `<h1>${JOB}</h1><div role="dialog"><h2>Apply to Halden Grid</h2></div>`), { company: 'Halden Grid', title: JOB }],
  ['LinkedIn without any hint', 'https://www.linkedin.com/feed/', doc('Feed | LinkedIn'), { company: '', title: '' }],
  ['a page of the company, with structured data', 'https://careers.acme.com/jobs/1042/apply', doc(`${JOB} | Acme Outdoor Careers`, `<h1>Apply now</h1>${ld({ title: JOB, hiringOrganization: { '@type': 'Organization', name: 'Acme Outdoor, Inc.' }, jobLocation: { '@type': 'Place', address: { addressLocality: 'Toronto', addressRegion: 'ON', addressCountry: 'CA' } } })}`), { company: 'Acme Outdoor, Inc.', title: JOB, ats: '', place: 'Toronto, ON, CA', country: 'CA', site: 'acme.com' }],
  ['a page of the company without anything', 'https://www.acmeoutdoor.com/careers/apply', doc('Apply', '<h1>Application form</h1>'), { company: 'Acmeoutdoor', title: '', employer: 'Acmeoutdoor', shared: false }],
  ['remote job in structured data', 'https://careers.acme.com/jobs/7', doc('Analyst', `${ld({ title: 'Analyst', jobLocationType: 'TELECOMMUTE', hiringOrganization: 'Acme', applicantLocationRequirements: { '@type': 'Country', name: 'USA' } })}`), { company: 'Acme', title: 'Analyst', remote: 'remote', country: 'US' }],
  ['Google Forms is nobody\'s employer', 'https://docs.google.com/forms/d/e/1FAIpQLSd/viewform', doc('Barista application', '<div role="heading">Barista application</div>'), { company: '', title: 'Barista' }],
  ['a form that names the employer in its title', 'https://form.typeform.com/to/Gr0upEx1', doc('Data Analyst at Quill &amp; Ember'), { company: 'Quill & Ember', title: 'Data Analyst' }],
  ['Typeform with the company in the host', 'https://harborline.typeform.com/to/Xy7ExAmp', doc('Application'), { company: 'Harborline' }],
  ['Indeed', 'https://smartapply.indeed.com/beta/indeedapply/form/contact-info', doc('Contact info', '<h1>Add your contact information</h1>'), { company: '', title: '', employer: '', shared: true }],
  ['British second level domain', 'https://jobs.acme.co.uk/vacancy/12', doc('Data Analyst', '<h1>Data Analyst</h1>'), { company: 'Acme', title: 'Data Analyst', site: 'acme.co.uk' }],
  ['Brazilian second level domain', 'https://vagas.acme.com.br/vaga/12', doc('Data Analyst', '<h1>Data Analyst</h1>'), { company: 'Acme', site: 'acme.com.br' }],
  ['Austrian second level domain', 'https://jobs.acme.co.at/job/12', doc('Data Analyst', '<h1>Data Analyst</h1>'), { company: 'Acme', site: 'acme.co.at' }],
  ['an employer with a short name', 'https://bewerbung.kqx.de/stelle/12', doc('Datenanalyst', '<h1>Datenanalyst</h1>'), { company: 'Kqx', title: 'Datenanalyst', site: 'kqx.de', employer: 'Kqx', shared: false }],
  ['a board nobody lists, the company in front', 'https://acme.example-ats.com/jobs/1', doc('Internship: Data at Acme', '<h1>Internship: Data</h1>'), { company: 'Acme', title: 'Internship: Data', seniority: 'intern' }],
  ['Teamtailor on the address of the employer', 'https://careers.acme-outdoor.com/jobs/8841190-senior-data-analyst/applications/new', doc(`${JOB} - Acme Outdoor`, `<h1>${JOB}</h1>`, '<script src="https://assets-aws.teamtailor-cdn.com/assets/careersite-4467b6e3.js"></script>'), { company: 'Acme Outdoor', title: JOB, shared: false, ats: 'Teamtailor', site: 'acme-outdoor.com' }],
  ['Avature on the address of the employer', 'https://careers.acme.com/careers/ApplicationMethods?jobId=1042', doc(`Apply - ${JOB} - Acme`, `<h2>${JOB}</h2>`, '<meta name="avature.portal.id" content="35">'), { company: 'Acme', title: JOB, ats: 'Avature' }],
  ['a company page that shows a list of jobs from a board', 'https://www.acme.com/about', doc('About us | Acme', '<h1>About us</h1>', '<script src="https://boards.greenhouse.io/embed/job_board/js?for=acme"></script>'), { company: 'Acme', ats: '' }],
  ['the address goes on behind #', 'https://careers.acme.com/portal/?lang=en#/jobs/1042', doc(JOB, `<h1>${JOB}</h1>`), { title: JOB, url: 'https://careers.acme.com/portal/?lang=en#/jobs/1042' }],
  ['the older way to write that', 'https://careers.acme.com/#!/jobs/1042', doc(JOB, `<h1>${JOB}</h1>`), { url: 'https://careers.acme.com/#!/jobs/1042' }],
  ['behind # is only a place on the page', 'https://careers.acme.com/jobs/7#apply', doc(JOB, `<h1>${JOB}</h1>`), { url: 'https://careers.acme.com/jobs/7' }],
  ['broken structured data', 'https://careers.acme.com/jobs/2', doc('Data Analyst', '<script type="application/ld+json">{ oops</script><h1>Data Analyst</h1>'), { company: 'Acme', title: 'Data Analyst' }],
  ...['boards.greenhouse.io.hiring-desk.example', 'my-workday-login.hiring-desk.example', 'notlever.co', 'greenhouse.io.example'].map((host) => [`an address that only looks like a job board: ${host}`, `https://${host}/apply`, doc('Apply', '<h1>Apply</h1>'), { ats: '' }]),
];

let chrome, seen;
before(async () => {
  chrome = await launch();
  const tab = await chrome.open({ url: 'https://careers.example.com/apply', html: '<!doctype html><title>Apply</title><body></body>' });
  const [{ realm }] = await tab.realms();
  seen = await realm.evaluate((rows) => rows.map(([url, html]) => {
    try {
      const page = new DOMParser().parseFromString(html, 'text/html');
      return { ...HasanifyPage.info(url, page), ...HasanifyPage.job(url, page) };
    } catch (err) { return { error: err.stack }; }
  }), PAGES.map(([, url, html]) => [url, html]));
});
after(() => chrome?.close());

for (const [i, [name, , , want]] of PAGES.entries()) {
  test(name, () => {
    assert.ok(!seen[i].error, seen[i].error);
    assert.deepEqual(Object.fromEntries(Object.keys(want).map((k) => [k, seen[i][k]])), want);
  });
}

/**
 * Whose page is this? What the applicant allowed on one page (fill the next step by itself) counts for all pages of the
 * same site, and for nobody else. On a platform that strangers share, every name in front is a site of its own; at a form
 * builder every form is, or the part of it that belongs to one customer.
 */
const SITES = [
  ['https://careers.acme.com/jobs/7', 'acme.com'], ['https://www.acme.com/', 'acme.com'], ['https://acme.com/apply', 'acme.com'], ['http://localhost:3000/apply', 'localhost'], ['http://192.168.1.10/apply', '192.168.1.10'],
  ['https://wd5.myworkdayjobs.com/acme/job/1', 'myworkdayjobs.com'], ['https://jobs.lever.co/acme/1/apply', 'lever.co'],
  // Endings of two parts, and two-letter names that are none
  ['https://careers.acme.co.uk/x', 'acme.co.uk'], ['https://jobs.acme.com.au/x', 'acme.com.au'], ['https://careers.acme.gov.uk/x', 'acme.gov.uk'], ['https://www.acme.org.nz/', 'acme.org.nz'], ['https://acme.gob.mx/', 'acme.gob.mx'], ['https://jobs.acme.co.jp/', 'acme.co.jp'],
  ['https://bewerbung.kqx.de/Vacancies/1', 'kqx.de'], ['https://jobs.sap.de/', 'sap.de'], ['https://careers.ab.se/', 'ab.se'], ['https://jobs.bmw.at/', 'bmw.at'], ['https://karriere.dhl.ch/', 'dhl.ch'], ['https://acme.co.uk/', 'acme.co.uk'], ['https://co.uk/', 'co.uk'],
  // Homes of strangers
  ['https://acme-hiring.netlify.app/', 'acme-hiring.netlify.app'], ['https://acme.github.io/jobs/1', 'acme.github.io'], ['https://acme.vercel.app/', 'acme.vercel.app'], ['https://acme.pages.dev/', 'acme.pages.dev'], ['https://preview.acme.pages.dev/', 'preview.acme.pages.dev'],
  ['https://acme.web.app/', 'acme.web.app'], ['https://acme.webflow.io/apply', 'acme.webflow.io'], ['https://acme.wixsite.com/careers/apply', 'acme.wixsite.com'], ['https://acme.squarespace.com/apply', 'acme.squarespace.com'], ['https://acme.wordpress.com/', 'acme.wordpress.com'],
  ['https://objectstorage.us-ashburn-1.oraclecloud.com/n/axmpl/b/public/o/story.html', 'objectstorage.us-ashburn-1.oraclecloud.com'],
  // Form builders: the customer's own address, else the form
  ['https://docs.google.com/forms/d/e/1FAIpQLSdACME/viewform?usp=sf_link', 'docs.google.com/1FAIpQLSdACME'], ['https://docs.google.com/forms/d/e/1FAIpQLSdACME/formResponse', 'docs.google.com/1FAIpQLSdACME'], ['https://docs.google.com/forms/u/0/d/e/1FAIpQLSdACME/viewform', 'docs.google.com/1FAIpQLSdACME'],
  ['https://forms.office.com/Pages/ResponsePage.aspx?id=DQSIkWdsW0yxEjajBLZtrQAA', 'forms.office.com/DQSIkWdsW0yxEjajBLZtrQAA'], ['https://forms.office.com/r/aB3dE5', 'forms.office.com/aB3dE5'], ['https://forms.cloud.microsoft/pages/responsepage.aspx?id=DQSIkWds&route=shorturl', 'forms.cloud.microsoft/DQSIkWds'],
  ['https://acme.typeform.com/to/Xy7ExAmp', 'acme.typeform.com'], ['https://form.typeform.com/to/Gr0upEx1', 'form.typeform.com/Gr0upEx1'], ['https://form.jotform.com/240000000000001', 'form.jotform.com/240000000000001'], ['https://acme.jotform.com/240000000000001', 'acme.jotform.com'],
  ['https://tally.so/r/w8Kq2M', 'tally.so/w8Kq2M'], ['https://forms.fillout.com/t/k7RwT2mVxDus', 'forms.fillout.com/k7RwT2mVxDus'], ['https://airtable.com/appExampleBrookline/pagExampleBrookline/form', 'airtable.com/appExampleBrookline'],
  ['https://www.surveymonkey.com/r/FERNHL7', 'www.surveymonkey.com/FERNHL7'], ['https://www.cognitoforms.com/BrambleHomeCare2/CaregiverApplication', 'www.cognitoforms.com/BrambleHomeCare2'], ['https://services.cognitoforms.com/f/Qx7TzLw0cEeRkN2aBfYh1g', 'services.cognitoforms.com/Qx7TzLw0cEeRkN2aBfYh1g'],
  ['https://thistlebakery.wufoo.com/forms/delivery-driver/', 'thistlebakery.wufoo.com'], ['https://share.hsforms.com/1aBcDeFgHiJkLmNoPqRsTuVwXyZ0', 'share.hsforms.com/1aBcDeFgHiJkLmNoPqRsTuVwXyZ0'], ['https://programcoordinatorapplication.paperform.co/', 'programcoordinatorapplication.paperform.co'],
  ['https://app.smartsheet.com/b/form/0a1b2c3d4e5f', 'app.smartsheet.com/0a1b2c3d4e5f'], ['https://lakeview.formstack.com/forms/teacher_aide_application', 'lakeview.formstack.com'], ['https://acme.notion.site/Apply-1a2b3c', 'acme.notion.site'],
  // Pages without an address of their own
  ['about:blank', ''], ['null', ''], ['', ''],
];
test('whose page is it? Strangers on the same platform are different sites', async () => {
  const tab = await chrome.open({ url: 'https://careers.example.com/site', html: '<!doctype html><title>Apply</title><body></body>' });
  const [{ realm }] = await tab.realms();
  const got = await realm.evaluate((list) => list.map((a) => { try { return HasanifyPage.siteOf(a); } catch (err) { return String(err); } }), SITES.map(([address]) => address));
  assert.deepEqual(SITES.map(([address], i) => [address, got[i]]), SITES);
});

/**
 * Which button sends the application? Only that one is checked and counted. "Apply filters",
 * "Send code" and "Save and continue" are on the same pages.
 */
const SENDS = [
  'Submit', 'SUBMIT', 'Submit application', 'Submit Application ›', 'Submit my application', 'Send', 'Send application', 'Send my CV', 'Apply', 'Apply now', 'Apply Now »', 'Apply for this job', 'Apply to this position',
  'Complete application', 'Finish', 'Finish application', 'Senden', 'Absenden', 'Bewerbung absenden', 'Bewerbung abschicken', 'Bewerbung einreichen', 'Jetzt bewerben', 'Bewerben', 'Envoyer', 'Envoyer ma candidature', 'Postuler',
  'Soumettre ma candidature', 'Enviar', 'Enviar solicitud', 'Enviar candidatura', 'Postularme', 'Candidatar-se', 'Invia', 'Invia candidatura', 'Candidati', 'Solliciteren', 'Solliciteer nu', 'Versturen', 'Verstuur sollicitatie', 'Verzenden',
  'Skicka ansökan', 'Send ansøgning', 'Send søknad', 'Lähetä hakemus', 'Wyślij', 'Wyślij aplikację', 'Odeslat', '提交', '提交申请', '応募する', '送信', '제출', '지원하기',
  'Bewerbung abschließen', 'Confirmer ma candidature', 'Déposer ma candidature', 'Finaliser ma candidature', 'Finalizar candidatura', 'Completar solicitud', 'Sollicitatie versturen', 'Fullfør søknad', 'Slutför ansökan', 'Valider ma candidature', 'Je valide ma candidature',
];
const DOES_NOT = [
  '', 'Next', 'Continue', 'Save', 'Save and continue', 'Submit and continue', 'Submit & Next', 'Review and submit', 'Back', 'Send code', 'Send verification code', 'Code senden', 'Nachricht senden', 'Envoyer un message', 'Enviar código', 'Send message',
  'Send feedback', 'Send me job alerts', 'Send me a copy', 'Send link', 'Apply filters', 'Apply filter', 'Easy Apply', 'Apply with LinkedIn', 'Apply now with Indeed', 'Mit LinkedIn bewerben', 'Postuler avec LinkedIn', 'Search', 'Upload resume', 'Submit resume', 'Add another',
  'Sign in to apply', 'How to apply', 'Weiter', 'Suivant', 'Siguiente', 'Done', 'Save draft', 'Cancel application', 'Withdraw application', 'Submitted applications', 'Applied', 'Send invitation', 'Apply later',
  // a reminder of the job for oneself, or for somebody else
  'Envoyer par email', 'Envoyer par e-mail', 'Per E-Mail senden', 'Send by email', 'Enviar por correo electrónico', 'Enviar por e-mail', 'Invia per email', 'Send to a friend', 'Envoyer à un ami', 'An Freunde senden',
];
test('the button that sends the application, by its words', async () => {
  const tab = await chrome.open({ url: 'https://careers.example.com/send', html: '<!doctype html><title>Apply</title><body></body>' });
  const [{ realm }] = await tab.realms();
  const said = await realm.evaluate((texts) => texts.filter((t) => HasanifyPage.saysSubmit(t)), [...SENDS, ...DOES_NOT]);
  assert.deepEqual({ missed: SENDS.filter((t) => !said.includes(t)), wrong: DOES_NOT.filter((t) => said.includes(t)) }, { missed: [], wrong: [] });
  // The page of a job has a button as well: there everything begins.
  const begins = ['Apply', 'Apply now', 'Apply Now »', 'Apply for this job', 'Apply to this position', 'Jetzt bewerben', 'Bewerben', 'Postuler', 'Postularme', 'Candidatar-se', 'Candidati', 'Solliciteren', 'Solliciteer nu', '応募する', '지원하기'];
  assert.deepEqual(await realm.evaluate((texts) => texts.filter((t) => HasanifyPage.saysApply(t)), SENDS), begins);
});

// After the last click: does the page say that the application arrived, or that something is wrong with it?
const THANKS = [
  'Thank you for applying!', 'Thanks for applying to Acme', 'Your application has been submitted.', 'Application submitted', 'Application received', 'We have received your application',
  "We've received your application and will be in touch", 'Your application was successfully submitted.', 'You have successfully applied', 'You applied to this job', 'Application complete', 'Submission received',
  'Thank you! Your submission has been received!', 'Your application was sent to Acme Outdoor', 'Thank you for submitting your application', 'Thank you for your application', "Congratulations! You've applied",
  'Your application for this job was submitted successfully.', 'Your application for the position has been received', 'Your response has been recorded.', 'Success! Your application is on its way', 'You have already applied for this job',
  'Vielen Dank für deine Bewerbung', 'Ihre Bewerbung wurde erfolgreich übermittelt', 'Deine Bewerbung ist eingegangen', 'Merci pour votre candidature', 'Votre candidature a bien été envoyée', 'Gracias por tu solicitud',
  'Tu candidatura ha sido enviada', 'Obrigado pela sua candidatura', 'A sua candidatura foi enviada', 'Grazie per la tua candidatura', 'La tua candidatura è stata inviata', 'Bedankt voor je sollicitatie', 'Je sollicitatie is verzonden',
  'Tack för din ansökan', 'Tak for din ansøgning', 'Takk for din søknad', 'Kiitos hakemuksestasi', 'Dziękujemy za aplikację', '応募が完了しました', '感谢您的申请',
  // with the job in between
  'Your application for the Data Analyst position has been submitted successfully.', 'Your application to Acme Outdoor for Senior Data Analyst (Remote - US) was received', 'Ihre Bewerbung als Data Analyst (m/w/d) wurde erfolgreich übermittelt', 'Deine Bewerbung auf die Stelle Data Analyst ist bei uns eingegangen',
  'Votre candidature au poste de Chargé d’études a bien été envoyée', 'Tu candidatura para Analista de datos ha sido enviada', 'A sua candidatura à vaga de Analista a tempo inteiro foi enviada com sucesso', 'La tua candidatura per la posizione di Addetto a contabilità è stata inviata',
  'Je sollicitatie voor de functie Data Analyst is verzonden', 'Din ansökan till tjänsten Data Analyst har skickats',
];
const NO_THANKS = [
  'Thank you for your interest in Acme. Please fill in the form below.', 'Submit your application', 'Once your application has been submitted, you cannot change it.', 'After your application is submitted we will review it.',
  'You will receive an e-mail when your application has been received.', 'Your application will be sent to the hiring team', 'Please note that incomplete applications are not considered', 'Have you applied to Acme before?',
  'Once your application for this job has been submitted, you cannot change it.', 'Applications for this position are received until May 1', 'Thank you for taking the time to complete this form.', 'This information will not be part of your submitted application.', 'Your application has not been submitted yet', 'Have you previously submitted an application?', 'Application form', 'Step 2 of 3',
  'I certify that the information in my submitted application is true', 'If your application was submitted before May', 'Bewerbung absenden', 'Applications received after June 1 are not considered',
  'Once your application for the Data Analyst position has been submitted, you cannot change it.', 'Your application for the Data Analyst position will be sent to the hiring team', 'Your application for Data Analyst has not been submitted yet', 'Your application for this job must be submitted by May 1',
  'An application with all documents received by May 1 is read first', 'Your application to Acme is saved and can be submitted later', 'Ihre Bewerbung als Data Analyst wurde noch nicht gesendet', 'Ihre Bewerbung als Data Analyst wird übermittelt', 'Votre candidature au poste de Data Analyst n’a pas été envoyée', 'Tu candidatura para Analista no ha sido enviada',
];
// Lists of earlier applications say nearly the same.
const NOT_SURE = ['Application submitted', 'Application received', 'Application complete', 'Submission received', 'You applied to this job', 'You have already applied for this job', 'You applied to this job on Dec 3', 'Your application was submitted on 12/03/2026', 'Your application was sent on 3 December', 'Bewerbung eingegangen'];
const SURE = ['Thank you for applying!', 'Thanks for applying to Acme', "We've received your application and will be in touch", 'You have successfully applied', 'Your application has been submitted.', 'Your application for the Data Analyst position has been submitted successfully.', 'Thank you for applying for Data Analyst (start in May 2027)', 'Vielen Dank für Ihre Bewerbung!', 'Ihre Bewerbung wurde erfolgreich übermittelt', 'Merci pour votre candidature', 'Gracias por tu solicitud', 'Obrigado pela sua candidatura', 'Grazie per la tua candidatura', 'Bedankt voor je sollicitatie', 'Kiitos hakemuksestasi', '応募が完了しました', '感谢您的申请'];
const REFUSED = [
  'There were errors with your submission', 'Please correct the errors below', 'Please fix the following fields', 'Something went wrong. Please try again.', 'Please complete all required fields', 'This field is required',
  'Your application could not be submitted', 'Unable to submit the application', 'Failed to upload file', '3 fields need your attention', 'Error: invalid phone number', 'Please verify that you are not a robot',
  'Bitte füllen Sie alle Pflichtfelder aus', 'Es ist ein Fehler aufgetreten', 'Veuillez corriger les erreurs', 'Une erreur est survenue', 'Por favor corrija los errores', 'Se ha producido un error', 'Ocorreu um erro', 'Si è verificato un errore', 'Er is iets misgegaan',
];
const NOT_REFUSED = ['Saved', 'Your resume was uploaded', 'Draft saved 2 minutes ago', 'We use cookies to improve this site', '3 results found', 'Application submitted', 'Loading', 'Copied to clipboard', 'Welcome back, Jordan'];
test('whether the application arrived, by the words of the page', async () => {
  const tab = await chrome.open({ url: 'https://careers.example.com/sent', html: '<!doctype html><title>Apply</title><body></body>' });
  const [{ realm }] = await tab.realms();
  const got = await realm.evaluate((lists) => lists.map((texts, i) => texts.filter((t) => (i < 2 ? HasanifyPage.saysThanks(t) : HasanifyControls.saysNo(t)))), [THANKS, NO_THANKS, REFUSED, NOT_REFUSED]);
  assert.deepEqual({ missed: THANKS.filter((t) => !got[0].includes(t)), wrong: got[1] }, { missed: [], wrong: [] });
  const sure = await realm.evaluate((texts) => texts.filter((t) => HasanifyPage.saysThanks(t, { sure: true })), [...SURE, ...NOT_SURE, ...NO_THANKS]);
  assert.deepEqual(sure, SURE);
  assert.deepEqual({ missed: REFUSED.filter((t) => !got[2].includes(t)), wrong: got[3] }, { missed: [], wrong: [] });
});
