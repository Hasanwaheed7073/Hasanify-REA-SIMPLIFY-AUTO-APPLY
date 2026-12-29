/**
 * Google Forms with sections: "Next" posts the form and the server answers with the next section
 * (a full page load on /formResponse). The second page must be filled without another button press.
 * The posting itself is from memory (no multi-section form was submitted live).
 */
import { byHand, gform } from './_form.mjs';

const one = [
  { key: 'firstName', t: 'text', q: 'First name', req: true },
  { key: 'lastName', t: 'text', q: 'Last name', req: true },
  { key: 'email', t: 'email', q: 'Email address', req: true },
];
const two = [
  { key: 'city', t: 'text', q: 'City', req: true },
  { key: 'state', t: 'text', q: 'State', req: true },
  { key: 'zip', t: 'text', q: 'Zip code', req: true },
  { key: 'github', t: 'text', q: 'GitHub profile' },
  { key: 'whyUs', t: 'paragraph', q: 'Why do you want to work with us?', req: true },
];
const FORM = '/forms/d/e/1FAIpQLSdBrightwaterLabsExampleForm00000000000000000000000';
const title = 'Brightwater Labs: analyst application';
const next = '[jsname="OCpkoe"]';

export default {
  name: 'Google Forms — two sections (Next loads a new page)',
  url: `https://docs.google.com${FORM}/viewform`,
  page: gform({ title, items: one, page: 1, pages: 2, receipt: false }),
  routes: {
    [`${FORM}/formResponse`]: (req) => {
      const sent = new URLSearchParams(req.postData() ?? '');
      return { body: gform({ title, items: two, page: 2, pages: 2, prior: JSON.parse(sent.get('partialResponse') || '{}'), receipt: false }) };
    },
  },
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', city: 'Austin', state: /^(Texas|TX)$/, zip: '78704', github: 'https://github.com/jordan-testwell-example' },
  blank: ['whyUs'],
  async steps(tab, { check }) {
    await check({ expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' } }, 'section 1');
    await Promise.all([tab.page.waitForNavigation(), tab.page.click(next)]);
    await tab.waitForEngine();
    await tab.waitForRun();
    await tab.settle();
  },
  async human(page) {
    await byHand(page, one, { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com' });
    await Promise.all([page.waitForNavigation(), page.click(next)]);
    await byHand(page, two, { city: 'Austin', state: 'Texas', zip: '78704', github: 'https://github.com/jordan-testwell-example' });
  },
};
