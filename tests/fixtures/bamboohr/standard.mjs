import { appPage } from '../../harness/pages.mjs';
import { FABRIC, UPLOAD_ROUTE, chooseFabric, chooseRadio, typeInto } from './_fabric.mjs';
import { RESUME } from '../../harness/profile.mjs';

/**
 * BambooHR's built-in questions for a United States company: address with the
 * State menu, uploads, date, pay, links, education, referral, references and
 * the voluntary self-identification block.
 */
const app = `${FABRIC}
const START = { nickname_hpcsaf: '', firstName: '', lastName: '', email: '', phone: '', street: '', city: '', state: '', zip: '', country: 'United States', cover: '', resume: '', date: '', desiredPay: '', websiteUrl: '', linkedinUrl: '', education: '', school: '', referredBy: '', references: '', authorized: '', sponsorship: '', gender: '', ethnicity: '', veteran: '', veteranTypes: [] };
function Form() {
  const [f, set] = useForm(START);
  const t = (k) => ({ value: f[k], set, k });
  return <>
    <Honeypot value={f.nickname_hpcsaf} set={set} />
    <Grid>
      <Field label="First Name" name="firstName" id="firstName" required {...t('firstName')} />
      <Field label="Last Name" name="lastName" id="lastName" required {...t('lastName')} />
      <Field label="Email" name="email" id="email" required {...t('email')} />
      <Field label="Phone" name="phone" id="phone" required {...t('phone')} />
      <Field label="Address" name="streetAddress.value" required {...t('street')} />
      <Field label="City" name="city.value" required {...t('city')} />
      {f.country === 'United States' ? <Menu key="menu" label="State" name="state" options={LISTS.US_STATES} required value={f.state} set={set} /> : <Field key="text" label="Province" name="state.value" required {...t('state')} />}
      <Field label={f.country === 'United States' ? 'ZIP' : 'Postal Code'} name="zip.value" required {...t('zip')} />
      <Menu label="Country" name="country" options={LISTS.COUNTRIES} required clearable value={f.country} set={set} />
    </Grid>
    <Grid>
      <Upload title="Cover Letter" name="cover" set={set} />
      <Upload title="Resume" name="resume" required set={set} />
      <DateField label="Date Available" required {...t('date')} />
      <Field label="Desired Pay" name="desiredPay" id="desiredPay" required {...t('desiredPay')} />
      <Field label="Website, Blog or Portfolio" name="websiteUrl" id="websiteUrl" {...t('websiteUrl')} />
      <Field label="LinkedIn URL" name="linkedinUrl" id="linkedinUrl" {...t('linkedinUrl')} />
    </Grid>
    <Grid>
      <Menu label="Highest Education Obtained" name="education" id="educationLevelId" options={LISTS.EDUCATION} required value={f.education} set={set} />
      <Field label="College/University" name="educationInstitutionName" id="educationInstitutionName" {...t('school')} />
    </Grid>
    <Grid>
      <Field label="Who referred you for this position?" name="referredBy" id="referredBy" {...t('referredBy')} />
      <Field label="References (Name, Company, and Contact Info)" name="references" id="references" long {...t('references')} />
    </Grid>
    <Grid>
      <Radios q="Are you legally authorized to work in the United States?" name="customQuestionAnswers.yes_no_1528" required {...t('authorized')} />
      <Radios q="Will you now or in the future require sponsorship for employment?" name="customQuestionAnswers.yes_no_1529" required {...t('sponsorship')} />
    </Grid>
    <Grid>
      <Menu label="Gender" name="gender" id="genderId" options={LISTS.GENDER} search={false} value={f.gender} set={set} />
      <Menu label="Ethnicity" name="ethnicity" id="ethnicityId" options={LISTS.ETHNICITY} value={f.ethnicity} set={set} />
      <Radios q="Veteran Status" name=":r9:" options={['Decline to Answer', 'Not a Veteran', 'Veteran']} ids={['declineToAnswer', 'notVeteran', 'veteran']} {...t('veteran')} />
      {f.veteran === 'veteran' && <Menu label="Veteran Status" name="veteranTypes" id="veteranStatusId" options={LISTS.VETERAN_TYPES} multi required value={f.veteranTypes} set={set} />}
    </Grid>
  </>;
}
mount(Form, 'Senior Data Analyst');
`;

export default {
  name: 'BambooHR — built-in questions with Fabric menus (US address)',
  url: 'https://acme.bamboohr.com/careers/128',
  page: () => appPage(app, { title: 'BambooHR' }),
  routes: UPLOAD_ROUTE,
  expect: {
    firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/,
    street: /^1200 Barton Springs Rd/, city: 'Austin', state: 'Texas', zip: '78704', country: 'United States',
    resume: '88120:Jordan_Testwell_Resume.pdf', date: '03/15/2027', desiredPay: /110,?000/,
    websiteUrl: /jordan\.example\.com|portfolio\.example\.com/, linkedinUrl: /linkedin\.com\/in\/jordan-testwell-example/,
    education: 'College - Master of Science', school: 'University of Texas at Austin',
    authorized: 'Yes', sponsorship: 'No', gender: 'Female', ethnicity: 'Asian', veteran: 'notVeteran',
  },
  /** The assistant's "filled" count must include every box it filled, also those whose id changed. */
  async steps(tab, { problems }) {
    const a = await tab.answers();
    const done = Object.keys(a).filter((k) => k !== 'country' && String(a[k] ?? '') !== '').length;
    const { filled } = await tab.summary();
    if (filled < done) problems.push(`assistant: reports ${filled} filled fields, the form has ${done}`);
  },
  // Nobody referred Jordan and the profile holds no references.
  blank: ['nickname_hpcsaf', 'referredBy', 'references', 'veteranTypes'],
  async human(page, tab) {
    for (const [label, text] of [['First Name', 'Jordan'], ['Last Name', 'Testwell'], ['Email', 'jordan.testwell@example.com'], ['Phone', '512-555-0143'], ['Address', '1200 Barton Springs Rd'], ['City', 'Austin'], ['ZIP', '78704'], ['Date Available', '03152027'], ['Desired Pay', '110000'], ['Website, Blog or Portfolio', 'https://jordan.example.com'], ['LinkedIn URL', 'https://www.linkedin.com/in/jordan-testwell-example'], ['College/University', 'University of Texas at Austin']]) await typeInto(page, label, text);
    await chooseFabric(page, 'State', 'Texas');
    await chooseFabric(page, 'Highest Education Obtained', 'College - Master of Science');
    await chooseFabric(page, 'Gender', 'Female');
    await chooseFabric(page, 'Ethnicity', 'Asian');
    await chooseRadio(page, 'Are you legally authorized to work in the United States?', 'Yes');
    await chooseRadio(page, 'Will you now or in the future require sponsorship for employment?', 'No');
    await chooseRadio(page, 'Veteran Status', 'Not a Veteran');
    // The file dialog itself can't be driven: hand the file to the input as Chrome would after the dialog.
    await page.evaluate((r) => {
      const input = document.querySelector('input[type=file][required]');
      const dt = new DataTransfer();
      dt.items.add(new File([atob(r.dataUrl.split(',')[1])], r.fileName, { type: r.mimeType }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, RESUME);
    await page.waitForFunction(() => window.__answers().resume);
  },
};
