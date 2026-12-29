import { myExperience } from './_pages.mjs';
import { laterLooks, orBlank, person, URL, workday } from './_site.mjs';

/**
 * Certifications, Languages and Websites start empty. The applicant adds entries, and the extension may fill what it knows.
 * It does not know a certificate's number or dates, and two websites with the same address are a mistake.
 */
async function addFour(me) { await me.add('Certifications'); await me.add('Languages'); await me.add('Websites'); await me.add('Websites'); }

export default {
  name: 'Workday — added certifications, languages and websites',
  url: URL,
  page: workday({ steps: [myExperience({ more: true })] }),
  async human(page) {
    const me = person(page);
    await addFour(me);
    await me.search('certification', 'AWS Certified Data Analytics');
    await me.choose('language', 'English'); await me.tick('native'); await me.choose('overall', '4 - Fluent');
    await me.type('url', 'https://jordan.example.com', 1); await me.type('url', 'https://github.com/jordan-testwell-example', 2);
  },
  async steps(tab, { problems }) {
    await addFour(person(tab.page));
    await laterLooks(tab);
    const { 'website1.url': a, 'website2.url': b } = await tab.answers();
    if (a && a === b) problems.push(`website2.url: the same address as website1.url (${a})`);
  },
  expect: {
    certificates: 1, languages: 1, websites: 2,
    'certificate1.certification': orBlank('AWS Certified Data Analytics'), 'language1.language': orBlank('English', 'Spanish'),
    'website1.url': orBlank('https://jordan.example.com', 'https://portfolio.example.com/jordan', 'https://github.com/jordan-testwell-example'),
  },
  blank: ['certificate1.certificationNumber', 'certificate1.issuedDate', 'certificate1.expirationDate'],
};
