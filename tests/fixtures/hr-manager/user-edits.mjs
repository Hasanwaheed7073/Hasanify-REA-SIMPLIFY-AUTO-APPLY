import { select, sleep, write } from '../jobylon/_tools.mjs';
import { ME, at, code, document_, hrManager, kindOf, person, pickFile } from './_form.mjs';

const url = (project) => `https://candidate.hr-manager.net/ApplicationForm/SinglePageApplicationForm.aspx?cid=2077&departmentId=4520&ProjectId=${project}`;
const page = hrManager({ job: 'Controller', education: true });
const filled = { ...ME, Country: 'USA', EducationLevel: 'Master' };
async function edit(p) {
  await write(p, at('TextBox_Firstname'), 'Jo');
  await write(p, at('TextBox_Address'), ''); // cleared on purpose
  await select(p, at('DropDownList_Country'), 'Norge');
  await code(p, 'Norge'); await write(p, at('TextBox_PhoneMobile'), '40612345');
  await select(p, at('DropDownListCtrl_EducationLevel$DdList_0'), 'Bachelor');
}
const mine = { Email: ME.Email, EmailRepeat: ME.EmailRepeat, Firstname: 'Jo', Lastname: 'Testwell', Zip: '78704', City: 'Austin', Country: 'Norge', CountryCodeList_PhoneMobile: 'Norge[+47]', PhoneMobile: '40612345', EducationLevel: 'Bachelor' };
const byHand = async (p) => { await person(p); await edit(p); };

export default [{
  name: 'HR-Manager — changed and cleared answers stay that way while the assistant re-checks its work',
  url: url(91301), page, expect: mine, blank: ['Address', 'DisclaimerConsent'],
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(10500); await tab.settle(); },
  human: byHand,
}, {
  name: 'HR-Manager — changed answers stay after pressing Autofill again',
  url: url(91302), page, expect: mine, blank: ['DisclaimerConsent'], // the emptied address may come back when the applicant asks for filling again
  async steps(tab, { check }) { await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(4500); await tab.fill(); },
  human: byHand,
}, {
  // Every document sends the form and brings the page back from the server with what was typed.
  name: 'HR-Manager — changed and cleared answers stay that way when the page loads again after an upload',
  url: url(91303), page, expect: { ...mine, documents: 'CV: Jordan_Testwell_Resume.pdf' }, blank: ['Address', 'DisclaimerConsent'],
  async steps(tab, { check }) {
    await check({ expect: filled }, 'filled'); await edit(tab.page); await sleep(1500); await document_(tab.page);
    await check({ expect: mine, blank: ['Address'] }, 'back from the server'); await sleep(8000); await tab.settle();
  },
  human: async (p) => { await byHand(p); await document_(p); },
}, {
  name: 'HR-Manager — an answer emptied right before the page loads again stays empty',
  url: url(91304), page, expect: { Firstname: 'Jordan', documents: 'CV: Jordan_Testwell_Resume.pdf' }, blank: ['Address'],
  async steps(tab) { await kindOf(tab.page); await write(tab.page, at('TextBox_Address'), ''); await pickFile(tab.page); await sleep(8000); await tab.settle(); },
  human: async (p) => { await person(p); await kindOf(p); await write(p, at('TextBox_Address'), ''); await pickFile(p); },
}, {
  // Another job of the same employer in the same tab: only ProjectId differs in the address. The page is new and empty.
  name: 'HR-Manager — what was emptied for one job is filled for the next one',
  url: url(91305), page, expect: filled, blank: ['DisclaimerConsent'],
  async steps(tab) { await write(tab.page, at('TextBox_Address'), ''); await sleep(1500); await tab.page.goto(url(91306)); await tab.settle(); await tab.fill(); },
  human: async (p) => { await person(p); await write(p, at('TextBox_Address'), ''); await p.goto(url(91306)); await person(p); await select(p, at('DropDownListCtrl_EducationLevel$DdList_0'), 'Master'); },
}];
