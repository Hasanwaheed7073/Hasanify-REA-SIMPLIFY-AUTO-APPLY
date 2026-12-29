/** Traffit: country and city lists that ask the server, a notice period to choose, a Polish form with a trap, and lists the applicant answered. */
import { pickResume } from '../bamboohr/_person.mjs';
import { by, traffit } from './_form.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (i) => `dynamic_form_properties_1366_${5626 + i}`;
const type = async (p, i, text) => { await p.click(`#${at(i)}`); await p.keyboard.type(text); };
const retype = async (p, i, text) => { await p.click(`#${at(i)}`); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); if (text) await p.keyboard.type(text); };
const choose = async (p, i, text) => { await by.open(p, at(i)); await by.pick(p, at(i), text); };
/** The country, then the city: typed by name, the right one is further down the list. */
const land = async (p, i, name) => { await by.open(p, `${at(i)}_country`); await p.keyboard.type(name); await by.pick(p, `${at(i)}_country`, name); };
const town = async (p, i, city, look = 0) => { await by.open(p, at(i)); await p.keyboard.type(city.split(',')[0], { delay: 90 }); await wait(look); await by.pick(p, at(i), city, true); };
const place = async (p, i, name, city) => { await land(p, i, name); await wait(300); await town(p, i, city); };
/** The same without the mouse: type, wait for the list, Enter. The list then takes the cursor out of its box by itself. */
const byKeys = async (p, id, text) => { await p.focus(`#${id}-selectized`); await wait(400); await p.keyboard.type(text); await p.waitForFunction((i, t) => { const s = document.getElementById(i).selectize; return !s.loading && s.$active?.text().startsWith(t); }, {}, id, text); await wait(500); await p.keyboard.press('Enter'); await wait(300); };

const NOTICE = [[10, '1 month'], [8, '1 week'], [9, '2 weeks'], [11, '3 months'], [7, 'Immediately'], [12, 'More than 3 months']];
const contact = (words) => [
  { key: 'first', type: 'text', sid: 'firstName', label: words[0], required: true }, { key: 'last', type: 'text', sid: 'lastName', label: words[1], required: true },
  { key: 'email', type: 'text', sid: 'email', label: words[2], required: true }, { key: 'mobile', type: 'text', sid: 'mobile', label: words[3], required: true }, { key: 'cv', type: 'file', label: 'CV', required: true }];
const CONSENT = ['I hereby agree for processing of my personal data, provided in application documentation, for conducting the current recruitment process.', 'I hereby agree for processing of my personal data, provided in application documentation, for the purpose of future recruitment processes.'];
const english = traffit({
  company: 'Acme Arcade', job: 'Business Development Lead US', token: '5d3a88485731220c5dbb627ef8c57b57796a3aaa', consents: CONSENT,
  fields: [...contact(['First name', 'Last name', 'E-mail', 'Mobile']), { key: 'place', type: 'place', label: 'Location', required: true },
    { key: 'salary', type: 'text', sid: 'financial_expectations', label: 'What are your financial expectations (gross or net, including currency)?', required: true },
    { key: 'start', type: 'list', sid: 'availability', label: 'When are you ready to start cooperation with us?', required: true, options: NOTICE },
    { key: 'referrer', type: 'text', label: 'Do you have a recommendation from one of us? If so please let us know the name and surname of that person.' }, { key: 'more', type: 'area', label: 'If you have anything you\'d like to add, feel free to do that here ;)' }],
});
/** The same with nothing but the contact data and the place. */
const short = traffit({ company: 'Acme Arcade', job: 'Community Manager US', token: '88485731220c5dbb627ef8c57b57796a375d3bbb', consents: CONSENT, fields: [...contact(['First name', 'Last name', 'E-mail', 'Mobile']), { key: 'place', type: 'place', label: 'Location', required: true }] });
const me = { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', mobile: /512\D?555\D?0143$/, cv: 'Jordan_Testwell_Resume.pdf' };
const contactByHand = async (p, first = 'Jordan', mobile = '+1 512 555 0143') => { await p.waitForSelector('.main__form:not(.main__form--hidden)'); await type(p, 0, first); await type(p, 1, 'Testwell'); await type(p, 2, 'jordan.testwell@example.com'); if (mobile) await type(p, 3, mobile); await pickResume(p, `#${at(4)}`); };
const AUSTIN = 'Austin, undefined, Texas';
const none = { consent0: 'false', consent1: 'false' };

export default [
  {
    name: 'Traffit — country and city from the server\'s lists, salary with currency, a notice period to choose', ...english,
    // Two weeks' notice, or the date in the profile: 15 March, eleven weeks from now.
    expect: { ...me, ...none, country: 'United States', city: 'Austin, Texas', salary: /110[,.\s]?000.*(?:USD|\$)|(?:USD|\$).*110[,.\s]?000/, start: (v) => ['2 weeks', '3 months'].includes(v) }, blank: ['referrer', 'more'],
    async steps(tab, { problems }) {
      const info = (await tab.engine(() => globalThis.HasanifyPage.info()))[0];
      if (!/^acme ?arcade$/i.test(info.company) || info.title !== 'Business Development Lead US' || !info.ats) problems.push(`read as "${info.title}" at "${info.company}" on "${info.ats}"`);
    },
    async human(p) { await contactByHand(p); await place(p, 5, 'United States', AUSTIN); await type(p, 6, '110,000 USD gross a year'); await choose(p, 7, '2 weeks'); },
  },
  {
    name: 'Traffit — a Polish form: lists of words, a language level, a typed date, a trap',
    ...traffit({
      company: 'Acme Arcade', job: 'Starszy analityk danych', lang: 'pl', token: '2974f8456b1c4289869289799345baeb67696bbb', trap: true, title: 'Dane kandydata',
      consents: ['Wyrażam zgodę na przetwarzanie moich danych osobowych w celu prowadzenia rekrutacji na aplikowane przeze mnie stanowisko.', 'Wyrażam zgodę na przetwarzanie moich danych osobowych w celu przyszłych rekrutacji.', 'Zapoznałem się z klauzulą informacyjną.'],
      fields: [...contact(['Imię', 'Nazwisko', 'E-mail', 'Telefon komórkowy']),
        { key: 'contract', type: 'many', label: 'Preferowana forma zatrudnienia', required: true, options: [[228, 'B2B'], [227, 'Umowa o pracę'], [229, 'Umowa zlecenie']] },
        { key: 'source', type: 'list', label: 'Skąd o nas wiesz?', options: [[339, 'Ogłoszenie o pracę (Rocket Jobs)'], [244, 'Ogłoszenie o pracę (LinkedIn)'], [245, 'Ogłoszenie o pracę (No Fluff Jobs)'], [241, 'Z polecenia'], [248, 'Z Social Mediów']] },
        { key: 'english', type: 'list', label: 'Język angielski', required: true, options: [[269, 'C2 - Biegły'], [268, 'C1 - Zaawansowany'], [267, 'B2 - Ponad Średniozaawansowany'], [266, 'B1 - Średniozaawansowany'], [265, 'A2 - Podstawowy'], [264, 'A1 - Początkujący']] },
        { key: 'salary', type: 'text', sid: 'financial_expectations', label: 'Jakie są Twoje oczekiwania finansowe (UoP/UZ brutto, B2B netto) w PLN?', required: true },
        { key: 'notice', type: 'list', sid: 'availability', label: 'Od kiedy możesz rozpocząć z nami współpracę?', required: true, options: [[235, 'Natychmiast'], [234, '1 tydzień'], [233, '2 tygodnie'], [232, '1 miesiąc'], [231, '3 miesiące'], [230, 'Więcej niż 3 miesiące']] },
        { key: 'date', type: 'date', label: 'Data możliwego rozpoczęcia pracy', required: true }],
    }),
    expect: { ...me, ...none, consent2: 'false', all: 'false', source: 'Ogłoszenie o pracę (LinkedIn)', english: 'C2 - Biegły', salary: (v) => !/110/.test(v) || /USD|\$/.test(v), notice: (v) => ['2 tygodnie', '3 miesiące'].includes(v), date: '2027/03/15' }, blank: ['contract', 'trap'],
    async human(p) { await contactByHand(p); await choose(p, 6, 'Ogłoszenie o pracę (LinkedIn)'); await choose(p, 7, 'C2 - Biegły'); await choose(p, 9, '2 tygodnie'); await type(p, 10, '2027/03/15'); await p.keyboard.press('Tab'); },
  },
  {
    name: 'Traffit — lists and boxes the applicant changed or emptied stay that way', ...english,
    expect: { first: 'Jo', last: 'Testwell', country: 'Canada', city: 'Toronto, Ontario', start: 'More than 3 months', salary: '95,000 CAD', consent0: 'true' }, blank: ['mobile', 'referrer', 'more'],
    async steps(tab, { check }) {
      const p = tab.page, mine = { expect: { first: 'Jo', country: 'Canada', city: 'Toronto, Ontario', start: 'More than 3 months', salary: '95,000 CAD', consent0: 'true' }, blank: ['mobile'] };
      await tab.settle();
      await retype(p, 0, 'Jo'); await retype(p, 3, ''); await retype(p, 6, '95,000 CAD'); await choose(p, 7, 'More than 3 months'); await land(p, 5, 'Canada');
      await tab.settle({ quiet: 1500 }); // the city list is new now: Hasanify may look into it, the applicant waits
      await check({ blank: ['city'] }, 'the applicant chose Canada, the address in the profile is in Texas');
      await town(p, 5, 'Toronto, undefined, Ontario'); await p.click('label[for=dynamic_form_provisions_1]');
      await wait(2500); await check(mine, 'two seconds later, nobody pressed Autofill');
      await tab.fill(); await tab.settle({ quiet: 1500 });
    },
    async human(p) { await contactByHand(p, 'Jo', ''); await type(p, 6, '95,000 CAD'); await choose(p, 7, 'More than 3 months'); await place(p, 5, 'Canada', 'Toronto, undefined, Ontario'); await p.click('label[for=dynamic_form_provisions_1]'); },
  },
  {
    name: 'Traffit — country, city and notice were answered before Autofill is pressed', ...english,
    expect: { ...me, ...none, country: 'United States', city: 'Portland, Oregon', start: '1 month' },
    async before(tab) { const p = tab.page; await p.waitForSelector('.main__form:not(.main__form--hidden)'); await place(p, 5, 'United States', 'Portland, undefined, Oregon'); await choose(p, 7, '1 month'); await wait(500); },
    async human(p) { await contactByHand(p); await place(p, 5, 'United States', 'Portland, undefined, Oregon'); await choose(p, 7, '1 month'); },
  },
  {
    name: 'Traffit — the city was chosen with the keyboard just before Autofill is pressed', ...short,
    expect: { ...me, ...none, country: 'United States', city: 'Portland, Oregon' },
    async before(tab) { const p = tab.page; await p.waitForSelector('.main__form:not(.main__form--hidden)'); await byKeys(p, `${at(5)}_country`, 'United States'); await byKeys(p, at(5), 'Portland'); },
    async steps(tab, { check }) {
      await check({ expect: { country: 'United States', city: 'Portland, Oregon' } }, 'right after Autofill');
      await tab.page.click('h1'); await wait(500); // the page has the answer again once the box has lost the cursor
    },
    async human(p) { await contactByHand(p); await byKeys(p, `${at(5)}_country`, 'United States'); await byKeys(p, at(5), 'Portland'); },
  },
  {
    name: 'Traffit — the applicant picks the country after Autofill: which of the eighteen towns called Austin?', ...short,
    expect: { country: 'United States', city: 'Austin, Texas' },
    async steps(tab) { await tab.settle(); await land(tab.page, 5, 'United States'); await tab.settle({ quiet: 2500 }); },
    async human(p) { await p.waitForSelector('.main__form:not(.main__form--hidden)'); await place(p, 5, 'United States', AUSTIN); },
  },
  {
    name: 'Traffit — the country was picked before Autofill is pressed', ...short,
    expect: { country: 'United States', city: 'Austin, Texas' },
    async before(tab) { const p = tab.page; await p.waitForSelector('.main__form:not(.main__form--hidden)'); await land(p, 5, 'United States'); await wait(500); },
    async human(p) { await p.waitForSelector('.main__form:not(.main__form--hidden)'); await place(p, 5, 'United States', AUSTIN); },
  },
  {
    name: 'Traffit — the applicant types the city while Hasanify is looking for one', ...short,
    expect: { country: 'Canada', city: 'Toronto, Ontario' },
    async steps(tab, { problems }) {
      const p = tab.page, box = `#${at(5)}-selectized`;
      await tab.settle(); await land(p, 5, 'Canada'); await wait(2600);
      await by.open(p, at(5)); await p.keyboard.type('Toronto', { delay: 90 }); await wait(300);
      const typed = await p.$eval(box, (el) => el.value); if (typed !== 'Toronto') problems.push(`the applicant typed "Toronto" and the box holds "${typed}"`);
      await wait(1200); await Promise.race([by.pick(p, at(5), 'Toronto, undefined, Ontario', true).catch(() => {}), wait(10000)]); await tab.settle({ quiet: 1500 });
    },
    async human(p) { await p.waitForSelector('.main__form:not(.main__form--hidden)'); await land(p, 5, 'Canada'); await wait(2600); await town(p, 5, 'Toronto, undefined, Ontario', 1500); },
  },
];
