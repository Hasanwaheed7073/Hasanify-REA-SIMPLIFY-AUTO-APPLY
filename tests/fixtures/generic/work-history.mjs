import { htmlPage } from '../../harness/pages.mjs';

/**
 * Two jobs on one page. "Job Function" beside "Job Title" asks for the department, not for the
 * title a second time. (Where it is the only such box, as on Taleo, it is the title.)
 */
const job = (n) => `<fieldset><legend>Employment ${n}</legend>
  <p><label for="e${n}">Employer *</label><input id="e${n}" name="employer${n}" required></p>
  <p><label for="t${n}">Job Title *</label><input id="t${n}" name="title${n}" required></p>
  <p><label for="f${n}">Job Function</label><input id="f${n}" name="function${n}"></p>
  <p><label for="c${n}">City</label><input id="c${n}" name="city${n}"></p>
  <p><label for="s${n}">Start Date (MM/YYYY)</label><input id="s${n}" name="start${n}"></p>
  <p><label for="d${n}">End Date (MM/YYYY)</label><input id="d${n}" name="end${n}"></p></fieldset>`;

export default {
  name: 'Generic — two jobs with a title and a function',
  url: 'https://careers.acme.example/apply/43',
  page: htmlPage(`
    <h1>Senior Data Analyst</h1>
    <form>
      <p><label for="fn">First name *</label><input id="fn" name="first" required></p>
      <p><label for="ln">Last name *</label><input id="ln" name="last" required></p>
      <p><label for="em">Email *</label><input id="em" name="email" type="email" required></p>
      <h2>Employment History</h2>${job(1)}${job(2)}
      <button type="submit">Submit application</button>
    </form>`),
  expect: {
    first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com',
    employer1: 'Northwind Analytics', title1: 'Senior Data Analyst', city1: 'Austin', start1: '03/2021',
    employer2: 'Contoso Retail', title2: 'Data Analyst', city2: 'Dallas', start2: '06/2018', end2: '02/2021',
  },
  blank: ['function1', 'function2', 'end1'],
};
