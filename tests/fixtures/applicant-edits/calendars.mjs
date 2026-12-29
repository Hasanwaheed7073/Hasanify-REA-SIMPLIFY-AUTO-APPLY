/**
 * A start date the applicant changes with the mouse, in the calendar of its box, after the extension filled it. One page for each
 * of four calendars that many career pages use; each box can also be typed into, so to the extension it is a plain text box. The
 * calendars set the box by script: the page sees a trusted press on a day, but no trusted "input" in the box.
 * Found on Kula (see ../kula), nothing here belongs to one board.
 */
import { appPage, libPage, styles } from '../../harness/pages.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TITLE = { title: 'Senior Data Analyst - Acme Analytics' };
const FORM = `<main><h1>Senior Data Analyst</h1><p>Austin, Texas</p><form>
  <p><label for="fn">First name</label> <input id="fn" name="first"></p><p><label for="ln">Last name</label> <input id="ln" name="last"></p>
  <p><label for="em">Email</label> <input id="em" name="email" type="email"></p><p><label for="st">When can you start?</label> <input id="st" name="start" type="text"></p>
  <button type="submit">Submit application</button></form></main>`;
const SAYS = 'window.__answers = () => Object.fromEntries(new FormData(document.forms[0]));';
const lib = (css, scripts, js) => () => libPage({ ...TITLE, css, scripts, body: FORM, js: `${js}\n${SAYS}` });
const REACT = String.raw`
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import DatePicker from 'react-datepicker';
const Box = ({ id, name, label, type = 'text' }) => <p><label htmlFor={id}>{label}</label> <input id={id} name={name} type={type} /></p>;
function App() {
  const [day, setDay] = useState(null);
  return <main><h1>Senior Data Analyst</h1><p>Austin, Texas</p><form><Box id="fn" name="first" label="First name" /><Box id="ln" name="last" label="Last name" /><Box id="em" name="email" label="Email" type="email" />
    <div><label htmlFor="st">When can you start?</label> <DatePicker id="st" name="start" dateFormat="yyyy-MM-dd" selected={day} onChange={setDay} /></div><button type="submit">Submit application</button></form></main>;
}
createRoot(document.getElementById('root')).render(<App />);
${SAYS}`;

/** @param {(p: import('puppeteer-core').Page, months: number) => Promise<void>} choose  Turn this many months on, take the 1st. */
const changed = (name, nr, page, { before, after, next, first }) => {
  const choose = async (p, months) => {
    await p.click('#st'); await wait(250);
    for (let i = 0; i < months; i++) { await p.click(next); await wait(80); }
    await (await p.evaluateHandle((s) => [...document.querySelectorAll(s)].find((d) => d.textContent.trim() === '1'), first)).asElement().click();
    await wait(150);
  };
  return {
    name: `The applicant changes — a date in ${name}`,
    url: `https://careers.acme.example/apply/${nr}`,
    page,
    expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', start: after },
    async steps(tab, { check }) {
      await check({ expect: { start: before } }, 'first fill');
      await choose(tab.page, 1);
      await check({ expect: { start: after } }, 'right after the change');
      await wait(2200); await check({ expect: { start: after } }, 'two seconds later, nobody pressed Autofill');
      await tab.fill();
    },
    async human(p) {
      await p.waitForSelector('#st');
      await p.type('#fn', 'Jordan'); await p.type('#ln', 'Testwell'); await p.type('#em', 'jordan.testwell@example.com');
      const now = new Date();
      await choose(p, (2027 - now.getFullYear()) * 12 + 3 - now.getMonth());
    },
  };
};

export default [
  changed('flatpickr that can be typed into', 71, lib(['flatpickr/dist/flatpickr.css'], ['flatpickr/dist/flatpickr.js'], "flatpickr('#st', { allowInput: true });"),
    { before: '2027-03-15', after: '2027-04-01', next: '.flatpickr-next-month', first: '.flatpickr-day:not(.prevMonthDay):not(.nextMonthDay)' }),
  changed('Pikaday', 72, lib(['pikaday/css/pikaday.css'], ['pikaday/pikaday.js'], "new Pikaday({ field: document.getElementById('st') });"),
    { before: 'Mon Mar 15 2027', after: 'Thu Apr 01 2027', next: '.pika-next', first: '.pika-day' }),
  changed('Bootstrap Datepicker', 73, lib(['bootstrap-datepicker/dist/css/bootstrap-datepicker3.css'], ['jquery/dist/jquery.js', 'bootstrap-datepicker/dist/js/bootstrap-datepicker.js'], "$('#st').datepicker({ format: 'yyyy-mm-dd', autoclose: true });"),
    { before: '2027-03-15', after: '2027-04-01', next: '.datepicker-days .next', first: '.datepicker-days td.day:not(.old):not(.new)' }),
  changed('react-datepicker', 74, () => appPage(REACT, { ...TITLE, head: styles('react-datepicker/dist/react-datepicker.css') }),
    { before: '2027-03-15', after: '2027-04-01', next: '.react-datepicker__navigation--next', first: '.react-datepicker__day:not(.react-datepicker__day--outside-month)' }),
];
