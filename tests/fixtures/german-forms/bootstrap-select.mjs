/**
 * A German form on a company's own site whose lists are drawn by bootstrap-select (seen at concludis in December 2026, and
 * common on sites built with Bootstrap): the real <select> sits inside the drawn box. The labels are ones the assistant
 * answers in plain lists, so only the kind of list is tested here. The form is invented, the lists are modelled after the
 * library's source (../concludis/_bootstrap-select.mjs).
 */
import { libPage } from '../../harness/pages.mjs';
import { bootstrapSelect, BOOTSTRAP_SELECT_CSS } from '../concludis/_bootstrap-select.mjs';

const url = 'https://www.beispielwerk-kassel.de/karriere/datenanalyst/bewerbung';
const LANDS = [['DE', 'Deutschland'], ['AT', 'Österreich'], ['CH', 'Schweiz'], ['US', 'Vereinigte Staaten von Amerika'], ['GB', 'Vereinigtes Königreich']];
const SOURCES = [['1', 'Indeed'], ['2', 'LinkedIn'], ['3', 'StepStone'], ['4', 'XING'], ['5', 'Unsere Karriereseite']];
const box = (id, label) => `<div class="form-group"><label for="${id}">${label}</label> <input class="form-control" id="${id}" name="${id}"></div>`;
const list = (id, label, options) => `<div class="form-group"><label for="${id}">${label}</label> <div><select id="${id}" name="${id}" class="selectpicker form-control" title="Bitte wählen..." data-live-search-placeholder="Suche">${options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div></div>`;
const built = libPage({
  title: 'Bewerbung als Datenanalyst (m/w/d) | Beispielwerk Kassel', scripts: ['jquery/dist/jquery.min.js'], head: `<style>.form-group { margin: 12px 0; } ${BOOTSTRAP_SELECT_CSS}</style>`,
  body: `<main><h1>Datenanalyst (m/w/d)</h1><form id="bewerbung">${box('vorname', 'Vorname *')}${box('nachname', 'Nachname *')}${list('land', 'Land *', LANDS)}${list('quelle', 'Wie sind Sie auf uns aufmerksam geworden?', SOURCES)}<button type="submit">Bewerbung absenden</button></form></main>`,
  js: `(${bootstrapSelect})(jQuery); document.getElementById('bewerbung').addEventListener('submit', (e) => { e.preventDefault(); window.__submitted = (window.__submitted || 0) + 1; });
    window.__answers = () => Object.fromEntries([...document.querySelectorAll('#bewerbung input[name], #bewerbung select')].flatMap((e) => [[e.name, e.value], ...(e.localName === 'select' ? [['shown_' + e.name, (e.parentElement.querySelector('.filter-option-inner-inner')?.textContent ?? '').replace('Bitte wählen...', '')]] : [])]));`,
});
const page = { ...built, html: built.html.replace('<html lang="en">', '<html lang="de">') };
const who = { vorname: 'Jordan', nachname: 'Testwell' };

/** By hand: open the drawn list, search, press the entry. */
async function pick(p, id, text) {
  await p.click(`button[data-id="${id}"]`); await p.keyboard.type(text.slice(0, 5)); await new Promise((r) => setTimeout(r, 120));
  await (await p.waitForSelector(`xpath///ul[contains(@class,"inner")]//a[normalize-space()="${text}"]`, { visible: true })).click();
}
async function human(p) {
  for (const [id, value] of Object.entries(who)) { await p.click(`#${id}`); await p.keyboard.type(value); }
  await pick(p, 'land', 'Vereinigte Staaten von Amerika'); await pick(p, 'quelle', 'LinkedIn');
}

export default [{
  name: 'bootstrap-select — lists whose <select> sits inside the drawn box are filled, and show it',
  url, ...page, human,
  expect: { ...who, land: 'US', shown_land: 'Vereinigte Staaten von Amerika', quelle: '2', shown_quelle: 'LinkedIn' },
}, {
  name: 'bootstrap-select — another choice by hand stays, also after filling again',
  url, ...page, human,
  async steps(tab, { check }) {
    await pick(tab.page, 'land', 'Deutschland'); await pick(tab.page, 'quelle', 'XING');
    const mine = { ...who, land: 'DE', shown_land: 'Deutschland', quelle: '4', shown_quelle: 'XING' };
    await tab.settle({ quiet: 2500 }); await check({ expect: mine }, 'chosen by the applicant');
    await tab.fill(); await tab.settle({ quiet: 1500 }); await check({ expect: mine }, 'filled again');
  },
  expect: {},
}];
