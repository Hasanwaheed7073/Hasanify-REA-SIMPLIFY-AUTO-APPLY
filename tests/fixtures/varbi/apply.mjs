/** Varbi's application form. From memory (see _form.mjs): ordinary Swedish captions, not a copy of the real page. */
import { readAs, select, sleep, write } from '../jobylon/_tools.mjs';
import { area, list, radios, section, text, tick, varbi } from './_form.mjs';

const url = 'https://nordvik.varbi.com/se/what:apply/jobID:988417/type:job/';
const ISO = 'ÅÅÅÅ-MM-DD', LETTER = 'Dear Hiring Team,', LANDS = ['Danmark', 'Finland', 'Norge', 'Storbritannien', 'Sverige', 'Tyskland', 'USA'];
const person = section('Personuppgifter', text('firstName', 'Förnamn') + text('lastName', 'Efternamn') + text('email', 'E-post') + text('mobile', 'Mobiltelefon', { type: 'tel' }) + text('address', 'Adress') + text('zipCode', 'Postnummer') + text('city', 'Postort') + list('country', 'Land', LANDS) + text('birthDate', 'Födelsedatum', { hint: ISO }) + list('gender', 'Kön', ['Kvinna', 'Man', 'Annat', 'Vill ej uppge']));
const work = section('Arbetslivserfarenhet', text('workplace', 'Arbetsgivare') + text('position', 'Befattning') + text('workFrom', 'Startdatum', { hint: ISO }) + text('workTo', 'Slutdatum', { hint: ISO, required: false }) + tick('workNow', 'Pågående anställning'));
const questions = section('Frågor', list('question_4411', 'Vilken är din högsta avslutade utbildning?', ['Grundskola', 'Gymnasium', 'Kandidatexamen', 'Masterexamen', 'Doktorsexamen']) + text('question_4412', 'Vad har du för uppsägningstid?') + text('question_4413', 'När kan du börja?', { hint: ISO }) + list('question_4415', 'Hur fick du information om tjänsten?', ['Arbetsförmedlingen', 'LinkedIn', 'Vår webbplats', 'Annat']) + radios('question_4416', 'Har du rätt att arbeta i Sverige?', ['Ja', 'Nej']));

const ME = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', mobile: /^(?:\+?1)?5125550143$/, address: /1200 Barton Springs Rd/, zipCode: '78704', city: 'Austin', country: 'USA' };
const details = async (page) => { for (const [k, v] of Object.entries({ ...ME, mobile: '+15125550143', address: '1200 Barton Springs Rd', country: '' })) if (v) await write(page, `#${k}`, v); await select(page, '#country', 'USA'); await select(page, '#gender', 'Kvinna'); };
const edit = async (page) => { await write(page, '#lastName', 'Testwell-Berg'); await write(page, '#address', ''); await select(page, '#country', 'Sverige'); };
const MINE = { firstName: 'Jordan', lastName: 'Testwell-Berg', country: 'Sverige' };

export default [{
  name: 'Varbi — personal details with Swedish captions, date of birth left alone',
  url, page: varbi({ form: person }), expect: { ...ME, gender: 'Kvinna' }, blank: ['birthDate'], human: details,
}, {
  name: 'Varbi — "Startdatum" under "Arbetslivserfarenhet" is when the job began, not when the applicant can start',
  url, page: varbi({ form: work }), expect: { workplace: 'Northwind Analytics', position: 'Senior Data Analyst', workFrom: /^2021-03(?:-01)?$/, workNow: 'ticked' }, blank: ['workTo'],
  async human(page) { await write(page, '#workplace', 'Northwind Analytics'); await write(page, '#position', 'Senior Data Analyst'); await write(page, '#workFrom', '2021-03-01'); await page.click('[name="workNow"]'); },
}, {
  name: 'Varbi — education, notice period, start date and source; the right to work is left',
  url, page: varbi({ form: questions }),
  expect: { question_4411: 'Masterexamen', question_4412: /^2 (?:weeks|veckor)$/i, question_4413: '2027-03-15', question_4415: 'LinkedIn' }, blank: ['question_4416'],
  async human(page) { await select(page, '#question_4411', 'Masterexamen'); await write(page, '#question_4412', '2 veckor'); await write(page, '#question_4413', '2027-03-15'); await select(page, '#question_4415', 'LinkedIn'); },
}, {
  name: 'Varbi — company, job title and job board; the letter goes into "Personligt brev"',
  url, page: varbi({ form: text('firstName', 'Förnamn') + area('letter', 'Personligt brev') }), expect: { firstName: 'Jordan', letter: (v) => (v ?? '').startsWith(LETTER) },
  steps: (tab, { problems }) => readAs(tab, problems, { title: 'Dataanalytiker', company: /^Nordvik\b/, ats: true }),
  async human(page) { await write(page, '#firstName', 'Jordan'); await write(page, '#letter', LETTER); },
}, {
  // A matter of judgement: other test pages accept the bare amount. In a Swedish form it reads as kronor (a year or a month), the applicant means dollars.
  name: 'Varbi — "Löneanspråk": an amount in dollars needs its currency on a Swedish form',
  url, page: varbi({ form: text('question_4414', 'Löneanspråk') }), expect: { question_4414: (v) => !v || /USD|\$/.test(v) },
  human: (page) => write(page, '#question_4414', '110000 USD per år'),
}, {
  name: 'Varbi — changed and cleared answers stay that way, also after pressing Autofill again',
  url, page: varbi({ form: person }), expect: MINE, blank: ['address', 'birthDate'],
  async steps(tab, { check }) {
    await check({ expect: { lastName: 'Testwell', address: ME.address, country: 'USA' } }, 'filled');
    await edit(tab.page); await sleep(10500); await tab.settle();
    await check({ expect: MINE, blank: ['address'] }, 'after the re-checks');
    await tab.fill();
  },
  human: async (page) => { await details(page); await edit(page); },
}];
