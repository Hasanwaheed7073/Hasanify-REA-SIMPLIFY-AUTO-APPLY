/**
 * InfoJobs, the largest job market of Spain. www.infojobs.net refused the visit (December 2026) and applying needs an account, so no page was seen.
 *
 *   infojobs({ job, employer, form })     form: text(…) + list(…) + radios(…) + …
 *
 * From InfoJobs' public documentation for developers (developer.infojobs.net): what a profile and an application consist of, how the fields are
 * called (name, surname1, surname2, cityName, startingDate, onCourse, educationLevelCode, preferredSalary, …), and one question of an
 * employer with its answers ("¿Cuántos años de experiencia tienes en un cargo similar al ofertado?"). From memory: the captions, the
 * arrangement, the address behind the host name and all markup.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const CSS = 'body{font:15px Arial;max-width:720px;margin:0 auto}.field{margin:0 0 14px}.field>label{display:block;font-weight:bold}.field input[type=text],.field input[type=tel],select,textarea{width:100%;height:36px;box-sizing:border-box;padding:4px 10px;font:inherit}textarea{height:110px}fieldset{border:0;padding:0;margin:0 0 14px}';
export const text = (name, label, { hint = '', type = 'text' } = {}) => `<div class="field"><label for="${name}">${label}</label><input type="${type}" id="${name}" name="${name}"${hint ? ` placeholder="${hint}"` : ''}></div>`;
export const area = (name, label) => `<div class="field"><label for="${name}">${label}</label><textarea id="${name}" name="${name}"></textarea></div>`;
export const list = (name, label, options, first = 'Selecciona') => `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}"><option value="">${first}</option>${options.map((o) => `<option value="${o.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}">${o}</option>`).join('')}</select></div>`;
export const radios = (name, label, options) => `<fieldset><legend><b>${label}</b></legend>${options.map((o, i) => `<div><label><input type="radio" name="${name}" value="${1753105794 + i * 2}"> ${o}</label></div>`).join('')}</fieldset>`;
export const tick = (name, label) => `<div class="field"><label><input type="checkbox" name="${name}" value="true"> ${label}</label></div>`;
export const section = (heading, inside) => `<section><h2>${heading}</h2>${inside}</section>`;

export const infojobs = ({ job = 'Analista de datos', employer = 'Valdoro Retail', form }) => () => inLanguage(htmlPage(`<header><a href="/" aria-label="InfoJobs"></a></header>
<main><h1>${job}</h1><p><a href="https://valdoro.ofertas-trabajo.infojobs.net/">${employer}</a> · Barcelona</p><form id="application">${form}<button type="submit">Enviar inscripción</button></form></main>
<script>window.__answers = () => { const out = {}; for (const e of document.getElementById('application').elements) { if (!e.name) continue; if (e.type === 'radio') { out[e.name] ??= ''; if (e.checked) out[e.name] = e.labels[0].textContent.trim(); } else out[e.name] = e.type === 'checkbox' ? (e.checked ? 'ticked' : '') : e.localName === 'select' ? (e.value ? e.selectedOptions[0].text : '') : e.value; } return out; };</script>`,
{ title: `${job} | InfoJobs`, head: `<style>${CSS}</style>` }), 'es');
