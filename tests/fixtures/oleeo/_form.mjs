/**
 * Oleeo (formerly WCN), <employer>.tal.net: ministries, police forces, banks and graduate schemes in the United Kingdom; the Civil Service's own
 * job site runs on it too. Two employers' sites answered with a check for robots in December 2026 and were left alone: NOTHING here was seen.
 *
 *   oleeo({ job, employer, form })     form: text(…) + list(…) + radios(…) + address()
 *
 * From memory: everything, the names of the fields ("datafield_<number>_1_1"), one page of questions at a time with "Save and continue",
 * and the postcode search. The questions are those that British public employers ask. These pages show how the assistant copes with
 * such questions; they are no copy of the real form.
 */
import { htmlPage } from '../../harness/pages.mjs';
import { inLanguage } from '../jobylon/_tools.mjs';

const CSS = 'body{font:16px Arial;max-width:780px;margin:0 auto}.form-group{margin:0 0 16px}.form-group>label{display:block;font-weight:bold}.form-control{width:100%;height:38px;box-sizing:border-box;padding:4px 10px;font:inherit}fieldset{border:0;padding:0;margin:0 0 16px}legend{font-weight:bold}.help-block{color:#555;margin:2px 0}';
const id = (n) => `datafield_${n}_1_1`;
const star = '<span class="required" title="Required">*</span>';
export const text = (n, label, { hint = '', type = 'text' } = {}) => `<div class="form-group"><label for="${id(n)}">${label} ${star}</label>${hint ? `<p class="help-block" id="${id(n)}_help">${hint}</p>` : ''}<input type="${type}" id="${id(n)}" name="${id(n)}" class="form-control"${hint ? ` aria-describedby="${id(n)}_help"` : ''}></div>`;
export const list = (n, label, options) => `<div class="form-group"><label for="${id(n)}">${label} ${star}</label><select id="${id(n)}" name="${id(n)}" class="form-control"><option value="">Please select...</option>${options.map((o, i) => `<option value="${n}${i}">${o}</option>`).join('')}</select></div>`;
export const radios = (n, label, options = ['Yes', 'No'], hint = '') => `<fieldset><legend>${label} ${star}</legend>${hint ? `<p class="help-block">${hint}</p>` : ''}${options.map((o, i) => `<div class="radio"><label for="${id(n)}_${i}"><input type="radio" id="${id(n)}_${i}" name="${id(n)}" value="${n}${i}"> ${o}</label></div>`).join('')}</fieldset>`;
/** Postcode, "Find address", a list of the houses there. Addresses abroad are typed in after "Enter address manually". */
export const address = () => `<div id="lookup"><div class="form-group"><label for="postcode_search">Postcode search</label><input type="text" id="postcode_search" class="form-control" autocomplete="off" placeholder="e.g. SW1A 2AA"></div><button type="button" id="find">Find address</button><p id="found" role="status"></p><p><a href="#" id="manual">Enter address manually</a></p></div>
<div id="lines" style="display:none">${text(5101, 'Address line 1')}${text(5102, 'Address line 2').replace(star, '')}${text(5103, 'Town / City')}${text(5104, 'County').replace(star, '')}${text(5105, 'Postcode')}${list(5106, 'Country', ['France', 'Germany', 'Ireland', 'United Kingdom', 'United States of America'])}</div>
<script>document.getElementById('find').onclick = () => { window.__searched = (window.__searched || 0) + 1; document.getElementById('found').textContent = 'No addresses found for this postcode'; }; document.getElementById('manual').onclick = (e) => { e.preventDefault(); document.getElementById('lookup').style.display = 'none'; document.getElementById('lines').style.display = ''; };</script>`;

/** Answers without "datafield_…_1_1"; lists and radio buttons as the words the applicant sees. */
export const oleeo = ({ job = 'Data Analyst', employer = 'Department for Harbours', step = 'Personal details', form }) => () => inLanguage(htmlPage(`<header role="banner"><a href="/candidate">${employer}</a></header><main id="content" role="main"><h1>${job}</h1><h2>${step}</h2><form id="form" method="post" class="form-horizontal"><input type="hidden" name="_csrf" value="f00">${form}<div class="form-actions"><button type="submit" name="save">Save</button> <button type="submit" name="next">Save and continue</button></div></form></main>
<script>window.__answers = () => { const out = {}; for (const e of document.getElementById('form').elements) { const k = (/^datafield_(\\d+)/.exec(e.name) || [])[1]; if (!k) continue; if (e.type === 'radio') { out[k] ??= ''; if (e.checked) out[k] = e.labels[0].textContent.trim(); } else out[k] = e.localName === 'select' ? (e.value ? e.selectedOptions[0].text : '') : e.value; } return out; };</script>`,
{ title: `${job} - ${employer}`, head: `<style>${CSS}</style>` }), 'en-GB');
