/**
 * UKG Ready, the address: the block the site's own scripts draw for it. The country comes first and is a plain list; the
 * other boxes are only there once it is chosen, and another country empties them all. The second line of the street has no
 * label, only aria-label "Street Address Line 2". With five digits of the zip the site asks its server for the cities and
 * states there: a city or state that is not in the answer is thrown out, a single one is put in by the site itself.
 * From the scripts: names, words, order, maximum lengths, the lookup and what it does. From memory: that the block stands
 * on a step of its own (it is behind the picture code), and that the server writes city names in capitals.
 */
import { app, box, type, url, wait } from './_ukg.mjs';

const ZIPS = { 78704: [['AUSTIN'], 'TX', 'Texas'], 78701: [['AUSTIN'], 'TX', 'Texas'], 78664: [['ROUND ROCK'], 'TX', 'Texas'], 10001: [['NEW YORK'], 'NY', 'New York'] };
const lookup = (req, u) => {
  const [cities, id, name] = ZIPS[u.searchParams.get('zip')] ?? [[], '', ''];
  return { type: 'application/json', delay: 300, body: JSON.stringify({ items: cities.map((c) => ({ display_name: c, state: { id, display_name: name } })) }) };
};
const SOURCE = `
const COUNTRIES = [['AUS', 'Australia'], ['CAN', 'Canada'], ['MEX', 'Mexico'], ['GBR', 'United Kingdom'], ['USA', 'United States'], ['UMI', 'United States Minor Outlying Islands'], ['VIR', 'Virgin Islands, U.S.']].map(([value, label]) => ({ value, label }));
const STATES = [['AL', 'Alabama'], ['AK', 'Alaska'], ['AE', 'Armed Forces Europe'], ['CA', 'California'], ['KS', 'Kansas'], ['AR', 'Arkansas'], ['NY', 'New York'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['VA', 'Virginia'], ['WV', 'West Virginia']].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
const BLANK = { address_line_1: '', address_line_2: '', zip: '', city: '', state: '' };
class Address extends React.Component {
  constructor(p) { super(p); this.state = { address: { country: p.country, ...BLANK }, cities: null, states: null }; }
  componentDidUpdate(was, had) {
    const { address: a } = this.state; for (const k of Object.keys(a)) say(k, a[k]);
    if (a.country === 'USA' && a.zip.length === 5 && a.zip !== had.address.zip) this.ask(a.zip);
    if (a.zip.length < 5 && this.state.cities) this.setState({ cities: null, states: null });
  }
  componentDidMount() { say('country', this.state.address.country); }
  async ask(zip) {
    const { items } = await (await fetch('/ta/rest/ui/lookup/usa-cities?zip=' + zip)).json();
    const cities = items.map((i) => ({ value: i.display_name, label: i.display_name })), states = items.map((i) => ({ value: i.state.id, label: i.state.display_name })).filter((s, i, l) => l.findIndex((x) => x.value === s.value) === i);
    this.setState(({ address }) => { const a = { ...address };
      if (!states.some((s) => s.value === a.state)) a.state = ''; if (states.length === 1) a.state = states[0].value;
      if (!cities.some((c) => c.value === a.city)) a.city = ''; if (cities.length === 1) a.city = cities[0].value;
      return { cities, states, address: a }; });
  }
  set = (k) => (v) => this.setState(({ address }) => ({ address: { ...address, [k]: v } }));
  render() {
    const { address: a, cities, states } = this.state;
    return <ul className="l-cols m-form"><li><Select label="Country" name="country" required value={a.country} options={COUNTRIES} onChange={(country) => this.setState({ address: { country, ...BLANK }, cities: null, states: null })} /></li>
      {a.country === 'USA' && <><li><Text label="Street" name="address_line_1" required max={60} value={a.address_line_1} onChange={this.set('address_line_1')} /></li>
        <li><Text label="Street Address Line 2" shown={false} aria="Street Address Line 2" name="address_line_2" max={60} value={a.address_line_2} onChange={this.set('address_line_2')} /></li>
        <li><Zip label="Zip" name="zip" required max={10} value={a.zip} onChange={this.set('zip')} /></li>
        <li><Combo label="City" name="city" required max={50} allowNew value={a.city} options={cities ?? NONE} onChange={this.set('city')} /></li>
        <li><Combo label="State" name="state" required value={a.state} options={states ?? STATES} onChange={this.set('state')} /></li></>}</ul>;
  }
}
const NONE = [];
const App = () => <Frame title="Apply for Job" job="Senior Data Analyst" buttons={<><Button label="Back" /><Button label="Continue" /></>}><div className="c-group-section"><h2 className="c-group-section__title">Address</h2><Address country={window.__country} /></div></Frame>;
`;
const routes = { '/ta/rest/ui/lookup/usa-cities': lookup };
/** `country`: what the employer's account has set as its own country. */
const page = (country) => () => app(`window.__country = '${country}';${SOURCE}`);
const open = (page) => page.waitForSelector('select[name=country]');
const expect = { country: 'USA', address_line_1: '1200 Barton Springs Rd', address_line_2: 'Apt 4B', zip: /^78704/, city: /^austin$/i, state: 'TX' };
async function country(page) { await (await box(page, 'Country')).focus(); await page.keyboard.type('United States'); await page.keyboard.press('Tab'); await wait(60); }
async function byHand(page) {
  await type(page, 'Street', '1200 Barton Springs Rd'); await type(page, 'Street Address Line 2', 'Apt 4B'); await type(page, 'Zip', '78704'); await wait(500);
}

export default [{
  name: 'UKG Ready — address, no country set', url, page: page(''), routes, before: (tab) => open(tab.page), expect,
  async human(page) { await open(page); await country(page); await byHand(page); },
}, {
  name: 'UKG Ready — address changed by the applicant', url, page: page('USA'), routes, before: (tab) => open(tab.page),
  expect: { ...expect, address_line_1: '55 Example Lane', address_line_2: '', zip: '78664', city: 'ROUND ROCK' },
  async steps(tab, { check }) {
    await tab.settle({ quiet: 1500 }); await check({ expect }, 'filled');
    await type(tab.page, 'Street', '55 Example Lane'); await type(tab.page, 'Street Address Line 2', ''); await type(tab.page, 'Zip', '78664'); await wait(5000);
    await check({ expect: this.expect }, 'a moment after the change');
    await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  async human(page) { await open(page); await byHand(page); await type(page, 'Street', '55 Example Lane'); await type(page, 'Street Address Line 2', ''); await type(page, 'Zip', '78664'); await wait(500); },
}];
