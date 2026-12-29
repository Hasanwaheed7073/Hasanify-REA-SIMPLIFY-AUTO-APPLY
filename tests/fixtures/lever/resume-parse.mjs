import { sleep } from '../../harness/browser.mjs';
import { STANDARD, leverPage, parseResume, person, place, searchLocations, url } from './_lever.mjs';

/**
 * Lever reads an attached resume on its server and then overwrites every standard box that did not see a
 * change or paste event. Boxes it found nothing for are cleared. Here the resume still names an old city.
 * (The hidden selectedLocation is overwritten for everybody, also for a person, so it is not checked here.)
 */
const read = { name: 'JORDAN TESTWELL', email: 'jordan.old@example.com', phone: '(214) 555-0199', position: 'Contoso Retail', location: place('Dallas, TX, USA'), links: [{ domain: 'linkedin.com', url: 'https://linkedin.com/in/old-link' }] };
const noCity = parseResume({ ...read, location: undefined }, 800); // no city found in the file: Lever then empties the box
const fields = {
  expect: {
    resume: 'Jordan_Testwell_Resume.pdf', name: /^Jordan (Lee )?Testwell$/, email: 'jordan.testwell@example.com', phone: /512.?555.?0143/, org: 'Northwind Analytics',
    location: 'Austin, TX, USA', 'urls[LinkedIn]': 'https://www.linkedin.com/in/jordan-testwell-example',
  },
};
const parsed = (page) => page.waitForFunction(() => window.__parsed, { timeout: 20000 });
async function byHand(page) {
  const me = person(page);
  await me.type('name', 'Jordan Testwell'); await me.type('email', 'jordan.testwell@example.com'); await me.type('phone', '512-555-0143');
  await me.location('Austin', 'Austin, TX, USA'); await me.type('org', 'Northwind Analytics');
  await me.type('urls[LinkedIn]', 'https://www.linkedin.com/in/jordan-testwell-example');
  await page.keyboard.press('Tab');
  return me;
}

export default [
  {
    name: 'Lever — the resume is read while the form is being filled',
    url, page: leverPage(STANDARD), ...fields,
    routes: { '/searchLocations': searchLocations, '/parseResume': parseResume(read, 3000) },
    steps: async (tab) => { await parsed(tab.page); await sleep(8000); await tab.settle(); }, // time for the extension's own re-checks
    human: async (page) => { const me = await byHand(page); await me.attachResume(); await parsed(page); },
  },
  {
    name: 'Lever — the applicant swaps the resume a little later',
    url, page: leverPage(STANDARD), ...fields,
    routes: { '/searchLocations': searchLocations, '/parseResume': parseResume(null, 300) },
    steps: async (tab) => {
      await sleep(12000); await tab.settle(); // all of the extension's re-checks are over
      tab.routes['/parseResume'] = noCity;
      await person(tab.page).attachResume(); await parsed(tab.page); await sleep(3000); await tab.settle();
    },
    human: async (page, tab) => {
      const me = person(page);
      await me.attachResume(); await page.waitForFunction(() => document.querySelector('.resume-upload-failure').style.display !== 'none');
      await byHand(page); tab.routes['/parseResume'] = noCity; await me.attachResume(); await parsed(page);
    },
  },
];
