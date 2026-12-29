import { withoutExtension } from '../ashby/_form.mjs';
import { dvinci, fill, URL_FORM } from './_form.mjs';

const mine = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', earliestStartingDate: '15.03.2027' };
const byHand = (page) => fill(page, { ...mine, countryIsoA2: 'Vereinigte Staaten', USA_usState: 'Texas', telephone: '+1 512 555 0143' });

export default [{
  name: 'd.vinci — what the applicant types, clears or chooses afterwards stays that way',
  url: URL_FORM, page: dvinci(),
  async steps(tab, { check }) {
    const { page } = tab;
    await fill(page, { firstName: 'Jo', title: 'Dr.', USA_address2: '', telephone: '+49 40 123456', profileLink: '', earliestStartingDate: '01.04.2027', sourceId: 'Xing', salutation: 'Divers' });
    await page.click('label:has(#extendedUseAccepted0)');
    const now = { firstName: 'Jo', lastName: 'Testwell', title: 'Dr.', address2: '', telephone: '+49 40 123456', profileLink: '', earliestStartingDate: '01.04.2027', sourceId: '12', salutation: 'DIVERSE', extendedUseAccepted: 'false', privacyPolicyAccepted: '' };
    await tab.settle({ quiet: 2500 });
    await check({ expect: now }, 'changed by the applicant');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
    await check({ expect: now }, 'filled again');
  },
  human: byHand,
}, {
  // select2 tells the page about a choice through jQuery only: no "change" event of the browser's own is fired on the <select>.
  name: 'd.vinci — another choice in a list that had been filled stays that way',
  url: URL_FORM, page: dvinci(),
  async steps(tab, { check }) {
    const { page } = tab;
    await fill(page, { USA_usState: 'California' });
    await tab.settle({ quiet: 2500 });
    await check({ expect: { usState: 'CA' } }, 'the applicant chose another state');
    await fill(page, { attachmentFile: '' }); // the next thing to do on this page: attach the documents (the page shows the file name)
    await tab.settle({ quiet: 2500 });
    await check({ expect: { usState: 'CA' } }, 'after attaching the documents');
    await fill(page, { countryIsoA2: 'Deutschland' });
    await tab.settle({ quiet: 2500 });
    await check({ expect: { countryIsoA2: 'DE' } }, 'the applicant chose another country');
    await tab.fill();
    await tab.settle({ quiet: 1500 });
    await check({ expect: { countryIsoA2: 'DE' } }, 'filled again');
  },
  human: byHand,
}, {
  name: 'd.vinci — the form is filled without pressing the button',
  url: URL_FORM, page: dvinci(), auto: true,
  expect: mine,
  async human(page, tab) { await withoutExtension(page, tab); await fill(page, mine); },
}];
