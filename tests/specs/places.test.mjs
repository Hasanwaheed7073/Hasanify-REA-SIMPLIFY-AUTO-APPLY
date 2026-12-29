/** Geography the engine relies on: "do you live in or near X?", country and state lists, phone codes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = process.env.HASANIFY_EXT_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
createRequire(import.meta.url)(path.join(EXT, 'shared', 'places.js'));
const P = globalThis.HasanifyPlaces;

const at = (city, state, country) => ({ city, state, country });
const AUSTIN = at('Austin', 'Texas', 'United States');
const COLUMBUS = at('Columbus', 'GA', 'United States'); // the well-known one is in Ohio
const ATLANTA = at('Atlanta', 'Georgia', 'United States');

test('isWithin: is the address inside a place the text names?', async (t) => {
  const cases = [
    [AUSTIN, 'the US', true], [AUSTIN, 'the U.S.', true], [AUSTIN, 'the United States of America', true], [AUSTIN, 'Canada or the US', true],
    [AUSTIN, 'Texas', true], [AUSTIN, 'the Greater Austin area', true], [AUSTIN, 'Austin, TX', true], [AUSTIN, 'Seattle/Bellevue or Texas', true],
    [AUSTIN, 'New Mexico', false], [AUSTIN, 'the Netherlands', false], [AUSTIN, 'London', false], [AUSTIN, 'the Bay Area', false], [AUSTIN, 'NYC metro area', false],
    [AUSTIN, 'the UK, Sweden, Ireland, Spain or Germany', false], [AUSTIN, 'Denver, CO', false], [AUSTIN, 'Dallas', false],
    [AUSTIN, 'LA or NY', false], [AUSTIN, 'San Francisco, New York or LA', false],
    [AUSTIN, "this job's location", null], [AUSTIN, 'one of our hubs', null], [AUSTIN, 'or in the office', null],
    // Regions
    [AUSTIN, 'the Americas or Europe', true], [AUSTIN, 'North America', true], [AUSTIN, 'the Asia–Pacific (APAC) region', false], [AUSTIN, 'EMEA', false], [AUSTIN, 'the EU', false],
    [at('Berlin', '', 'Germany'), 'the EU', true], [at('Berlin', '', 'Germany'), 'DACH', true], [at('London', '', 'United Kingdom'), 'the European Union', false], [at('London', '', 'UK'), 'Europe', true],
    [at('Lahore', 'Punjab', 'Pakistan'), 'APAC', true], [at('Dubai', '', 'UAE'), 'EMEA', true],
    // Suburbs: a town we don't know, near the city asked about, is not a "No"
    [at('Round Rock', 'TX', 'USA'), 'Austin', null], [at('Round Rock', 'TX', 'USA'), 'Texas', true], [at('Round Rock', 'TX', 'USA'), 'London', false], [at('Round Rock', 'TX', 'USA'), 'Seattle', false],
    [at('Newark', 'NJ', 'United States'), 'the NYC metro area', null], [at('Arlington', 'Virginia', 'United States'), 'Washington, D.C.', null], [at('Palo Alto', 'CA', 'United States'), 'San Francisco', true],
    [at('Potsdam', '', 'Germany'), 'Berlin', null], [at('Munich', '', 'Germany'), 'Berlin', false],
    // One name, two places
    [at('Buffalo', 'New York', 'United States'), 'New York', null], [at('New York', 'NY', 'United States'), 'New York', true], [at('Atlanta', 'Georgia', 'United States'), 'Georgia', true],
    [at('Baton Rouge', 'Louisiana', 'United States'), 'LA or NY', null],
    // The finer name decides: "State, Country" is that state, "City, State" is that city
    [COLUMBUS, 'Columbus, Ohio, United States', false], [COLUMBUS, 'Columbus, Georgia, United States', true], [COLUMBUS, 'Columbus, OH', false], [COLUMBUS, 'Columbus, GA', true], [COLUMBUS, 'Columbus', null],
    [AUSTIN, 'Austin, Minnesota, United States', false], [AUSTIN, 'Austin, Minnesota', false], [AUSTIN, 'Austin (Texas)', true], [AUSTIN, 'Austin, United States', true],
    [AUSTIN, 'United States of America - Alabama', false], [AUSTIN, 'United States of America - Texas', true], [AUSTIN, 'California, United States', false], [AUSTIN, 'Dallas, Texas, United States', false],
    [AUSTIN, 'United States or Canada', true], [AUSTIN, 'Texas, Oklahoma or Louisiana', true], [AUSTIN, 'anywhere in the United States, or in Ontario', true], [AUSTIN, 'the United States (California preferred)', true],
    [at('London', '', 'United Kingdom'), 'London, Ontario, Canada', false], [at('London', '', 'United Kingdom'), 'London, England, United Kingdom', true], [at('Paris', '', 'France'), 'Paris, Texas', false], [at('Paris', '', 'France'), 'Paris', true],
    [AUSTIN, 'Austin, Dallas or New York', true], [AUSTIN, 'Austin/Dallas, TX', true], [AUSTIN, 'New York, Austin, Texas', true],
    // The country beside a name says which of its places is meant
    [ATLANTA, 'Georgia, United States', true], [ATLANTA, 'United States of America - Georgia', true], [ATLANTA, 'Atlanta, Georgia, United States', true], [ATLANTA, 'Tbilisi, Georgia', null],
    [AUSTIN, 'United States of America - Georgia', false], [at('Tbilisi', '', 'Georgia'), 'Georgia, United States', false], [at('Tbilisi', '', 'Georgia'), 'Armenia, Georgia or Azerbaijan', true], [at('Tbilisi', '', 'Georgia'), 'Florida, Georgia or Texas', false], [at('Tbilisi', '', 'Georgia'), 'Georgia', true],
    [ATLANTA, 'Florida, Georgia or Texas', true], [AUSTIN, 'Florida, Georgia or Alabama', false], [ATLANTA, 'Armenia, Georgia or Azerbaijan', false],
    [at('London', '', 'United Kingdom'), 'London, CA', false], [at('Toronto', 'Ontario', 'Canada'), 'Toronto, CA', true], [at('Toronto', 'Ontario', 'Canada'), 'Toronto, ON, CA', true],
    [at('Pune', 'Maharashtra', 'India'), 'Pune, IN', true], [at('Pune', 'Maharashtra', 'India'), 'Bangalore, IN', false], [at('Pune', 'Maharashtra', 'India'), 'Columbus, IN', false],
    [at('Los Angeles', 'California', 'United States'), 'Toronto, CA', false], [at('Los Angeles', 'California', 'United States'), 'San Diego, CA', false], [at('Los Angeles', 'California', 'United States'), 'Los Angeles, CA', true],
    [at('Los Angeles', 'California', 'United States'), 'Ontario, CA', null], [AUSTIN, 'Ontario, CA', false], [at('Toronto', 'Ontario', 'Canada'), 'Ontario, CA', true],
    // A state or country that only says where a town lies: living in the same state proves nothing
    [AUSTIN, 'Lubbock, Texas', null], [AUSTIN, 'Lubbock, TX', null], [AUSTIN, 'the Lubbock, Texas area', null], [AUSTIN, 'in or near waco, texas', null], [AUSTIN, 'near Fort Hood Texas', null], [AUSTIN, 'Round Rock (Texas)', null],
    [AUSTIN, '1200 Main Street, Waco, TX 76701', null], [AUSTIN, 'US-TX-Lubbock', null], [AUSTIN, 'US, TX, Lubbock', null], [AUSTIN, 'TX - Lubbock', null], [AUSTIN, 'Lubbock, TX, United States', null], [AUSTIN, 'Lubbock, United States', null],
    [AUSTIN, 'Pueblo, Colorado', false], [AUSTIN, 'Pueblo, CO', false], [AUSTIN, 'Lahti, Finland', false], [at('Helsinki', '', 'Finland'), 'Lahti, Finland', null], [at('Munich', 'Bavaria', 'Germany'), 'Augsburg, Germany', null],
    [at('Dallas', 'TX', 'USA'), 'Paris, Texas', null], [at('Wichita', 'KS', 'USA'), 'Kansas City, Kansas', null], [ATLANTA, 'Columbus, GA', null], [ATLANTA, 'Savannah, Georgia', null], [at('Pittsburgh', 'PA', 'USA'), 'Lebanon, PA', null], [at('Beirut', '', 'Lebanon'), 'Lebanon, PA', false],
    [at('Lubbock', 'Texas', 'United States'), 'Lubbock, Texas', true], [at('Round Rock', 'TX', 'USA'), 'Round Rock, TX', true], [at('Round Rock', 'TX', 'USA'), 'Waco, TX', null], [at('Munich', 'Bavaria', 'Germany'), 'Bavaria, Germany', true],
    [AUSTIN, 'the State of Texas', true], [AUSTIN, 'Remote, Texas', true], [AUSTIN, 'United States, Texas', true], [AUSTIN, 'Texas, USA', true], [AUSTIN, 'Texas - Remote', true], [AUSTIN, 'Waco, Texas or Austin, Texas', true], [AUSTIN, 'Texas, or Tulsa, Oklahoma', true],
    [AUSTIN, 'the Continental United States', true], [AUSTIN, 'AL, AZ, CO, FL, TX, UT', true], [AUSTIN, 'AL, AZ, CO, FL, UT', false], [AUSTIN, 'Downtown Houston, Texas', false], [AUSTIN, 'Yes, Texas', true],
    [at('Toronto', 'Ontario', 'Canada'), 'Canada, California or New York', true], [at('Belfast', '', 'United Kingdom'), 'Northern Ireland', true],
    // Nothing to compare with
    [at('', '', ''), 'Texas', null], [at('', '', 'United States'), 'Austin', null], [at('', '', 'United States'), 'Germany', false], [at('', 'Texas', 'United States'), 'California', false],
  ];
  for (const [address, text, expected] of cases) {
    await t.test(`${[address.city, address.state, address.country].filter(Boolean).join(', ') || '(no address)'} · ${text}`, () => assert.equal(P.isWithin(address, text), expected));
  }
});

test('nextDoor: a big city in the next state that people commute to', async (t) => {
  const cases = [
    [at('Jersey City', 'New Jersey', 'United States'), 'our New York office', true], [at('Princeton', 'NJ', 'USA'), 'NYC HQ', true], [at('Princeton', 'NJ', 'USA'), 'San Francisco', false],
    [AUSTIN, 'Addison, TX', false], [AUSTIN, 'New York, NY', false], [at('London', '', 'UK'), 'New York', false], [at('', '', ''), 'New York', false],
  ];
  for (const [address, text, expected] of cases) await t.test(`${address.city || '(no address)'} · ${text}`, () => assert.equal(P.nextDoor(address, text), expected));
});

test('find: every place a text names', () => {
  const names = (s) => P.find(s).map((p) => p.key).sort();
  assert.deepEqual(names('New Mexico'), ['new mexico']);
  assert.deepEqual(names('Are you able to work in Canada or the UK?'), ['canada', 'uk']);
  assert.deepEqual(names('Can you work in or near our office? It is up to US.').filter((n) => n !== 'us'), []);
  assert.deepEqual(names('Is it in your interest to work with me or us'), [], 'lower-case words are never country codes');
});

test('find: a code after a comma is a state or a country, whichever the city in front of it lies in', async (t) => {
  const where = { 'Austin, TX': 'US', 'Austin, TX, US': 'US', 'San Francisco, CA': 'US', 'Fresno, CA': 'US', 'Toronto, CA': 'CA', 'Toronto, ON, CA': 'CA', 'Vancouver, BC': 'CA', 'Pune, IN': 'IN', 'Bengaluru, IN': 'IN',
    'Mumbai, MH, IN': 'IN', 'Columbus, IN': 'US', 'Indianapolis, IN': 'US', 'Muncie, IN': 'US', 'Berlin, DE': 'DE', 'Wilmington, DE': 'US', 'Bogota, CO': 'CO', 'Denver, CO': 'US', 'Dublin, IE': 'IE', 'Dublin, OH': 'US', 'Dublin, CA': 'US',
    'Tel Aviv, IL': 'IL', 'Chicago, IL': 'US', 'Jakarta, ID': 'ID', 'Boise, ID': 'US', 'Paris, FR': 'FR', 'Melbourne, FL': 'US', 'Melbourne, AU': 'AU', 'Buenos Aires, AR': 'AR', 'Little Rock, AR': 'US',
    'Georgia, United States': 'US', 'United States - Georgia': 'US', 'Lebanon, PA': 'US', 'Holland, Michigan': 'US', 'Peru, Indiana, United States': 'US', 'Vienna, VA': 'US', 'Athens, GA': 'US' };
  for (const [text, iso2] of Object.entries(where)) await t.test(text, () => {
    // An unknown Berlin is still the one in Germany: only the places that remain count.
    const last = P.find(text).filter((p) => p.country).map((p) => p.country);
    assert.ok(last.includes(iso2), `${text} → ${last}`);
    if (!['Columbus, IN', 'Dublin, OH', 'Dublin, CA', 'Melbourne, FL', 'Vienna, VA', 'Athens, GA'].includes(text)) assert.deepEqual([...new Set(last)], [iso2]);
  });
});

test('country: the same country under its different names', () => {
  for (const n of ['United States', 'United States of America', 'USA', 'US', 'U.S.', 'the United States', 'Vereinigte Staaten']) assert.equal(P.country(n)?.iso2, 'US', n);
  assert.equal(P.country('South Korea').iso2, 'KR');
  assert.equal(P.country('Korea, Republic of').iso2, 'KR');
  assert.equal(P.country('North Korea').iso2, 'KP');
  assert.equal(P.country('Guinea-Bissau').iso2, 'GW');
  assert.equal(P.country('Wonderland'), null);
});

test('state: names, codes and prefixed codes', () => {
  assert.equal(P.state('TX', 'US').name, 'Texas');
  assert.equal(P.state('US-TX', 'US').name, 'Texas');
  assert.equal(P.state('texas', 'US').code, 'TX');
  assert.equal(P.state('Ontario').country, 'CA');
  assert.equal(P.state('Punjab', 'PK'), null);
});

test('time zone and phone-code owners', () => {
  assert.deepEqual(P.timeZone(AUSTIN), ['CST', 'Central']);
  assert.equal(P.timeZone(at('Berlin', '', 'Germany')), null);
  assert.equal(P.countryOfDial('+1').iso2, 'US');
  assert.equal(P.countryOfDial('+44').iso2, 'GB');
  assert.equal(P.countryOfDial('92').iso2, 'PK');
});

test('country: the ways real lists write them', () => {
  const written = { 'Trinidad & Tobago': 'TT', 'St Lucia': 'LC', 'St. Kitts & Nevis': 'KN', 'Saint Vincent & the Grenadines': 'VC', 'Sao Tome & Principe': 'ST', 'Bosnia Herzegovina': 'BA', 'Bosnia & Herzegovina': 'BA', 'Burkina': 'BF', 'Central African Rep': 'CF', 'Congo {Democratic Rep}': 'CD',
    'Congo, Republic of the': 'CG', 'Congo (Brazzaville)': 'CG', 'Congo (Kinshasa)': 'CD', 'East Timor': 'TL', 'Micronesia': 'FM', 'Vatican City': 'VA', 'Vatican City (Holy See)': 'VA', 'Holy See': 'VA', 'Palestine State': 'PS', 'Palestine, State of': 'PS', 'Tanzania, United Republic of': 'TZ', 'Korea, Republic of': 'KR',
    'Saint Helena, Ascension and Tristan da Cunha': 'SH', 'South Georgia and the South Sandwich Islands': 'GS', 'British Indian Ocean Territory': 'IO', 'Antarctica': 'AQ', 'Bouvet Island': 'BV', 'French Southern Territories': 'TF', 'Heard Island and McDonald Islands': 'HM' };
  const wrong = Object.entries(written).filter(([text, iso2]) => P.country(text)?.iso2 !== iso2).map(([text]) => `${text} → ${P.country(text)?.iso2}`);
  assert.deepEqual(wrong, []);
  assert.equal(P.countryOfDial(''), null);
});

test('isNational: how lists in other languages call the people of a country', async (t) => {
  // country, then German, French, Spanish, Dutch, Italian, Portuguese
  const rows = [
    ['US', 'Amerikanisch', 'US-amerikanisch', 'US-Amerikaner/in', 'Américaine', 'Estadounidense', 'Norteamericano', 'Amerikaanse', 'Statunitense', 'Norte-americana', 'American'],
    ['GB', 'Britisch', 'Britannique', 'Británica', 'Britse', 'Britannico', 'British'], ['CA', 'Kanadisch', 'Canadienne', 'Canadiense', 'Canadees'], ['DE', 'Deutsch', 'Deutsche/r', 'Allemande', 'Alemana', 'Duitse', 'Tedesco', 'Alemão'],
    ['AT', 'Österreichisch', 'Österreicher/in', 'Autrichien', 'Austríaca', 'Oostenrijkse'], ['CH', 'Schweizerisch', 'Schweizer/in', 'Suisse', 'Suiza', 'Zwitserse', 'Svizzera'], ['FR', 'Französisch', 'Française', 'Francesa', 'Franse', 'Francese'],
    ['IT', 'Italienisch', 'Italienne', 'Italiana', 'Italiaanse'], ['ES', 'Spanisch', 'Espagnole', 'Española', 'Spaanse', 'Spagnola', 'Espanhola'], ['PT', 'Portugiesisch', 'Portugaise', 'Portuguesa', 'Portugese', 'Portoghese'], ['PL', 'Polnisch', 'Polonaise', 'Polaca', 'Poolse', 'Polacca'],
    ['TR', 'Türkisch', 'Turque', 'Turca', 'Turkse'], ['UA', 'Ukrainisch', 'Ukrainienne', 'Ucraniana', 'Oekraïense', 'Ucraina'], ['RU', 'Russisch', 'Russe', 'Rusa', 'Russa'], ['IN', 'Indisch', 'Indienne', 'India', 'Indiase', 'Indiana'], ['PK', 'Pakistanisch', 'Pakistanaise', 'Pakistaní', 'Pakistaanse', 'Pachistana', 'Paquistanesa'],
    ['ID', 'Indonesisch', 'Indonésienne'], ['CN', 'Chinesisch', 'Chinoise', 'China', 'Chinese', 'Cinese'], ['JP', 'Japanisch', 'Japonaise', 'Japanse', 'Giapponese'], ['PH', 'Philippinisch', 'Philippine', 'Filipina', 'Filipijnse'], ['VN', 'Vietnamesisch', 'Vietnamienne', 'Vietnamita'],
    ['IR', 'Iranisch', 'Iranienne', 'Iraní'], ['IQ', 'Irakisch', 'Irakienne', 'Iraquí', 'Irachena'], ['SY', 'Syrisch', 'Syrienne', 'Siria'], ['LB', 'Libanesisch', 'Libanaise', 'Libanesa'], ['EG', 'Ägyptisch', 'Égyptienne', 'Egipcia', 'Egiziana'], ['MA', 'Marokkanisch', 'Marocaine', 'Marroquí', 'Marokkaanse', 'Marocchina'],
    ['NG', 'Nigerianisch', 'Nigériane', 'Nigeriana'], ['ZA', 'Südafrikanisch', 'Sud-africaine', 'Sudafricana', 'Zuid-Afrikaanse'], ['BR', 'Brasilianisch', 'Brésilienne', 'Brasileña', 'Brasileira', 'Braziliaanse'], ['MX', 'Mexikanisch', 'Mexicaine', 'Mexicana', 'Messicana'],
    ['AU', 'Australisch', 'Australienne'], ['NZ', 'Neuseeländisch', 'Néo-zélandaise', 'Neozelandesa'], ['SK', 'Slowakisch', 'Slovaque', 'Eslovaca'], ['SI', 'Slowenisch', 'Slovène', 'Eslovena'], ['RO', 'Rumänisch', 'Roumaine', 'Rumana', 'Roemeense'], ['IE', 'Irisch', 'Irlandaise', 'Irlandesa', 'Ierse'], ['NE', 'Nigerien'],
    ['KR', 'Südkoreanisch', 'Sud-coréenne', 'Surcoreana', 'Zuid-Koreaanse'], ['CO', 'Kolumbianisch', 'Colombienne', 'Colombiana'], ['GR', 'Griechisch', 'Grecque', 'Griega', 'Greca'],
  ];
  const isos = [...new Set(rows.map(([iso2]) => iso2))];
  for (const [iso2, ...words] of rows) {
    for (const word of words) await t.test(`${iso2}: ${word}`, () => assert.deepEqual(isos.filter((x) => P.isNational(word, x)), [iso2]));
  }
  for (const word of ['Südamerikanisch', 'Lateinamerikanisch', 'Amerikanisch-Samoa', 'Turkmenisch', 'Andere', 'Sonstige', 'Bitte wählen', '', 'EU-Bürger/in', 'Staatenlos']) await t.test(`nobody: ${word}`, () => assert.deepEqual(isos.filter((x) => P.isNational(word, x)), []));
});
