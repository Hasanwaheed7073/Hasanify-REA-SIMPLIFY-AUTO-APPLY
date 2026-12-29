/**
 * Fountain, an opening in London, applied for with a phone number from the United States. The number box carries the dial code beside
 * it (real, as on every opening seen) and starts with the country of the opening. That start is an assumption: every opening that
 * could be visited was in the United States and started with +1. The same box with the same settings, starting with the country of
 * the place or of the visitor, is common elsewhere (Harri's started with the visitor's country, but writes the dial code into the box).
 * A careful person chooses "United States" first; a number typed without that becomes +44 512 555 0143.
 */
import { at, byHand, opening, BASICS, BASIC_ANSWERS } from './_opening.mjs';
import { sleep } from './_tools.mjs';

const YN = ['Yes', 'No'];
const page = (country) => opening({ company: 'Riverbend Couriers', job: 'Bicycle Courier - London', fields: BASICS.map((f) => (f.id === 'phone' ? { ...f, country } : f)), questions: [{ id: 'age', text: 'Are you 18 years of age or older?', options: YN }] });
const { phone_number, country_code, ...REST } = BASIC_ANSWERS;
const abroad = (name, country) => ({
  name: `Fountain — number box that starts with ${name}`, url: at('riverbend-couriers', `bicycle-courier-${country}`), page: page(country),
  expect: { ...REST, phone_number, country_code, age: 'Yes' }, blank: ['text_me', 'call_me'],
  human: async (p) => {
    await p.click('.iti__selected-country'); await p.waitForSelector('.iti__search-input', { visible: true }); await p.keyboard.type('United States'); await sleep(250); await p.click('.iti__country[data-country-code="us"], .iti__country[data-iso2="us"]');
    await byHand(p, {}, { age: 'Yes' });
  },
});
export default [abroad('the United Kingdom', 'gb'), abroad('Mexico', 'mx'), abroad('Germany', 'de')];
