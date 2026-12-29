import { callable, dvinci, fill, URL_FORM } from './_form.mjs';

const salary = `<div class="form-group"><label for="desiredSalary" class="control-label col-md-3">Gehaltsvorstellung:<span class="required-mark" aria-hidden="true">*</span></label><div class="col-md-6"><input type="text" class="form-control" name="desiredSalary" id="desiredSalary" value="" required="required"></div></div>
<div class="form-group"><label for="screeningQuestion.5" class="control-label col-md-3">Über welchen Mitarbeiter wurden Sie geworben:</label><div class="col-md-6"><div><input type="text" name="screeningQuestion.5" value="" maxlength="255" class="form-control" id="screeningQuestion.5"></div></div></div>`;
const sorry = { privacyPolicyAccepted: '', extendedUseAccepted: '', photoId: '', comment: '', 'screeningQuestion.5': '' };
const common = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', earliestStartingDate: '15.03.2027', sourceId: '14', attachmentIds: 'Jordan_Testwell_Resume.pdf',
  profileLink: /linkedin\.com\/in\/jordan|jordan\.example\.com|portfolio\.example\.com/, desiredSalary: /^\$?110[.,]?000\b/, salutation: (v) => !v || v === 'FEMALE' };
const mine = { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', profileLink: 'https://www.linkedin.com/in/jordan-testwell-example', earliestStartingDate: '15.03.2027', desiredSalary: '110000 USD', sourceId: 'LinkedIn', attachmentFile: '' };

/** The applicant living in Germany: d.vinci then shows its German address block, where the boxes are named the other way round. */
const german = { personal: { phone: '15112345678', phoneCountryCode: '+49', address: { line1: 'Lindenstraße 12', line2: 'c/o Beispiel', city: 'Kiel', state: 'Schleswig-Holstein', postalCode: '24103', country: 'Germany' } } };

export default [{
  name: 'd.vinci — German form: select2 lists, address block of the country, one box for all documents',
  url: URL_FORM, page: dvinci({ extra: salary }),
  async steps(tab, { problems }) {
    const [info] = await tab.engine(() => globalThis.HasanifyPage.info());
    // The page's title is "Bewerbungsformular für <job>", its heading the job alone; the employer stands in the address and in <meta name="tenantId">.
    if (/d ?vinci/i.test(info.company) || info.title !== 'Datenanalyst (m/w/d) im Controlling') problems.push(`the page is read as ${JSON.stringify({ title: info.title, company: info.company, ats: info.ats })}`);
  },
  expect: { ...common, countryIsoA2: 'US', address1: '1200 Barton Springs Rd', address2: 'Apt 4B', city: 'Austin', usState: 'TX', zipCode: '78704', telephone: callable },
  blank: Object.keys(sorry),
  human: (page) => fill(page, { ...mine, countryIsoA2: 'Vereinigte Staaten', USA_address1: '1200 Barton Springs Rd', USA_address2: 'Apt 4B', USA_city: 'Austin', USA_usState: 'Texas', USA_zipCode: '78704', telephone: '+1 512 555 0143' }),
}, {
  name: 'd.vinci — an applicant living in Germany: "Adresszusatz" and "Straße" are named the other way round',
  url: URL_FORM, page: dvinci({ extra: salary }), profile: german,
  expect: { ...common, countryIsoA2: 'DE', address1: 'c/o Beispiel', address2: 'Lindenstraße 12', city: 'Kiel', zipCode: '24103', telephone: (v) => /^(?:\+49|0049|0)?15112345678$/.test(v.replace(/[ ()/-]/g, '').replace(/^\+490/, '+49')) && /^(?:\+|0)/.test(v) },
  blank: Object.keys(sorry),
  human: (page) => fill(page, { ...mine, countryIsoA2: 'Deutschland', ADDRESS_1_address1: 'c/o Beispiel', ADDRESS_1_address2: 'Lindenstraße 12', ADDRESS_1_zipCode: '24103', ADDRESS_1_city: 'Kiel', telephone: '+49 151 12345678' }),
}];
