/**
 * Dayforce, step 1 "Candidate Info" of a guest application (jobs.dayforcehcm.com).
 * Fields, ids, order and widgets as on a live form. The dialling code list is sorted
 * by code, so every "+1" country ties; "State" stays disabled until a country is chosen.
 */
import { appPage } from '../../harness/pages.mjs';
import { ANT, url, type, choose } from './_ant.mjs';

export const page = () => appPage(`${ANT}
const DIAL = [['AG', '1', 'Antigua and Barbuda'], ['AI', '1', 'Anguilla'], ['AS', '1', 'American Samoa'], ['BB', '1', 'Barbados'], ['BM', '1', 'Bermuda'], ['BS', '1', 'Bahamas'], ['CA', '1', 'Canada'], ['DO', '1', 'Dominican Republic'], ['GU', '1', 'Guam'], ['JM', '1', 'Jamaica'], ['PR', '1', 'Puerto Rico'], ['US', '1', 'United States of America'], ['VI', '1', 'Virgin Islands, U.S.'],
  ['RU', '7', 'Russian Federation'], ['EG', '20', 'Egypt'], ['FR', '33', 'France'], ['GB', '44', 'United Kingdom'], ['IM', '44', 'Isle of Man'], ['DE', '49', 'Germany'], ['MX', '52', 'Mexico'], ['IN', '91', 'India'], ['PK', '92', 'Pakistan']];
const flag = (cc) => String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0)));
const dialOptions = DIAL.map(([cc, code, name]) => ({ value: cc, short: <span>{flag(cc)} +{code}</span>, label: <span>{flag(cc)} +{code} {name}</span>, find: ('+' + code + ' ' + flag(cc) + ' ' + name).toLowerCase() }));
function Phone({ name, label, required, testId }) {
  const data = useForm(), id = PRE + name.replaceAll('.', '_'), code = name + 'CountryCode';
  return <Col><Item id={id} label={label} required={required} testId={testId + '-phone'}>
    <div className="ant-space-compact css-8opsn3 ant-space-compact-block" style={{ display: 'flex' }}>
      <Select className="w-36" testId={testId + '-phone-dropdown'} ariaLabel="Country dialing code" showSearch short options={dialOptions} filter={(q, o) => o.find.includes(q.toLowerCase())} value={data[code]} onChange={(v) => setField(code, v)} />
      <input autoComplete="tel-national" test-id={testId + '-phone-text-input'} maxLength="30" id={id} aria-required={required || undefined} className="ant-input css-8opsn3 ant-input-outlined ant-input-compact-item" type="text" value={data[name] ?? ''} onChange={(e) => setField(name, e.target.value)}
        onBlur={(e) => { const m = /^\\+1 ?(\\d{10})$/.exec(e.target.value.replace(/[ ()-]/g, '')); if (m) { setField(name, m[1]); if (!data[code]) setField(code, 'US'); } }} />
    </div></Item><input type="hidden" id={PRE + code.replaceAll('.', '_')} value={data[code] ?? ''} readOnly /></Col>;
}
const COUNTRIES = [['CA', 'Canada', { ON: 'Ontario', QC: 'Quebec' }], ['MX', 'Mexico', { JAL: 'Jalisco' }], ['GB', 'United Kingdom', {}], ['UM', 'United States Minor Outlying Islands', {}], ['US', 'United States of America', { AK: 'Alaska', CA: 'California', KS: 'Kansas', NY: 'New York', TX: 'Texas', WA: 'Washington' }]];
const opts = (list) => list.map((t) => ({ value: t, label: t }));
const F = (p) => <Text {...p} name={'personalInfo.' + p.name} testId={'personal-info-' + p.name.toLowerCase()} />;
const D = (p) => <Dropdown {...p} name={'personalInfo.' + p.name} testId={'personal-info-' + p.name.toLowerCase()} />;
function App() {
  const data = useForm();
  const regions = Object.entries(COUNTRIES.find((c) => c[0] === data['personalInfo.countryCode'])?.[2] ?? {}).map(([value, label]) => ({ value, label }));
  return <Page step="Candidate Info"><form id="personalInfo" onSubmit={(e) => { e.preventDefault(); window.__submitted = 1; }}>
    <h2 className="ant-typography css-8opsn3" test-id="personal-info-title">Personal Information <span aria-hidden="true">*</span></h2>
    <Row><F name="email" label="Email Address" required max={250} /><F name="confirmEmail" label="Confirm Email Address" required max={250} noPaste autoComplete="off" /><D name="prefixId" label="Prefix" options={opts(['Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Mx.'])} /></Row>
    <Row><F name="firstName" label="First Name" required max={128} /><F name="middleName" label="Middle Name" max={128} /><F name="lastName" label="Last Name" required max={128} /><D name="suffixId" label="Suffix" options={opts(['II', 'III', 'Jr.', 'Sr.'])} /></Row>
    <Row><F name="linkedInURL" label="LinkedIn Profile" max={500} /></Row>
    <Row><Phone name="personalInfo.homePhone" testId="personal-info-home" label="Home Phone Number" /><Phone name="personalInfo.mobilePhone" testId="personal-info-mobile" label="Mobile Phone Number" required /></Row>
    <Row><F name="fax" label="Fax" max={30} /><F name="pager" label="Pager" max={30} /><D name="preferredContactMethod" label="Preferred Contact Method" required options={opts(['Email', 'Mobile Phone', 'Home Phone'])} /></Row>
    <div test-id="personal-info-country-region" className="ant-col ant-col-24 css-8opsn3"><Row>
      <D name="countryCode" label="Country" showSearch options={COUNTRIES.map(([value, label]) => ({ value, label }))} onPick={() => setField('personalInfo.stateCode', undefined)} />
      <D name="stateCode" label="State/Province" showSearch disabled={!regions.length} options={regions} /></Row></div>
    <Row><F name="address1" label="Address Line 1" max={150} /><F name="address2" label="Address Line 2" max={150} /><F name="city" label="City" max={100} /><F name="county" label="County" max={100} /><F name="postalCode" label="Zip / Postal Code" max={30} /></Row>
    <Row><D name="candidateSource" label="How did you hear about this job?" required options={opts(['Company Website', 'Employee Referral', 'Indeed', 'Job Fair', 'LinkedIn', 'Other'])} /></Row>
    <div className="ant-row"><button type="submit" className="ant-btn" disabled><span>Update</span></button><button type="reset" className="ant-btn"><span>Cancel</span></button></div>
  </form></Page>;
}
mount(<App />);`, { title: 'Senior Data Analyst | Dayforce Jobs' });

const p = (k) => `personalInfo.${k}`;
export default {
  name: 'Dayforce — candidate information (guest application)', url, page,
  expect: {
    [p('email')]: 'jordan.testwell@example.com', [p('confirmEmail')]: 'jordan.testwell@example.com', [p('firstName')]: 'Jordan', [p('middleName')]: 'Lee', [p('lastName')]: 'Testwell',
    [p('linkedInURL')]: 'https://www.linkedin.com/in/jordan-testwell-example', [p('mobilePhone')]: /512.?555.?0143/, [p('mobilePhoneCountryCode')]: 'US',
    // The second phone box is optional; if its country code is touched it has to be the applicant's.
    [p('homePhoneCountryCode')]: (v) => !v || v === 'US',
    [p('countryCode')]: 'US', [p('stateCode')]: 'TX', [p('address1')]: '1200 Barton Springs Rd', [p('address2')]: 'Apt 4B', [p('city')]: 'Austin', [p('postalCode')]: '78704',
    [p('candidateSource')]: 'LinkedIn', siteLanguage: 'en-US',
  },
  blank: [p('prefixId'), p('suffixId'), p('fax'), p('pager'), p('county')],
  async human(page) {
    for (const [k, v] of [['email', 'jordan.testwell@example.com'], ['confirmEmail', 'jordan.testwell@example.com'], ['firstName', 'Jordan'], ['middleName', 'Lee'], ['lastName', 'Testwell'], ['linkedInURL', 'https://www.linkedin.com/in/jordan-testwell-example']]) await type(page, p(k), v);
    await choose(page, '[test-id="personal-info-mobile-phone-dropdown"] .ant-select-selector', '🇺🇸 +1 United States of America', 'united');
    await type(page, p('mobilePhone'), '5125550143');
    await choose(page, p('countryCode'), 'United States of America', 'United');
    await choose(page, p('stateCode'), 'Texas', 'Tex');
    for (const [k, v] of [['address1', '1200 Barton Springs Rd'], ['address2', 'Apt 4B'], ['city', 'Austin'], ['postalCode', '78704']]) await type(page, p(k), v);
    await choose(page, p('candidateSource'), 'LinkedIn');
  },
};
