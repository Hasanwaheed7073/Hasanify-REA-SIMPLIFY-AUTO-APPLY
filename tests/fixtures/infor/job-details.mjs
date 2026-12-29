/**
 * Infor CloudSuite: what goes into the applicant's list of applications, and does the filling start by itself on the system's own
 * address? The employer stands in the host name, css-<employer>-prd.inforcloudsuite.com (some have a random code there), and on real
 * postings nowhere else in words; the window is called after the page ("Job Posting"), not after the job.
 */
import { GENDER, RACE } from './application.mjs';
import { choose, COMPANY, section, site, text, type, url } from './_infor.mjs';

const base = {
  url, page: () => site({ body: section('Contact Information', text('Candidate.Name.GivenName', 'First Name', 1), text('Candidate.Name.FamilyName', 'Last Name', 1), text('Candidate.EmailAddress', 'Email Address', 1)) + section('Voluntary Self-Identification', GENDER, RACE) }),
  expect: { 'Candidate.Name.GivenName': 'Jordan', 'Candidate.Name.FamilyName': 'Testwell', 'Candidate.EmailAddress': 'jordan.testwell@example.com', Gender: 'Female', Ethnicity: 'Asian' },
  async human(p) { await type(p, 'Candidate.Name.GivenName', 'Jordan'); await type(p, 'Candidate.Name.FamilyName', 'Testwell'); await type(p, 'Candidate.EmailAddress', 'jordan.testwell@example.com'); await choose(p, 'Gender', 'Female'); await choose(p, 'Ethnicity', 'Asian'); },
};
export default [
  { ...base, name: 'Infor CloudSuite — employer for the list of applications',
    async steps(tab, { problems }) {
      const { info } = await tab.chrome.background((id) => chrome.tabs.sendMessage(id, { type: 'hasanify:getPageInfo' }, { frameId: 0 }), tab.tabId);
      if (info.company && info.company !== COMPANY) problems.push(`saved application, company: expected "${COMPANY}" (or nothing), got "${info.company}"`);
      if (!info.url.includes('(1,34871,20871)')) problems.push(`saved application, address without the job: ${info.url}`);
    } },
  { ...base, name: "Infor CloudSuite — fills by itself on the system's own address", auto: true },
];
