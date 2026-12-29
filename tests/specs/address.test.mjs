/**
 * Which job does an address name? What the applicant changed is remembered for one application, across its steps
 * and reloads, and never for the next one. The tracker keeps one entry per job by the same rules.
 *
 *   node --test specs/address.test.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
createRequire(import.meta.url)(path.join(EXT, 'shared', 'address.js'));

const { same, key, namesJob } = globalThis.HasanifyAddress;

const LEVER = 'https://jobs.lever.co/acme/0a1b2c3d-0000-4000-8000-000000000000', WORKDAY = 'https://acme.wd5.myworkdayjobs.com/en-US/Careers/job/Austin-TX/Senior-Data-Analyst_R-1042';
const SAME = [
  ['https://careers.acme.com/apply', 'https://careers.acme.com/apply/'],
  ['https://boards.greenhouse.io/acme/jobs/4010001001?gh_src=x1', 'https://boards.greenhouse.io/acme/jobs/4010001001#app'],
  ['https://boards.greenhouse.io/embed/job_app?for=acme&token=555010', 'https://boards.greenhouse.io/embed/job_app?token=555010&utm_source=mail'],
  ['https://www.acme.com/careers/opening?gh_jid=4010001001', 'https://acme.com/careers/opening/apply?gh_jid=4010001001&step=2'],
  [LEVER, `${LEVER}/apply?lever-source=LinkedIn`],
  [WORKDAY, `${WORKDAY}/apply/applyManually`], [WORKDAY, `${WORKDAY.replace('en-US', 'de-DE')}/apply`],
  ['https://careers.acme.com/jobs/3187/x/questions', 'https://careers.acme.com/jobs/3187/x/eeo'],
  ['https://careers-acme.icims.com/jobs/1042/senior-data-analyst/candidate?mode=apply', 'https://careers-acme.icims.com/jobs/1042/senior-data-analyst/questions'],
  ['https://acme.teamtailor.com/jobs/8619108-senior-data-analyst', 'https://acme.teamtailor.com/jobs/8619108-senior-data-analyst/applications/new'],
  ['https://acme.recruitee.com/o/data-analyst', 'https://acme.recruitee.com/o/data-analyst/c/new'], ['https://careers.acme.com/jobs/new-york/data-analyst', 'https://careers.acme.com/jobs/new-york/data-analyst/apply/contact-info'],
  ['https://careers.acme.com/apply?jobId=1042&step=1', 'https://careers.acme.com/apply?step=2&jobId=1042'],
  ['https://careers.acme.com/apply/12345/contact', 'https://careers.acme.com/apply/12345/work'],
  ['https://careers.acme.com/jobs/7/apply/step2', 'https://careers.acme.com/jobs/7/apply/check'], ['https://careers.acme.com/en/jobs/42/apply', 'https://careers.acme.com/en/jobs/42/review-answers'],
  ['https://careers.acme.com/jobs/data-analyst/apply/step-1', 'https://careers.acme.com/jobs/data-analyst/apply/step-2'],
  ['https://careers.acme.com/application/98765/step/1', 'https://careers.acme.com/application/98765/step/2'],
  ['https://www.linkedin.com/jobs/view/4012345678/', 'https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=data'],
  ['https://careers.acme.com/portal/#/jobs/1042', 'https://careers.acme.com/portal/#/jobs/1042/apply'],
  ['https://careers.acme.com/#!/apply?jobId=77001', 'https://careers.acme.com/#!/apply/review?jobId=77001'],
  ['https://www.comeet.com/jobs/acme/A1.00B/senior-data-analyst/C2.33D', 'https://www.comeet.com/jobs/acme/A1.00B/senior-data-analyst/C2.33D/apply'],
  ['https://ats.rippling.com/acme/jobs/5a0f6c3e-7d21-4b98-9e54-1c2b3a4d5e6f/apply?step=application', 'https://ats.rippling.com/acme/jobs/5a0f6c3e-7d21-4b98-9e54-1c2b3a4d5e6f/apply?step=eeo'],
  ['https://jobs.acme.com/job/Austin-Analyst-TX-78704/1042001/', 'https://jobs.acme.com/job/Dallas-Analyst-TX-75201/1042001/'],
  // Job boards with names of their own for it
  ['https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=2077&departmentId=8949&ProjectId=91208', 'https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=2077&departmentId=8949&ProjectId=91208&MediaId=5'],
  ['https://candidate.webcruiter.com/cv?advertid=5229190417&link_source_id=2000', 'https://candidate.webcruiter.com/nb-no/cv/edit?advertid=5229190417'],
  ['https://kestrel.tribepad.com/members/?j=1651', 'https://kestrel.tribepad.com/members/modules/job/questionnaire.php?job_id=1651'],
  ['https://sjobs.brassring.com/TGnewUI/Search/Home/Home?partnerid=26990&siteid=5127#jobDetails=340217_5127', 'https://sjobs.brassring.com/TGnewUI/Search/home/HomeWithPreLoad?partnerid=26990&siteid=5127&jobid=340217#jobDetails=340217_5127'],
  ['https://umea.varbi.com/se/what:job/jobID:712345/', 'https://umea.varbi.com/se/what:login/jobID:712345/type:job/where:4/apply:1'],
  ['https://acme.rexx-systems.com/Data-Analyst-de-j1042.html?yid=1042', 'https://acme.rexx-systems.com/bewerbung.php?yid=1042&sid=8f3a'],
  ['https://werkenbij.acme.nl/vacatures/data-analist', 'https://werkenbij.acme.nl/vacatures/data-analist/solliciteren'], ['https://acme.fr/offres-emploi/analyste-donnees', 'https://acme.fr/offres-emploi/analyste-donnees/postuler'],
  ['https://careers.acme.com/apply?jobId=1042&session=7f3a91', 'https://careers.acme.com/apply?jobId=1042&session=0c22d8'],
  ['https://acme.isolvedhire.com/jobs/1921275', 'https://acme.isolvedhire.com/apply/1921275-0.php'],
  ['https://recruiting.myapps.paychex.com/appone/MainInfoReq.asp?R_ID=7000001', 'https://recruiting.myapps.paychex.com/appone/BioInfo.asp?R_ID=7000001'],
];
const OTHER = [
  ['https://boards.greenhouse.io/acme/jobs/4010001001', 'https://boards.greenhouse.io/acme/jobs/4010001002'],
  ['https://boards.greenhouse.io/embed/job_app?for=acme&token=555010', 'https://boards.greenhouse.io/embed/job_app?for=acme&token=555011'],
  ['https://www.acme.com/careers/opening?gh_jid=4010001001', 'https://www.acme.com/careers/opening?gh_jid=4010001002'],
  ['https://www.acme.com/careers?ashby_jid=0a1b2c3d-0000-4000-8000-000000000000', 'https://www.acme.com/careers?ashby_jid=0a1b2c3d-0000-4000-8000-000000000001'],
  [LEVER, LEVER.replace(/0$/, '1')], [WORKDAY, 'https://acme.wd5.myworkdayjobs.com/en-US/Careers/job/Austin-TX/Barista_R-1050'],
  ['https://acme.recruitee.com/o/data-analyst/c/new', 'https://acme.recruitee.com/o/barista/c/new'],
  ['https://apply.workable.com/acme-outdoor/j/A1B2C3D4E5/apply/', 'https://apply.workable.com/acme-outdoor/j/FF00AA11BB/apply/'],
  ['https://acme.applytojob.com/apply/a1B2c3D4e5/Senior-Data-Analyst', 'https://acme.applytojob.com/apply/Zz9Yy8Xx7W/Barista'],
  ['https://career2.successfactors.eu/careers?company=acme&career_job_req_id=54021', 'https://career2.successfactors.eu/careers?company=acme&career_job_req_id=54022'],
  ['https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACME&cws=39&rid=1234', 'https://phf.tbe.taleo.net/phf02/ats/careers/v2/applyRequisition?org=ACME&cws=39&rid=1235'],
  ['https://www.linkedin.com/jobs/search/?currentJobId=4012345678', 'https://www.linkedin.com/jobs/search/?currentJobId=4012345679'],
  ['https://careers.acme.com/portal/#/jobs/1042', 'https://careers.acme.com/portal/#/jobs/1043/apply'],
  ['https://careers.acme.com/jobs/7/apply', 'https://careers.acme.com/jobs/8/apply'], ['https://careers.acme.com/jobs/7/apply/step2', 'https://careers.acme.com/jobs/1042/apply/step2'],
  ['https://careers.acme.com/companies/12345/jobs/data-analyst', 'https://careers.acme.com/companies/12345/jobs/barista'],
  ['https://www.comeet.com/jobs/acme/A1.00B/senior-data-analyst/C2.33D', 'https://www.comeet.com/jobs/acme/A1.00B/barista/D4.11E'],
  ['https://join.com/companies/acmeoutdoor/16967914-senior-data-analyst', 'https://join.com/companies/acmeoutdoor/16967915-barista'],
  ['https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=2077&departmentId=8949&ProjectId=91304', 'https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=2077&departmentId=8949&ProjectId=91305'],
  ['https://candidate.webcruiter.com/cv?advertid=5229190417', 'https://candidate.webcruiter.com/cv?advertid=5229190418'], ['https://kestrel.tribepad.com/members/?j=1651', 'https://kestrel.tribepad.com/members/?j=1652'],
  ['https://kornfeld.concludis.de/candidate/formapply?prj=15206&b=0&lang=de_DE', 'https://kornfeld.concludis.de/candidate/formapply?prj=15207&b=0&lang=de_DE'], ['https://jobs.jobvite.com/careers/acme/apply?j=oAb1Cfwx', 'https://jobs.jobvite.com/careers/acme/apply?j=oZz9Yfwx'],
  ['https://www.appone.com/maininforeq.asp?Ad=0&R_ID=7000001', 'https://www.appone.com/maininforeq.asp?Ad=0&R_ID=7000002'], ['https://acme.rexx-systems.com/bewerbung.php?yid=1042', 'https://acme.rexx-systems.com/bewerbung.php?yid=1043'],
  ['https://newton.newtonsoftware.com/career/JobIntroduction.action?clientId=8a78&gnk=job&gni=8a7885b50000aaaa01', 'https://newton.newtonsoftware.com/career/JobIntroduction.action?clientId=8a78&gnk=job&gni=8a7885b50000aaaa02'],
  ['https://sjobs.brassring.com/TGnewUI/Search/Home/Home?partnerid=26990&siteid=5127#jobDetails=340217_5127', 'https://sjobs.brassring.com/TGnewUI/Search/Home/Home?partnerid=26990&siteid=5127#jobDetails=340218_5127'],
  ['https://umea.varbi.com/se/what:job/jobID:712345/', 'https://umea.varbi.com/se/what:job/jobID:712346/'], ['https://werkenbij.acme.nl/vacatures/data-analist/solliciteren', 'https://werkenbij.acme.nl/vacatures/barista/solliciteren'],
  ['https://acme.fr/offres-emploi/analyste-donnees/postuler', 'https://acme.fr/offres-emploi/comptable/postuler'], ['https://careers.acme.com/jobs/view/data-analyst', 'https://careers.acme.com/jobs/view/barista'], ['https://www.jobs.nhs.uk/candidate/jobadvert/C9123-24-0456', 'https://www.jobs.nhs.uk/candidate/jobadvert/C9123-24-0457'],
  ['https://recruiting.myapps.paychex.com/appone/MainInfoReq.asp?R_ID=7000001', 'https://recruiting.myapps.paychex.com/appone/MainInfoReq.asp?R_ID=7000002'],
];
const UNCLEAR = [
  ['https://careers.acme.com/jobs/1042', 'https://www.linkedin.com/jobs/view/4012345678'],
  ['https://careers.acme.com/apply', 'https://careers.acme.com/apply/2'], ['https://careers.acme.com/apply?jobId=1042', 'https://careers.acme.com/application/contact'],
  ['https://careers.acme.com/jobs/apply', 'https://careers.acme.com/jobs/search'], ['https://careers.acme.com/jobs/apply/1', 'https://careers.acme.com/jobs/apply/2'], ['https://careers.acme.com/jobs/apply/step1', 'https://careers.acme.com/jobs/apply/step2'], ['https://careers.acme.com/candidate/777001/edit', 'https://careers.acme.com/jobs/3187/apply'],
  ['https://smartapply.indeed.com/beta/indeedapply/form/contact-info', 'https://smartapply.indeed.com/beta/indeedapply/form/resume'], ['https://careers.acme.com/2026/apply', 'https://careers.acme.com/2027/apply'],
  // Behind "apply" come steps; and what stands behind "jobs" may be a town or a department
  ['https://careers.acme.com/jobs/apply/contact-info', 'https://careers.acme.com/jobs/apply/work-history'], ['https://acme.fr/emplois/candidature/coordonnees', 'https://acme.fr/emplois/candidature/experience'],
  ['https://careers.acme.com/jobs/new-york/data-analyst', 'https://careers.acme.com/jobs/new-york/barista'], ['https://careers.acme.com/jobs/data-analyst/contact', 'https://careers.acme.com/jobs/data-analyst/experience'],
  // Something that may be the number of the job, under a name nobody knows
  ['https://www.jobapscloud.com/Larkspur/sup/bulpreview.asp?R1=2026&R2=15120&R3=01', 'https://www.jobapscloud.com/Larkspur/sup/bulpreview.asp?R1=2026&R2=15121&R3=01'], ['https://host.pcrecruiter.net/pcrbin/jobboard.aspx?QUNNRSBJTlZFTlRFRCBUT0tFTiAx=', 'https://host.pcrecruiter.net/pcrbin/jobboard.aspx?QUNNRSBJTlZFTlRFRCBUT0tFTiAy='],
];

const wrong = (rows, want) => rows.flatMap(([a, b]) => [[a, b], [b, a]]).filter(([a, b]) => same(a, b) !== want).map(([a, b]) => `${same(a, b)}: ${a} | ${b}`);
test('the steps of one application', () => assert.deepEqual(wrong(SAME, true), []));
test('two jobs', () => assert.deepEqual(wrong(OTHER, false), []));
test('the addresses don’t say', () => assert.deepEqual(wrong(UNCLEAR, null), []));
test('is it certain which job an address means?', () => {
  const certain = [WORKDAY, 'https://boards.greenhouse.io/acme/jobs/4010001001', 'https://careers.acme.com/apply?gh_jid=4010001001', 'https://careers.acme.com/apply?jobId=1042', 'https://careers.acme.com/portal/#/jobs/1042', LEVER, 'https://careers.acme.com/apply/12345/contact'];
  const open = ['https://careers.acme.com/apply', 'https://career8.successfactors.com/portalcareer?company=acme', 'https://smartapply.indeed.com/beta/indeedapply/form/review-module', 'https://careers.acme.com/jobs/data-analyst', 'https://careers.acme.com/apply?id=1042', 'https://careers.acme.com/jobs/apply', 'https://careers.acme.com/companies/12345/apply', 'https://recruiting.ultipro.com/ACM1000ACME/JobBoard/0a1b2c3d-0000-4000-8000-000000000000/Account', 'about:srcdoc', ''];
  assert.deepEqual([...certain, ...open].filter(namesJob), certain);
});
test('the key of a page: without campaigns, step and place on the page', () => {
  assert.equal(key('https://Careers.Acme.com/apply/?step=2&utm_source=x&jobId=1042#form'), 'https://careers.acme.com/apply?jobid=1042');
  assert.equal(key('https://careers.acme.com/portal/?lang=en#/jobs/1042?tab=2'), 'https://careers.acme.com/portal#/jobs/1042');
  assert.equal(key('about:srcdoc'), 'about:srcdoc');
  assert.equal(key('https://careers.acme.com/apply?token=abc&lang=de'), key('https://careers.acme.com/apply?lang=en&token=abc'));
});
