import { readAs, select, sleep } from '../jobylon/_tools.mjs';
import { ADULT, LEFT, ME, at, cv, eploy, person, uploadWindow } from './_form.mjs';

const url = (host) => `https://${host}web.eploy.net/registration.aspx`;
const SOURCE = (v) => ['', 'Social Media', 'Job Board'].includes(v ?? ''), WHICH = (v) => ['', 'LinkedIn'].includes(v ?? '');

export default [{
  name: 'Eploy — British registration form: forenames, works here now; job search, consents, alerts and family are left',
  url: url('harrowgatebakeries'), page: eploy(), expect: { ...ME, CanC_InfluenceToApply: SOURCE, CanC_InfluenceToApplyDetail: WHICH, CanC_IsPreviousEmployee: (v) => ['', 'No'].includes(v ?? '') }, blank: LEFT, human: person,
}, {
  name: 'Eploy — "Do you have the Right To Work in the UK?" is left to the applicant',
  url: url('milltownlogistics'), page: eploy({ employer: 'Milltown Logistics', rightToWork: true }), expect: ME, blank: [...LEFT, 'Question_3_1075'], human: person,
}, {
  // Choosing the source draws the whole form again from the server 0.7 s later, with what stood in the boxes when the request left.
  name: 'Eploy — the form is drawn again after the source was chosen',
  url: url('quaysidehotels'), page: eploy({ employer: 'Quayside Hotels', postback: true }), expect: { ...ME, CanC_InfluenceToApplyDetail: WHICH }, blank: LEFT,
  async human(p) { await select(p, at('CanC_InfluenceToApply'), 'Social'); await sleep(900); await select(p, at('CanC_InfluenceToApplyDetail'), 'LinkedIn'); await person(p); },
}, {
  // The applicant presses "Upload CV"; the window holds a file box in an iframe.
  name: 'Eploy — the CV goes into the upload window once the applicant has opened it',
  url: url('harrowgatebakeries'), page: eploy(), expect: { CanC_Surname: 'Testwell', cv: 'Jordan_Testwell_Resume.pdf' }, human: async (p) => { await person(p); await cv(p); },
  async steps(tab) {
    const f = await uploadWindow(tab.page);
    await f.waitForSelector('#btnUpload'); await sleep(3500); await tab.settle();
    await f.click('#btnUpload'); await sleep(300);
  },
}, {
  name: 'Eploy — company, job title and job board',
  url: url('milltownlogistics'), page: eploy({ job: 'Senior Data Analyst', employer: 'Milltown Logistics' }), expect: { CanC_Surname: 'Testwell' }, human: person,
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Senior Data Analyst', company: 'Milltown Logistics', ats: true }),
}, {
  name: 'Eploy — "Above or Below 18 Years Old:" is answered with Above',
  url: url('quaysidehotels'), page: eploy({ employer: 'Quayside Hotels' }), expect: { CanC_Surname: 'Testwell', ...ADULT }, human: person,
}, {
  name: 'Eploy — the sign-in box beside the new profile stays empty',
  url: url('harrowgatebakeries'), page: eploy(), expect: { CanC_Surname: 'Testwell', CanC_Email: ME.CanC_Email }, blank: ['signIn'], human: person,
}];
