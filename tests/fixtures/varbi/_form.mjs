/**
 * Varbi, used by Swedish authorities, universities and municipalities. A job https://<company>.varbi.com/se/what:job/jobID:<id>/… leads to
 * https://<company>.varbi.com/se/what:login/jobID:<id>/…: nobody gets to the application without an account. Seen in December 2026, looked at only.
 *   - the job is the <h1>; the employer only stands in <h2 class="org-desc"> behind the name of the department ("Avdelning Juridik - <employer>") and in the host name
 *   - captions are Swedish, names of fields English (username, projectId); Bootstrap 3 markup
 *
 *   varbi({ job, employer, unit, form })     form: text(…) + list(…) + …
 *
 * From the real pages: navigation bar with the list of languages, headings, classes, title. From memory: the application form itself, its
 * sections, captions and choices (ordinary Swedish ones), and how its fields are called.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const CSS = `body{font:15px Arial;margin:0;color:#222}.navbar{display:flex;justify-content:space-between;border-bottom:1px solid #ccc;padding:10px 40px}.nav{list-style:none;margin:0;padding:0}.dropdown-menu{display:none}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.container{max-width:760px;margin:0 auto}
.form-group{margin:0 0 14px}.form-group>label{display:block;font-weight:bold}.form-control{width:100%;height:36px;box-sizing:border-box;padding:4px 10px;border:1px solid #999;font:inherit}textarea.form-control{height:110px}.btn{display:inline-block;padding:9px 18px;border:1px solid #666;background:#fff}.btn-primary{background:#24668c;color:#fff}`;
const LANGUAGES = [['en', 'Engelska'], ['no', 'Norska'], ['dk', 'Danska'], ['fi', 'Finska'], ['de', 'Tyska'], ['pl', 'Polska'], ['fr', 'Franska']];
const need = (required) => (required ? ' <span class="text-danger" aria-hidden="true">*</span>' : '');
export const text = (name, label, { type = 'text', hint = '', required = true } = {}) => `<div class="form-group"><label for="${name}" class="control-label">${label}${need(required)}</label><input type="${type}" id="${name}" name="${name}" class="form-control"${hint ? ` placeholder="${hint}"` : ''}${required ? ' aria-required="true"' : ''}></div>`;
export const area = (name, label) => `<div class="form-group"><label for="${name}" class="control-label">${label}</label><textarea id="${name}" name="${name}" class="form-control"></textarea></div>`;
export const list = (name, label, options) => `<div class="form-group"><label for="${name}" class="control-label">${label}${need(true)}</label><select id="${name}" name="${name}" class="form-control" aria-required="true"><option value="">Välj</option>${options.map((o, i) => `<option value="${i + 1}">${o}</option>`).join('')}</select></div>`;
export const radios = (name, label, options) => `<fieldset class="form-group" style="border:0;padding:0"><legend class="control-label"><b>${label}</b>${need(true)}</legend>${options.map((o, i) => `<div class="radio"><label><input type="radio" name="${name}" value="${i + 1}"> ${o}</label></div>`).join('')}</fieldset>`;
export const tick = (name, label) => `<div class="checkbox"><label><input type="checkbox" name="${name}" value="1"> ${label}</label></div>`;
export const section = (heading, inside) => `<div class="panel panel-default"><div class="panel-heading"><h2 class="panel-title">${heading}</h2></div><div class="panel-body">${inside}</div></div>`;

export const varbi = ({ job = 'Dataanalytiker', employer = 'Nordvik kommun', unit = 'Avdelning Statistik', id = 988417, form }) => () => inLanguage(htmlPage(`<nav class="navbar navbar-default navbar-white navbar-fixed-top header-top" aria-label="Konto och språk"><ul class="nav pull-left nav-login"><li><a tabindex="101" href="/se/what:job/jobID:${id}/" class="nav-top-link"><i aria-hidden="true" class="fa fa-arrow-left"></i> <span class="hidden-xs">Tillbaka</span></a></li></ul>
<ul class="nav pull-right nav-language"><li class="dropdown"><a tabindex="105" href="#" class="dropdown-toggle" role="button" aria-expanded="false"><span class="sr-only">Språk</span><span class="caret"></span></a><ul class="dropdown-menu" role="menu" id="nav-language-menu">${LANGUAGES.map(([c, t]) => `<li><a tabindex="106" href="/${c}/what:apply/jobID:${id}/type:job/">  ${t} </a></li>`).join('')}</ul></li></ul></nav>
<main><div class="container"><div class="banner-wrap"><div class="top-banner-logo-container"><a tabindex="100" href="https://www.nordvik.example/jobb/"></a></div></div><div class="content-wrap"><div class="page-header clearfix"><h1 tabindex="0" class="pull-left">${job}</h1></div><h2 class="org-desc"> ${unit} - ${employer} </h2>
<form id="applicationForm" action="/se/application/save" method="post"><input type="hidden" name="projectType" value="job"><input type="hidden" name="projectId" value="${id}">${form}<div class="form-actions"><button type="button" class="btn btn-default">Spara utkast</button> <button type="submit" class="btn btn-primary">Skicka ansökan</button></div></form></div></div></main>
<script>window.__answers = () => { const out = {}; for (const e of document.getElementById('applicationForm').elements) { if (!e.name || e.type === 'hidden') continue; if (e.type === 'radio') { out[e.name] ??= ''; if (e.checked) out[e.name] = e.labels[0].textContent.trim(); } else out[e.name] = e.type === 'checkbox' ? (e.checked ? 'ticked' : '') : e.localName === 'select' ? (e.value ? e.selectedOptions[0].text : '') : e.value; } return out; };</script>`,
{ title: job, head: `<style>${CSS}</style>` }).replace('<body>', `<body class="company-page type-apply jobid-${id} lang-se">`), 'sv');
