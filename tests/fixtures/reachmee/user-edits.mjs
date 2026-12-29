import { select, sleep, write } from '../jobylon/_tools.mjs';
import { ME, person, reachmee } from './_form.mjs';

const at = (id) => `https://web106.reachmee.com/ext/I043/${id}/apply?site=2&lang=SE&validator=7a91&job_id=${id}`;
const noCv = { documents: { coverLetterText: 'Dear Hiring Team' } };
const questions = [{ key: 'korkort', label: 'Har du körkort?', options: ['Ja', 'Nej'] }];
const own = async (page) => { await page.click('[name="korkort"][value="Ja"]'); await write(page, '[name="prof_postalcity"]', 'Dallas'); };
const edit = async (page) => {
  await write(page, '[name="prof_surname"]', 'Testwell-Berg');
  await write(page, '[name="prof_address"]', ''); // cleared on purpose
  await select(page, '[name="prof_countrycode"]', 'Sverige');
  await select(page, '[name="prof_mobilephone-country-code"]', 'Sverige');
  await write(page, '[name="prof_mobilephone"]', '701234567');
};
const mine = { email: ME.email, firstname: 'Jordan', surname: 'Testwell-Berg', countrycode: '143', mobilephone: '+46701234567', postalcity: 'Austin' };

export default [{
  name: 'ReachMee — what the applicant entered before pressing Autofill survives the upload of the CV',
  url: at(1221), page: reachmee({ layout: 'new', id: 1221, questions }),
  before: (tab) => own(tab.page),
  expect: { korkort: 'Ja', postalcity: 'Dallas', firstname: 'Jordan', cv: 'Jordan_Testwell_Resume.pdf' },
  human: async (page) => { await person(page); await own(page); },
}, {
  name: 'ReachMee — changed and cleared answers stay that way',
  url: at(1222), page: reachmee({ layout: 'new', id: 1222, questions }), profile: noCv,
  async steps(tab, { check }) {
    await check({ expect: { surname: 'Testwell', address: ME.address, countrycode: '150', mobilephone: ME.mobilephone } }, 'filled');
    await edit(tab.page); await sleep(10500); await tab.settle();
    await check({ expect: mine, blank: ['address'] }, 'after the re-checks');
    await tab.fill();
  },
  expect: mine, blank: ['korkort', 'condition'],
  human: async (page) => { await person(page, { cv: false }); await edit(page); },
}];
