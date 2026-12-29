/** Welcome Kit: the form in a window of the French career site, the same form as a page of its own, and answers the applicant changed. */
import { careerSite, form } from './_form.mjs';
import { at, byHand, fillByHand, retype, visible } from './_person.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FORM = 'https://www.welcomekit.co/candidates/new';
const COMPANY = 'Acme Robotique';
const person = {
  firstname: 'Jordan', lastname: 'Testwell', subtitle: 'Senior Data Analyst', email: 'jordan.testwell@example.com', phone: /^\+?1?\D*512\D*555\D*0143$/, address: /^1200 Barton Springs Rd\b/, zip_code: '78704', city: 'Austin', country_code: 'US',
  resume: 'Jordan_Testwell_Resume.pdf', consent: '0', media_website: /jordan\.example\.com/, media_linkedin: /linkedin\.com\/in\/jordan-testwell-example/, media_twitter: /x\.com\/jordan_testwell_ex/,
  // The box under the heading "Lettre de motivation": the letter fits, leaving it to the applicant is fine as well.
  cover_letter: (v) => !v || /Dear Hiring Team/.test(v),
};
const { phone: _p, zip_code: _z, media_twitter: _t, ...kept } = person;

export default [
  {
    name: 'Welcome Kit — "Postuler" opens a window with the French form in an iframe of another address',
    url: 'https://acme-robotique.welcomekit.co/jobs/analyste-de-donnees-senior_lyon',
    page: careerSite({ company: COMPANY, job: 'Analyste de données senior', place: 'Lyon' }),
    routes: { [FORM]: form({ lang: 'fr', company: COMPANY, job: 'Analyste de données senior', questions: ['Quelles sont vos prétentions salariales ?', 'Quelle est la durée de votre préavis ?', 'Pourquoi avez-vous choisi ce métier ?'] }) },
    before: async (tab) => { await visible(tab.page); await wait(800); },
    // A job in Lyon: 110000 alone would be read as euros.
    expect: { ...person, answer0: (v) => !v || (/110\s?000/.test(v) && /USD|\$/.test(v)), answer1: (v) => !v || /2\s*(?:weeks|semaines)/i.test(v) },
    blank: ['answer2', 'portfolio', 'image'],
    async steps(tab, { problems }) {
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (info.company !== COMPANY || info.title !== 'Analyste de données senior' || info.ats !== 'Welcome to the Jungle') problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
    },
    human: async (p) => { await visible(p); await wait(500); await fillByHand(await (await p.waitForSelector('#welcomeKitIframe')).contentFrame(), p); },
  },
  {
    name: 'Welcome Kit — the country of the address is not the country of the phone number',
    url: `${FORM}?o=Qw3rTy1&j=ACME_1a2B3c4&language=en`, page: form({ lang: 'en', company: COMPANY, job: 'Senior Data Analyst', texts: ['educations', 'positions'], questions: ['What are your salary expectations?', 'Do you require visa sponsorship to work in the United States?'] }),
    profile: { personal: { phone: '7400900123', phoneCountryCode: '+44' } },
    expect: { ...person, phone: /7400\s?900\s?123$/, answer0: /110[\s,]?000/, answer1: /^no\b/i, educations: (v) => !v || /University of Texas/.test(v), positions: (v) => !v || /Northwind/.test(v) },
    blank: ['portfolio', 'image'],
    async human(p) { await fillByHand(p, p, { ...byHand, phone: '+44 7400900123', 'answers[0][answer]': '110000 USD', 'answers[1][answer]': 'No' }); },
  },
  {
    name: 'Welcome Kit — what the applicant changed or emptied stays that way',
    url: `${FORM}?o=Qw3rTy1&j=ACME_1a2B3c4&language=fr`, page: form({ lang: 'fr', company: COMPANY, job: 'Data Analyst' }),
    expect: { ...kept, firstname: 'Jo', subtitle: 'Analyste indépendante', country_code: 'CA', cover_letter: 'Je vous écris moi-même.' }, blank: ['phone', 'zip_code', 'media_twitter'],
    async steps(tab, { check }) {
      const p = tab.page;
      await check({ expect: { firstname: 'Jordan', country_code: 'US', zip_code: '78704' } }, 'first fill');
      await retype(p, 'firstname', 'Jo'); await retype(p, 'subtitle', 'Analyste indépendante'); await retype(p, 'phone', ''); await retype(p, 'zip_code', ''); await retype(p, 'media_twitter', ''); await retype(p, 'cover_letter', 'Je vous écris moi-même.');
      await p.focus(at('country_code')); await p.keyboard.type('Canada'); await p.keyboard.press('Tab');
      await wait(1800);
      await tab.fill();
    },
    async human(p) {
      await fillByHand(p, p, { ...byHand, firstname: 'Jo', subtitle: 'Analyste indépendante', phone: '', zip_code: '', media_twitter: '', cover_letter: 'Je vous écris moi-même.' });
      await p.select(at('country_code'), 'CA');
    },
  },
];
