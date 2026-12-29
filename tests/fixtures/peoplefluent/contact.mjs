/**
 * PeopleFluent, contact details. Every list lies transparent over the text the applicant sees. The state's list is empty and
 * disabled until the country is chosen, and the same goes for the list with the exact source: "How did you hear about us" is
 * asked in two steps. Leaving the page loads the next one from the server, which sends the page back when something is missing.
 */
import { act } from '../taleo/_act.mjs';
import { box, choose, html, next, phone, select, site, text, type, url, wait } from './_peoplefluent.mjs';

const STATES = { USA: [['AL', 'Alabama'], ['AR', 'Arkansas'], ['CA', 'California'], ['KS', 'Kansas'], ['MA', 'Massachusetts'], ['NY', 'New York'], ['TX', 'Texas'], ['VA', 'Virginia'], ['WV', 'West Virginia']], CAN: [['AB', 'Alberta'], ['ON', 'Ontario'], ['QC', 'Quebec']], MEX: [['JAL', 'Jalisco'], ['TAM', 'Tamaulipas']] };
const DETAILS = { JB: [['11', 'CareerBuilder'], ['12', 'Indeed'], ['13', 'LinkedIn'], ['14', 'Monster']], SM: [['21', 'Facebook'], ['22', 'LinkedIn'], ['23', 'X']], EV: [['31', 'Career Fair'], ['32', 'Conference']], ER: [['41', 'Current Employee']] };
export const sublist = (field, value) => ({ CP_STATE: STATES, CP_SOURCE_DETAIL: DETAILS })[field]?.[value] ?? [];
export const contact = {
  path: 'jobApp/contactInfo.html', heading: 'Contact Information', items: [
    html('<p>Please complete the following information. Fields marked with an asterisk are required.</p>'),
    select('CP_PREFIX', 'Prefix', ['Dr.', 'Mr.', 'Mrs.', 'Ms.']), text('CP_FIRST_NAME', 'First Name', { required: 1 }), text('CP_MIDDLE_NAME', 'Middle Name'), text('CP_LAST_NAME', 'Last Name', { required: 1 }), select('CP_SUFFIX', 'Suffix', ['II', 'III', 'Jr.', 'Sr.']),
    text('CP_ADDRESS1', 'Street Address', { required: 1 }), text('CP_ADDRESS2', 'Address Line 2'), text('CP_CITY', 'City', { required: 1 }),
    select('CP_COUNTRY', 'Country', [['CAN', 'Canada'], ['MEX', 'Mexico'], ['USA', 'United States'], ['UMI', 'United States Minor Outlying Islands']], { required: 1, child: 'CP_STATE' }),
    select('CP_STATE', 'State/Province', (v) => STATES[v.CP_COUNTRY] ?? [], { required: 1 }), text('CP_POSTAL_CODE', 'Zip/Postal Code', { required: 1, max: 20 }),
    phone('CP_CELL_PHONE', 'Mobile Phone', { required: 1 }), phone('CP_HOME_PHONE', 'Home Phone'), text('CP_EMAIL', 'E-mail Address', { required: 1 }),
    select('CP_SOURCE', 'How did you hear about this position?', [['EV', 'Career Event'], ['ER', 'Employee Referral'], ['JB', 'Job Board'], ['SM', 'Social Media']], { required: 1, child: 'CP_SOURCE_DETAIL' }),
    select('CP_SOURCE_DETAIL', 'Please specify the source', (v) => DETAILS[v.CP_SOURCE] ?? []),
  ],
};
export const filled = {
  CP_FIRST_NAME: 'Jordan', CP_MIDDLE_NAME: /^(Lee|L\.?)?$/, CP_LAST_NAME: 'Testwell', CP_ADDRESS1: '1200 Barton Springs Rd', CP_ADDRESS2: 'Apt 4B', CP_CITY: 'Austin', CP_COUNTRY: 'USA', CP_STATE: 'TX', CP_POSTAL_CODE: '78704',
  CP_CELL_PHONE__COUNTRYCODE: '1', CP_CELL_PHONE__PHONE: /^\D*512\D*555\D*0143$/, CP_EMAIL: 'jordan.testwell@example.com', CP_SOURCE: /^(JB|SM)$/, CP_SOURCE_DETAIL: /^(13|22)$/,
};
export async function byHand(page) {
  for (const k of ['CP_FIRST_NAME', 'CP_LAST_NAME', 'CP_ADDRESS1', 'CP_ADDRESS2', 'CP_CITY', 'CP_POSTAL_CODE', 'CP_EMAIL']) await type(page, k, filled[k]);
  await type(page, 'CP_CELL_PHONE__PHONE', '512-555-0143'); await choose(page, 'CP_COUNTRY', 'United States'); await wait(50); await choose(page, 'CP_STATE', 'Texas'); await choose(page, 'CP_SOURCE', 'Job Board'); await wait(50); await choose(page, 'CP_SOURCE_DETAIL', 'LinkedIn');
}
/** What stands over the transparent lists: the applicant sees nothing else of them. */
export const shown = (page) => page.$$eval('select.hasCustomSelect', (l) => l.filter((s) => s.nextElementSibling.textContent.trim() !== (s.selectedOptions[0]?.textContent.trim() ?? '')).map((s) => `${s.id.split('.').pop()} shows "${s.nextElementSibling.textContent}" instead of "${s.selectedOptions[0]?.textContent}"`));
const pages = () => site([contact], { sublist }), ready = (tab) => tab.page.waitForSelector(box('CP_EMAIL'));

const normal = {
  name: 'PeopleFluent — contact details, state and source from the server', url, page: pages, before: ready, settings: { preSubmitCheck: false }, expect: filled, blank: ['CP_PREFIX', 'CP_SUFFIX'],
  async steps(tab, { problems }) {
    await tab.settle({ quiet: 1500 }); problems.push(...await shown(tab.page));
    let said; await act(tab, async () => { said = await next(tab.page); }); if (said !== true) problems.push(`the site sent the page back: ${said}`);
  },
  async human(page) { await page.waitForSelector(box('CP_EMAIL')); await byHand(page); const said = await next(page); if (said !== true) throw new Error(said); },
};
/** What the applicant changes: another country (which empties the state), the number, the source; the second address line goes. */
async function change(page) {
  await choose(page, 'CP_COUNTRY', 'Canada'); await wait(400); await choose(page, 'CP_STATE', 'Ontario'); await type(page, 'CP_CITY', 'Toronto'); await type(page, 'CP_ADDRESS2', ''); await type(page, 'CP_CELL_PHONE__PHONE', '416 555 0177'); await choose(page, 'CP_SOURCE', 'Employee'); await wait(400);
}
const changed = { ...filled, CP_COUNTRY: 'CAN', CP_STATE: 'ON', CP_CITY: 'Toronto', CP_ADDRESS2: '', CP_CELL_PHONE__PHONE: '416 555 0177', CP_SOURCE: 'ER', CP_SOURCE_DETAIL: /^(41)?$/ };
export default [normal, { ...normal, name: 'PeopleFluent — contact details, filled without pressing anything', auto: true }, {
  name: 'PeopleFluent — contact details changed by the applicant', url, page: pages, before: ready, expect: changed, blank: ['CP_PREFIX', 'CP_SUFFIX'],
  async steps(tab, { check }) {
    await tab.settle({ quiet: 1500 }); await change(tab.page); await check({ expect: changed }, 'just changed'); await wait(5000); await check({ expect: changed }, 'a moment later');
    await tab.fill(); await tab.settle({ quiet: 1500 });
  },
  async human(page) { await page.waitForSelector(box('CP_EMAIL')); await byHand(page); await wait(500); await change(page); },
}];
