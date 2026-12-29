/**
 * Oracle Recruiting Cloud, contact step: name, phone with its country code list, address.
 * City, state and postal code are lists searched on the server ("starts with", half a second
 * after typing); each row reads "78704, Austin, Travis, TX". Choosing a postal code or a city
 * makes the site fill the levels above it and empty the levels below it. Street suggestions
 * are optional: whatever is typed there is kept.
 */
import { appPage } from '../../harness/pages.mjs';
import { CX, url, write, choose } from './_cx.mjs';

const page = (streets) => () => appPage(`${CX}
const COUNTRY = [['AF', '+93', 'Afghanistan'], ['AS', '+1', 'American Samoa'], ['AU', '+61', 'Australia'], ['BS', '+1', 'Bahamas'], ['CA', '+1', 'Canada'], ['DE', '+49', 'Germany'], ['IN', '+91', 'India'], ['MX', '+52', 'Mexico'], ['PR', '+1', 'Puerto Rico'], ['GB', '+44', 'United Kingdom'], ['US', '+1', 'United States'], ['VI', '+1', 'US Virgin Islands']];
const PREFIX = COUNTRY.map(([value, label, name]) => ({ value, label, list: label + ' (' + name + ')' }));
const nanp = (v) => { const d = v.replace(/\\D/g, ''); return d.length < 4 ? d : d.length < 7 ? '(' + d.slice(0, 3) + ') ' + d.slice(3) : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); };
function Phone({ name = 'phoneNumber', label = 'Phone Number', required }) {
  const data = useStore(), id = useId(name), dd = 'country-codes-dropdown' + name, code = PREFIX.find((p) => p.value === data[name + '.country']), [text, setText] = useState('');
  const type = (e) => { const v = code?.label === '+1' ? nanp(e.target.value) : e.target.value; setText(v); set(name, v.replace(/\\D/g, '')); };
  return <div className="input-row input-row--with-placeholder input-row--has-picker"><Label id={id} target={dd} own="phoneNumberGroupLabel" text={label} required={required} /><div className="input-row__control-container reset-z-index"><div className="input-row-composite__inputs phone-row" role="group" aria-labelledby="phoneNumberGroupLabel">
    <div className="input-row-composite__input phone-row__prefix"><div><Cx id={dd} name={name} label={label} hint="Country code" labelledBy={'labelText-undefined inputFieldLabel-' + dd} options={PREFIX} value={code} onPick={(o) => set(name + '.country', o?.value)} /></div></div>
    <div className="input-row-composite__input phone-row__number"><span className="input-field__label phone-row__label">Phone Number</span><input type="tel" className="input-row__control phone-row__input" autoComplete="tel-national" maxLength="30" aria-label={label} aria-required={!!required} aria-invalid={false} aria-describedby={id + '-error'} value={text} onChange={type} /><Mark /></div></div></div></div>;
}
/** Postal code, city, county, state: the levels of one address tree. */
const PLACES = [['55912', 'Austin', 'Mower', 'MN'], ['72007', 'Austin', 'Lonoke', 'AR'], ['75201', 'Dallas', 'Dallas', 'TX'], ['78664', 'Round Rock', 'Williamson', 'TX'], ['78701', 'Austin', 'Travis', 'TX'], ['78704', 'Austin', 'Travis', 'TX'], ['94105', 'San Francisco', 'San Francisco', 'CA'], ['10001', 'New York', 'New York', 'NY']];
const LEVELS = ['postalCode', 'city', 'region1', 'region2'];
const waiting = () => LEVELS.some((l) => store.data['loading.' + l]);
window.__waiting = waiting;
const answers = window.__answers; window.__answers = () => Object.fromEntries(Object.entries(answers()).filter(([k]) => !k.startsWith('loading.')));
function Geo({ name, label, required }) {
  const id = useId(name), data = useStore(), level = LEVELS.indexOf(name), value = data[name] && { value: data[name], label: data[name] };
  const find = async (term) => {
    await pause(300);
    const rows = PLACES.filter((p) => p[level].toLowerCase().startsWith(term.trim().toLowerCase()) && LEVELS.every((l, i) => i <= level || !store.data[l] || store.data[l] === p[i]));
    return [...new Map(rows.map((p) => [p.slice(level).join(', '), { value: p[level], label: p[level], list: p.slice(level).join(', '), row: p }])).values()].sort((a, b) => a.list.localeCompare(b.list));
  };
  const pick = (o) => {
    const next = { [name]: o?.value };
    LEVELS.forEach((l, i) => { if (i < level) next[l] = undefined; if (i > level && o && store.data[l] !== o.row[i]) next['loading.' + l] = true; });
    put(next);
    if (o) setTimeout(() => put(Object.fromEntries(LEVELS.flatMap((l, i) => (i > level ? [[l, o.row[i]], ['loading.' + l, undefined]] : [])))), 300);
  };
  return <div className="input-row input-row--has-picker geo-hierarchy-form-element"><label className={'input-row__label cx-select__label' + (required ? ' input-row__label--required' : '')} htmlFor={id}><span className="input-row__label-text">{label}{required && <span className="cx-select__label--required" aria-hidden="true">*</span>}</span></label><div className="input-row__control-container reset-z-index"><div><Cx id={id} name={name} label={label} required={required} find={find} starts loading={data['loading.' + name]} value={value} onPick={pick} /></div><Mark /></div></div>;
}
const STREETS = ${JSON.stringify(streets)};
function Street({ name = 'addressLine1', label = 'Address Line 1' }) {
  const id = useId(name), data = useStore(), v = data[name];
  const find = async (term) => { await pause(300); return term.trim().length < 3 ? [] : STREETS.filter((s) => s[0].toLowerCase().startsWith(term.trim().toLowerCase())).map((s) => ({ value: s[0], label: s[0], list: s.join(', '), row: s })); };
  const pick = (o) => { set(name, o?.value); if (o?.row) setTimeout(() => put({ postalCode: o.row[3], city: o.row[1], region1: 'Travis', region2: 'TX' }), 400); };
  return <div className="input-row input-row--has-picker geo-hierarchy-form-element"><label className="input-row__label cx-select__label input-row__label--required" htmlFor={id}><span className="input-row__label-text">{label}<span className="cx-select__label--required" aria-hidden="true">*</span></span></label><div className="input-row__control-container reset-z-index"><div><Cx id={id} name={name} label={label} required free find={find} value={v && { value: v, label: v }} onPick={pick} /></div><Mark /><p className="geo-hierarchy-form-element__hint" id="oracle-maps-search-hint">Start typing your address to see suggestions.</p></div></div>;
}
mount(<Page><Block title="Contact Information"><Select name="title" label="Title" options={['Dr.', 'Miss', 'Mr.', 'Mrs.', 'Ms.']} /><Text name="lastName" label="Last Name" required auto="family-name" /><Text name="firstName" label="First Name" required auto="given-name" /><Text name="middleNames" label="Middle Name" auto="additional-name" /><Text name="suffix" label="Suffix" /><Phone required /></Block>
  <Block title="Address"><Select name="country" label="Country" required options={COUNTRY.map((c) => c[2])} initial="United States" /><Street /><Text name="addressLine2" label="Address Line 2" /><Geo name="postalCode" label="ZIP Code" required /><Geo name="city" label="City" required /><Geo name="region2" label="State" required /></Block></Page>);`, { title: 'Senior Data Analyst - Apply | Acme Careers' });

const expect = {
  firstName: 'Jordan', lastName: 'Testwell', middleNames: 'Lee', phoneNumber: '5125550143', 'phoneNumber.country': 'US', country: 'United States',
  addressLine1: '1200 Barton Springs Rd', addressLine2: 'Apt 4B', postalCode: '78704', city: 'Austin', region2: 'TX',
};
const steps = (tab) => tab.settle({ quiet: 5500 });
const human = async (page) => {
  await write(page, 'Last Name', 'Testwell'); await write(page, 'First Name', 'Jordan'); await write(page, 'Middle Name', 'Lee');
  await choose(page, 'Phone Number', 'United St', '+1 (United States)'); await page.click('input[type="tel"]'); await page.keyboard.type('5125550143');
  await write(page, 'Address Line 1', '1200 Barton Springs Rd'); await write(page, 'Address Line 2', 'Apt 4B');
  await choose(page, 'ZIP Code', '78704', '78704, Austin, Travis, TX'); await page.waitForFunction(() => !window.__waiting() && window.__answers().region2);
};
const common = { url: url('section/1'), expect, blank: ['title', 'suffix'], steps, human };
export default [
  { ...common, name: 'Oracle — contact step, street known to the address search', page: page([['1200 Barton Springs Rd', 'Austin', 'TX', '78704']]) },
  { ...common, name: 'Oracle — contact step, street not found by the address search', page: page([]) },
];
