/** Webcruiter's application form. From memory (see _form.mjs): ordinary Norwegian captions, and names in English like the one that is known (Start.Email). */
import { select, sleep, write } from '../jobylon/_tools.mjs';
import { area, cv, list, section, text, tick } from './_form.mjs';

const url = 'https://candidate.webcruiter.com/cv?advertid=5229190417&link_source_id=2000';
const LANDS = ['Danmark', 'Finland', 'Norge', 'Polen', 'Storbritannia', 'Sverige', 'Tyskland', 'USA'];
const LETTER = 'Dear Hiring Team,', DAY = 'dd.mm.åååå';
const person = section('Personalia', text('Person.FirstName', 'Fornavn') + text('Person.LastName', 'Etternavn') + text('Person.Email', 'E-postadresse', { type: 'email' }) + text('Person.MobilePhone', 'Mobiltelefon', { type: 'tel' }) + text('Person.Address', 'Adresse') + text('Person.ZipCode', 'Postnummer') + text('Person.City', 'Poststed') + list('Person.Country', 'Land', LANDS) + text('Person.BirthDate', 'Fødselsdato', { hint: DAY }) + list('Person.Gender', 'Kjønn', ['Kvinne', 'Mann', 'Annet', 'Ønsker ikke å oppgi']));
const job = section('Arbeidserfaring', text('Work.Employer', 'Arbeidsgiver') + text('Work.Title', 'Stillingstittel') + text('Work.StartDate', 'Startdato', { hint: DAY }) + text('Work.EndDate', 'Sluttdato', { hint: DAY }) + tick('Work.Current', 'Jeg jobber her fortsatt'));
const school = section('Utdanning', text('Education.School', 'Skole / studiested') + text('Education.Degree', 'Grad') + text('Education.Subject', 'Fagområde'));
const more = section('Søknad', area('Application.Text', 'Søknadstekst') + text('Application.Notice', 'Oppsigelsestid') + text('Application.Available', 'Når kan du tiltre stillingen?', { hint: DAY }) + text('Application.Salary', 'Lønnskrav') + list('Application.Source', 'Hvor så du stillingen utlyst?', ['Finn.no', 'NAV', 'LinkedIn', 'Webcruiter', 'Annet']) + list('Application.Permit', 'Har du arbeidstillatelse i Norge?', ['Ja', 'Nei']));

const ME = { FirstName: 'Jordan', LastName: 'Testwell', Email: 'jordan.testwell@example.com', MobilePhone: /^(?:\+?1)?5125550143$/, Address: /1200 Barton Springs Rd/, ZipCode: '78704', City: 'Austin', Country: 'USA', Gender: 'Kvinne' };
const type = async (page, part, values) => { for (const [k, v] of Object.entries(values)) await write(page, `[name="${part}.${k}"]`, v); };
const details = async (page) => { await type(page, 'Person', { FirstName: 'Jordan', LastName: 'Testwell', Email: ME.Email, MobilePhone: '+15125550143', Address: '1200 Barton Springs Rd', ZipCode: '78704', City: 'Austin' }); await select(page, '[name="Person.Country"]', 'USA'); await select(page, '[name="Person.Gender"]', 'Kvinne'); };
const edit = async (page) => { await write(page, '[name="Person.FirstName"]', 'Jo'); await write(page, '[name="Person.Address"]', ''); await select(page, '[name="Person.Country"]', 'Norge'); };
const MINE = { FirstName: 'Jo', LastName: 'Testwell', Country: 'Norge' };

export default [{
  name: 'Webcruiter — personal details with Norwegian captions, date of birth left alone',
  url, page: cv({ form: person }), expect: ME, blank: ['BirthDate'], human: details,
}, {
  name: 'Webcruiter — a job and a school under "Arbeidserfaring" and "Utdanning"',
  url, page: cv({ form: job + school }),
  expect: { Employer: 'Northwind Analytics', Title: 'Senior Data Analyst', StartDate: /^(?:0?1\.)?0?3\.2021$/, Current: 'ticked', School: 'University of Texas at Austin', Degree: /Master/, Subject: 'Statistics' }, blank: ['EndDate'],
  async human(page) { await type(page, 'Work', { Employer: 'Northwind Analytics', Title: 'Senior Data Analyst', StartDate: '01.03.2021' }); await page.click('[name="Work.Current"]'); await type(page, 'Education', { School: 'University of Texas at Austin', Degree: 'Master of Science', Subject: 'Statistics' }); },
}, {
  name: 'Webcruiter — application text, notice period, start date and source; the work permit is left',
  url, page: cv({ form: more }),
  expect: { Text: (v) => (v ?? '').startsWith(LETTER), Notice: /^2 (?:weeks|uker)$/i, Available: '15.03.2027', Source: 'LinkedIn', Salary: (v) => !v || /110[ .,]?000/.test(v) }, blank: ['Permit'],
  async human(page) { await type(page, 'Application', { Text: LETTER, Notice: '2 uker', Available: '15.03.2027' }); await select(page, '[name="Application.Source"]', 'LinkedIn'); },
}, {
  name: 'Webcruiter — changed and cleared answers stay that way, also after pressing Autofill again',
  url, page: cv({ form: person }), expect: MINE, blank: ['Address', 'BirthDate'],
  async steps(tab, { check }) {
    await check({ expect: { FirstName: 'Jordan', Address: ME.Address, Country: 'USA' } }, 'filled');
    await edit(tab.page); await sleep(10500); await tab.settle();
    await check({ expect: MINE, blank: ['Address'] }, 'after the re-checks');
    await tab.fill();
  },
  human: async (page) => { await details(page); await edit(page); },
}];
