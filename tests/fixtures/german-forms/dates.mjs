/**
 * German date hints without a calendar: "TT.MM.JJJJ" in the label or in the box, "MM/JJJJ", three lists Tag / Monat / Jahr,
 * and notice periods whose unit stands in the label. A plain form on a company's own site, from memory; the notation
 * "(TT.MM.JJJJ)" was seen at rexx systems in December 2026, "(MM.TT.JJJJ)" at Refline.
 * The page does what such forms do: a date in another notation is marked as wrong when the box is left.
 */
import { htmlPage } from '../../harness/pages.mjs';

const URL_FORM = 'https://www.beispielwerk-kassel.de/karriere/datenanalyst/bewerbung';
const box = (id, label, { hint = '', type = 'text', rule = '' } = {}) => `<p class="feld"><label for="${id}">${label}</label><br><input id="${id}" name="${id}" type="${type}"${hint ? ` placeholder="${hint}"` : ''}${rule ? ` data-regel="${rule}"` : ''}> <span class="fehler" hidden>Bitte prüfen Sie das Format.</span></p>`;
const list = (id, label, options) => `<label for="${id}">${label}</label> <select id="${id}" name="${id}"><option value="">--</option>${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DAY = String.raw`^\d{2}\.\d{2}\.\d{4}$`, MONTH = String.raw`^\d{2}/\d{4}$`;
const page = (fields) => htmlPage(`<main><h1>Datenanalyst (m/w/d)</h1><form id="bewerbung">${box('vorname', 'Vorname *')}${box('nachname', 'Nachname *')}${box('geburtsdatum', 'Geburtsdatum (TT.MM.JJJJ)', { rule: DAY })}${fields}<p><button type="submit">Bewerbung absenden</button></p></form></main>
<script>
  document.querySelectorAll('[data-regel]').forEach((b) => b.addEventListener('blur', () => { const wrong = b.value !== '' && !new RegExp(b.dataset.regel).test(b.value); b.setAttribute('aria-invalid', String(wrong)); b.parentElement.querySelector('.fehler').hidden = !wrong; }));
  document.getElementById('bewerbung').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
</script>`, { title: 'Bewerbung als Datenanalyst (m/w/d) | Beispielwerk Kassel' }).replace('<html lang="en">', '<html lang="de">');

const who = { vorname: 'Jordan', nachname: 'Testwell' };
const byHand = (values) => async (p) => {
  for (const [id, value] of Object.entries({ ...who, ...values })) {
    if (await p.$eval(`#${id}`, (e) => e.localName === 'select')) {
      const steps = await p.$eval(`#${id}`, (e, v) => [...e.options].findIndex((o) => o.text === v) - e.selectedIndex, value);
      await p.focus(`#${id}`);
      for (let i = 0; i < steps; i++) await p.keyboard.press('ArrowDown');
    } else { await p.click(`#${id}`); await p.keyboard.type(value); }
    await p.keyboard.press('Tab');
  }
};
/** Two weeks are half a month: 0, 0.5 or 1 are honest answers, 2 is not. */
const halfMonth = (v) => ['', '0', '0.5', '0,5', '1'].includes(v);

export default [{
  name: 'German dates — "(TT.MM.JJJJ)" in the label, notice in months',
  url: URL_FORM, page: page(box('start', 'Frühestmöglicher Eintrittstermin (TT.MM.JJJJ) *', { rule: DAY }) + box('frist', 'Kündigungsfrist (Monate)', { type: 'number' })),
  expect: { ...who, start: '15.03.2027', frist: halfMonth }, blank: ['geburtsdatum'],
  human: byHand({ start: '15.03.2027', frist: '1' }),
}, {
  name: 'German dates — "TT.MM.JJJJ" inside the box, notice in weeks',
  url: URL_FORM, page: page(box('start', 'Frühestmöglicher Eintrittstermin *', { hint: 'TT.MM.JJJJ', rule: DAY }) + box('frist', 'Kündigungsfrist in Wochen', { type: 'number' })),
  expect: { ...who, start: '15.03.2027', frist: '2' }, blank: ['geburtsdatum'],
  human: byHand({ start: '15.03.2027', frist: '2' }),
}, {
  name: 'German dates — month and year, "MM/JJJJ"',
  url: URL_FORM, page: page(box('start', 'Frühestmöglicher Eintrittstermin (MM/JJJJ) *', { rule: MONTH })),
  expect: { ...who, start: '03/2027' }, blank: ['geburtsdatum'],
  human: byHand({ start: '03/2027' }),
}, {
  name: 'German dates — three lists Tag, Monat, Jahr',
  url: URL_FORM, page: page(`<fieldset><legend>Frühestmöglicher Eintrittstermin *</legend>${list('tag', 'Tag', Array.from({ length: 31 }, (_, i) => [i + 1, String(i + 1).padStart(2, '0')]))} ${list('monat', 'Monat', MONTHS.map((m, i) => [i + 1, m]))} ${list('jahr', 'Jahr', [2026, 2027, 2028].map((y) => [y, y]))}</fieldset>`),
  expect: { ...who, tag: '15', monat: '3', jahr: '2027' }, blank: ['geburtsdatum'],
  human: byHand({ tag: '15', monat: 'März', jahr: '2027' }),
}];
