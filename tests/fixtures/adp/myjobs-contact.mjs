/**
 * ADP MyJobs: the "Contact information" step of an application.
 * The step can't be opened without an account. Known from the site's public scripts: the rows, the
 * controls and their behaviour, the ids country/state/county/zip, the country codes, that the state list
 * depends on the country, and 20 rows per page. Assumed: the other ids, the wording of the labels, the
 * order, and that the county is a plain text box.
 * The applicant's profile holds no county, so that box has to stay empty.
 */
import { appPage } from '../../harness/pages.mjs';
import { FORM_URL, HEAD, SDF, codeLists, pick, type } from './_sdf.mjs';

const COUNTRIES = [['ARG', 'Argentina'], ['AUS', 'Australia'], ['AUT', 'Austria'], ['BHS', 'Bahamas'], ['BEL', 'Belgium'], ['BRA', 'Brazil'], ['CAN', 'Canada'], ['CHL', 'Chile'], ['CHN', 'China'], ['COL', 'Colombia'], ['CRI', 'Costa Rica'], ['CZE', 'Czech Republic'], ['DNK', 'Denmark'], ['EGY', 'Egypt'], ['FIN', 'Finland'], ['FRA', 'France'], ['DEU', 'Germany'], ['GRC', 'Greece'], ['HKG', 'Hong Kong'], ['HUN', 'Hungary'], ['IND', 'India'], ['IDN', 'Indonesia'], ['IRL', 'Ireland'], ['ISR', 'Israel'], ['ITA', 'Italy'], ['JPN', 'Japan'], ['KEN', 'Kenya'], ['MEX', 'Mexico'], ['NLD', 'Netherlands'], ['NZL', 'New Zealand'], ['NOR', 'Norway'], ['PER', 'Peru'], ['PHL', 'Philippines'], ['POL', 'Poland'], ['PRT', 'Portugal'], ['SGP', 'Singapore'], ['ZAF', 'South Africa'], ['ESP', 'Spain'], ['SWE', 'Sweden'], ['CHE', 'Switzerland'], ['GBR', 'United Kingdom'], ['USA', 'United States'], ['UMI', 'United States Minor Outlying Islands'], ['VNM', 'Vietnam']];
const STATES = 'AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').map((s) => [s.slice(0, 2), s.slice(3)]);

const FIELDS = [
  { id: 'firstName', label: 'First Name', type: 'sdf-input', required: true },
  { id: 'lastName', label: 'Last Name', type: 'sdf-input', required: true },
  { id: 'email', label: 'Email Address', type: 'sdf-input', required: true },
  { id: 'mobilePhone', label: 'Mobile Phone', type: 'sdf-phone-number', required: true },
  { id: 'addressLine1', label: 'Address Line 1', type: 'sdf-input', required: true },
  { id: 'addressLine2', label: 'Address Line 2', type: 'sdf-input' },
  { id: 'city', label: 'City', type: 'sdf-input', required: true },
  { id: 'country', label: 'Country', type: 'sdf-single-select', list: 'country', required: true },
  { id: 'state', label: 'State', type: 'sdf-single-select', list: 'state', parent: 'country', required: true },
  { id: 'county', label: 'County', type: 'sdf-input', required: true },
  { id: 'zip', label: 'Zip Code', type: 'sdf-input', required: true },
];

export default {
  name: 'ADP MyJobs — contact information, ADP web components',
  url: FORM_URL,
  page: () => appPage(`${SDF}\nwizard('Contact information', dynamicForm(${JSON.stringify(FIELDS)}));`, { title: 'Holloway Labs Careers', head: HEAD, body: '' }),
  routes: codeLists({ country: COUNTRIES, state: { USA: STATES, CAN: [['AB', 'Alberta'], ['ON', 'Ontario'], ['QC', 'Quebec']], MEX: [['JAL', 'Jalisco']] } }),
  expect: { firstName: 'Jordan', lastName: 'Testwell', email: 'jordan.testwell@example.com', mobilePhone: '+15125550143', addressLine1: '1200 Barton Springs Rd', addressLine2: 'Apt 4B', city: 'Austin', country: 'USA', state: 'TX', zip: '78704' },
  blank: ['county'],
  async steps(tab) { await tab.settle({ quiet: 5500 }); },
  async human(page) {
    const box = (label) => `rm-dynamic-form >>> input[name="${label}"]`;
    await type(page, box('First Name'), 'Jordan'); await type(page, box('Last Name'), 'Testwell'); await type(page, box('Email Address'), 'jordan.testwell@example.com');
    await type(page, 'sdf-phone-number-input >>> input[type=tel]', '5125550143');
    await type(page, box('Address Line 1'), '1200 Barton Springs Rd'); await type(page, box('Address Line 2'), 'Apt 4B'); await type(page, box('City'), 'Austin');
    await pick(page, '#field_country', 'United States', 'united'); await pick(page, '#field_state', 'Texas', 'tex');
    await type(page, box('Zip Code'), '78704');
  },
};
