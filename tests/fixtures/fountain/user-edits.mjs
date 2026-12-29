/** Fountain: the applicant corrects the phone number, clears the city, changes a yes/no and unticks nothing. None of it may come back. */
import { at, byHand, opening, BASICS, BASIC_ANSWERS, PLACE } from './_opening.mjs';
import { press, retype, sleep } from './_tools.mjs';

const YN = ['Yes', 'No'];
const change = async (page) => { await retype(page, '#phone', '5125550177'); await retype(page, '#city', ''); await retype(page, '#firstname', 'Jordan Lee'); await press(page, '#english label', 'No'); };
export default {
  name: 'Fountain — what the applicant changed stays changed', url: at('riverbend-logistics-llc', 'package-handler-austin', 'riverbend'),
  page: opening({ company: 'Riverbend Logistics, LLC', job: 'Package Handler - Austin', fields: [...BASICS, ...PLACE], questions: [{ id: 'english', text: 'Do you speak English?', options: YN }, { id: 'age', text: 'Are you 18 years of age or older?', options: YN }] }),
  expect: { ...BASIC_ANSWERS, first_name: 'Jordan Lee', phone_number: '+15125550177', zipcode: '78704', english: 'No', age: 'Yes' }, blank: ['city', 'text_me', 'call_me'],
  async steps(tab, { check }) {
    await check({ expect: { ...BASIC_ANSWERS, city: 'Austin', english: 'Yes' } }, 'after filling');
    await change(tab.page);
    await sleep(10500); // the assistant re-checks its work after 1.5, 4 and 9 seconds
    await tab.fill();
  },
  human: async (page) => { await byHand(page, { city: 'Austin', zipcode: '78704' }, { english: 'Yes', age: 'Yes' }); await change(page); },
};
