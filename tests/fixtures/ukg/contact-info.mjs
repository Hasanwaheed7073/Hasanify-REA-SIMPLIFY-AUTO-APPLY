/**
 * UKG Pro Recruiting, signed in: the applicant's own page, dialog "Edit contact information".
 * This is where the address and phone number of a standard application come from. It needs an
 * account, so it was never seen live: fields, names, labels, order and behaviour are taken from the
 * site's public script (ContactInformationForm), the list of countries and states is invented.
 * The account already has a name. The address fields do not exist until a country is chosen; then
 * the site asks its server for the states and adds the whole block, "State / Province" included.
 */
import { appPage } from '../../harness/pages.mjs';
import { BOARD, HEAD, IGNITE, choose, type } from './_ignite.mjs';

const COUNTRIES = ['Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'Denmark', 'Finland', 'France', 'Germany', 'India', 'Ireland', 'Italy', 'Japan', 'Mexico', 'Netherlands', 'New Zealand', 'Norway', 'Philippines', 'Poland', 'Portugal', 'Spain', 'Sweden', 'Switzerland', 'United Arab Emirates', 'United Kingdom', 'United States', 'United States Minor Outlying Islands'];
const STATES = 'AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map((s) => ({ Code: s.slice(0, 2), Name: s.slice(3) }));

const page = () => appPage(`${IGNITE}
const EMPTY = 'Select to enter an address ...', COUNTRIES = ${JSON.stringify(COUNTRIES)};
const COUNTRY = [{ value: EMPTY, label: EMPTY }, ...COUNTRIES.map((label, i) => ({ value: '7d0c2f1e-0000-4000-8000-0000000000' + (10 + i), label }))];
const named = (...names) => names.map((label, i) => ({ value: { Id: String(i + 1), Name: label }, label }));
const PREFIX = named('Dr.', 'Miss', 'Mr.', 'Mrs.', 'Ms.', 'Mx.'), SUFFIX = [{ value: { Id: '', Name: '' }, label: 'Choose...' }, ...named('II', 'III', 'Jr.', 'Sr.')];
let state = { firstName: 'Jordan', lastName: 'Testwell', preferredName: '', middleName: '', formerName: '', primaryPhone: '', secondaryPhone: '', address1: '', address2: '', city: '', postalCode: '', willingToRelocate: false }, redraw;
const set = (part) => { state = { ...state, ...part }; redraw?.((n) => n + 1); };
window.__answers = () => { const { title, suffix, country, state: st, stateOptions, open, ...rest } = state; return { ...rest, title: title?.Name, suffix: suffix?.Name, country: country && COUNTRY.find((c) => c.value === country).label, state: st?.Code }; };
async function pickCountry(id) {
  if (id === EMPTY) return set({ country: undefined });
  const stateOptions = await (await fetch('/HOL1006HLAB/JobBoard/UpdateStates?countryId=' + id)).json();
  set({ country: id, stateOptions: stateOptions.map((s) => ({ value: s, label: s.Name })), state: { Code: '', Name: '' } });
}
const Text = ({ k, name = k, label, test, ...p }) => <Container label={label} data-automation={test ?? 'personal-information-' + k + '-field'} right-margin=""><Input type="text" name={name} value={state[k]} onChange={(e) => set({ [k]: e.detail.value })} {...p} /></Container>;
const Group = ({ children }) => <ukg-input-group><div className="row-flex">{children}</div></ukg-input-group>;
const Head = ({ text, test }) => <U tag="ukg-section-header" heading={text} heading-level="3" className="ukg_sys_text_heading_xs_onLight" data-automation={test} />;
function App() {
  [, redraw] = useState(0);
  return <><Header /><main><h1>Jordan Testwell</h1><section className="contact-information"><span>jordan.testwell@example.com</span> <U tag="ukg-button" id="edit-contact" aria-label="Edit contact information" on={{ click: () => set({ open: true }) }}>Edit</U></section></main>
    <U tag="ukg-modal" id="edit-contact-info-modal" data-automation="edit-contact-info-modal" open={!!state.open}><U tag="ukg-nav-header" heading="Edit contact information" /><div className="edit-contact-info-modal-content">
      <form onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }} noValidate data-automation="contact-information-panel">
        <div className="personal-information-form-container"><Head text="Personal information" test="personal-information-form-header" />
          <div className="title"><Field label="Title" size="extra-small" data-automation="personal-information-title-field"><Select slot="input" header="Title" data-automation="prefix-dropdown" options={PREFIX} value={state.title} onChange={(v) => set({ title: v })} /></Field></div>
          <Group><Text k="firstName" label="First name" maxlength="50" required data-automation="first-name-textbox" /><Text k="preferredName" label="Preferred name" maxlength="50" data-automation="preferred-name-textbox" /><Text k="middleName" label="Middle" maxlength="50" data-automation="middle-name-textbox" /></Group>
          <Group><Text k="lastName" label="Last name" maxlength="50" required data-automation="last-name-textbox" /><Container label="Suffix" data-automation="personal-information-suffix-field"><Select header="Suffix" data-automation="suffix-dropdown" options={SUFFIX} value={state.suffix} onChange={(v) => set({ suffix: v })} /></Container><Text k="formerName" label="Former name" maxlength="100" data-automation="former-name-textbox" /></Group></div>
        <div className="contact-form-container"><Head text="Contact" test="contact-form-header" /><div className="email"><div>Email</div><div id="Email" data-automation="email-label">jordan.testwell@example.com</div></div>
          <Group><Text k="primaryPhone" name="phoneNumber" type="tel" label="Primary phone" required test="contact-primary-phoneNumber-field" data-automation="primary-phone-number-textbox" /><Text k="secondaryPhone" name="phoneNumber" type="tel" label="Secondary phone" test="contact-secondary-phoneNumber-field" data-automation="secondary-phone-number-textbox" /></Group></div>
        <div className="address-form-container"><Head text="Address" test="address-form-header" />
          <div className="country"><Field label="Country" size="large" data-automation="address-country-field"><Select slot="input" header="Country" data-automation="country-dropdown" options={COUNTRY} value={state.country ?? EMPTY} onChange={pickCountry} /></Field></div>
          {state.country && <><Group><Text k="address1" label="Address 1" required test="address-address1-field" data-automation="address-line1-textbox" /><Text k="address2" label="Address 2" test="address-address2-field" data-automation="address-line2-textbox" /></Group>
            <Group><Text k="city" label="City" required test="address-city-field" data-automation="city-textbox" />{state.stateOptions.length > 0 && <Container label="State / Province" data-automation="address-state-field"><Select header="State / Province" data-automation="state-dropdown" required options={state.stateOptions} value={state.state} onChange={(v) => set({ state: v })} /></Container>}<Text k="postalCode" name="postal-code" label="Zip / Postal Code" required test="address-postal-code-field" data-automation="postal-code-textbox" /></Group></>}</div>
        <div className="willing-to-relocate-container"><span>I am willing to relocate</span> <U tag="ukg-switch" name="willingToRelocate" className="willing-to-relocate-switch" switch-aria-label="I am willing to relocate" data-automation="willing-to-relocate-switch" checked={state.willingToRelocate} on={{ ukgChange: (e) => set({ willingToRelocate: e.detail.checked }) }} /></div>
        <U tag="ukg-button" aria-label="Save" size="large" data-automation="save-button">Save</U>
      </form></div></U></>;
}
mount(<App />);`, { title: 'My presence - Holloway Labs', head: HEAD });

const box = (name) => `[data-automation="${name}"] input`;
const edit = async (page) => { await (await page.waitForSelector('#edit-contact', { visible: true, timeout: 5000 })).click(); await page.waitForSelector(box('first-name-textbox'), { visible: true, timeout: 5000 }); };

export default {
  name: 'UKG — contact information, address appears after the country', url: `${BOARD}/Candidate/ViewPresence`, page,
  routes: { '/HOL1006HLAB/JobBoard/UpdateStates': (req, url) => ({ type: 'application/json', delay: 300, body: JSON.stringify(url.searchParams.get('countryId').endsWith('35') ? STATES : []) }) },
  expect: {
    firstName: 'Jordan', lastName: 'Testwell', preferredName: 'Jo', middleName: 'Lee', primaryPhone: /^\D*(1\D*)?512\D*555\D*0143$/, secondaryPhone: /^$|0143$/,
    country: 'United States', address1: '1200 Barton Springs Rd', address2: 'Apt 4B', city: 'Austin', state: 'TX', postalCode: '78704', willingToRelocate: 'false',
  },
  blank: ['title', 'suffix', 'formerName'],
  before: (tab) => edit(tab.page), // the applicant opens the dialog, then presses "Autofill this page"
  steps: async (tab) => { await tab.settle({ quiet: 5500 }); },
  async human(page) {
    await edit(page);
    await type(page, box('preferred-name-textbox'), 'Jo'); await type(page, box('middle-name-textbox'), 'Lee'); await type(page, box('primary-phone-number-textbox'), '5125550143');
    await choose(page, '[data-automation="country-dropdown"]', 'United States');
    await type(page, box('address-line1-textbox'), '1200 Barton Springs Rd'); await type(page, box('address-line2-textbox'), 'Apt 4B'); await type(page, box('city-textbox'), 'Austin');
    await choose(page, '[data-automation="state-dropdown"]', 'Texas'); await type(page, box('postal-code-textbox'), '78704');
  },
};
