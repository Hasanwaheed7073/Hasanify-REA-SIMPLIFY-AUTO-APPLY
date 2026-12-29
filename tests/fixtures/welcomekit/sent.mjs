/**
 * Welcome Kit: the application is finished by hand and sent. The list of applications must then hold this job at this employer,
 * although the form belongs to www.welcomekit.co and names both only in its heading. The words of the page that follows are
 * invented (nothing was ever sent on the real site); that a new page follows is real, the form is a plain POST to /candidates.
 */
import { careerSite, form } from './_form.mjs';
import { at, byHand, fillByHand, visible } from './_person.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FORM = 'https://www.welcomekit.co/candidates/new', DONE = 'https://www.welcomekit.co/candidates';
const COMPANY = 'Acme Robotique';
const goesOn = (html) => html.replace('</body>', `<script>document.getElementById('new_candidate').addEventListener('submit', () => setTimeout(() => location.assign('${DONE}?j=ACME_1a2B3c4'), 300));</script></body>`);
const thanks = (lang, h, text) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>WelcomeKit</title></head><body><div class="container"><div class="candidate-modal"><h1>${h}</h1><p>${text}</p></div></div></body></html>`;

/** The letter if it is still missing, the consent, and one press on the last button. */
async function send(p, page) {
  if (!(await p.$eval(at('cover_letter'), (el) => el.value))) { await p.click(at('cover_letter')); await page.keyboard.type('Bonjour, je construis des tableaux de bord depuis huit ans.'); }
  await p.click('#candidate_consent'); await wait(300);
  await (await p.$('[name=commit]')).click();
  for (let i = 0; i < 40 && !page.frames().some((f) => f.url().startsWith(`${DONE}?`)); i++) await wait(150);
  if (!page.frames().some((f) => f.url().startsWith(`${DONE}?`))) throw new Error('the application was not sent');
  await wait(1200);
}
async function listed(tab, problems, title) {
  const { 'hasanify.applications': apps = [] } = await tab.chrome.storage('hasanify.applications');
  if (apps.length !== 1 || apps[0].title !== title || apps[0].company !== COMPANY) problems.push(`sent "${title}" at "${COMPANY}"; the list of applications holds ${apps.map((a) => `"${a.title}" at "${a.company}"`).join(', ') || 'nothing'}`);
}
const frame = async (page) => (await page.waitForSelector('#welcomeKitIframe')).contentFrame();

export default [
  {
    name: 'Welcome Kit — "Je valide ma candidature" sends the application from the window',
    url: 'https://acme-robotique.welcomekit.co/jobs/analyste-de-donnees-senior_lyon', submits: true,
    page: careerSite({ company: COMPANY, job: 'Analyste de données senior', place: 'Lyon' }),
    routes: { [FORM]: goesOn(form({ lang: 'fr', company: COMPANY, job: 'Analyste de données senior' })), [DONE]: thanks('fr', 'Merci !', `Votre candidature a bien été envoyée à ${COMPANY}.`) },
    before: async (tab) => { await visible(tab.page); await wait(800); },
    async steps(tab, { problems }) { await send(await frame(tab.page), tab.page); await listed(tab, problems, 'Analyste de données senior'); },
    async human(p) { await visible(p); await wait(500); const f = await frame(p); await fillByHand(f, p); await send(f, p); },
  },
  {
    name: 'Welcome Kit — the English form as a page of its own: a saved answer with the employer\'s name, then "Apply"',
    url: `${FORM}?o=Qw3rTy1&j=ACME_1a2B3c4&language=en`, submits: true,
    page: goesOn(form({ lang: 'en', company: COMPANY, job: 'Senior Data Analyst', questions: ['Why do you want to work with us?'] })),
    routes: { [DONE]: thanks('en', 'Thank you!', `Your application has been sent to ${COMPANY}.`) },
    profile: { customAnswers: [{ question: 'why do you want to work', answer: 'I have followed {company} for years and would like to help its data team grow.', isRegex: false }] },
    async steps(tab, { check, problems }) {
      await check({ expect: { firstname: 'Jordan', answer0: `I have followed ${COMPANY} for years and would like to help its data team grow.` } }, 'before sending');
      await send(tab.page, tab.page); await listed(tab, problems, 'Senior Data Analyst');
    },
    async human(p) { await fillByHand(p, p, { ...byHand, 'answers[0][answer]': `I have followed ${COMPANY} for years.` }); await send(p, p); },
  },
];
