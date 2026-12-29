import { comeetPage, contact, formFrame } from './_comeet.mjs';
import { pickResume } from '../bamboohr/_person.mjs';

/**
 * Comeet's contact boxes. The dial code beside the phone box starts on the
 * country the server guessed for the visitor. Somebody who applies from abroad
 * (or through a VPN) gets another code, and "5125550143" becomes a different number.
 */
const variant = (name, country) => ({
  name,
  url: 'https://www.comeet.com/jobs/acme/A1.00B/senior-data-analyst/C2.33D',
  page: () => comeetPage({ country }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: '+15125550143', cv: 'Jordan_Testwell_Resume.pdf', website: /jordan\.example\.com|portfolio\.example\.com/ },
  blank: ['note'],
  async human(page) {
    const frame = await formFrame(page);
    await contact(frame, page, { pickCountry: country !== 'us' });
    await pickResume(frame, '#cv');
    await frame.click('#inputLink');
    await page.keyboard.type('https://jordan.example.com');
  },
});

export default [
  variant('Comeet — contact form, visitor recognised as being in the United States', 'us'),
  variant('Comeet — contact form, visitor recognised as being in another country', 'ie'),
];
