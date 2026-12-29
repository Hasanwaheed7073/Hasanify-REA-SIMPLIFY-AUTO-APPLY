import { date, fill, group, list, rexx, text, URL_FORM } from './_form.mjs';

// The same date box as on the live forms, under the two usual names of the question. rexx always adds the format to the label.
const page = (label) => rexx({ reader: false, groups: [group('Stammdaten', text('vorname', 'Vorname', { need: true }), text('nachname', 'Nachname', { need: true })), group('Sonstiges', date('eintrittsdatum', label, { need: true }), list('kuendigungsfrist', 'Kündigungsfrist', ['keine', '2 Wochen', '4 Wochen zum Monatsende', '3 Monate zum Quartalsende']))] });
const make = (label) => ({
  name: `rexx — "${label} (TT.MM.JJJJ)" gets the whole date`,
  url: URL_FORM, page: page(label),
  expect: { vorname: 'Jordan', nachname: 'Testwell', eintrittsdatum: '15.03.2027', kuendigungsfrist: '2 Wochen' },
  human: (tab) => fill(tab, { vorname: 'Jordan', nachname: 'Testwell', eintrittsdatum: '15.03.2027', kuendigungsfrist: '2 Wochen' }),
});
export default [make('Eintrittsdatum'), make('Frühestmöglicher Eintrittstermin')];
