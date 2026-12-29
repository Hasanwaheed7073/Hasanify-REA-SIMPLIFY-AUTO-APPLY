/**
 * Answers the applicant changes in a drop-down list drawn by the page, after the extension filled it. Two families:
 * - a <select> hidden behind a widget (Select2, Chosen, Tom Select, Choices.js): the site hears of the change through the widget,
 *   the hidden <select> gets no trusted event;
 * - react-select in a form that writes the question as plain text above it, not linked to the list.
 * Found on Manatal and Kula (see ../manatal, ../kula), nothing here belongs to one board.
 */
import { appPage, libPage } from '../../harness/pages.mjs';
import { clickText } from '../bamboohr/_person.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TITLE = { title: 'Senior Data Analyst - Acme Analytics' };
const GENDER = ['Male', 'Female', 'Other', 'I do not wish to answer'];
const VETERAN = ['I identify as one or more of the classifications of protected veteran', 'I am not a protected veteran', 'I choose not to self-identify my protected veteran status'];
const select = (id, label, list) => `<p><label for="${id}">${label}</label> <select id="${id}" name="${id}" style="width:420px"><option value="">Select...</option>${list.map((o) => `<option>${o}</option>`).join('')}</select></p>`;
const FORM = `<main><h1>Senior Data Analyst</h1><p>Austin, Texas</p><form>
  <p><label for="fn">First name</label> <input id="fn" name="first"></p><p><label for="ln">Last name</label> <input id="ln" name="last"></p>
  <p><label for="em">Email</label> <input id="em" name="email" type="email"></p>${select('gender', 'Gender', GENDER)}${select('veteran', 'Veteran status', VETERAN)}
  <button type="submit">Submit application</button></form></main>`;
const SAYS = 'window.__answers = () => Object.fromEntries(new FormData(document.forms[0]));';
const lib = (css, scripts, js) => () => libPage({ ...TITLE, css, scripts, body: FORM, js: `${js}\n${SAYS}` });
const REACT = String.raw`
import { createRoot } from 'react-dom/client';
import Select from 'react-select';
const Box = ({ id, name, label, type = 'text' }) => <p><label htmlFor={id}>{label}</label> <input id={id} name={name} type={type} /></p>;
const List = ({ name, label, list }) => <div className="field"><div className="row"><p>{label}</p></div><Select name={name} options={list.map((o) => ({ value: o, label: o }))} isSearchable={false} /></div>;
createRoot(document.getElementById('root')).render(<main style={{ width: 480 }}><h1>Senior Data Analyst</h1><p>Austin, Texas</p><form><Box id="fn" name="first" label="First name" /><Box id="ln" name="last" label="Last name" /><Box id="em" name="email" label="Email" type="email" />
  <List name="gender" label="Gender" list={${JSON.stringify(GENDER)}} /><List name="veteran" label="Veteran status" list={${JSON.stringify(VETERAN)}} /><button type="submit">Submit application</button></form></main>);
${SAYS}`;

/** @param {(p, id) => Promise<void>} open  Open the list of this question. @param {string} rows  The choices that are shown then. */
const changed = (name, nr, page, open, rows) => {
  const choose = async (p, id, text) => { await open(p, id); await wait(200); await clickText(p, rows, text); await wait(150); };
  const other = async (p) => { await choose(p, 'gender', 'I do not wish to answer'); await choose(p, 'veteran', VETERAN[2]); };
  const after = { gender: 'I do not wish to answer', veteran: VETERAN[2] };
  return {
    name: `The applicant changes — lists drawn by ${name}`,
    url: `https://careers.acme.example/apply/${nr}`,
    page,
    expect: { first: 'Jordan', last: 'Testwell', email: 'jordan.testwell@example.com', ...after },
    async steps(tab, { check }) {
      await check({ expect: { gender: 'Female', veteran: VETERAN[1] } }, 'first fill');
      await other(tab.page);
      await check({ expect: after }, 'right after the change');
      await wait(2500); await check({ expect: after }, 'two seconds later, nobody pressed Autofill');
      await tab.fill();
    },
    async human(p) {
      await p.waitForSelector('#fn');
      await p.type('#fn', 'Jordan'); await p.type('#ln', 'Testwell'); await p.type('#em', 'jordan.testwell@example.com');
      await other(p);
    },
  };
};

export default [
  changed('Select2', 81, lib(['select2/dist/css/select2.css'], ['jquery/dist/jquery.js', 'select2/dist/js/select2.js'], "$('select').select2({ minimumResultsForSearch: Infinity });"),
    (p, id) => p.click(`#${id} + .select2 .select2-selection`), '.select2-results__option'),
  changed('Chosen', 82, lib(['chosen-js/chosen.css'], ['jquery/dist/jquery.js', 'chosen-js/chosen.jquery.js'], "$('select').chosen({ disable_search: true });"),
    (p, id) => p.click(`#${id}_chosen .chosen-single`), '.chosen-results li'),
  changed('Tom Select', 83, lib(['tom-select/dist/css/tom-select.css'], ['tom-select/dist/js/tom-select.complete.js'], "document.querySelectorAll('select').forEach((s) => new TomSelect(s, { controlInput: null }));"),
    (p, id) => p.click(`#${id} + .ts-wrapper .ts-control`), '.ts-dropdown .option'),
  changed('Choices.js', 84, lib(['choices.js/public/assets/styles/choices.css'], ['choices.js/public/assets/scripts/choices.js'], "document.querySelectorAll('select').forEach((s) => new Choices(s, { searchEnabled: false, shouldSort: false }));"),
    async (p, id) => (await p.evaluateHandle((i) => document.getElementById(i).closest('.choices'), id)).asElement().click(), '.choices__item--choice'),
  changed('react-select, the question only as text above', 85, () => appPage(REACT, TITLE),
    async (p, id) => (await p.evaluateHandle((n) => document.querySelector(`input[name="${n}"]`).closest('.field').querySelector('[class*=control]'), id)).asElement().click(), '[role=option]'),
];
