import { pickResume } from '../bamboohr/_person.mjs';
import { act } from '../taleo/_act.mjs';
import { quickApply, URL_OF_FORM, box } from './_quickapply.mjs';
import { afterLoad, readAs, retype } from './_webforms.mjs';

const RIGHT = {
  email: 'jordan.testwell@example.com', resume: 'Jordan_Testwell_Resume.pdf', resumeSent: '1', countrySent: '1',
  first: 'Jordan', last: 'Testwell', address: /^1200 Barton Springs Rd(,? (Apt )?4B)?$/, city: 'Austin', country: 'US', state: 'TX', zip: '78704', phone: /512.?\)?.?555.?0143$/,
  source: 'LinkedIn', education: "6 - Master's Degree", worksHere: 'No', salary: /^\$?110,?000\b/,
  gender: 'Female', race: 'Asian (not Hispanic or Latino)', veteran: ['I Am Not A Veteran'],
};
// A consent, an essay, text messages, somebody else's name, and the applicant's own signature.
const LEFT = ['sms', 'privacy', 'why', 'referredBy', 'signature'];

async function person(page) {
  const choose = async (n, text) => { await page.focus(box(n)); await page.keyboard.type(text); };
  await afterLoad(page, () => pickResume(page, '#uploadedresume'));
  await page.type(box('Email'), 'jordan.testwell@example.com');
  for (const [n, v] of Object.entries({ firstname: 'Jordan', LastName: 'Testwell', Addr1: '1200 Barton Springs Rd, Apt 4B', City: 'Austin', ZipCode: '78704', phone3: '5125550143' })) await page.type(box(`ctl02$${n}`), v);
  await afterLoad(page, () => choose('ctl02$country', 'U'));
  await choose('ctl02$state', 'Tex');
  await choose('ctl02$referralsource1$Source', 'Linked');
  await choose('ctl02$ApplicationQuestions$lastgrade', '6 -');
  await choose('ctl02$ApplicationQuestions$genchk1', 'No');
  await page.type(box('qset$ctl07$ch150625$150625'), '110000');
  await choose('ctl03$eeogender', 'Fem');
  await choose('ctl03$eeoethnic', 'Asian');
  await page.click('#eeovetdoesnotapply');
}
const correct = async (page) => { await retype(page, box('ctl02$City'), 'Round Rock'); await retype(page, box('ctl02$phone3'), ''); };
const toCanada = async (page) => { await page.focus(box('ctl02$country')); await page.keyboard.press('C'); };

export default [
  {
    name: 'Hirebridge — Quick Apply, resume and country each post the form',
    url: URL_OF_FORM, page: quickApply, expect: RIGHT, blank: LEFT, human: person,
    // The employer's name stands nowhere on this page: no name is better than the name of the software.
    steps: (tab, { problems }) => readAs(tab, problems, { title: 'Data Reporting Specialist', company: (c) => !/hirebridge|recruit/i.test(c), ats: 'Hirebridge' }),
  },
  {
    name: 'Hirebridge — Quick Apply, the applicant corrects answers and chooses another country',
    url: URL_OF_FORM, page: quickApply,
    expect: { ...RIGHT, country: 'CA', countrySent: '2', city: 'Round Rock', state: '', phone: '' }, blank: LEFT.filter((k) => k !== 'signature'),
    async human(page) {
      await person(page);
      await correct(page);
      await afterLoad(page, () => toCanada(page));
    },
    async steps(tab, { check }) {
      await correct(tab.page);
      await tab.settle();
      await tab.fill();
      await check({ expect: { city: 'Round Rock', phone: '', country: 'US', state: 'TX' } }, 'after correcting, Autofill again');
      await act(tab, () => toCanada(tab.page));
      await check({ expect: { city: 'Round Rock', phone: '', country: 'CA', state: '' } }, 'after the page loaded again');
      await tab.fill();
    },
  },
];
