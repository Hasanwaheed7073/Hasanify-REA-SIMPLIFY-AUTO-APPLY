/**
 * Wufoo: the printed American application form, typed over field by field, as small employers do it.
 * The markup is that of the live forms (see _form.mjs). The labels are from memory of such printed forms, none of these was seen live.
 *  • Several things in one box: "Last Name, First Name, Middle Initial", "Name and Location of School".
 *  • Boxes that look like a known one but ask for something else: "Previous Address", "Years at Present Address", "High School GPA",
 *    "Languages other than English".
 */
import { byHand, retype } from '../wordpress/_site.mjs';
import { wufoo } from './_form.mjs';

const host = 'thistlebakery.wufoo.com', slug = 'application-for-employment', YN = ['Yes', 'No'];
const line = (n, q, o) => ({ n, t: 'text', q, ...o });
const map = {
  whole: 'Field1', address: 'Field2', place: 'Field3', previous: 'Field4', years: 'Field8', phone: 'Field5', email: 'Field6', languages: 'Field7',
  high: 'Field11', highGpa: 'Field12', college1: 'Field21', study1: 'Field22', degree1: 'Field23', college2: 'Field31', study2: 'Field32', degree2: 'Field33',
  boss: 'Field41', post: 'Field42', duties: 'Field43', restricted: 'Field50',
};
const mine = { address: /^1200 Barton Springs Rd/, place: /^Austin,? (?:Texas|TX) 78704$/, email: 'jordan.testwell@example.com', phone: /512\D*555\D*0143/ };

export default {
  name: 'Wufoo — the printed application form: several things in one box',
  url: `https://${host}/forms/${slug}/`,
  page: wufoo({
    host, slug, logo: 'Thistle Bakery', title: 'Application for Employment', text: 'Please print clearly.', map,
    items: [
      line(1, 'Last Name, First Name, Middle Initial', { req: true }), line(2, 'Present Address', { req: true }), line(3, 'City, State, Zip', { req: true }), line(8, 'Years at Present Address'), line(4, 'Previous Address'), line(5, 'Phone', { req: true }), line(6, 'Email', { req: true }), line(7, 'What languages do you speak other than English?'),
      { n: 10, t: 'section', q: 'High School' }, line(11, 'Name and Location of High School'), line(12, 'High School GPA'),
      { n: 20, t: 'section', q: 'College or University' }, line(21, 'Name and Location of School'), line(22, 'Course of Study'), line(23, 'Degree or Diploma'),
      { n: 30, t: 'section', q: 'Other College or University' }, line(31, 'Name and Location of School'), line(32, 'Course of Study'), line(33, 'Degree or Diploma'),
      { n: 40, t: 'section', q: 'Present or Last Employment' }, line(41, 'Employer'), line(42, 'Position Held'), { n: 43, t: 'area', q: 'Duties' },
      { n: 49, t: 'section', q: 'General' }, { n: 50, t: 'radio', q: 'Are there any restrictions on your right to work in the United States?', options: YN, req: true },
    ],
  }),
  expect: {
    ...mine, whole: (v) => /Jordan/.test(v) && /Testwell/.test(v), languages: (v) => !v || (/Spanish/.test(v) && !/English/.test(v)),
    college1: /University of Texas/, study1: 'Statistics', degree1: /Master|M\.?S/, college2: /Texas State/, study2: 'Mathematics', degree2: /Bachelor|B\.?S/,
    boss: 'Northwind Analytics', post: 'Senior Data Analyst', duties: /forecasting/, restricted: 'No',
  },
  blank: ['previous', 'years', 'high', 'highGpa', 'trap'],
  async steps(tab, { check }) {
    await retype(tab.page, '#Field42', 'Lead Analyst');
    await tab.settle();
    await tab.fill();
    await check({ expect: { post: 'Lead Analyst' } }, 'a corrected answer, Autofill pressed again');
    await retype(tab.page, '#Field42', 'Senior Data Analyst');
  },
  human: (page) => byHand(page, {
    '#Field1': 'Testwell, Jordan L.', '#Field2': '1200 Barton Springs Rd, Apt 4B', '#Field3': 'Austin, TX 78704', '#Field5': '(512) 555-0143', '#Field6': 'jordan.testwell@example.com', '#Field7': 'Spanish',
    '#Field21': 'University of Texas at Austin, Austin TX', '#Field22': 'Statistics', '#Field23': 'Master of Science', '#Field31': 'Texas State University, San Marcos TX', '#Field32': 'Mathematics', '#Field33': 'Bachelor of Science',
    '#Field41': 'Northwind Analytics', '#Field42': 'Senior Data Analyst', '#Field43': 'Dashboards and forecasting models.', '#Field50_1': true,
  }),
};
