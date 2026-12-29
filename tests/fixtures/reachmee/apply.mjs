import { readAs } from '../jobylon/_tools.mjs';
import { ME, person, reachmee } from './_form.mjs';

const at = (id) => `https://web106.reachmee.com/ext/I043/${id}/apply?site=2&lang=SE&validator=7a91&job_id=-1`;
const noCv = { documents: { coverLetterText: 'Dear Hiring Team' } }; // the same applicant without a saved CV
const loadedOnce = async (tab, { problems }) => {
  const { loads, cv } = await tab.page.evaluate(() => ({ loads: window.__loads, cv: window.__answers().cv }));
  if (loads > 1) problems.push(`the page was loaded again ${loads - 1} time(s): the file went straight into the page's helper form instead of through "Välj fil"`);
  if (!cv && (await tab.summary()).uploads.some((u) => u.kind === 'resume' && u.done)) problems.push('assistant: shows the CV as attached, but the site has none');
};

export default [{
  name: 'ReachMee — classic layout, the CV goes in through "Välj fil"',
  url: at(1204), page: reachmee({}), steps: loadedOnce,
  expect: { ...ME, cv: 'Jordan_Testwell_Resume.pdf', gender: /./, emailrepeat: /./ }, blank: ['condition'],
  human: (page) => person(page),
}, {
  name: 'ReachMee — newer layout, the CV goes in through "Välj fil"',
  url: at(1205), page: reachmee({ layout: 'new', id: 1205, job: 'Spontanansökan', birth: 'year' }), steps: loadedOnce,
  expect: { ...ME, cv: 'Jordan_Testwell_Resume.pdf', gender: /./, emailrepeat: /./ }, blank: ['condition', 'birthyear'],
  human: (page) => person(page),
}, {
  name: 'ReachMee — Swedish captions: repeat the e-mail address, gender',
  url: at(1206), page: reachmee({ id: 1206 }), profile: noCv,
  expect: ME, blank: ['condition'],
  human: (page) => person(page, { cv: false }),
}, {
  name: 'ReachMee — newer layout: four genders, personal number stays empty',
  url: at(1207), page: reachmee({ layout: 'new', id: 1207, birth: 'personnummer', fields: ['email', 'emailrepeat', 'firstname', 'surname', 'gender', 'mobilephone'] }), profile: noCv,
  expect: { email: ME.email, firstname: 'Jordan', surname: 'Testwell', gender: '1', mobilephone: ME.mobilephone }, blank: ['personalnumber', 'birthlastfour', 'condition'],
  human: (page) => person(page, { cv: false, fields: ['email', 'emailrepeat', 'firstname', 'surname', 'gender', 'mobilephone'] }),
}, {
  name: 'ReachMee — company, job title and job board',
  url: at(1208), page: reachmee({ layout: 'new', id: 1208, job: 'Systemutvecklare', company: 'Lindberga Kommun' }), profile: noCv,
  expect: { firstname: 'Jordan' },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Systemutvecklare', company: 'Lindberga Kommun', ats: true }),
  human: (page) => person(page, { cv: false }),
}];
