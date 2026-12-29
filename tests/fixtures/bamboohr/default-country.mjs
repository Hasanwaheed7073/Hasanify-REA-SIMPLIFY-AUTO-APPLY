import { appPage } from '../../harness/pages.mjs';
import { FABRIC, chooseFabric, typeInto } from './_fabric.mjs';

/**
 * An employer outside the United States: BambooHR preselects the employer's own
 * country, asks for a "Province" in a plain text box and a "Postal Code", and
 * swaps in the State menu once the applicant picks the United States.
 * (Whether the real form keeps a typed province was not checked; it is cleared here.)
 */
const app = `${FABRIC}
function Form() {
  const [f, set] = useForm({ firstName: '', lastName: '', email: '', phone: '', street: '', city: '', state: '', zip: '', country: 'Bahamas', date: '' });
  const t = (k) => ({ value: f[k], set, k });
  const setCountry = useState(() => (k, v) => { set('state', ''); set('country', v); })[0];
  const us = f.country === 'United States';
  return <>
    <Grid>
      <Field label="First Name" name="firstName" id="firstName" required {...t('firstName')} />
      <Field label="Last Name" name="lastName" id="lastName" required {...t('lastName')} />
      <Field label="Email" name="email" id="email" required {...t('email')} />
      <Field label="Phone" name="phone" id="phone" required {...t('phone')} />
      <Field label="Address" name="streetAddress.value" required {...t('street')} />
      <Field label="City" name="city.value" required {...t('city')} />
      {us ? <Menu key="menu" label="State" name="state" options={LISTS.US_STATES} required value={f.state} set={set} /> : <Field key="text" label="Province" name="state.value" required {...t('state')} />}
      <Field label={us ? 'ZIP' : 'Postal Code'} name="zip.value" required {...t('zip')} />
      <Menu label="Country" name="country" options={LISTS.COUNTRIES} required clearable value={f.country} set={setCountry} />
    </Grid>
    <Grid><DateField label="Date Available" placeholder="dd/mm/yyyy" {...t('date')} /></Grid>
  </>;
}
mount(Form, 'Marketing Data Analyst');
`;

export default {
  name: 'BambooHR — employer abroad, its country preselected',
  url: 'https://acme-islands.bamboohr.com/careers/21',
  page: () => appPage(app, { title: 'BambooHR' }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', phone: /512.?555.?0143/, street: /^1200 Barton Springs Rd/, city: 'Austin', state: 'Texas', zip: '78704', country: 'United States', date: '15/03/2027' },
  async human(page) {
    await chooseFabric(page, 'Country', 'United States');
    for (const [label, text] of [['First Name', 'Jordan'], ['Last Name', 'Testwell'], ['Email', 'jordan.testwell@example.com'], ['Phone', '512-555-0143'], ['Address', '1200 Barton Springs Rd'], ['City', 'Austin'], ['ZIP', '78704'], ['Date Available', '15032027']]) await typeInto(page, label, text);
    await chooseFabric(page, 'State', 'Texas');
  },
};
