import { press, readAs, write } from '../jobylon/_tools.mjs';
import { start } from './_form.mjs';

const url = 'https://candidate.webcruiter.com/nb-no/Account/spalogin?ReturnUrl=%2Fcv%3Fadvertid%3D5229190417%26link_source_id%3D2000';
const goOn = async (page) => { await press(page, '#start-form button', 'Fortsett'); await page.waitForSelector('#Start_FirstName', { visible: true }); };
const person = async (page) => { await write(page, '#Start_Email', 'jordan.testwell@example.com'); await goOn(page); await write(page, '#Start_FirstName', 'Jordan'); await write(page, '#Start_LastName', 'Testwell'); await write(page, '#Start_Mobile', '+15125550143'); };
const ME = { Email: 'jordan.testwell@example.com', FirstName: 'Jordan', LastName: 'Testwell', Mobile: /^(?:\+?1)?5125550143$/ };

export default [{
  name: 'Webcruiter — the e-mail address, then the boxes for name and mobile number that a new applicant gets',
  url, page: start(), expect: ME,
  async steps(tab, { check }) {
    await check({ expect: { Email: ME.Email } }, 'the e-mail address');
    await goOn(tab.page); await tab.settle({ quiet: 1500 }); await tab.fill(); // the applicant presses "Fortsett", then Autofill
  },
  human: person,
}, {
  name: 'Webcruiter — company, job title and job board',
  url, page: start({ job: 'Dataanalytiker', employer: 'Fjordlys Energi KF' }), expect: { Email: ME.Email },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Dataanalytiker', company: 'Fjordlys Energi KF', ats: true }),
  human: (page) => write(page, '#Start_Email', ME.Email),
}];
